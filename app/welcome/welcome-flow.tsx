"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";

import { QuizWay } from "@/components/scene/quiz-way";
import p from "@/components/ui/page.module.css";
import { Spinner } from "@/components/ui/spinner";
import { TagInput } from "@/components/ui/tag-input";
import { TimezoneInput } from "@/components/ui/timezone-input";
import { finishWelcomeAction, skipWelcomeAction } from "./actions";
import w from "./welcome.module.css";

type Subject = { id: string; name: string; description: string | null; activities: number; learners: number };

const STEPS = ["Subjects", "You", "Buddies"] as const;
const GOALS = [2, 3, 5, 7];

export function WelcomeFlow({ name, subjects }: { name: string; subjects: Subject[] }) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const last = step === STEPS.length - 1;
  const lit = useMemo(() => STEPS.map((_, i) => i).filter((i) => i < step), [step]);

  return (
    <>
      <QuizWay className={p.way} total={3} at={step} lit={lit}>
        <span data-hero="" hidden />
      </QuizWay>
      <ol className={w.steps} aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined}>
            {s}
          </li>
        ))}
      </ol>

      <form action={finishWelcomeAction} className={w.flow}>
        <TimezoneInput />
        {/* Step 1. Hidden steps stay in the DOM so their fields are posted. */}
        <section hidden={step !== 0} aria-labelledby="w1" className="animate-enter">
          <h1 id="w1">What do you want to learn?</h1>
          <p className={w.lead}>Welcome, {name}. Pick one or more. You can change this any time.</p>
          {subjects.length === 0 ? (
            <p className={w.none}>No subjects are open yet. Check back soon.</p>
          ) : (
            <div className={w.picks}>
              {subjects.map((s) => {
                const on = picked.includes(s.id);
                const counts = `${s.activities} ${s.activities === 1 ? "activity" : "activities"}, ${s.learners} ${s.learners === 1 ? "learner" : "learners"}`;
                return (
                  <label key={s.id} className={w.pick}>
                    <input
                      type="checkbox"
                      name="subjectIds"
                      value={s.id}
                      checked={on}
                      onChange={() => setPicked(on ? picked.filter((x) => x !== s.id) : [...picked, s.id])}
                      className="sr-only"
                    />
                    <Box />
                    <span className={w.name}>{s.name}</span>
                    {s.description && <span className={w.about}>{s.description}</span>}
                    <span className={w.about}>{counts}</span>
                  </label>
                );
              })}
            </div>
          )}
        </section>

        <section hidden={step !== 1} aria-labelledby="w2" className="animate-enter">
          <h1 id="w2">A bit about you</h1>
          <p className={w.lead}>Shared interests help us match you with study buddies.</p>
          <div className={w.stack}>
            <TagInput name="interests" label="Interests" placeholder="Type one and press Enter, e.g. music" hint="Optional." />
            <fieldset>
              <legend className={w.legend}>How many activities a week?</legend>
              <div className={w.goals}>
                {GOALS.map((g) => (
                  <label key={g} className="toggle-chip toggle-chip-lg">
                    <input type="radio" name="weeklyGoal" value={g} defaultChecked={g === 3} className="sr-only" />
                    {g} a week
                  </label>
                ))}
              </div>
              <p className={w.help}>Small and steady beats big and rare. Your buddies see your progress toward it.</p>
            </fieldset>
          </div>
        </section>

        <section hidden={step !== 2} aria-labelledby="w3" className="animate-enter">
          <h1 id="w3">Study with someone?</h1>
          <p className={w.lead}>
            People who study with a buddy keep going for longer. Buddies see your name, interests, subjects and weekly
            progress. Never your email.
          </p>
          <div className={w.picks}>
            <label className={w.pick}>
              <input type="checkbox" name="lookingForBuddies" defaultChecked className="sr-only" />
              <Box />
              <span className={w.name}>Show me to study buddies</span>
              <span className={w.about}>You choose who to accept, and you can turn this off on your Me page.</span>
            </label>
          </div>
        </section>

        <div className={w.foot}>
          <button type="submit" formAction={skipWelcomeAction} formNoValidate className={p.quiet}>
            Skip for now
          </button>
          <div>
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className="btn btn-ghost">
                Back
              </button>
            )}
            {last ? (
              <Finish label={picked.length > 0 ? "Start my first activity" : "Finish"} />
            ) : (
              <button type="button" onClick={() => setStep(step + 1)} className="btn btn-primary">
                {step === 0 && picked.length === 0 ? "Decide later" : "Next"}
              </button>
            )}
          </div>
        </div>
      </form>
    </>
  );
}

function Box() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5.5 12.5l4 4L18.5 8" />
    </svg>
  );
}

function Finish({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className="btn btn-primary">
      {pending ? <><Spinner />Setting up…</> : label}
    </button>
  );
}
