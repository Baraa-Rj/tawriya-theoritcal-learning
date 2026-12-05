import type { ExamQuestionView } from "@/lib/exam/types";

interface Props {
  questions: ExamQuestionView[];
  answers: Record<string, number>;
  index: number;
  onGo: (index: number) => void;
}

/** Grid of question numbers: answered ones are filled, the current one is outlined. */
export function ExamNavigator({ questions, answers, index, onGo }: Props) {
  return (
    <nav aria-label="أسئلة الامتحان">
      <ol className="grid grid-cols-6 gap-2 sm:grid-cols-10">
        {questions.map((q, i) => {
          const answered = answers[q.questionId] !== undefined;
          return (
            <li key={q.questionId}>
              <button
                type="button"
                onClick={() => onGo(i)}
                aria-current={i === index ? "step" : undefined}
                aria-label={`السؤال ${i + 1}${answered ? "، تمت الإجابة" : "، بلا إجابة"}`}
                className={`h-10 w-full rounded-md border-2 text-sm font-bold ${
                  answered ? "border-brand bg-brand text-white" : "border-line bg-surface"
                } ${i === index ? "outline-2 outline-offset-2 outline-ink" : ""}`}
              >
                {i + 1}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
