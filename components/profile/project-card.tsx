"use client";

import { useState } from "react";

import { deleteProjectAction } from "@/app/u/actions";
import u from "@/app/u/[username]/profile.module.css";
import p from "@/components/ui/page.module.css";
import { ProjectForm } from "./project-form";

export type Project = {
  id: string;
  title: string;
  description: string | null;
  url: string | null;
  status: "PLANNED" | "ACTIVE" | "DONE";
  subject: { id: string; name: string } | null;
};

const STATUS = {
  PLANNED: "Planned",
  ACTIVE: "In progress",
  DONE: "Done",
} as const;

export function ProjectCard({ p: project, editable, subjects }: { p: Project; editable: boolean; subjects: { id: string; name: string }[] }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li className={`${p.row} py-5`}>
        <ProjectForm
          projectId={project.id}
          subjects={subjects}
          defaults={{ title: project.title, description: project.description, url: project.url, status: project.status, subjectId: project.subject?.id ?? null }}
          onDone={() => setEditing(false)}
        />
      </li>
    );
  }
  return (
    <li className={`${p.row} ${u.project}`}>
      <h3>
        {project.url ? (
          <a href={project.url} target="_blank" rel="noopener noreferrer nofollow ugc">{project.title}</a>
        ) : (
          <span>{project.title}</span>
        )}
      </h3>
      {project.description && <p>{project.description}</p>}
      <div className={u.meta}>
        <b data-done={project.status === "DONE" ? "" : undefined}>{STATUS[project.status]}</b>
        <span>{project.subject ? project.subject.name : "Personal"}</span>
        {editable && (
          <span>
            <button type="button" onClick={() => setEditing(true)} className={p.quiet}>Edit</button>
            <form action={deleteProjectAction.bind(null, project.id)}>
              <button type="submit" className={p.quiet}>Delete</button>
            </form>
          </span>
        )}
      </div>
    </li>
  );
}
