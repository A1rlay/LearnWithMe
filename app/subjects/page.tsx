import { SubjectsGrid } from "@/components/subjects/subjects-grid";
import { getVisibleSubjects } from "@/server/data/subjects";

export const metadata = { title: "Subjects" };

export default async function SubjectsPage() {
  const subjects = await getVisibleSubjects();
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pb-24 pt-12 wide:pt-16">
      <h1 className="font-display text-4xl leading-[1.05] text-fg wide:text-5xl">Subjects</h1>
      <p className="max-w-xl text-lg text-muted">Each subject is taught by an expert. Pick one and start.</p>
      <SubjectsGrid subjects={subjects} headingLevel="h2" />
    </main>
  );
}
