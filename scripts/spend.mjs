#!/usr/bin/env node
// spend.mjs: real Claude token spend for a project, read from Claude Code's own transcripts.
// Replaces the self-estimated **Spend:** line in HANDOFFS.md with a measured one.
//
//   node spend.mjs                         # this directory's project, every session
//   node spend.mjs --since 2026-11-05T10:00 # only messages after a timestamp (ISO, local ok)
//   node spend.mjs --session <uuid>         # one session (prefix ok)
//   node spend.mjs --project /path/to/repo  # another project
//   node spend.mjs --transcripts <dir>      # read this transcript folder instead
//   node spend.mjs --also <uuid,uuid>    # plus these sessions, whichever folder they were started in
//   node spend.mjs --json                   # machine-readable
//   node spend.mjs --prices prices.json     # other prices than prices.json beside this script
//
// Reads ~/.claude/projects/<slug>/<session>.jsonl (main thread) and
// <session>/subagents/agent-*.jsonl with agent-*.meta.json (agentType). A message that is
// split across several transcript lines is counted once, by message id. No dependencies.
// Dollars are list prices from prices.json, cache reads included. On a subscription they are not
// a bill, but they weigh the models the way usage limits do. A model that is not in the file is
// priced as the dearest one there and marked, so a new model is never free.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const opt = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const project = resolve(opt('--project') ?? process.cwd())
const since = opt('--since') ? new Date(opt('--since')) : null
const sessionFilter = opt('--session')
const also = new Set((opt('--also') ?? '').split(',').filter((id) => /^[\w-]+$/.test(id)))
const asJson = args.includes('--json')
const prices = JSON.parse(readFileSync(opt('--prices') ?? join(dirname(fileURLToPath(import.meta.url)), 'prices.json'), 'utf8')).models
const dearest = Object.values(prices).reduce((a, b) => (b.output > a.output ? b : a))
const unpriced = new Set()

if (since && Number.isNaN(since.getTime())) {
  console.error(`spend: --since is not a date: ${opt('--since')}`)
  process.exit(2)
}

const root = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'projects')
const slug = project.replace(/[^a-zA-Z0-9]/g, '-')
const dir = opt('--transcripts') ?? join(root, slug)
const elsewhere = [] // folders beside this one that hold a session named in --also
if (also.size && existsSync(dirname(dir))) {
  for (const name of readdirSync(dirname(dir))) {
    const folder = join(dirname(dir), name)
    if (folder !== dir && [...also].some((id) => existsSync(join(folder, `${id}.jsonl`)))) elsewhere.push(folder)
  }
}
if (!existsSync(dir) && !elsewhere.length) {
  console.error(`spend: no transcripts at ${dir}`)
  process.exit(1)
}

// totals[agent][model] = { input, cache_write, cache_read, output, messages }
const totals = {}
const seen = new Set()
const sessions = new Set()

function cost(model, u) {
  if (!prices[model]) unpriced.add(model)
  const p = prices[model] ?? dearest
  const written = u.cache_creation_input_tokens ?? 0
  const hour = u.cache_creation?.ephemeral_1h_input_tokens ?? 0
  const prompt = (u.input_tokens ?? 0) + written + (u.cache_read_input_tokens ?? 0)
  const usd = ((u.input_tokens ?? 0) * p.input + (written - hour) * p.write5m + hour * p.write1h +
    (u.cache_read_input_tokens ?? 0) * p.read + (u.output_tokens ?? 0) * p.output) / 1e6
  return prompt > 100_000 ? usd * (p.over100k ?? 1) : usd
}

function add(agent, line) {
  let d
  try { d = JSON.parse(line) } catch { return }
  if (d.type !== 'assistant' || !d.message?.usage) return
  const id = d.message.id ?? d.uuid
  if (seen.has(id)) return
  if (since && new Date(d.timestamp) < since) return
  seen.add(id)
  sessions.add(d.sessionId)
  const u = d.message.usage
  const model = (d.message.model ?? 'unknown').replace(/-\d{8}$/, '')
  if (model === '<synthetic>') return
  const t = ((totals[agent] ??= {})[model] ??= { input: 0, cache_write: 0, cache_read: 0, output: 0, messages: 0, usd: 0 })
  t.input += u.input_tokens ?? 0
  t.cache_write += u.cache_creation_input_tokens ?? 0
  t.cache_read += u.cache_read_input_tokens ?? 0
  t.output += u.output_tokens ?? 0
  t.messages += 1
  t.usd += cost(model, u)
}

function readLines(file, agent) {
  for (const line of readFileSync(file, 'utf8').split('\n')) if (line) add(agent, line)
}

const files = [...(existsSync(dir) ? [dir] : []), ...elsewhere].flatMap((folder) => readdirSync(folder).map((name) => [folder, name]))
for (const [folder, name] of files) {
  if (!name.endsWith('.jsonl')) continue
  const session = name.slice(0, -'.jsonl'.length)
  if (folder !== dir && !also.has(session)) continue
  if (sessionFilter && !session.startsWith(sessionFilter)) continue
  readLines(join(folder, name), 'main')
  const sub = join(folder, session, 'subagents')
  if (!existsSync(sub) || !statSync(sub).isDirectory()) continue
  for (const f of readdirSync(sub)) {
    if (!f.endsWith('.jsonl')) continue
    let agent = 'subagent'
    const meta = join(sub, f.replace(/\.jsonl$/, '.meta.json'))
    if (existsSync(meta)) {
      try { agent = JSON.parse(readFileSync(meta, 'utf8')).agentType ?? agent } catch { /* keep default */ }
    }
    readLines(join(sub, f), agent)
  }
}

const rows = []
for (const [agent, byModel] of Object.entries(totals)) {
  for (const [model, t] of Object.entries(byModel)) {
    rows.push({ agent, model, ...t, fresh: t.input + t.cache_write + t.output })
  }
}
rows.sort((a, b) => b.usd - a.usd)

if (asJson) {
  console.log(JSON.stringify({ project, since, sessions: [...sessions], unpriced: [...unpriced], rows }, null, 2))
  process.exit(0)
}

const k = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n))
const pad = (s, n) => String(s).padEnd(n)
console.log(`project ${project}  sessions ${sessions.size}${since ? `  since ${since.toISOString()}` : ''}`)
console.log(`Dollars at list price, cache reads included. "fresh" = input + cache writes + output.\n`)
console.log(pad('agent', 44) + pad('model', 20) + pad('msgs', 6) + pad('fresh', 9) + pad('output', 9) + pad('cache rd', 10) + 'usd')
let fresh = 0, usd = 0
for (const r of rows) {
  fresh += r.fresh
  usd += r.usd
  console.log(pad(r.agent, 44) + pad(r.model, 20) + pad(r.messages, 6) + pad(k(r.fresh), 9) + pad(k(r.output), 9) + pad(k(r.cache_read), 10) + `$${r.usd.toFixed(2)}`)
}
console.log(`\ntotal $${usd.toFixed(2)}  fresh ${k(fresh)}`)
if (unpriced.size) console.log(`not in prices.json, counted at the dearest price: ${[...unpriced].join(', ')}`)
