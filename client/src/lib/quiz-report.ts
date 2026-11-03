import type { TestQuestion } from "@/contexts/MasarContext";
import { answerIsCorrect } from "@/lib/masar";

export type AnswerDiagnosis =
  | "correct"
  | "skipped"
  | "incomplete"
  | "extra_choices"
  | "wrong";

export type QuizReportQuestion = Pick<
  TestQuestion,
  | "id"
  | "prompt"
  | "skill"
  | "difficulty"
  | "unit"
  | "stimulus"
  | "figureUrl"
  | "figureAlt"
>;

export type QuizReviewDetails = {
  choices: TestQuestion["choices"];
  selectedIds: string[];
  selectedLabels: string[];
  correctIds: string[];
  correctLabels: string[];
  explanation: string;
  assistantPrompt: string;
};

export type QuizReportItem = {
  question: QuizReportQuestion;
  answered: boolean;
  selectedCount: number;
  correct: boolean;
  diagnosis: AnswerDiagnosis;
  diagnosisLabel: string;
  guidance: string;
  review?: QuizReviewDetails;
};

export type QuizSkillReport = {
  name: string;
  total: number;
  correct: number;
  answered: number;
  unanswered: number;
  percentage: number;
};

export type QuizReport = {
  reviewAllowed: boolean;
  total: number;
  correctCount: number;
  incorrectCount: number;
  answeredCount: number;
  unansweredCount: number;
  percentage: number;
  skills: QuizSkillReport[];
  recommendations: string[];
  items: QuizReportItem[];
};

export type QuizReportOptions = {
  reviewAllowed?: boolean;
};

const diagnosisLabels: Record<AnswerDiagnosis, string> = {
  correct: "إجابة صحيحة",
  skipped: "ترك السؤال دون إجابة",
  incomplete: "إجابة ناقصة",
  extra_choices: "اختيارات زائدة",
  wrong: "إجابة غير صحيحة",
};

function guidanceFor(diagnosis: AnswerDiagnosis) {
  switch (diagnosis) {
    case "skipped":
      return "اكتبي المعطيات والمطلوب أولًا، ثم حاولي اختيار إجابة بعد فحص الخطوات.";
    case "incomplete":
      return "أعيدي قراءة شرط السؤال وتحققي من كل اختيار صحيح قبل الانتقال للسؤال التالي.";
    case "extra_choices":
      return "اختبري كل اختيار على حدة بالقاعدة المناسبة، ولا تضيفي خيارًا لا يحقق الشرط.";
    case "wrong":
      return "اكتبي القاعدة أو العلاقة، عوّضي المعطيات، ثم راجعي الناتج قبل تثبيت الاختيار.";
    case "correct":
      return "ثبّتي الطريقة بكتابة القاعدة والخطوة التي أوصلتك إلى الاختيار.";
  }
}

function classifyAnswer(
  question: TestQuestion,
  selectedIds: string[]
): AnswerDiagnosis {
  if (selectedIds.length === 0) return "skipped";
  if (answerIsCorrect(question.correctIds, selectedIds)) return "correct";

  const correct = new Set(question.correctIds);
  const selected = new Set(selectedIds);
  const hasExtra = [...selected].some(id => !correct.has(id));
  if (question.multiple && hasExtra) return "extra_choices";
  if (question.multiple && question.correctIds.some(id => !selected.has(id))) {
    return "incomplete";
  }
  return "wrong";
}

function makeAssistantPrompt(
  question: TestQuestion,
  selectedLabels: string[],
  correctLabels: string[]
) {
  const options = question.choices
    .map((choice, index) => `${index + 1}. ${choice.label}`)
    .join("\n");
  return [
    "أريد مراجعة هذا السؤال من محاولة تدريبية.",
    `السؤال: ${question.prompt}`,
    `الخيارات:\n${options}`,
    `اختياري: ${selectedLabels.length ? selectedLabels.join("، ") : "لم أجب"}`,
    `الإجابة الصحيحة: ${correctLabels.join("، ")}`,
    "اشرح لي الخطوات العملية والقاعدة المستخدمة دون الاكتفاء بذكر النتيجة.",
  ].join("\n");
}

function skillName(question: TestQuestion) {
  return question.skill?.trim() || "مهارة غير محددة";
}

/**
 * Builds a deterministic report from the question set and the local answers.
 * When review is disabled, item-level details are deliberately omitted so a
 * consumer cannot accidentally reveal a correct option or an explanation.
 */
export function buildQuizReport(
  questions: TestQuestion[],
  answers: Record<string, string[] | undefined>,
  options: QuizReportOptions = {}
): QuizReport {
  const reviewAllowed = options.reviewAllowed ?? true;
  const computed = questions.map(question => {
    const selectedIds = Array.isArray(answers[question.id])
      ? (answers[question.id] ?? [])
      : [];
    const diagnosis = classifyAnswer(question, selectedIds);
    const correct = diagnosis === "correct";
    const selectedLabels = question.choices
      .filter(choice => selectedIds.includes(choice.id))
      .map(choice => choice.label);
    const correctLabels = question.choices
      .filter(choice => question.correctIds.includes(choice.id))
      .map(choice => choice.label);
    const item: QuizReportItem = {
      question: {
        id: question.id,
        prompt: question.prompt,
        stimulus: question.stimulus,
        figureUrl: question.figureUrl,
        figureAlt: question.figureAlt,
        skill: skillName(question),
        difficulty: question.difficulty,
        unit: question.unit,
      },
      answered: selectedIds.length > 0,
      selectedCount: selectedIds.length,
      correct,
      diagnosis,
      diagnosisLabel: diagnosisLabels[diagnosis],
      guidance: guidanceFor(diagnosis),
    };

    if (reviewAllowed) {
      item.review = {
        choices: question.choices,
        selectedIds: [...selectedIds],
        selectedLabels,
        correctIds: [...question.correctIds],
        correctLabels,
        explanation: question.explanation || "لا يتوفر شرح لهذا السؤال بعد.",
        assistantPrompt: makeAssistantPrompt(
          question,
          selectedLabels,
          correctLabels
        ),
      };
    }
    return item;
  });

  const correctCount = computed.filter(item => item.correct).length;
  const answeredCount = computed.filter(item => item.answered).length;
  const unansweredCount = questions.length - answeredCount;
  const incorrectCount = answeredCount - correctCount;
  const skillMap = new Map<
    string,
    { total: number; correct: number; answered: number }
  >();
  questions.forEach((question, index) => {
    const name = skillName(question);
    const current = skillMap.get(name) ?? { total: 0, correct: 0, answered: 0 };
    const item = computed[index];
    skillMap.set(name, {
      total: current.total + 1,
      correct: current.correct + (item?.correct ? 1 : 0),
      answered: current.answered + (item?.answered ? 1 : 0),
    });
  });
  const skills = [...skillMap.entries()].map(([name, value]) => ({
    name,
    total: value.total,
    correct: value.correct,
    answered: value.answered,
    unanswered: value.total - value.answered,
    percentage: value.total
      ? Math.round((value.correct / value.total) * 100)
      : 0,
  }));
  const recommendations = skills
    .filter(skill => skill.correct < skill.total)
    .map(
      skill =>
        `راجعي مهارة «${skill.name}» من خلال ${skill.total} سؤال${skill.total === 1 ? "" : "ًا"} في هذه المحاولة، ثم أعيدي التدريب.`
    );
  if (unansweredCount > 0) {
    recommendations.push(
      `أكملي ${unansweredCount} سؤال${unansweredCount === 1 ? "ًا" : "ات"} متروك${unansweredCount === 1 ? "ًا" : "ة"} بعد قراءة المطلوب بهدوء.`
    );
  }
  if (recommendations.length === 0 && questions.length > 0) {
    recommendations.push(
      "واصلي إلى عينة جديدة مع كتابة خطوات الحل لاختيار الطريقة بثبات."
    );
  }

  return {
    reviewAllowed,
    total: questions.length,
    correctCount,
    incorrectCount,
    answeredCount,
    unansweredCount,
    percentage: questions.length
      ? Math.round((correctCount / questions.length) * 100)
      : 0,
    skills,
    recommendations,
    items: reviewAllowed ? computed : [],
  };
}

export { classifyAnswer, diagnosisLabels };
