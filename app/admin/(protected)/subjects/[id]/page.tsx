import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/admin/delete-button";
import { ActivityTypeChecks } from "@/components/studio/activity-type-checks";
import { BackLink } from "@/components/ui/nav-link";
import { requireSubjectEditor, ForbiddenError } from "@/lib/auth";
import {
  ABOUT_LEN,
  getMyExpertProfile,
  getMyRoadmap,
  HEADLINE_LEN,
  QUALIFICATION_LEN,
  QUALIFICATIONS_MAX,
  ROADMAP_MAX,
  STAGE_LEN,
  STEP_NOTE_LEN,
  unattributedCount,
} from "@/server/data/experts";
import { adminGetSubject, getExpertCandidates, SECTION_DESC_LEN, SECTION_NAME_LEN } from "@/server/data/subjects";
import {
  addRoadmapStepAction,
  assignExpertAction,
  createSectionAction,
  creditUnattributedAction,
  createSkillAction,
  deleteSectionAction,
  deleteSkillAction,
  moveRoadmapStepAction,
  removeRoadmapStepAction,
  deleteSubjectAction,
  renameSkillAction,
  setActivityTypesAction,
  unassignExpertAction,
  updateMyExpertPageAction,
  updateRoadmapStepAction,
  updateSectionAction,
  updateSubjectAction,
} from "../actions";
import { SubmitButton } from "@/components/ui/submit-button";

type Props = { params: Promise<{ id: string }> };

export default async function SubjectDetailPage({ params }: Props) {
  const { id } = await params;
  let session;
  try {
    session = await requireSubjectEditor(id);
  } catch (e) {
    if (e instanceof ForbiddenError) notFound();
    throw e;
  }
  const subject = await adminGetSubject(id);
  if (!subject) notFound();

  const isAdmin = session.role === "ADMIN";
  const candidates = isAdmin ? await getExpertCandidates() : [];
  const assigned = new Set(subject.experts.map((e) => e.userId));
  const available = candidates.filter((c) => !assigned.has(c.id));
  const live = subject.experts.length > 0;
  const [mine, unattributed, roadmap] = await Promise.all([
    getMyExpertProfile(id, session.userId),
    isAdmin ? unattributedCount(id) : 0,
    getMyRoadmap(id, session.userId),
  ]);
  const onRoadmap = new Set(roadmap.map((r) => r.sectionId));
  const addable = subject.sections.filter((x) => !onRoadmap.has(x.id));
  const myUsername = subject.experts.find((e) => e.userId === session.userId)?.user.username;

  return (
    <div className="flex flex-col gap-8">
      <BackLink href="/admin/subjects">Subjects</BackLink>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Subject</p>
          <h1 className="mt-2 font-display text-5xl text-fg">{subject.name}</h1>
          <p className="mt-2 text-sm text-muted">
            {live ? (
              <span className="text-success">● Live: learners can find this subject.</span>
            ) : (
              <span className="text-warning">● Hidden: assign an expert to publish it.</span>
            )}
          </p>
        </div>
        {isAdmin && <DeleteButton action={deleteSubjectAction.bind(null, id)} label={`the subject “${subject.name}”`} />}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Skills */}
        <section aria-labelledby="skills-h" className="card flex flex-col gap-4 p-6">
          <div>
            <h2 id="skills-h" className="font-semibold text-fg">Skills</h2>
            <p className="mt-1 text-sm text-muted">
              The axes of each learner&apos;s skill chart. Tag every activity with the skills it trains.
              Aim for 3–8.
            </p>
          </div>
          {subject.skills.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm text-muted">
              No skills yet. Add the first one below, e.g. Listening, Grammar, Vocabulary.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {subject.skills.map((k) => (
                <li key={k.id} className="flex items-center gap-2">
                  <form action={renameSkillAction.bind(null, k.id)} className="flex flex-1 gap-2">
                    <label className="sr-only" htmlFor={`skill-${k.id}`}>Skill name</label>
                    <input id={`skill-${k.id}`} name="name" defaultValue={k.name} maxLength={60} className="field py-2" />
                    <SubmitButton className="btn btn-ghost px-3 py-2 text-xs">Save</SubmitButton>
                  </form>
                  <DeleteButton action={deleteSkillAction.bind(null, k.id)} label={`the skill “${k.name}”`} />
                </li>
              ))}
            </ul>
          )}
          <form action={createSkillAction.bind(null, id)} className="flex gap-2">
            <label className="sr-only" htmlFor="new-skill">New skill</label>
            <input id="new-skill" name="name" required maxLength={60} placeholder="New skill" className="field py-2" />
            <SubmitButton className="btn btn-primary px-4 py-2">Add</SubmitButton>
          </form>
        </section>

        {/* Experts */}
        <section aria-labelledby="experts-h" className="card flex flex-col gap-4 p-6">
          <div>
            <h2 id="experts-h" className="font-semibold text-fg">Experts</h2>
            <p className="mt-1 text-sm text-muted">
              People who teach this subject. They can create activities and skills here.
            </p>
          </div>
          {subject.experts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-warning/40 p-4 text-sm text-warning">
              No experts, so the subject is hidden from learners.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {subject.experts.map((e) => (
                <li key={e.userId} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-fg">{e.user.name}</p>
                    <p className="text-xs text-subtle">@{e.user.username}</p>
                  </div>
                  {isAdmin && (
                    <form action={unassignExpertAction.bind(null, id, e.userId)}>
                      <SubmitButton className="btn btn-ghost px-3 py-1.5 text-xs">Remove</SubmitButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
          {isAdmin &&
            (available.length > 0 ? (
              <form action={assignExpertAction.bind(null, id)} className="flex gap-2">
                <label className="sr-only" htmlFor="expert">Expert to add</label>
                <select id="expert" name="userId" className="field py-2" defaultValue="">
                  <option value="" disabled>Choose an expert…</option>
                  {available.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (@{c.username})
                    </option>
                  ))}
                </select>
                <SubmitButton className="btn btn-primary px-4 py-2">Assign</SubmitButton>
              </form>
            ) : (
              <p className="text-xs text-subtle">
                To add someone, create a user with the <span className="text-fg">Expert</span> role under People.
              </p>
            ))}
        </section>
      </div>

      {/* Sections */}
      <section id="sections" aria-labelledby="sections-h" className="card flex scroll-mt-24 flex-col gap-4 p-6">
        <div>
          <h2 id="sections-h" className="font-semibold text-fg">Sections</h2>
          <p className="mt-1 text-sm text-muted">
            The inner topics of {subject.name}, e.g. Past tense, Phrasal verbs. Put each activity in one, and
            each expert lays the ones they teach out as a roadmap on their page. Finer than skills, which are the
            few broad axes of the skill chart.
          </p>
        </div>
        {subject.sections.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm text-muted">
            No sections yet. Add the first one below.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {subject.sections.map((x) => {
              const n = x._count.topics + x._count.qmTopics + x._count.spellSets;
              return (
                <li key={x.id} className="flex items-start gap-2">
                  <form action={updateSectionAction.bind(null, x.id)} className="grid flex-1 gap-2 sm:grid-cols-[14rem_1fr_auto]">
                    <label className="sr-only" htmlFor={`section-${x.id}`}>Section name</label>
                    <input id={`section-${x.id}`} name="name" required defaultValue={x.name} maxLength={SECTION_NAME_LEN} className="field py-2" />
                    <label className="sr-only" htmlFor={`section-desc-${x.id}`}>Description</label>
                    <input id={`section-desc-${x.id}`} name="description" defaultValue={x.description ?? ""} maxLength={SECTION_DESC_LEN} placeholder="Short description (optional)" className="field py-2" />
                    <SubmitButton className="btn btn-ghost px-3 py-2 text-xs">Save</SubmitButton>
                  </form>
                  <span className="mt-2.5 w-20 shrink-0 text-right text-xs text-subtle">
                    {n} {n === 1 ? "activity" : "activities"}
                  </span>
                  <DeleteButton action={deleteSectionAction.bind(null, x.id)} label={`the section “${x.name}” (its activities stay, without a section)`} />
                </li>
              );
            })}
          </ul>
        )}
        <form action={createSectionAction.bind(null, id)} className="grid gap-2 sm:grid-cols-[14rem_1fr_auto]">
          <label className="sr-only" htmlFor="new-section">New section</label>
          <input id="new-section" name="name" required maxLength={SECTION_NAME_LEN} placeholder="New section" className="field py-2" />
          <label className="sr-only" htmlFor="new-section-desc">Description</label>
          <input id="new-section-desc" name="description" maxLength={SECTION_DESC_LEN} placeholder="Short description (optional)" className="field py-2" />
          <SubmitButton className="btn btn-primary px-4 py-2">Add</SubmitButton>
        </form>
      </section>

      {mine && myUsername && (
        <section id="expert-page" aria-labelledby="expert-page-h" className="card flex scroll-mt-24 flex-col gap-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="expert-page-h" className="font-semibold text-fg">Your expert page</h2>
              <p className="mt-1 text-sm text-muted">
                Learners open it from {subject.name} under “Taught by”. It also lists the activities you made here
                and the learning projects you pinned to {subject.name} on your profile.
              </p>
            </div>
            <a href={`/subjects/${id}/experts/${myUsername}`} className="btn btn-ghost px-3 py-1.5 text-xs">View page</a>
          </div>
          <form action={updateMyExpertPageAction.bind(null, id)} className="grid gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg">Headline</span>
              <input name="headline" maxLength={HEADLINE_LEN} defaultValue={mine.headline ?? ""} placeholder="e.g. Guitar teacher, 10 years on stage" className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg">About you</span>
              <textarea name="about" rows={4} maxLength={ABOUT_LEN} defaultValue={mine.about ?? ""} placeholder="Who you are and how you teach. Empty = your profile bio." className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg">Qualifications</span>
              <textarea
                name="qualifications"
                rows={4}
                defaultValue={mine.qualifications.join("\n")}
                placeholder={"One per line, e.g.\nBA in Mathematics, UACJ\nCambridge CELTA"}
                className="field"
              />
              <span className="text-xs text-subtle">Up to {QUALIFICATIONS_MAX}, one per line, {QUALIFICATION_LEN} characters each.</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-fg">
              <input type="checkbox" name="acceptingLearners" defaultChecked={mine.acceptingLearners} className="h-4 w-4 accent-[var(--color-accent)]" />
              Accepting learners: people can ask to learn {subject.name} with you
            </label>
            <SubmitButton className="btn btn-primary justify-self-start">Save expert page</SubmitButton>
          </form>
        </section>
      )}

      {mine && myUsername && (
        <section id="roadmap" aria-labelledby="roadmap-h" className="card flex scroll-mt-24 flex-col gap-4 p-6">
          <div>
            <h2 id="roadmap-h" className="font-semibold text-fg">Your roadmap</h2>
            <p className="mt-1 text-sm text-muted">
              The sections you teach, in the order you&apos;d take a learner through them. It&apos;s shown on your
              expert page, with your activities in each section under its step. Give steps in a row the same
              stage (e.g. Foundations) to group them under one heading.
            </p>
          </div>
          {roadmap.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm text-muted">
              {subject.sections.length === 0
                ? "Add sections above first, then build your roadmap from them."
                : "No steps yet. Add your first section below."}
            </p>
          ) : (
            <ol className="flex flex-col gap-2">
              {roadmap.map((r, i) => (
                <li key={r.sectionId} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line-strong text-xs font-semibold text-fg tabular-nums">
                    {i + 1}
                  </span>
                  <span className="w-40 shrink-0 truncate text-sm font-medium text-fg">{r.section.name}</span>
                  <form action={updateRoadmapStepAction.bind(null, id, r.sectionId)} className="flex min-w-72 flex-1 gap-2">
                    <label className="sr-only" htmlFor={`stage-${r.sectionId}`}>Stage for {r.section.name}</label>
                    <input
                      id={`stage-${r.sectionId}`}
                      name="stage"
                      defaultValue={r.stage ?? ""}
                      maxLength={STAGE_LEN}
                      placeholder="Stage"
                      list="roadmap-stages"
                      className="field w-32 shrink-0 py-1.5 text-sm"
                    />
                    <label className="sr-only" htmlFor={`note-${r.sectionId}`}>Note for {r.section.name}</label>
                    <input
                      id={`note-${r.sectionId}`}
                      name="note"
                      defaultValue={r.note ?? ""}
                      maxLength={STEP_NOTE_LEN}
                      placeholder="Your note for learners (optional)"
                      className="field py-1.5 text-sm"
                    />
                    <SubmitButton className="btn btn-ghost px-3 py-1.5 text-xs">Save</SubmitButton>
                  </form>
                  <div className="flex gap-1">
                    <form action={moveRoadmapStepAction.bind(null, id, r.sectionId, -1)}>
                      <button type="submit" className="btn btn-ghost px-2.5 py-1.5 text-xs disabled:opacity-40" disabled={i === 0} aria-label={`Move ${r.section.name} up`}>↑</button>
                    </form>
                    <form action={moveRoadmapStepAction.bind(null, id, r.sectionId, 1)}>
                      <button type="submit" className="btn btn-ghost px-2.5 py-1.5 text-xs disabled:opacity-40" disabled={i === roadmap.length - 1} aria-label={`Move ${r.section.name} down`}>↓</button>
                    </form>
                    <form action={removeRoadmapStepAction.bind(null, id, r.sectionId)}>
                      <SubmitButton className="btn btn-ghost px-2.5 py-1.5 text-xs">Remove</SubmitButton>
                    </form>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <datalist id="roadmap-stages">
            {[...new Set(roadmap.map((r) => r.stage).filter(Boolean))].map((st) => (
              <option key={st} value={st!} />
            ))}
          </datalist>
          {addable.length > 0 && roadmap.length < ROADMAP_MAX && (
            <form action={addRoadmapStepAction.bind(null, id)} className="flex gap-2">
              <label className="sr-only" htmlFor="add-step">Section to add</label>
              <select id="add-step" name="sectionId" required className="field py-2" defaultValue="">
                <option value="" disabled>Add a section…</option>
                {addable.map((x) => (
                  <option key={x.id} value={x.id}>{x.name}</option>
                ))}
              </select>
              <SubmitButton className="btn btn-primary shrink-0 whitespace-nowrap px-4 py-2">Add step</SubmitButton>
            </form>
          )}
        </section>
      )}

      {isAdmin && unattributed > 0 && subject.experts.length > 0 && (
        <section aria-labelledby="credit-h" className="card flex flex-col gap-4 p-6">
          <div>
            <h2 id="credit-h" className="font-semibold text-fg">Activities without an author</h2>
            <p className="mt-1 text-sm text-muted">
              {unattributed} {unattributed === 1 ? "activity was" : "activities were"} made before authors were recorded.
              Credit them to an expert so they show on that expert&apos;s page.
            </p>
          </div>
          <form action={creditUnattributedAction.bind(null, id)} className="flex gap-2">
            <label className="sr-only" htmlFor="credit-to">Credit to</label>
            <select id="credit-to" name="userId" className="field py-2" defaultValue="">
              <option value="" disabled>Credit them to…</option>
              {subject.experts.map((e) => (
                <option key={e.userId} value={e.userId}>{e.user.name} (@{e.user.username})</option>
              ))}
            </select>
            <SubmitButton className="btn btn-primary px-4 py-2">Credit all</SubmitButton>
          </form>
        </section>
      )}

      <section id="activity-types" aria-labelledby="types-h" className="card flex flex-col gap-4 p-6">
        <div>
          <h2 id="types-h" className="font-semibold text-fg">Activity kinds</h2>
          <p className="mt-1 text-sm text-muted">
            Which kinds of activity fit {subject.name}. Learners only see these, and Studio only lets you
            create these here. Turning one off hides its existing activities without deleting them.
          </p>
        </div>
        <form action={setActivityTypesAction.bind(null, id)} className="flex flex-wrap items-center justify-between gap-3">
          <ActivityTypeChecks defaults={subject.activityTypes} />
          <SubmitButton className="btn btn-primary px-4 py-2">Save kinds</SubmitButton>
        </form>
      </section>

      {isAdmin && (
        <section aria-labelledby="details-h" className="card flex flex-col gap-4 p-6">
          <h2 id="details-h" className="font-semibold text-fg">Details</h2>
          <form action={updateSubjectAction.bind(null, id)} className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg">Name</span>
              <input name="name" required maxLength={60} defaultValue={subject.name} className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-fg">Order</span>
              <input name="order" type="number" defaultValue={subject.order} className="field" />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-fg">Description</span>
              <textarea name="description" rows={2} maxLength={300} defaultValue={subject.description ?? ""} className="field" />
            </label>
            <SubmitButton className="btn btn-primary justify-self-start sm:col-span-2">Save details</SubmitButton>
          </form>
        </section>
      )}
    </div>
  );
}
