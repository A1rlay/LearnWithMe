# Activation

**Activation event:** within 7 days of signing up, a learner has **finished at least one activity**
(quiz run, sounds/spelling run, or a video watched to the end) **and reached out to a peer** (sent a
buddy request, or accepted one).

Why both: the product promise is "learn *with* someone". Practising alone is the solo-app value;
reaching out is the part only Learn With Me gives. Rejected: "finished one activity" alone (the
previous definition), because it can't tell us whether the peer half works at all.

Where: Studio → Overview → "New learners, last 30 days" (`getActivationFunnel` in
`server/data/activity.ts`). Derived from existing tables; no events table (stage 0).

| Number | Meaning |
|---|---|
| Signed up | STUDENT accounts created in the window |
| Finished welcome | `onboardedAt` set (picked subjects or skipped) |
| First activity | first completion < joined + 7 days |
| Reached out | sent a request (`requesterId`, `createdAt` < +7d) or accepted one (`acceptedAt` < +7d) |
| **Activated** | First activity AND Reached out |
| Came back | a completion between day 7 and day 14 |
| Time to first activity | median hours from sign-up to first completion |
| Have a buddy | any ACCEPTED connection, any time |
| **Guardrail** | new learners who were reported or blocked: should stay near 0. If it rises with Activated, we are pushing people to reach out too hard. |

Known limits: a re-request reuses the pair's row, so `createdAt` is the *first* request. Staff
accounts are excluded. Week boundaries are UTC.
