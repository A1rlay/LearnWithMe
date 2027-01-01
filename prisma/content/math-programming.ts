/**
 * Adds the Math and Programming subjects with skills and a graded beginner quiz each, and assigns
 * an expert (default: shrimpo). Idempotent: safe to run again; it only creates what is missing.
 *   DATABASE_URL=… DATABASE_URL_UNPOOLED=… EXPERT_USERNAME=shrimpo npx tsx prisma/content/math-programming.ts
 */
import { PrismaClient, type QMQuestionType } from "@prisma/client";

const prisma = new PrismaClient();

type Q = { type: QMQuestionType; prompt: string; hint?: string; data: object };
type SubjectSpec = {
  name: string;
  description: string;
  order: number;
  skills: string[];
  quiz: { title: string; description: string; instructions: string; skills: string[]; questions: Q[] };
};

const mc = (prompt: string, options: string[], correctIndex: number, hint?: string): Q => ({
  type: "MULTIPLE_OPTION",
  prompt,
  hint,
  data: { options, correctIndex },
});

const SUBJECTS: SubjectSpec[] = [
  {
    name: "Math",
    description: "Numbers, algebra and shapes, from the basics up. Practise a little every day and watch it click.",
    order: 1,
    skills: ["Arithmetic", "Fractions & percentages", "Algebra", "Geometry", "Problem solving"],
    quiz: {
      title: "Warm-up: numbers and patterns",
      description: "A quick check of the basics: times tables, fractions, percentages and a first equation.",
      instructions: "No calculator needed. Take your time, and use the hint if you get stuck.",
      skills: ["Arithmetic", "Fractions & percentages", "Algebra"],
      questions: [
        mc("7 × 8 = ?", ["54", "56", "58", "64"], 1, "7 × 8 is the same as 7 × 4, doubled."),
        mc("What is 3/4 as a percentage?", ["34%", "43%", "75%", "80%"], 2, "Out of 100 instead of out of 4: multiply top and bottom by 25."),
        mc("Solve for x: 2x + 5 = 17", ["x = 6", "x = 11", "x = 8.5", "x = 12"], 0, "Take 5 from both sides first, then halve."),
        mc("What is 15% of 80?", ["8", "12", "15", "20"], 1, "10% of 80 is 8. What is 5%?"),
        mc("What comes next? 3, 6, 12, 24, …", ["30", "36", "42", "48"], 3, "Each number is double the one before."),
        {
          type: "MATCHER",
          prompt: "Match each decimal to its fraction.",
          data: { pairs: [
            { left: "0.5", right: "1/2" },
            { left: "0.25", right: "1/4" },
            { left: "0.2", right: "1/5" },
            { left: "0.75", right: "3/4" },
          ] },
        },
        {
          type: "CLASSIFIER",
          prompt: "Sort the numbers: prime or not prime?",
          hint: "A prime has exactly two factors: 1 and itself.",
          data: { categories: ["Prime", "Not prime"], items: [
            { text: "2", categoryIndex: 0 },
            { text: "9", categoryIndex: 1 },
            { text: "13", categoryIndex: 0 },
            { text: "21", categoryIndex: 1 },
            { text: "29", categoryIndex: 0 },
            { text: "1", categoryIndex: 1 },
          ] },
        },
        mc("(−3) × (−4) = ?", ["−12", "−7", "7", "12"], 3, "Negative times negative is positive."),
      ],
    },
  },
  {
    name: "Programming",
    description: "Learn to code: think like a programmer, read and write real code, and fix your own bugs.",
    order: 2,
    skills: ["Programming basics", "Logic & conditions", "Loops", "Debugging", "Web basics"],
    quiz: {
      title: "Warm-up: how code thinks",
      description: "Variables, conditions and loops: the three ideas almost every program is built from.",
      instructions: "The examples are in Python, but the ideas work in any language. Read each line slowly, like the computer would.",
      skills: ["Programming basics", "Logic & conditions", "Loops"],
      questions: [
        mc("What is a variable for?", [
          "Storing a value under a name so you can use it later",
          "Making the program run faster",
          "Printing text on the screen",
          "Connecting to the internet",
        ], 0),
        mc("After these two lines, what is x?\n\n```\nx = 5\nx = x + 2\n```", ["5", "2", "7", "52"], 2, "The right side is worked out first, using the old x."),
        mc("What does this print when age is 13?\n\n```\nif age >= 13:\n    print(\"ok\")\n```", ["ok", "Nothing", "An error", "13"], 0, ">= means “greater than or equal to”."),
        mc("What does this print?\n\n```\nfor i in range(3):\n    print(i)\n```", ["1 2 3", "0 1 2", "0 1 2 3", "3"], 1, "range(3) starts at 0 and stops before 3."),
        mc("What is the value of: True and False", ["True", "False", "An error", "None"], 1, "“and” is only True when both sides are True."),
        {
          type: "MATCHER",
          prompt: "Match each value to its type.",
          data: { pairs: [
            { left: "\"Hello\"", right: "Text (string)" },
            { left: "42", right: "Whole number (integer)" },
            { left: "3.14", right: "Decimal number (float)" },
            { left: "True", right: "Yes/no value (boolean)" },
          ] },
        },
        {
          type: "CLASSIFIER",
          prompt: "Sort the Python keywords: do they repeat code, or choose between paths?",
          data: { categories: ["Repeats (loop)", "Chooses (condition)"], items: [
            { text: "for", categoryIndex: 0 },
            { text: "if", categoryIndex: 1 },
            { text: "while", categoryIndex: 0 },
            { text: "elif", categoryIndex: 1 },
            { text: "else", categoryIndex: 1 },
          ] },
        },
        mc("This should print 1 to 5, but it prints 1 to 4. What's the fix?\n\n```\nfor i in range(1, 5):\n    print(i)\n```", [
          "range(1, 6)",
          "range(0, 5)",
          "range(1, 4)",
          "range(5)",
        ], 0, "The second number in range is where it stops, and it is never included."),
      ],
    },
  },
];

async function main() {
  const username = process.env.EXPERT_USERNAME ?? "shrimpo";
  const expert = await prisma.user.findUnique({ where: { username }, select: { id: true, role: true } });
  if (!expert) throw new Error(`No user @${username}`);
  if (expert.role !== "ADMIN" && expert.role !== "TEACHER") throw new Error(`@${username} is ${expert.role}; experts must be TEACHER or ADMIN`);

  await prisma.$transaction(async (tx) => {
    for (const s of SUBJECTS) {
      const subject =
        (await tx.subject.findUnique({ where: { name: s.name } })) ??
        (await tx.subject.create({ data: { name: s.name, description: s.description, order: s.order, activityTypes: ["VIDEO", "QUIZ"] } }));

      const skillIds = new Map<string, string>();
      for (const [i, name] of s.skills.entries()) {
        const k = await tx.skill.upsert({
          where: { subjectId_name: { subjectId: subject.id, name } },
          update: {},
          create: { subjectId: subject.id, name, order: i },
        });
        skillIds.set(name, k.id);
      }

      await tx.subjectExpert.upsert({
        where: { subjectId_userId: { subjectId: subject.id, userId: expert.id } },
        update: {},
        create: { subjectId: subject.id, userId: expert.id },
      });

      const existing = await tx.qMTopic.findFirst({ where: { subjectId: subject.id, title: s.quiz.title } });
      if (existing) {
        console.log(`${s.name}: quiz already there, skipped`);
      } else {
        const topic = await tx.qMTopic.create({
          data: {
            subjectId: subject.id,
            createdById: expert.id,
            title: s.quiz.title,
            description: s.quiz.description,
            instructions: s.quiz.instructions,
            level: "Beginner",
            questions: { create: s.quiz.questions.map((q, i) => ({ order: i, type: q.type, prompt: q.prompt, hint: q.hint ?? null, data: q.data })) },
          },
        });
        await tx.qMTopicSkill.createMany({
          data: s.quiz.skills.map((n) => ({ topicId: topic.id, skillId: skillIds.get(n)!, subjectId: subject.id })),
        });
        console.log(`${s.name}: created with ${s.skills.length} skills and a ${s.quiz.questions.length}-question quiz`);
      }
    }
  });
  console.log(`Expert: @${username}`);
}

main().finally(() => prisma.$disconnect());
