import { ANSWER_LIMITS, allowAnswer } from "@/server/data/answer-limits";
import { prisma } from "@/server/db";

const ID = "chk_t004";

function expect(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`T-004 failed: ${msg}`);
}

async function cleanup(kind: keyof typeof ANSWER_LIMITS) {
  await prisma.rateEvent.deleteMany({ where: { key: `answer:${kind}:${ID}` } });
}

async function main() {
  const kinds: (keyof typeof ANSWER_LIMITS)[] = ["spell", "video"];
  for (const kind of kinds) {
    await cleanup(kind);
    try {
      const limit = ANSWER_LIMITS[kind].limit;
      for (let i = 1; i <= limit; i++) {
        expect((await allowAnswer(kind, ID)) === true, `${kind} call ${i} of ${limit} should be allowed`);
      }
      expect((await allowAnswer(kind, ID)) === false, `call ${limit + 1} of ${kind} should be refused`);
    } finally {
      await cleanup(kind);
    }
  }
}

main()
  .then(() => {
    console.log("T-004 ok");
  })
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
