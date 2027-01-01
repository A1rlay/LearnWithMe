import { EXPLANATION_MSG, NEW_TYPE_SCHEMAS, type NewQMType } from "@/lib/qm-schemas";
import type { QMQuestionData } from "@/server/data/question-maker";

export type NewTypeForm = { ok: true; data: QMQuestionData } | { ok: false; error: string };

function text(fd: FormData, key: string): string {
  return fd.get(key)?.toString().trim() ?? "";
}

/** Shapes the raw form fields for one new type. Empty optionals are left out. */
function fieldsOf(type: NewQMType, fd: FormData): Record<string, unknown> {
  switch (type) {
    case "FILL_BLANK":
      return { sentence: text(fd, "fb_sentence"), answer: text(fd, "fb_answer") };
    case "TRUE_FALSE": {
      const isTrue = text(fd, "tf_isTrue");
      const explanation = text(fd, "tf_explanation");
      return {
        statement: text(fd, "tf_statement"),
        isTrue: isTrue === "true" ? true : isTrue === "false" ? false : undefined,
        ...(explanation ? { explanation } : {}),
      };
    }
    case "SENTENCE_ORDER":
      return { words: text(fd, "so_sentence").split(/\s+/).filter((w) => w !== "") };
    case "WORD_SCRAMBLE":
      return { word: text(fd, "ws_word") };
    case "FLASHCARD": {
      const frontLabel = text(fd, "fc_frontLabel");
      const backLabel = text(fd, "fc_backLabel");
      return {
        front: text(fd, "fc_front"),
        back: text(fd, "fc_back"),
        ...(frontLabel ? { frontLabel } : {}),
        ...(backLabel ? { backLabel } : {}),
      };
    }
  }
}

export function parseNewTypeForm(type: NewQMType, formData: FormData): NewTypeForm {
  const parsed = NEW_TYPE_SCHEMAS[type].safeParse(fieldsOf(type, formData));
  if (parsed.success) return { ok: true, data: parsed.data };
  return { ok: false, error: parsed.error.issues[0]?.message ?? "" };
}

/** The optional "why" on a multiple-choice question. Empty means no reason is stored. */
export function readExplanation(formData: FormData):
  { ok: true; explanation?: string } | { ok: false; error: string } {
  const explanation = (formData.get("mo_explanation")?.toString() ?? "").replace(/\r\n/g, "\n").trim();
  if (explanation === "") return { ok: true };
  if (explanation.length > 500) return { ok: false, error: EXPLANATION_MSG };
  return { ok: true, explanation };
}
