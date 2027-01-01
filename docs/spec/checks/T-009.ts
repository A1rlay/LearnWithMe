import assert from "node:assert/strict";
import { weekDates } from "../../../lib/today";
import { prisma } from "../../../server/db";
import { getBlockedIds, getTodayBuddy, getWeeks } from "../../../server/data/today-buddy";

const USERNAMES = ["chk_t009a", "chk_t009b"];

async function cleanup() {
  await prisma.user.deleteMany({ where: { username: { in: USERNAMES } } });
}

async function main() {
  await cleanup();
  try {
    const a = await prisma.user.create({ data: { username: "chk_t009a", name: "Check A", passwordHash: "x" } });
    const b = await prisma.user.create({
      data: { username: "chk_t009b", name: "Check B", passwordHash: "x", weeklyGoal: 5 },
    });

    const [userAId, userBId] = [a.id, b.id].sort();
    const conn = await prisma.buddyConnection.create({
      data: { userAId, userBId, requesterId: a.id, status: "ACCEPTED", acceptedAt: new Date() },
    });
    const msg = await prisma.message.create({ data: { connectionId: conn.id, senderId: b.id, body: "hello from b" } });

    const buddy = await getTodayBuddy(a.id, new Set());
    const pick = buddy.choose(null);
    assert.notEqual(pick, null);
    assert.equal(pick?.person.id, b.id);
    assert.equal(pick?.connectionId, conn.id);
    assert.equal(pick?.goal, 5);
    assert.equal(pick?.lastMessage?.unread, true);
    assert.equal(buddy.otherBuddies, 0);
    assert.deepEqual([...buddy.connectedIds], [b.id]);
    const afterRead = await prisma.message.findUniqueOrThrow({ where: { id: msg.id } });
    assert.equal(afterRead.readAt, null);

    await prisma.buddyConnection.update({ where: { id: conn.id }, data: { status: "DECLINED" } });
    assert.equal((await getTodayBuddy(a.id, new Set())).choose(null), null);
    await prisma.buddyConnection.update({ where: { id: conn.id }, data: { status: "ACCEPTED" } });

    assert.equal((await getTodayBuddy(a.id, new Set([b.id]))).choose(null), null);

    assert.equal((await getBlockedIds(a.id)).size, 0);
    await prisma.block.create({ data: { blockerId: b.id, blockedId: a.id } });
    assert.deepEqual([...(await getBlockedIds(a.id))], [b.id]);
    assert.deepEqual([...(await getBlockedIds(b.id))], [a.id]);

    const weeks = await getWeeks([{ id: a.id, goal: 3 }], "UTC", "2027-01-01");
    const week = weeks.get(a.id);
    assert.equal(week?.days.length, 7);
    assert.deepEqual(
      week?.days.map((d) => d.date),
      weekDates("2027-01-01"),
    );
    assert.equal(week?.days[0]?.date, "2026-12-28");
    week?.days.forEach((d, i) => {
      assert.equal(new Date(`${d.date}T00:00:00Z`).getUTCDay(), (i + 1) % 7);
    });
  } finally {
    await cleanup();
    await prisma.$disconnect();
  }

  console.log("T-009 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
