import Link from "next/link";

import { Contact, LegalPage, List, Section } from "@/components/legal/legal-page";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="What we keep, and why"
      updated="November 28, 2026"
      intro="We keep only what the app needs to work. We don't sell your data, show ads, or use tracking or analytics tools."
    >
      <Section title="What you give us">
        <List>
          <li><span className="font-medium">Account:</span> username, display name, and password (stored only as a secure hash, never readable by anyone).</li>
          <li><span className="font-medium">Optional:</span> email (only for account recovery; we don&apos;t send newsletters), bio, interests, Discord username, learning projects, weekly goal.</li>
          <li><span className="font-medium">Messages</span> you send to study buddies, and any reports you make.</li>
        </List>
      </Section>

      <Section title="What the app records as you use it">
        <List>
          <li>Your answers, finished activities and videos watched, to show your progress, streaks and skill charts.</li>
          <li>Buddy requests, who you&apos;ve blocked, and whether messages were read.</li>
          <li>Your time zone (from your browser), so days on your calendar are your days.</li>
          <li>Short-lived security records (your IP address on sign-up and failed sign-ins) to stop abuse. These are deleted after about 2 days.</li>
        </List>
      </Section>

      <Section title="Who can see what">
        <List>
          <li>Your profile is visible to signed-in members, to your buddies only, or to nobody but you. You choose in your settings.</li>
          <li>Learners who share a subject may see your name, interests and subjects in buddy suggestions, but only if you turn on &ldquo;Show me to study buddies&rdquo;.</li>
          <li>Your Discord username is shown only to accepted buddies.</li>
          <li>Messages are between you and the other person. Admins look at a message only when someone reports it.</li>
          <li>Teachers and admins can see learners&apos; progress, to help them learn.</li>
        </List>
      </Section>

      <Section title="Cookies">
        <p>
          Two cookies: one keeps you signed in (for up to 7 days), the other remembers light or dark mode. Nothing else.
        </p>
      </Section>

      <Section title="Services we rely on">
        <List>
          <li>The app is hosted by Vercel and the database by Neon.</li>
          <li>Lesson videos play from YouTube, which may set its own cookies when you watch one.</li>
          <li>Pronunciation practice uses your browser&apos;s built-in speech recognition. Some browsers (like Chrome) send the audio to their maker to turn it into text; we only receive the text.</li>
        </List>
      </Section>

      <Section title="Your choices">
        <List>
          <li>Edit or remove your profile details at any time in <Link href="/me#profile" className="text-accent-text hover:underline">your settings</Link>.</li>
          <li>Ask us for a copy of your data, or to delete your account. Deleting removes your profile, messages, buddies and projects. Old quiz results stay only as anonymous numbers.</li>
          <li>Parents or guardians of a learner under 18 can ask us the same on their behalf.</li>
        </List>
        <p><Contact /></p>
      </Section>
    </LegalPage>
  );
}
