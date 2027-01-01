"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireEditorOf, requireSubjectEditor } from "@/lib/auth";
import { int, pedagogy, str, subjectAndSkills } from "@/lib/form";
import { parseNewTypeForm, readExplanation } from "@/lib/qm-authoring";
import { isNewType } from "@/lib/qm-schemas";
import { assertSubjectOffers, setActivitySubjectAndSkills } from "@/server/data/subjects";
import {
  adminCreateQMTopic,
  adminDeleteQMTopic,
  adminUpdateQMTopic,
  adminCreateQMQuestion,
  adminDeleteQMQuestion,
  adminUpdateQMQuestion,
  adminGetQMQuestion,
  adminReviewQMAnswer,
  QMQuestionType,
} from "@/server/data/question-maker";
import type { QMQuestionData } from "@/server/data/question-maker";

// ─── Topics ───────────────────────────────────────────────────────────────────

function revalidateQM() {
  revalidatePath("/admin/question-maker");
  revalidatePath("/", "layout");
}

export async function createQMTopicAction(formData: FormData) {
  const { subjectId, skillIds, sectionId } = subjectAndSkills(formData);
  const session = await requireSubjectEditor(subjectId);
  await assertSubjectOffers(subjectId, "QUIZ");
  const topic = await adminCreateQMTopic({
    createdById: session.userId,
    title: str(formData, "title"),
    ...pedagogy(formData),
    description: str(formData, "description"),
    order: int(formData, "order"),
    subjectId,
  });
  await setActivitySubjectAndSkills("qmTopic", topic.id, subjectId, skillIds, sectionId);
  revalidateQM();
  redirect(`/admin/question-maker?subject=${subjectId}`);
}

export async function updateQMTopicAction(id: string, formData: FormData) {
  const { subjectId, skillIds, sectionId } = subjectAndSkills(formData);
  await requireEditorOf({ kind: "qmTopic", id });
  await requireSubjectEditor(subjectId);
  await adminUpdateQMTopic(id, {
    title: str(formData, "title"),
    ...pedagogy(formData),
    description: str(formData, "description"),
    order: int(formData, "order"),
  });
  await setActivitySubjectAndSkills("qmTopic", id, subjectId, skillIds, sectionId);
  revalidateQM();
  redirect(`/admin/question-maker?subject=${subjectId}`);
}

export async function deleteQMTopicAction(id: string) {
  await requireEditorOf({ kind: "qmTopic", id });
  await adminDeleteQMTopic(id);
  revalidateQM();
  redirect("/admin/question-maker");
}

const hintOf = (f: FormData) => f.get("hint")?.toString().trim().slice(0, 200) || null;

// ─── Questions ────────────────────────────────────────────────────────────────

const TYPE_LOCKED = "To change the type, delete this question and add a new one.";

export async function createQMQuestionAction(
  topicId: string,
  order: number,
  formData: FormData,
): Promise<{ error: string } | undefined> {
  await requireEditorOf({ kind: "qmTopic", id: topicId });
  const type = formData.get("type")?.toString() as QMQuestionType;
  if (!Object.values(QMQuestionType).includes(type)) throw new Error("Unknown question type.");
  const prompt = str(formData, "prompt").replace(/\r\n/g, "\n"); // textareas submit CRLF
  const read = readTypedData(type, formData);
  if (!read.ok) return { error: read.error };
  await adminCreateQMQuestion({ topicId, order, type, prompt, hint: hintOf(formData), data: read.data });
  revalidatePath(`/admin/question-maker/${topicId}/questions`);
  redirect(`/admin/question-maker/${topicId}/questions`);
}

export async function updateQMQuestionAction(
  _topicId: string,
  questionId: string,
  formData: FormData,
): Promise<{ error: string } | undefined> {
  await requireEditorOf({ kind: "qmQuestion", id: questionId });
  const type = formData.get("type")?.toString() as QMQuestionType;
  if (!Object.values(QMQuestionType).includes(type)) throw new Error("Unknown question type.");
  const existing = await adminGetQMQuestion(questionId);
  if (existing && existing.type !== type) return { error: TYPE_LOCKED };
  const prompt = str(formData, "prompt").replace(/\r\n/g, "\n"); // textareas submit CRLF
  const read = readTypedData(type, formData);
  if (!read.ok) return { error: read.error };
  const q = await adminUpdateQMQuestion(questionId, { prompt, hint: hintOf(formData), data: read.data });
  revalidatePath(`/admin/question-maker/${q.topicId}/questions`);
  redirect(`/admin/question-maker/${q.topicId}/questions`);
}

export async function deleteQMQuestionAction(_topicId: string, questionId: string) {
  await requireEditorOf({ kind: "qmQuestion", id: questionId });
  const q = await adminDeleteQMQuestion(questionId);
  revalidatePath(`/admin/question-maker/${q.topicId}/questions`);
  redirect(`/admin/question-maker/${q.topicId}/questions`);
}

// ─── Review ───────────────────────────────────────────────────────────────────

export async function reviewQMAnswerAction(sessionId: string, answerId: string, isCorrect: boolean) {
  await requireEditorOf({ kind: "qmAnswer", id: answerId });
  await adminReviewQMAnswer(answerId, isCorrect);
  revalidatePath(`/admin/question-maker/sessions/${sessionId}`);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

type TypedData = { ok: true; data: QMQuestionData } | { ok: false; error: string };

function readTypedData(type: QMQuestionType, formData: FormData): TypedData {
  if (isNewType(type)) return parseNewTypeForm(type, formData);
  if (type === QMQuestionType.MULTIPLE_OPTION) {
    const why = readExplanation(formData);
    if (!why.ok) return why;
    const data = parseQuestionData(type, formData);
    return { ok: true, data: why.explanation ? { ...data, explanation: why.explanation } : data };
  }
  return { ok: true, data: parseQuestionData(type, formData) };
}

function parseQuestionData(type: QMQuestionType, formData: FormData): QMQuestionData {
  switch (type) {
    case QMQuestionType.MULTIPLE_OPTION: {
      const count = parseInt(formData.get("optionCount")?.toString() ?? "4", 10);
      const options = Array.from({ length: count }, (_, i) =>
        formData.get(`option_${i}`)?.toString().trim() ?? "",
      );
      const correctIndex = parseInt(
        formData.get("correctIndex")?.toString() ?? "0",
        10,
      );
      return { options, correctIndex };
    }
    case QMQuestionType.OPEN_ANSWER: {
      const referenceAnswer = formData.get("referenceAnswer")?.toString().trim() ?? "";
      return { referenceAnswer };
    }
    case QMQuestionType.MATCHER: {
      const count = parseInt(formData.get("pairCount")?.toString() ?? "4", 10);
      const pairs = Array.from({ length: count }, (_, i) => ({
        left: formData.get(`left_${i}`)?.toString().trim() ?? "",
        right: formData.get(`right_${i}`)?.toString().trim() ?? "",
      }));
      return { pairs };
    }
    case QMQuestionType.CLASSIFIER: {
      const catCount = parseInt(
        formData.get("categoryCount")?.toString() ?? "2",
        10,
      );
      const categories = Array.from({ length: catCount }, (_, i) =>
        formData.get(`category_${i}`)?.toString().trim() ?? "",
      );
      const itemCount = parseInt(formData.get("itemCount")?.toString() ?? "4", 10);
      const items = Array.from({ length: itemCount }, (_, i) => ({
        categoryIndex: parseInt(
          formData.get(`item_cat_${i}`)?.toString() ?? "0",
          10,
        ),
        text: formData.get(`item_${i}`)?.toString().trim() ?? "",
      }));
      return { categories, items };
    }
    default:
      return {} as QMQuestionData;
  }
}
