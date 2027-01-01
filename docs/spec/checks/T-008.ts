import assert from "node:assert/strict";
import { getDoneIds } from "../../../server/data/activity-done";
import { prisma } from "../../../server/db";
import { getLastPractice, getSubjectPaths } from "../../../server/data/today-path";

async function main() {
  const user = await prisma.user.findUnique({ where: { username: "sofia" }, select: { id: true } });
  if (user === null) throw new Error("user sofia not found");

  const subjects = await prisma.subject.findMany({ select: { id: true, activityTypes: true }, orderBy: { order: "asc" } });
  const none = new Set<string>();
  const subjectIds = subjects.map((s) => s.id);
  const done = await getDoneIds(user.id, subjectIds);
  const lastPractice = await getLastPractice(user.id);
  console.log("last practice", Object.fromEntries(lastPractice));

  const paths = await getSubjectPaths(user.id, subjects, none, none);
  let withPath = 0;
  for (const s of subjects) {
    const r = paths.get(s.id);
    if (r === undefined) throw new Error(`no result for subject ${s.id}`);
    console.log(JSON.stringify({ subject: s.id, result: r }, null, 2));

    if (r.next !== null) assert.equal(done.has(r.next.id), false, `next ${r.next.id} is already done`);
    if (r.path === null) {
      assert.deepEqual(r.stepIds, []);
      continue;
    }
    withPath++;
    assert.equal(r.path.steps.length, r.stepIds.length);
    if (r.next?.step) assert.equal(r.next.step.total, r.path.steps.length, "next.step.total counts the steps of the path");
    r.path.steps.forEach((st, i) => assert.equal(st.total, r.stepIds[i].length, `step ${st.number} total`));

    const blockedExpert = r.path.expert.id;
    const blocked = await getSubjectPaths(user.id, [s], none, new Set([blockedExpert]));
    const after = blocked.get(s.id);
    if (after === undefined) throw new Error(`no blocked result for subject ${s.id}`);
    assert.ok(after.path === null || after.path.expert.id !== blockedExpert, `blocking ${blockedExpert} did not change the path`);
  }
  console.log(`subjects with a path: ${withPath} of ${subjects.length}`);

  console.log("T-008 ok");
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
