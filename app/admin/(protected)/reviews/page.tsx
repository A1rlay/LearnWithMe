import Link from "next/link";

import { editableSubjectIds, requireRole } from "@/lib/auth";
import { getPendingReviews } from "@/server/data/reviews";
import { ReviewList, type ReviewItem } from "./review-list";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

type Props = { searchParams: Promise<{ cursor?: string | string[] }> };

export default async function ReviewsPage({ searchParams }: Props) {
  const session = await requireRole("ADMIN", "TEACHER");
  const { cursor: rawCursor } = await searchParams;
  const cursor = typeof rawCursor === "string" ? rawCursor : null;
  const { items, nextCursor, total } = await getPendingReviews(await editableSubjectIds(session), cursor);

  const rows: ReviewItem[] = items.map(({ answeredAt, ...rest }) => ({
    ...rest,
    answeredIso: answeredAt.toISOString(),
    answeredOn: dateFormat.format(answeredAt),
  }));

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <p className="eyebrow">Studio</p>
        <h1 className="mt-2 font-display text-4xl text-fg">To review</h1>
        <p className="mt-2 text-base text-muted">
          Written answers from finished quizzes. The learner sees your verdict on their profile.
        </p>
      </div>

      <ReviewList key={cursor ?? "first"} items={rows} total={total} />

      {(nextCursor !== null || cursor !== null) && (
        <div className="flex flex-wrap gap-3">
          {nextCursor !== null && (
            <Link href={`/admin/reviews?cursor=${encodeURIComponent(nextCursor)}`} className="btn btn-ghost">
              Older first. Show the next 20
            </Link>
          )}
          {cursor !== null && (
            <Link href="/admin/reviews" className="btn btn-ghost">
              Back to the first page
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
