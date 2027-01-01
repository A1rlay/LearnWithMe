"use client";

import { useActionState } from "react";

import { TagInput } from "@/components/ui/tag-input";
import { TimezoneInput } from "@/components/ui/timezone-input";

import { saveProfileAction, type FormState } from "./actions";
import { Spinner } from "@/components/ui/spinner";
import e from "./settings.module.css";

type Props = {
  me: {
    name: string;
    bio: string | null;
    interests: string[];
    discordHandle: string | null;
    email: string | null;
    lookingForBuddies: boolean;
    weeklyGoal: number;
    profileVisibility: "MEMBERS" | "BUDDIES" | "ONLY_ME";
    learning: string[];
  };
  subjects: { id: string; name: string }[];
};

export function ProfileForm({ me, subjects }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfileAction, {});

  return (
    <form action={action} className={e.form}>
      <TimezoneInput />
      <label className={e.seen}>
        <input type="checkbox" name="lookingForBuddies" defaultChecked={me.lookingForBuddies} />
        <b>Show me to study buddies</b>
        <span className={e.help}>
          Others who opted in can see your display name, @username, bio, interests and subjects,
          but never your email. Your Discord is shared only with buddies you accept.
        </span>
      </label>

      <div className={e.pair}>
        <label className={e.label}>
          <span>Display name</span>
          <input name="name" defaultValue={me.name} maxLength={60} className="field" />
        </label>
        <label className={e.label}>
          <span>Discord username</span>
          <input name="discordHandle" defaultValue={me.discordHandle ?? ""} maxLength={33} placeholder="optional" className="field" autoCapitalize="none" spellCheck={false} />
        </label>
      </div>

      <label className={e.label}>
        <span>About you</span>
        <textarea name="bio" defaultValue={me.bio ?? ""} rows={3} maxLength={300} placeholder="What are you learning, and why? When do you like to study?" className="field" />
      </label>

      <TagInput
        name="interests"
        label="Interests"
        defaultValue={me.interests}
        placeholder="Type one and press Enter, e.g. music"
        hint="Shared interests help match you with buddies."
      />

      <fieldset id="goal">
        <legend className={e.legend}>Weekly goal</legend>
        <div>
          {[1, 2, 3, 5, 7, 10].map((g) => (
            <label key={g} className="toggle-chip">
              <input type="radio" name="weeklyGoal" value={g} defaultChecked={me.weeklyGoal === g} className="sr-only" />
              {g} a week
            </label>
          ))}
        </div>
        <span className={e.help}>Activities you aim to finish each week. Your buddies see your progress.</span>
      </fieldset>

      <fieldset>
        <legend className={e.legend}>Subjects I&apos;m learning</legend>
        {subjects.length === 0 ? (
          <p className={e.help}>No subjects are open yet.</p>
        ) : (
          <div>
            {subjects.map((s) => (
              <label
                key={s.id}
                className="toggle-chip"
              >
                <input type="checkbox" name="subjectIds" value={s.id} defaultChecked={me.learning.includes(s.id)} className="sr-only" />
                {s.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend className={e.legend}>Who can see my profile page</legend>
        <div>
          {([
            ["MEMBERS", "Anyone signed in"],
            ["BUDDIES", "Only my buddies"],
            ["ONLY_ME", "Only me"],
          ] as const).map(([v, label]) => (
            <label key={v} className="toggle-chip">
              <input type="radio" name="profileVisibility" value={v} defaultChecked={me.profileVisibility === v} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
        <span className={e.help}>Your practice calendar, projects and skills. People who aren&apos;t signed in never see it.</span>
      </fieldset>

      <details className={e.more}>
        <summary>
          Recovery email <span>(optional)</span>
        </summary>
        <label className={e.label}>
          <span className={e.help}>Only used if you ever need to recover your account. Never shown to anyone.</span>
          <input name="email" type="email" defaultValue={me.email ?? ""} className="field" />
        </label>
      </details>

      <div className={e.save}>
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? <><Spinner />Saving…</> : "Save profile"}
        </button>
        <span role="status" data-bad={state.error ? "" : undefined}>
          {state.error ?? state.ok}
        </span>
      </div>
    </form>
  );
}
