/** Prints a session cookie value for a user of the local test database, for curl checks.
 *  AUTH_SECRET=dev DATABASE_URL=... npx tsx docs/spec/checks/cookie.ts sofia */
import { createHmac } from "node:crypto";

import { PrismaClient } from "@prisma/client";

async function main() {
  if (!process.env.DATABASE_URL?.includes("localhost:5544")) throw new Error("local test database only");
  const prisma = new PrismaClient();
  const u = await prisma.user.findFirst({ where: { username: process.argv[2] }, select: { id: true, username: true, role: true, name: true } });
  await prisma.$disconnect();
  if (u === null) throw new Error("no such user");
  const payload = JSON.stringify({ userId: u.id, username: u.username, role: u.role, name: u.name, exp: Date.now() + 3600_000 });
  const sig = createHmac("sha256", process.env.AUTH_SECRET ?? "").update(payload).digest("hex");
  console.log(encodeURIComponent(`${btoa(payload)}.${sig}`));
}
void main();
