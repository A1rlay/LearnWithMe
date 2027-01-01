import Link from "next/link";

import { QuizWay } from "@/components/scene/quiz-way";
import g from "@/components/ui/gate.module.css";
import p from "@/components/ui/page.module.css";
import { SubmitButton } from "@/components/ui/submit-button";
import { loginAction } from "./actions";

export const metadata = { title: "Sign in" };

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

  return (
    <main>
      <QuizWay className={p.way} total={5} at={2} lit={[0, 1]}>
        <span data-hero="" hidden />
      </QuizWay>
      <div className={g.gate}>
        <div className={g.say}>
          <h1>Welcome back</h1>
          <p>Your path is where you left it.</p>
        </div>

        <form action={loginAction} className={g.form}>
          {error && (
            <p role="alert" className={g.error}>
              {error === "locked"
                ? "Too many attempts. Wait 15 minutes and try again."
                : "That username and password don't match. Check both and try again."}
            </p>
          )}
          <label className={g.label}>
            <span>Username or email</span>
            <input name="login" required autoComplete="username" autoCapitalize="none" spellCheck={false} className="field" />
          </label>
          <label className={g.label}>
            <span>Password</span>
            <input name="password" type="password" required autoComplete="current-password" className="field" />
          </label>
          <SubmitButton className={`btn btn-primary ${g.send}`}>Sign in</SubmitButton>
        </form>

        <div className={g.foot}>
          <p className={g.other}>
            New here? <Link href="/signup" className={p.link}>Create an account</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
