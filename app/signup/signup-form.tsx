"use client";

import { useActionState, useState } from "react";

import { signupAction, type SignupState } from "@/app/login/actions";
import Link from "next/link";

import { MIN_AGE } from "@/components/legal/legal-page";
import g from "@/components/ui/gate.module.css";
import { Spinner } from "@/components/ui/spinner";

export function SignupForm() {
  const [state, action, pending] = useActionState<SignupState, FormData>(signupAction, {});
  const [show, setShow] = useState(false);

  return (
    <form action={action} className={g.form}>
      {state.error && (
        <p role="alert" className={g.error}>
          {state.error}
        </p>
      )}
      <label className={g.label}>
        <span>Username</span>
        <span className={g.at}>
          <span aria-hidden="true">@</span>
          <input
            name="username"
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            defaultValue={state.username}
            pattern="[A-Za-z0-9_.@]{3,21}"
            className="field"
            placeholder="your.name"
          />
        </span>
        <span className={g.help}>3–20 characters: letters, numbers, _ or .</span>
      </label>
      <div className={g.label}>
        <span>
          <label htmlFor="password">Password</label>
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className={g.show}
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? "Hide" : "Show"}
          </button>
        </span>
        <input
          id="password"
          name="password"
          type={show ? "text" : "password"}
          required
          minLength={8}
          autoComplete="new-password"
          className="field"
          aria-describedby="password-help"
        />
        <span id="password-help" className={g.help}>
          At least 8 characters.
        </span>
      </div>
      <button type="submit" disabled={pending} className={`btn btn-primary ${g.send}`}>
        {pending ? <><Spinner />Creating your account…</> : "Create account"}
      </button>
      <p className={g.terms}>
        By joining you confirm you&apos;re {MIN_AGE} or older (under 18: with a parent or guardian&apos;s okay) and agree to the{" "}
        <Link href="/rules">Community rules</Link> and{" "}
        <Link href="/privacy">Privacy</Link> notice.
      </p>
    </form>
  );
}
