import { redirect } from "next/navigation";

import { requireSession } from "@/lib/auth";
import { getPickableSubjectsWithCounts, needsOnboarding } from "@/server/data/me";
import { WelcomeFlow } from "./welcome-flow";

export const metadata = { title: "Welcome" };

export default async function WelcomePage() {
  const { userId, name } = await requireSession();
  if (!(await needsOnboarding(userId))) redirect("/");
  const subjects = await getPickableSubjectsWithCounts();
  return (
    <main>
      <WelcomeFlow name={name} subjects={subjects} />
    </main>
  );
}
