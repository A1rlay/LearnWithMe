"use client";

import { RichText } from "@/components/qm/rich-text";
import type { Mark } from "@/lib/quiz-round";
import { readData } from "@/lib/qm-schemas";
import type {
  ClassifierData,
  MatcherData,
  MultipleOptionData,
  QMQuestionData,
  QMQuestionDetail,
} from "@/server/data/question-maker";

import c from "./quiz.module.css";
import { ChoiceRows } from "./choice-rows";
import { Flashcard } from "./flashcard";
import { MatchPairs } from "./match-pairs";
import { SortGroups } from "./sort-groups";
import { FillBlank, OpenAnswer, Scramble } from "./typed-answer";
import { WordOrder } from "./word-order";

export type AnswerInputProps = {
  question: QMQuestionDetail;
  value: unknown;
  mark: Mark | null;
  onChange: (value: unknown) => void;
  onEnter: () => void;
};

export function AnswerInput({ question, value, mark, onChange, onEnter }: AnswerInputProps) {
  const marked = mark !== null;
  switch (question.type) {
    case "MULTIPLE_OPTION": {
      const data = question.data as QMQuestionData;
      const multi = data as MultipleOptionData;
      return (
        <ChoiceRows
          rows={multi.options.map((option, i) => (
            <RichText key={i} text={option} />
          ))}
          chosen={typeof value === "number" ? value : null}
          right={multi.correctIndex}
          marked={marked}
          label="Your answer"
          onPick={(i) => onChange(i)}
        />
      );
    }
    case "OPEN_ANSWER":
      return <OpenAnswer value={value} mark={mark} onChange={onChange} />;
    case "MATCHER": {
      const data = question.data as QMQuestionData;
      const matcher = data as MatcherData;
      return (
        <MatchPairs
          pairs={matcher.pairs}
          seed={question.id}
          value={value}
          mark={mark}
          onChange={onChange}
        />
      );
    }
    case "CLASSIFIER": {
      const data = question.data as QMQuestionData;
      const classifier = data as ClassifierData;
      return (
        <SortGroups
          categories={classifier.categories}
          items={classifier.items}
          seed={question.id}
          value={value}
          mark={mark}
          onChange={onChange}
        />
      );
    }
    case "TRUE_FALSE": {
      const data = readData("TRUE_FALSE", question.data);
      if (data === null || !("statement" in data)) return null;
      return (
        <>
          {data.statement !== question.prompt && (
            <p className={c.help}>
              <RichText text={data.statement} />
            </p>
          )}
          <ChoiceRows
            rows={["True", "False"]}
            chosen={typeof value === "boolean" ? (value ? 0 : 1) : null}
            right={data.isTrue ? 0 : 1}
            marked={marked}
            label="Your answer"
            onPick={(i) => onChange(i === 0)}
          />
        </>
      );
    }
    case "FILL_BLANK": {
      const data = readData("FILL_BLANK", question.data);
      if (data === null || !("sentence" in data)) return null;
      return (
        <FillBlank
          sentence={data.sentence}
          value={value}
          mark={mark}
          onChange={onChange}
          onEnter={onEnter}
        />
      );
    }
    case "WORD_SCRAMBLE": {
      const data = readData("WORD_SCRAMBLE", question.data);
      if (data === null || !("word" in data)) return null;
      return <Scramble word={data.word} value={value} mark={mark} onChange={onChange} onEnter={onEnter} />;
    }
    case "SENTENCE_ORDER": {
      const data = readData("SENTENCE_ORDER", question.data);
      if (data === null || !("words" in data)) return null;
      return <WordOrder words={data.words} seed={question.id} value={value} mark={mark} onChange={onChange} />;
    }
    case "FLASHCARD": {
      const data = readData("FLASHCARD", question.data);
      if (data === null || !("front" in data)) return null;
      return (
        <Flashcard
          data={data}
          prompt={question.prompt}
          value={value}
          mark={mark}
          onChange={onChange}
        />
      );
    }
  }
}
