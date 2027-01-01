// Checks a card's "Renders" table against a running local server.
//   AUTH_SECRET=dev DATABASE_URL=… node docs/spec/checks/renders.mjs T-016 3953
// QUIZ_ID in a route is replaced by the variable of that name.
// Columns: Route | Who | Pattern | Expect. Who: a username, or "out" (+":light" for the light theme).
// Pattern: a regex source (write \x7c for a pipe). Expect: N, >=N, or "before <pattern>".
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const [id, port] = process.argv.slice(2);
const dir = "docs/spec/tasks/", file = readdirSync(dir).find((f) => f.startsWith(`${id}-`));
if (!file || !port) throw new Error("usage: renders.mjs <card id> <port>");
const table = readFileSync(dir + file, "utf8").split(/^## Renders\s*$/m)[1]?.split(/^## /m)[0] ?? "";
const rows = [...table.matchAll(/^\| (\/\S*) \| (\S+) \| `(.+?)` \| (.+?) \|$/gm)].map((m) => m.slice(1));
const cookies = new Map(), pages = new Map();
const cookie = (who) => cookies.get(who) ?? cookies.set(who, execFileSync("npx", ["tsx", "docs/spec/checks/cookie.ts", who], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").at(-1)).get(who);
async function page(route, who) {
  const key = `${route} ${who}`;
  if (!pages.has(key)) {
    const [name, theme = "dark"] = who.split(":");
    const r = await fetch(`http://localhost:${port}${route}`, { headers: { cookie: `theme=${theme}${name === "out" ? "" : `; session=${cookie(name)}`}` } });
    pages.set(key, (await r.text()).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<!--.*?-->/g, ""));
  }
  return pages.get(key);
}
let bad = rows.length === 0 ? 1 : 0;
for (const [path, who, pattern, expect] of rows) {
  const route = path.replace("QUIZ_ID", process.env.QUIZ_ID ?? "QUIZ_ID");
  const html = await page(route, who), hits = [...html.matchAll(new RegExp(pattern, "g"))], before = expect.match(/^before `(.+)`$/)?.[1];
  const ok = before ? hits.length > 0 && hits[0].index < html.search(new RegExp(before)) : expect.startsWith(">=") ? hits.length >= Number(expect.slice(2)) : hits.length === Number(expect);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${route} ${who} ${pattern} expected ${expect}, found ${hits.length}`);
}
console.log(bad ? `${id} renders: ${bad} failed` : `${id} renders ok`);
process.exit(bad ? 1 : 0);
