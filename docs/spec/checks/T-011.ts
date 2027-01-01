import { deepStrictEqual, strictEqual } from "node:assert";

import { readExplanation } from "../../../lib/qm-authoring";
import { EXPLANATION_MSG } from "../../../lib/qm-schemas";

function form(text?: string): FormData {
  const fd = new FormData();
  if (text !== undefined) fd.set("mo_explanation", text);
  return fd;
}

async function main() {
  const missing = readExplanation(new FormData());
  deepStrictEqual(missing, { ok: true });
  strictEqual("explanation" in missing, false);

  const blank = readExplanation(form("   "));
  deepStrictEqual(blank, { ok: true });
  strictEqual("explanation" in blank, false);

  deepStrictEqual(readExplanation(form("  a\r\nb  ")), { ok: true, explanation: "a\nb" });

  const exact = "x".repeat(500);
  deepStrictEqual(readExplanation(form(exact)), { ok: true, explanation: exact });

  deepStrictEqual(readExplanation(form("x".repeat(501))), { ok: false, error: EXPLANATION_MSG });

  console.log("T-011 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
