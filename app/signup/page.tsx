import Link from "next/link";
import { redirect } from "next/navigation";

import { QuizWay } from "@/components/scene/quiz-way";
import g from "@/components/ui/gate.module.css";
import p from "@/components/ui/page.module.css";
import { getSession } from "@/lib/session";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Join" };

export default async function SignupPage() {
  if (await getSession()) redirect("/me");
  return (
    <main>
      <QuizWay className={p.way} total={3} at={0} lit={[]}>
        <span data-hero="" hidden />
      </QuizWay>
      <div className={g.gate}>
        <div className={g.say}>
          <h1>Learn with us</h1>
          <p>Just a username and a password. That&apos;s it.</p>
        </div>
        <div className={g.right}>
          <SignupForm />
        </div>
        <div className={g.foot}>
          <p className={g.other}>
            Already have an account? <Link href="/login" className={p.link}>Sign in</Link>
          </p>
          <p className={g.tip}>Tip: add an email later on your Me page so you can recover your account.</p>
        </div>
      </div>
    </main>
  );
}
