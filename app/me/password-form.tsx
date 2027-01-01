"use client";

import { useActionState } from "react";

import { changePasswordAction, type FormState } from "./actions";
import e from "./settings.module.css";

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className={e.form}>
      <div className={e.pair}>
        <label className={e.label}>
          <span>Current password</span>
          <input name="current" type="password" required autoComplete="current-password" className="field" />
        </label>
        <label className={e.label}>
          <span>New password</span>
          <input name="next" type="password" required minLength={8} autoComplete="new-password" className="field" />
        </label>
      </div>
      <div className={e.save}>
        <button type="submit" disabled={pending} className="btn btn-ghost">Change password</button>
        <span role="status" data-bad={state.error ? "" : undefined}>{state.error ?? state.ok}</span>
      </div>
    </form>
  );
}
