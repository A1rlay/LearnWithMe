import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const USERNAMES = ["sofia", "leo", "mika", "expert", "admin"];
const QUERY_CEILING = 40;

async function main() {
  const counter = new PrismaClient({ log: [{ emit: "event", level: "query" }] });
  let queries = 0;
  counter.$on("query", () => {
    queries += 1;
  });
  Object.assign(globalThis, { prisma: counter });

  try {
    const { getToday } = await import("../../../server/data/today");

    for (const username of USERNAMES) {
      const user = await counter.user.findUnique({ where: { username }, select: { id: true } });
      if (user === null) throw new Error(`user ${username} not found`);

      queries = 0;
      const result = await getToday(user.id);
      const used = queries;
      console.log(username, JSON.stringify(result));

      assert.equal(result.myWeek.days.length, 7, `${username}: week length`);
      if (result.buddy !== null) {
        const buddyUser = await counter.user.findUnique({
          where: { id: result.buddy.person.id },
          select: { profileVisibility: true },
        });
        if (buddyUser?.profileVisibility === "ONLY_ME") {
          assert.equal(result.buddy.week, null, `${username}: ONLY_ME buddy has a week`);
        }
        if (result.buddy.week !== null) assert.equal(result.buddy.week.days.length, 7, `${username}: buddy week length`);
      }
      if (result.status !== "new" && result.status !== "ready") {
        assert.equal(result.next, null, `${username}: next set for ${result.status}`);
      }
      assert.ok(used <= QUERY_CEILING, `${username}: ${used} queries`);
    }

    await assert.rejects(getToday("no-such-user-id"));
  } finally {
    await counter.$disconnect();
  }

  console.log("T-010 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
