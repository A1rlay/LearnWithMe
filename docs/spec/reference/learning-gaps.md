# Learning gaps: server contract and screen behaviour

Status: 2027-01-01. Logic is specified by cards T-001 to T-010. Screens have behaviour only (S1 to S6); frontend-senior writes their cards after the look is approved.

## 0. Decisions (do not reopen)
- FLASHCARD is self-rated. Stored with `isCorrect: null`, never counts toward skills, never in the review inbox. The finished quiz still counts as a completed activity.
- The retry round is practice in the browser: no session, no skill, goal, streak or metric change.
- No schema migration. Nothing here needs one.
- Metric definitions (`docs/build/product/metrics.md`) do not change. No new tables, env vars or dependencies.
- No test suite. Each card has one runnable check under `docs/spec/checks/`.
- "Owner" means role ADMIN; "expert" means role TEACHER with a `SubjectExpert` row.

## 1. The five question types
Data types stay as declared in `server/data/question-maker.ts`. `FillBlankData.hint` and `WordScrambleData.hint` are never written: the question's own `hint` column already does that job.

| Type | Learner answer (stored in `QMAnswer.answer`) | `isCorrect` |
|---|---|---|
| FILL_BLANK | string | `isTypedCorrect(data.answer, answer)` |
| TRUE_FALSE | boolean | `answer === data.isTrue` |
| SENTENCE_ORDER | number[]: indexes into `data.words`, in the order the learner placed them | permutation of all indexes, and `words[answer[p]] === words[p]` for every p |
| WORD_SCRAMBLE | string | `isTypedCorrect(data.word, answer)` |
| FLASHCARD | boolean: true = "I knew it", false = "Not yet" | always `null` |

- Identical words in a sentence are interchangeable (grade words, not indexes).
- Wrong JS type, empty string, short or repeating index list: `false`. The string "true" is not `true`.
- Stored question data that fails its schema: `null` (the learner is not penalised; it is not OPEN_ANSWER, so it never reaches the inbox).
- `answer` null or undefined: the server stores no row for that question (a null JSON value would make Prisma throw today).

### 1.1 Typed-answer normalisation (`lib/qm-text.ts`)
`normalizeTyped(s)`, in this order: Unicode NFC; `’ ‘ ʼ` become `'`; `“ ”` become `"`; runs of whitespace (including newlines) become one space; trim; `toLowerCase()`.
`isTypedCorrect(expected, got)`: `got` must be a string. Normalise both. If the expected value does not end in `.` `!` `?` `…`, remove those characters from the end of `got` (then trim). Correct when `got` is not empty and equals `expected`.

- Case: ignored. This also applies to programming answers (`True` accepts `true`).
- Accents and other diacritics: significant (`cafe` is not `café`).
- Punctuation: significant, except the trailing rule above. `don't` is not `dont`; `()` and `;` are compared as typed.
- One accepted answer per question. No alternatives, no fuzzy matching.

| expected | got | result |
|---|---|---|
| `went` | `  Went.` | true |
| `don't` | `don’t` | true |
| `café` | `cafe` | false |
| `ice cream` | `ice   cream` | true |
| `print()` | `print` | false |
| `Stop!` | `stop` | false |
| `x` | (empty) or `.` | false |

### 1.2 Authoring validation (`lib/qm-schemas.ts` zod, `lib/qm-authoring.ts` form reading)
Only the five new types are validated. The four existing types are parsed exactly as today. All strings are trimmed first. The first failing rule gives the message.

| Type | Form fields | Rules and message |
|---|---|---|
| FILL_BLANK | `fb_sentence`, `fb_answer` | sentence 3..300 chars with exactly one run of 3 or more `_`: "Write the sentence with one blank, shown as ___." answer 1..60: "Write the missing word or words (up to 60 characters)." |
| TRUE_FALSE | `tf_statement`, `tf_isTrue` ("true" or "false"), `tf_explanation` | statement 3..300: "Write the statement (3 to 300 characters)." isTrue missing or other: "Choose True or False." explanation optional, up to 500: "Keep the explanation under 500 characters." |
| SENTENCE_ORDER | `so_sentence` (split on whitespace into `words`) | 3..30 words, each up to 40 chars: "Write a sentence of 3 to 30 words." at least two different words ignoring case: "The words must not all be the same." |
| WORD_SCRAMBLE | `ws_word` | 2..30 chars matching `^[\p{L}\p{M}\p{N}'-]+$`: "Write one word, 2 to 30 letters, no spaces." at least two different characters ignoring case: "Use a word with at least two different letters." |
| FLASHCARD | `fc_front`, `fc_back`, `fc_frontLabel`, `fc_backLabel` | front 1..200: "Write the front of the card (up to 200 characters)." back 1..500: "Write the back of the card (up to 500 characters)." labels optional, up to 30: "Keep labels under 30 characters." |

Empty optional fields are left out of the stored object. Changing the type of a saved question is refused: "To change the type, delete this question and add a new one."
Server actions return `{ error: string }` for these; success redirects as today.

### 1.3 Review display data
`AnswerDisplay` already renders all five from `data` + answer. T-001 makes its correctness marks use the same functions as grading, so a screen can never disagree with the stored result.

## 2. Retry wrong answers (`lib/qm-retry.ts`)
`wrongIds(scored)` returns, in quiz order, the ids of questions where `isCorrect === false`, plus FLASHCARDs answered `false`. Open answers (`null`) and correct ones are excluded. Empty array: no retry offered.

## 3. Reveal the answer (`lib/qm-reveal.ts`)
`revealAnswer(question)` returns `{ label, lines, note }`. `label` is "Answer", or "Reference answer" for OPEN_ANSWER. `note` is null except where listed.

| Type | lines |
|---|---|
| MULTIPLE_OPTION | one: `B. <option text>` |
| OPEN_ANSWER | one: the reference answer; `[]` when blank |
| MATCHER | one per pair: `left → right` |
| CLASSIFIER | one per category: `Category: item, item` (`Category: (none)` when empty) |
| FILL_BLANK | `[sentence with the blank replaced by the answer]`, note = the answer |
| TRUE_FALSE | `True` or `False`, note = explanation or null |
| SENTENCE_ORDER | words joined by one space |
| WORD_SCRAMBLE | the word |
| FLASHCARD | the back |

Data that cannot be read: `lines: []`.

## 4. Review inbox (`server/data/reviews.ts`, `app/admin/(protected)/reviews/actions.ts`)
A pending answer is a `QMAnswer` with `isCorrect` null, on an OPEN_ANSWER question, in a completed session of a signed-in learner (guest runs are excluded: nobody would see the result), in a topic whose subject the viewer may edit (`editableSubjectIds`: ADMIN all, TEACHER only their own).

- Order: `createdAt` ascending, then `id` ascending. Page size 20.
- Cursor: `<createdAt ISO>_<answerId>` of the last item; next page is strictly after it (keyset). A cursor that cannot be parsed means the first page.
- Grading is one conditional write that includes the subject list, the type and `isCorrect: null`. Two experts at once: the second gets `already_reviewed`.
- Results: `saved`, `already_reviewed`, `not_found` (also returned for another subject's answer: existence is not revealed).
- The old session review page and its override action stay unchanged.

## 5. Answer rate limits (`lib/answer-limit.ts`, `server/data/answer-limits.ts`)
| Path | Key | Limit |
|---|---|---|
| Quiz submit | `answer:quiz:<userId>` | 10 per 10 minutes |
| Spelling run | `answer:spell:<userId>` | 20 per 10 minutes |
| Video checkpoint | `answer:video:<userId>` | 40 per 5 minutes |

- Guests are not limited (the limit is per user).
- Checked after the input shape check and before grading. A limited call stores nothing.
- Message (one string, `ANSWER_LIMIT_MESSAGE`): "Too many answers in a short time. Wait a few minutes and send again. Your answers are still here."
- Quiz and spelling actions return `SaveResult`; the video tRPC mutation throws `TOO_MANY_REQUESTS` with that message.

## 6. getToday(userId) (`lib/today.ts`, `server/data/today*.ts`)
Returns the `Today` type written out in T-007. The caller passes the signed-in user's own id (never one from a URL or body).

### 6.1 Subjects
- Candidates: the learner's `LearnerSubject` rows that are visible (have a current expert), in pick order. None picked: visible subjects they have practised in, most recent first. None: `status: "no_subject"`.
- Order: most recently practised first; never-practised keep their order.
- Primary: first candidate with an unfinished activity; else first with any activity (`all_done`); else the first (`no_content`). The rest are `otherSubjects`.
- "Practised" (anywhere below) = finished quiz run, finished spelling run, video watched to the end, or video checkpoint answer.
- `status` when there is a next activity: `new` if the learner has never practised, else `ready`.

### 6.2 Activities, path, next
- Activity kinds and ids: video = `Topic` (href `/topics/<id>`, size in videos), quiz = `QMTopic` (`/question-maker/<id>`, questions), spelling = `SpellRightSet` (`/spell-right/<id>/play`, words). Only kinds in `subject.activityTypes`; empty activities (count 0) are ignored.
- Done: the rule in `server/data/activity-done.ts`.
- Order inside a list: videos by title; quizzes by order then title; spelling by mode then order; kinds in that order.
- Path expert: among current experts, not blocked either way, whose roadmap holds at least one of their own activities: one the learner is connected to (ACCEPTED) first; else the author of the learner's latest finished activity in the subject; else the earliest assigned. None: `path: null`.
- A step holds that expert's activities in that section. All roadmap steps are listed and numbered from 1, including empty ones (`total: 0`), so numbers match the expert page. Empty steps are never "next".
- Next: first unfinished activity of the first unfinished step. No path, or path finished: first unfinished activity of the whole subject, with `step: null`.
- `expert`: when next is in a step, the path expert with that step's note. Otherwise the next activity's author if a current expert and not blocked, note null. No next: the path expert with note null, or null.

### 6.3 Week, buddy, skills
- Week: Monday to Sunday containing today, in the viewer's `User.timezone` (invalid: UTC). The buddy's days use the same calendar so the two rows line up. `practised` per day; `done` = completed activities (finished quiz, spelling, video) inside that week; `goal` = `weeklyGoal`. The Buddies pages keep their UTC week.
- Buddy: ACCEPTED connections, minus anyone blocked either way. Ended, pending and declined are not buddies. Several: peers (`subjectId` null) before learning connections, then latest message from them, then studies the primary subject, then latest `acceptedAt`, then id. `otherBuddies` counts the rest.
- Visibility: buddy `ONLY_ME` gives `week: null` and `step: null`. Name and last message still show (messaging already allows it). `MEMBERS` and `BUDDIES` show both.
- `lastMessage`: newest message sent by the buddy in that connection, or null. Reading it here does not mark it read.
- Buddy `step`: only when there is a path and the buddy picked the primary subject. First unfinished step number on the same path, or `finished: true`.
- `skills`: `getSkillProgress(userId)` for the primary subject: `now` = `pct`, `then` = `pctThen`; either may be null ("not enough practice yet"). No subject or no answers: `[]`.

| Case | Result |
|---|---|
| Brand new, picked a subject | `new`, next set, week all false, skills `[]` |
| Skipped welcome, never practised | `no_subject`, everything null or empty, week still filled |
| No roadmap | `path: null`, next from subject order, `step: null` |
| No buddy | `buddy: null`, `otherBuddies: 0` |
| Several subjects | primary as in 6.1, others in `otherSubjects` |
| Everything done | `all_done`, `next: null`, path shown complete |
| Unknown user id | throws `Error("getToday: no such user")` |

Query ceiling: at most 40 SQL statements per call, the same for 1 or 50 steps, subjects or buddies (no query inside a loop).

## Screen behaviour (cards come later, look by frontend-senior)
All: keyboard reachable, visible focus, 390 px, reduced motion, works in both themes, never colour alone for right/wrong.

### S1 Answer inputs (`quiz-client.tsx`)
Value goes through `onChange(v)`; `null` means not answered. Next/Submit is disabled until ready. `QuestionInput`, `isAnswerReady` and `QuestionReview` each need the five cases.

| Type | Behaviour | Keyboard | Ready when |
|---|---|---|---|
| FILL_BLANK | sentence shown with one text input in the blank (label "Your answer"), `maxLength` 200, no autocorrect, autocapitalize or spellcheck | Enter = Next/Submit | trimmed string not empty |
| TRUE_FALSE | statement, then two choices "True" and "False" (radio group) | arrows move, Space selects | boolean |
| SENTENCE_ORDER | word bank in `shuffledOrder(words, question.id)` order and an answer line; activate a bank word to append, a placed word to return it; "Clear" | every word is a button; no drag needed; changes announced politely | all words placed |
| WORD_SCRAMBLE | `scrambleWord(word)` shown, one text input, same input settings | Enter = Next/Submit | trimmed not empty |
| FLASHCARD | front (label `frontLabel` or "Front"), "Show the back"; then back (`backLabel` or "Back") and "I knew it" / "Not yet" | all buttons; focus moves to the back when shown | boolean |

Review: FLASHCARD badge reads "Self-rated", not "Pending"; it is left out of "pending teacher review" and of the percentage. A quiz with nothing auto-graded shows no percentage. The same "Self-rated" rule applies to `app/profile/[userId]/sessions/[sessionId]/page.tsx`, the Studio session page and the pending count in `sessions/page.tsx`.

### S2 Authoring fields (`qm-question-form.tsx`)
Five more type buttons: "Fill the blank", "True or false", "Sentence order", "Word scramble", "Flashcard", with the field names of 1.2. SENTENCE_ORDER edit shows `words.join(" ")`. On edit the type selector is read-only. Errors show in the `role="alert"` line added by T-002; typed values stay. Add the five labels to `typeLabel` in the questions list page. Ship S1 before S2: a new type without an input cannot be submitted.

### S3 Retry button (`quiz-client.tsx` review screen)
When `wrongIds(scored).length > 0`: button "Retry the N I missed" (N = 1: "Retry the one I missed"). It runs those questions only, empty inputs, label "Practice round: this does not change your progress." It never calls `submitQuizAction`. Its result screen shows the same review, offers retry again while any are wrong, else "All fixed". "Try again" (whole quiz, saved) stays.

### S4 Show answer (`game-client.tsx`)
Button "Show answer" on the question screen for every type, before and after points are awarded; toggles to "Hide answer" (`aria-expanded`). Content from `revealAnswer`. `lines: []` shows "No answer was saved for this question." State resets on every cell. Use `scrambleWord` for the scrambled word, show `data.front` for flashcards.

### S5 Inbox (`app/admin/(protected)/reviews/page.tsx`, Studio nav)
Server page: `requireRole("ADMIN","TEACHER")`, `editableSubjectIds`, `getPendingReviews(ids, searchParams.cursor ?? null)`. Nav item "To review" with `total` when above 0. Per item: subject, quiz title, prompt (`RichText`), learner name, date answered, their answer (line breaks kept), reference answer, "Correct" and "Incorrect". Buttons call `gradeAnswerAction`; busy while pending. `saved`: item leaves, "Saved." `already_reviewed`: "Someone already reviewed this one." `not_found`: "That answer is no longer available." Failure: "Could not save. Try again." Empty: "Nothing is waiting for review." Link "Older first. Show the next 20" when `nextCursor`.

### S6 Limit message
Done minimally by T-003 (quiz). Still needed: video checkpoint shows `submitMutation.error.message` as `role="alert"` when `error.data.code === "TOO_MANY_REQUESTS"`, otherwise "Could not check your answer. Try again.", keeping the selection; do not change checkpoint logic. Both spelling clients: await `recordSpellRightRunAction`; on `ok: false` show the message on the results screen with "Save again", which resends the same answers; on a thrown error "Could not save your result." with the same button.
