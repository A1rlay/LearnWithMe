import Link from "next/link";

import { Contact, LegalPage, List, MIN_AGE, Section } from "@/components/legal/legal-page";

export const metadata = { title: "Community rules" };

export default function RulesPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Community rules"
      updated="November 28, 2026"
      intro="Learn With Me is a place to practise and to find people to learn with. Using it means you agree to these rules. They are short on purpose."
    >
      <Section title="Who can join">
        <List>
          <li>You must be at least {MIN_AGE} years old.</li>
          <li>If you are under 18, a parent or guardian must know you use Learn With Me and be okay with it.</li>
          <li>One account per person. Keep your password to yourself; you are responsible for what happens on your account.</li>
        </List>
      </Section>

      <Section title="How we treat each other">
        <List>
          <li>Be kind and patient. Everyone here is learning, and everyone makes mistakes.</li>
          <li>No harassment, bullying, hate, threats, or sexual content. None of it, with anyone, ever.</li>
          <li>Don&apos;t ask other learners, especially younger ones, for photos, their address, their school, or to move to a private chat they didn&apos;t suggest.</li>
          <li>No spam, ads, or selling.</li>
          <li>Don&apos;t pretend to be someone else.</li>
          <li>A declined or ignored buddy request is an answer. Don&apos;t keep asking or make new accounts to get around it.</li>
        </List>
      </Section>

      <Section title="If something feels wrong">
        <p>
          Use <span className="font-medium">Block</span> to stop someone contacting you, and{" "}
          <span className="font-medium">Report</span> to tell an admin. Blocking is silent: the other person is not told.
          If you are under 18 and someone makes you uncomfortable, tell a parent, guardian or teacher too.
        </p>
      </Section>

      <Section title="What we can do">
        <p>
          We may remove content, limit features, or close accounts that break these rules, and we may do it without
          warning when someone&apos;s safety is at risk.
        </p>
      </Section>

      <Section title="Your content and ours">
        <List>
          <li>What you write (your profile, projects, messages) stays yours. You let us store and show it so the app works.</li>
          <li>Lessons, quizzes and videos are made or chosen by our experts. Use them to learn; don&apos;t copy them elsewhere as your own.</li>
        </List>
      </Section>

      <Section title="The app itself">
        <p>
          Learn With Me is offered as it is, and is still young. Things may change, break, or go away. Quiz results and
          skill charts are learning aids, not grades or certificates. We&apos;ll update these rules when the app changes, and the
          date at the top will say when.
        </p>
        <p>
          How we handle your data is on the <Link href="/privacy" className="text-accent-text hover:underline">Privacy</Link> page.
          To leave, ask us to delete your account. <Contact />
        </p>
      </Section>
    </LegalPage>
  );
}
