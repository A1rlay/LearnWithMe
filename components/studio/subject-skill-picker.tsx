"use client";

import { useState } from "react";

type Named = { id: string; name: string };
type SubjectOption = Named & { skills: Named[]; sections: Named[] };

/**
 * Posts `subjectId`, repeated `skillIds` and `sectionId` ("" = none). Changing subject clears the
 * skill and section selection, because both belong to one subject.
 */
export function SubjectSkillPicker({
  subjects,
  defaultSubjectId,
  defaultSkillIds = [],
  defaultSectionId,
}: {
  subjects: SubjectOption[];
  defaultSubjectId?: string;
  defaultSkillIds?: string[];
  defaultSectionId?: string | null;
}) {
  const [subjectId, setSubjectId] = useState(defaultSubjectId ?? subjects[0]?.id ?? "");
  const [selected, setSelected] = useState<Set<string>>(new Set(defaultSkillIds));
  const [sectionId, setSectionId] = useState(defaultSectionId ?? "");
  const subject = subjects.find((s) => s.id === subjectId);

  if (subjects.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-warning/40 p-4 text-sm text-warning">
        None of your subjects offers this kind of activity. Turn it on under Subjects, or ask the owner to make you an expert.
      </p>
    );
  }

  return (
    <fieldset className="flex flex-col gap-4 rounded-2xl border border-line p-4">
      <legend className="px-1 text-sm font-medium text-fg">Subject, section &amp; skills</legend>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-muted">Subject</span>
        <select
          name="subjectId"
          required
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            setSelected(new Set());
            setSectionId("");
          }}
          className="field"
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-muted">Section</span>
        <select name="sectionId" value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="field">
          <option value="">No section</option>
          {subject?.sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <span className="text-xs text-subtle">
          {subject && subject.sections.length === 0
            ? "This subject has no sections yet. Add them on the subject page to place activities on expert roadmaps."
            : "The part of the subject this activity belongs to. It appears under that step on your roadmap."}
        </span>
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-xs text-muted">Skills this activity trains</span>
        {subject && subject.skills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {subject.skills.map((k) => {
              const on = selected.has(k.id);
              return (
                <label
                  key={k.id}
                  className="toggle-chip"
                >
                  <input
                    type="checkbox"
                    name="skillIds"
                    value={k.id}
                    checked={on}
                    onChange={() =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (next.has(k.id)) next.delete(k.id);
                        else next.add(k.id);
                        return next;
                      })
                    }
                    className="sr-only"
                  />
                  {k.name}
                </label>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-subtle">
            This subject has no skills yet. Add them on the subject page so learners&apos; progress can be charted.
          </p>
        )}
      </div>
    </fieldset>
  );
}
