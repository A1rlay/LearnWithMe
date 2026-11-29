"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireEditorOf, requireRole, requireSubjectEditor } from "@/lib/auth";
import { parseActivityTypes } from "@/lib/activity-types";
import { bool, int, str } from "@/lib/form";
import { creditUnattributed, updateMyExpertProfile } from "@/server/data/experts";
import {
  adminAssignExpert,
  adminCreateSubject,
  adminDeleteSubject,
  adminUnassignExpert,
  adminUpdateSubject,
  createSkill,
  deleteSkill,
  renameSkill,
  setSubjectActivityTypes,
} from "@/server/data/subjects";

function revalidateSubject(id?: string) {
  revalidatePath("/admin/subjects");
  if (id) revalidatePath(`/admin/subjects/${id}`);
  revalidatePath("/", "layout");
}

// ─── Subjects (owner only) ────────────────────────────────────────────────────

export async function createSubjectAction(formData: FormData) {
  await requireRole("ADMIN");
  const name = str(formData, "name");
  if (!name) throw new Error("Name is required.");
  const s = await adminCreateSubject({
    name,
    description: str(formData, "description") || null,
    order: int(formData, "order"),
    activityTypes: parseActivityTypes(formData.getAll("activityTypes")),
  });
  revalidateSubject();
  redirect(`/admin/subjects/${s.id}`);
}

export async function updateSubjectAction(id: string, formData: FormData) {
  await requireRole("ADMIN");
  const name = str(formData, "name");
  if (!name) throw new Error("Name is required.");
  await adminUpdateSubject(id, {
    name,
    description: str(formData, "description") || null,
    order: int(formData, "order"),
  });
  revalidateSubject(id);
}

export async function deleteSubjectAction(id: string) {
  await requireRole("ADMIN");
  // RESTRICT FKs make this fail while the subject still has activities.
  await adminDeleteSubject(id);
  revalidateSubject();
  redirect("/admin/subjects");
}

/** Owner and the subject's experts choose which kinds of activity the subject offers. */
export async function setActivityTypesAction(id: string, formData: FormData) {
  await requireSubjectEditor(id);
  await setSubjectActivityTypes(id, parseActivityTypes(formData.getAll("activityTypes")));
  revalidateSubject(id);
  revalidatePath("/admin/games");
}

// ─── Experts (owner only) ─────────────────────────────────────────────────────

export async function assignExpertAction(subjectId: string, formData: FormData) {
  await requireRole("ADMIN");
  const userId = str(formData, "userId");
  if (!userId) return;
  await adminAssignExpert(subjectId, userId);
  revalidateSubject(subjectId);
}

export async function unassignExpertAction(subjectId: string, userId: string) {
  await requireRole("ADMIN");
  await adminUnassignExpert(subjectId, userId);
  revalidateSubject(subjectId);
}

// ─── Skills (owner or the subject's experts) ──────────────────────────────────

export async function createSkillAction(subjectId: string, formData: FormData) {
  await requireSubjectEditor(subjectId);
  const name = str(formData, "name").slice(0, 60);
  if (!name) return;
  await createSkill(subjectId, name);
  revalidateSubject(subjectId);
}

export async function renameSkillAction(skillId: string, formData: FormData) {
  const { subjectId } = await requireEditorOf({ kind: "skill", id: skillId });
  const name = str(formData, "name").slice(0, 60);
  if (!name) return;
  await renameSkill(skillId, name);
  revalidateSubject(subjectId);
}

export async function deleteSkillAction(skillId: string) {
  const { subjectId } = await requireEditorOf({ kind: "skill", id: skillId });
  await deleteSkill(skillId);
  revalidateSubject(subjectId);
}

// ─── Expert pages (PRD-experts-in-subjects) ───────────────────────────────────

/** Each expert edits their own page for this subject; nobody edits someone else's. */
export async function updateMyExpertPageAction(subjectId: string, formData: FormData) {
  const session = await requireSubjectEditor(subjectId);
  const ok = await updateMyExpertProfile(subjectId, session.userId, {
    headline: str(formData, "headline"),
    about: formData.get("about")?.toString() ?? "",
    qualifications: (formData.get("qualifications")?.toString() ?? "").split(/\r?\n/),
    acceptingLearners: bool(formData, "acceptingLearners"),
  });
  if (!ok) return;
  revalidateSubject(subjectId);
  revalidatePath(`/subjects/${subjectId}`, "layout");
}

/** Owner: credit a subject's activities that have no author to one of its experts. */
export async function creditUnattributedAction(subjectId: string, formData: FormData) {
  await requireRole("ADMIN");
  const userId = str(formData, "userId");
  if (!userId) return;
  await creditUnattributed(subjectId, userId);
  revalidateSubject(subjectId);
  revalidatePath(`/subjects/${subjectId}`, "layout");
}
