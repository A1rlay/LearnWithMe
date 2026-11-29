"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireEditorOf, requireRole, requireSubjectEditor } from "@/lib/auth";
import { parseActivityTypes } from "@/lib/activity-types";
import { bool, int, str } from "@/lib/form";
import {
  addRoadmapStep,
  creditUnattributed,
  moveRoadmapStep,
  removeRoadmapStep,
  updateMyExpertProfile,
  updateRoadmapStep,
} from "@/server/data/experts";
import {
  adminAssignExpert,
  adminCreateSubject,
  adminDeleteSubject,
  adminUnassignExpert,
  adminUpdateSubject,
  createSection,
  createSkill,
  deleteSection,
  deleteSkill,
  renameSkill,
  SECTION_DESC_LEN,
  SECTION_NAME_LEN,
  setSubjectActivityTypes,
  updateSection,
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

// ─── Sections (owner or the subject's experts) ────────────────────────────────

function sectionFields(formData: FormData) {
  return {
    name: str(formData, "name").slice(0, SECTION_NAME_LEN),
    description: str(formData, "description").slice(0, SECTION_DESC_LEN) || null,
  };
}

function revalidateLearnerSubject(subjectId: string) {
  revalidateSubject(subjectId);
  revalidatePath(`/subjects/${subjectId}`, "layout");
}

export async function createSectionAction(subjectId: string, formData: FormData) {
  await requireSubjectEditor(subjectId);
  const f = sectionFields(formData);
  if (!f.name) return;
  await createSection(subjectId, f.name, f.description);
  revalidateLearnerSubject(subjectId);
}

export async function updateSectionAction(sectionId: string, formData: FormData) {
  const { subjectId } = await requireEditorOf({ kind: "section", id: sectionId });
  const f = sectionFields(formData);
  if (!f.name) return;
  await updateSection(sectionId, f);
  revalidateLearnerSubject(subjectId);
}

export async function deleteSectionAction(sectionId: string) {
  const { subjectId } = await requireEditorOf({ kind: "section", id: sectionId });
  await deleteSection(sectionId);
  revalidateLearnerSubject(subjectId);
}

// ─── Roadmaps: each expert edits only their own (PRD-expert-roadmaps) ─────────

export async function addRoadmapStepAction(subjectId: string, formData: FormData) {
  const session = await requireSubjectEditor(subjectId);
  const sectionId = str(formData, "sectionId");
  if (!sectionId) return;
  await addRoadmapStep(subjectId, session.userId, sectionId);
  revalidateLearnerSubject(subjectId);
}

export async function moveRoadmapStepAction(subjectId: string, sectionId: string, dir: -1 | 1) {
  const session = await requireSubjectEditor(subjectId);
  await moveRoadmapStep(subjectId, session.userId, sectionId, dir === -1 ? -1 : 1);
  revalidateLearnerSubject(subjectId);
}

export async function updateRoadmapStepAction(subjectId: string, sectionId: string, formData: FormData) {
  const session = await requireSubjectEditor(subjectId);
  await updateRoadmapStep(subjectId, session.userId, sectionId, { note: str(formData, "note"), stage: str(formData, "stage") });
  revalidateLearnerSubject(subjectId);
}

export async function removeRoadmapStepAction(subjectId: string, sectionId: string) {
  const session = await requireSubjectEditor(subjectId);
  await removeRoadmapStep(subjectId, session.userId, sectionId);
  revalidateLearnerSubject(subjectId);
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
