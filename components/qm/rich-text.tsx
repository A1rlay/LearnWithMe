import { Fragment } from "react";

/**
 * Question text with code in it: ``` fences become a code block, `single backticks` become inline code.
 * Only phrasing elements are used, so it is valid inside <p>, <h2>, <button> and <span>.
 */
export function RichText({ text }: { text: string }) {
  return text.split(/```\w*\n([\s\S]*?)\n?```/).map((part, i) =>
    i % 2 === 1 ? (
      <code
        key={i}
        className="my-2 block overflow-x-auto whitespace-pre rounded-xl border border-line bg-surface-2 px-4 py-3 text-left font-mono text-sm font-normal leading-relaxed text-fg"
      >
        {part}
      </code>
    ) : (
      <Fragment key={i}>{inline(part.replace(/^\n+|\n+$/g, ""))}</Fragment>
    ),
  );
}

function inline(text: string) {
  return text.split(/`([^`\n]+)`/).map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className="whitespace-pre-wrap rounded bg-surface-3 px-1 py-0.5 font-mono text-[0.9em]">{part}</code>
    ) : (
      part
    ),
  );
}
