#!/usr/bin/env bash
# spec-audit.sh — the wall behind "fix the card, not the code".
#
# Real file. Phase 6 copies it to scripts/ verbatim. Owner: main session.
# No dependencies beyond git, awk, sed and grep. Runs on bash 3.2+.
#
#   bash scripts/spec-audit.sh              audit
#   bash scripts/spec-audit.sh --baseline   record the files that predate the spec
#   SINCE=<rev> bash scripts/spec-audit.sh  audit only commits after <rev>
#   STRICT=1 bash scripts/spec-audit.sh     warnings fail the run too
#
# Checks:
#   1. UNCLAIMED     a tracked file under $SRC that is not an exact path in the first column
#                    of some card's "## Files" table, and is not listed in BASELINE.txt.
#   2. UNATTRIBUTED  a commit touching $SRC whose subject does not start with "<ID> ".
#      UNKNOWN-CARD  the subject names an ID with no card file in $CARDS.
#      UNLOGGED-FIX  the subject names F-NNN and PROGRESS.md has no such row under "## Fixes".
#      NO-DELTA      the subject names F-NNN and docs/spec/changes/F-NNN.md is missing, or has
#                    no "## Spec delta" line starting ADDED, MODIFIED, REMOVED or NONE.
#   3. UNKNOWN-CARD  (warning) PROGRESS.md lists an ID with no card file.
#
# IDs: one capital letter, a dash, three digits (K-004, B-012, T-031, F-002).
# S-N ship rows are accepted when PROGRESS.md lists them under "## Ship".
set -uo pipefail

# Where the code lives. SRC_DIR may name several folders: SRC_DIR="app lib". Unset: src/, or the
# root folders a Next.js project uses without src/. Never report "clean" on a folder that is not there.
if [ -n "${SRC_DIR:-}" ]; then read -ra SRC <<< "$SRC_DIR"
elif [ -d src ]; then SRC=(src)
else SRC=(); for d in app pages components lib; do [ -d "$d" ] && SRC+=("$d"); done; [ ${#SRC[@]} -gt 0 ] || SRC=(src)
fi
CARDS="${CARDS_DIR:-docs/spec/tasks}"
PROGRESS="${PROGRESS_FILE:-docs/spec/PROGRESS.md}"
BASELINE="${BASELINE_FILE:-docs/spec/BASELINE.txt}"
CHANGES="${CHANGES_DIR:-docs/spec/changes}"
STRICT="${STRICT:-0}"

git rev-parse --git-dir >/dev/null 2>&1 || { echo "spec-audit: not a git repository" >&2; exit 2; }

case "${1:-}" in
  "") ;;
  --baseline)
    head_sha="$(git rev-parse HEAD 2>/dev/null)" || { echo "spec-audit: no commits yet" >&2; exit 2; }
    [ -n "$(git ls-files "${SRC[@]}")" ] || { echo "spec-audit: no tracked files in ${SRC[*]}; set SRC_DIR to the code folders" >&2; exit 2; }
    mkdir -p "$(dirname "$BASELINE")"
    {
      echo "# spec-audit baseline. Files that predate the spec; exempt from UNCLAIMED."
      echo "# Commits up to the sha below are not audited. Regenerate only on purpose."
      echo "# since: $head_sha"
      git ls-files "${SRC[@]}"
    } > "$BASELINE"
    echo "spec-audit: wrote $BASELINE ($(git ls-files "${SRC[@]}" | wc -l | tr -d ' ') files, since $head_sha)"
    exit 0 ;;
  -h|--help) sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  *) echo "spec-audit: unknown argument '$1'" >&2; exit 2 ;;
esac

tmp="$(mktemp -d "${TMPDIR:-/tmp}/spec-audit.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT
fail=0
warn=0

cards_exist=0
ls "$CARDS"/*.md >/dev/null 2>&1 && cards_exist=1

if [ "$cards_exist" -eq 0 ] && [ ! -f "$BASELINE" ]; then
  echo "spec-audit: no cards in $CARDS and no $BASELINE — nothing specified yet, skipping" >&2
  exit 0
fi

# Every path in the first column of a "## Files" table, one per line.
: > "$tmp/claimed"
if [ "$cards_exist" -eq 1 ]; then
  awk '
    FNR == 1 { inf = 0; fence = 0 }
    /^[[:space:]]*```/ { fence = !fence; next }
    fence { next }
    /^###?[[:space:]]/ { inf = ($0 ~ /^###?[[:space:]]+Files[[:space:]]*$/); next }
    inf && /^[[:space:]]*\|/ {
      line = $0
      sub(/^[[:space:]]*\|/, "", line)
      split(line, col, "|")
      p = col[1]
      gsub(/`/, "", p)
      gsub(/^[[:space:]]+|[[:space:]]+$/, "", p)
      if (p == "" || p ~ /^:?-+:?$/ || tolower(p) == "path") next
      print p
    }
  ' "$CARDS"/*.md | sort -u > "$tmp/claimed"
fi

: > "$tmp/baseline"
baseline_since=""
if [ -f "$BASELINE" ]; then
  grep -v '^[[:space:]]*#' "$BASELINE" | sed '/^[[:space:]]*$/d' > "$tmp/baseline"
  baseline_since="$(sed -n 's/^#[[:space:]]*since:[[:space:]]*//p' "$BASELINE" | head -n 1)"
fi

card_file_exists() {
  for c in "$CARDS/$1".md "$CARDS/$1"-*.md; do
    [ -f "$c" ] && return 0
  done
  return 1
}

# Lines of PROGRESS.md under a given "## <name>" heading.
progress_section() {
  [ -f "$PROGRESS" ] || return 0
  awk -v want="$1" '
    /^##[[:space:]]/ { h = $0; sub(/^##[[:space:]]+/, "", h); sub(/[[:space:]]+$/, "", h); ins = (h == want); next }
    ins
  ' "$PROGRESS"
}
progress_section "Fixes" > "$tmp/fixes"
progress_section "Ship" > "$tmp/ship"

# 1. Unclaimed source files.
while IFS= read -r f; do
  [ -n "$f" ] || continue
  grep -Fxq -- "$f" "$tmp/claimed" && continue
  grep -Fxq -- "$f" "$tmp/baseline" && continue
  echo "UNCLAIMED     $f"
  echo "              no card's Files table lists this exact path, and it is not in $BASELINE"
  fail=1
done < <(git ls-files "${SRC[@]}" 2>/dev/null)

# 2. Commits touching $SRC.
since="${SINCE:-$baseline_since}"
if [ -n "$since" ]; then
  git log --no-merges --format='%h%x09%s' "$since..HEAD" -- "${SRC[@]}" > "$tmp/commits" 2>/dev/null || {
    echo "spec-audit: cannot resolve SINCE=$since" >&2; exit 2; }
else
  git log --no-merges --format='%h%x09%s' -- "${SRC[@]}" > "$tmp/commits" 2>/dev/null || : > "$tmp/commits"
fi

while IFS="$(printf '\t')" read -r sha subject; do
  [ -n "$sha" ] || continue
  id="$(printf '%s\n' "$subject" | sed -n 's/^\([A-Z]-[0-9][0-9][0-9]\)\( .*\)\{0,1\}$/\1/p')"
  if [ -z "$id" ]; then
    ship="$(printf '%s\n' "$subject" | sed -n 's/^\(S-[0-9][0-9]*\)\( .*\)\{0,1\}$/\1/p')"
    if [ -n "$ship" ] && grep -Eq "(^|[^A-Za-z0-9-])$ship([^0-9]|$)" "$tmp/ship"; then
      continue
    fi
    echo "UNATTRIBUTED  $sha  $subject"
    echo "              commit touches ${SRC[*]} and its subject does not start with a card ID"
    fail=1
    continue
  fi
  case "$id" in
    F-*)
      if ! grep -Eq "(^|[^A-Za-z0-9-])$id([^0-9]|$)" "$tmp/fixes"; then
        echo "UNLOGGED-FIX  $sha  $subject"
        echo "              $id is not listed under ## Fixes in $PROGRESS"
        fail=1
      fi
      delta="$CHANGES/$id.md"
      if [ ! -f "$delta" ] || ! awk '
          /^##[[:space:]]+Spec delta[[:space:]]*$/ { ins = 1; next }
          /^##[[:space:]]/ { ins = 0 }
          ins && /^[[:space:]]*[-*][[:space:]]+(ADDED|MODIFIED|REMOVED|NONE)([[:space:]:]|$)/ { ok = 1 }
          END { exit !ok }
        ' "$delta"; then
        echo "NO-DELTA      $sha  $subject"
        echo "              $delta must exist with a ## Spec delta list (ADDED/MODIFIED/REMOVED/NONE)"
        fail=1
      fi ;;
    *)
      if ! card_file_exists "$id"; then
        echo "UNKNOWN-CARD  $sha  $subject"
        echo "              no $CARDS/$id-*.md exists"
        fail=1
      fi ;;
  esac
done < "$tmp/commits"

# 3. IDs in PROGRESS.md with no card file. Fix rows are exempt; they may be logged without one.
if [ -f "$PROGRESS" ] && [ "$cards_exist" -eq 1 ]; then
  progress_ids="$(awk '
    /^##[[:space:]]/ { h = $0; sub(/^##[[:space:]]+/, "", h); sub(/[[:space:]]+$/, "", h); skip = (h == "Fixes"); next }
    !skip
  ' "$PROGRESS" | grep -oE '(^|[^A-Za-z0-9-])[A-Z]-[0-9]{3}([^0-9]|$)' | grep -oE '[A-Z]-[0-9]{3}' | grep -v '^F-' | sort -u)"
  for id in $progress_ids; do
    card_file_exists "$id" && continue
    echo "UNKNOWN-CARD  $id  (listed in $PROGRESS)"
    echo "              no $CARDS/$id-*.md exists"
    warn=1
  done
fi

[ "$STRICT" = "1" ] && [ "$warn" -eq 1 ] && fail=1

if [ "$fail" -eq 0 ]; then
  if [ "$warn" -eq 1 ]; then
    echo "spec-audit: clean, with warnings above (STRICT=1 makes them fail)"
  else
    echo "spec-audit: clean — every source file is on a card, every commit names one"
  fi
else
  echo
  echo "Each finding is code that exists outside the specification. Never delete the check."
  echo "Write the card that should have produced the file, or log the change as F-NNN under"
  echo "## Fixes in PROGRESS.md with its delta in $CHANGES/F-NNN.md, updating every spec file"
  echo "the delta names in the same commit."
fi
exit "$fail"
