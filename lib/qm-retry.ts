export function wrongIds(
  scored: readonly {
    question: { id: string; type: string };
    studentAnswer: unknown;
    isCorrect: boolean | null;
  }[],
): string[] {
  return scored
    .filter((row) =>
      row.question.type === "FLASHCARD" ? row.studentAnswer === false : row.isCorrect === false,
    )
    .map((row) => row.question.id);
}
