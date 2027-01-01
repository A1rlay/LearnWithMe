import type { Today } from "@/lib/today";

import { HomeSkills } from "./home-skills";
import { HomeTop } from "./home-top";
import { HomeTrail } from "./home-trail";

export function LearnerHome({ today, name }: { today: Today; name: string }) {
  return (
    <main>
      <HomeTop today={today} name={name} />
      {today.path !== null && today.path.steps.length > 0 && <HomeTrail today={today} />}
      {today.skills.length > 0 && <HomeSkills today={today} />}
    </main>
  );
}
