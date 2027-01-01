import { SubjectsGrid } from "@/components/subjects/subjects-grid";
import p from "@/components/ui/page.module.css";
import { getVisibleSubjects } from "@/server/data/subjects";

export const metadata = { title: "Subjects" };

export default async function SubjectsPage() {
  const subjects = await getVisibleSubjects();
  return (
    <main className={p.page}>
      <h1 className={p.big}>Subjects</h1>
      <p className={p.lead}>Each subject is taught by an expert. Pick one and start.</p>
      <div className="mt-10">
        <SubjectsGrid subjects={subjects} headingLevel="h2" />
      </div>
    </main>
  );
}
