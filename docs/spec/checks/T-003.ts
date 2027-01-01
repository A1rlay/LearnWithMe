import { allowAnswer } from "@/server/data/answer-limits";
import { prisma } from "@/server/db";

const ID = "chk_t003";
const KEY = `answer:quiz:${ID}`;

function expect(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`T-003 failed: ${msg}`);
}

async function cleanup() {
  await prisma.rateEvent.deleteMany({ where: { key: KEY } });
}

async function main() {
  await cleanup();
  try {
    for (let i = 1; i <= 10; i++) {
      expect((await allowAnswer("quiz", ID)) === true, `quiz call ${i} of 10 should be allowed`);
    }
    expect((await allowAnswer("quiz", ID)) === false, "11th quiz call should be refused");
    expect((await allowAnswer("quiz", null)) === true, "a guest (null user) should not be limited");
  } finally {
    await cleanup();
  }
}

main()
  .then(() => {
    console.log("T-003 ok");
  })
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
