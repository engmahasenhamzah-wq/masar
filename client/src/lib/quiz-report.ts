import type { TestQuestion } from "@/contexts/MasarContext";
import { answerIsCorrect } from "@/lib/masar";

export type AnswerDiagnosis =
  | "correct"
  | "skipped"
  | "incomplete"
  | "extra_choices"
  | "wrong"
  | "self_review";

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
  | "responseType"
  | "practiceStatus"
  | "modelAnswer"
>;

export type QuizReviewDetails = {
  choices: TestQuestion["choices"];
  selectedIds: string[];
  selectedLabels: string[];
  correctIds: string[];
  correctLabels: string[];
  userAnswer: string;
  modelAnswer?: string;
  responseType: NonNullable<TestQuestion["responseType"]>;
  explanation: string;
  assistantPrompt: string;
};

export type QuizReportItem = {
  question: QuizReportQuestion;
  answered: boolean;
  selectedCount: number;
  correct: boolean;
  subjective: boolean;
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
  /** Automatically gradable item count (the percentage denominator). */
  total: number;
  correctCount: number;
  incorrectCount: number;
  answeredCount: number;
  unansweredCount: number;
  percentage: number | null;
  subjectiveCount: number;
  subjectiveAnsweredCount: number;
  skills: QuizSkillReport[];
  recommendations: string[];
  items: QuizReportItem[];
};

export type QuizReportOptions = { reviewAllowed?: boolean };
const diagnosisLabels: Record<AnswerDiagnosis, string> = {
  correct: "إجابة صحيحة",
  skipped: "ترك السؤال دون إجابة",
  incomplete: "إجابة ناقصة",
  extra_choices: "اختيارات زائدة",
  wrong: "إجابة غير صحيحة",
  self_review: "مراجعة ذاتية — لا تدخل الدرجة الآلية",
};

const digitMap: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
};
function latinDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, digit => digitMap[digit] ?? digit)
    .replace(/[−﹣－]/g, "-")
    .replace(/[٫·]/g, ".")
    .replace(/٬/g, "");
}

/** Extracts numeric values from a numeric response, including lists, ±n and ±√n. */
export function parseNumericAnswer(value: string): number[] {
  const normalized = latinDigits(value).replace(/π/g, "pi");
  const plusMinusRoots = [...normalized.matchAll(/±\s*√\s*(\d+(?:\.\d+)?)/g)];
  const plusMinusNumbers = [...normalized.matchAll(/±\s*((?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*(?:\d+(?:\.\d*)?|\.\d+))?)/g)];
  const expanded = normalized
    .replace(/±\s*√\s*\d+(?:\.\d+)?/g, " ")
    .replace(/±\s*(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*(?:\d+(?:\.\d*)?|\.\d+))?/g, " ");
  const values: number[] = [];
  for (const match of plusMinusRoots) {
    const root = Math.sqrt(Number(match[1]));
    values.push(root, -root);
  }
  for (const match of plusMinusNumbers) {
    const expression = match[1]!.replace(/\s/g, "");
    const [numerator, denominator] = expression.split("/").map(Number);
    const number = denominator === undefined ? numerator! : numerator! / denominator;
    if (Number.isFinite(number)) values.push(number, -number);
  }
  const token = /[+-]?\s*(?:(?:\d+(?:\.\d*)?|\.\d+)\s*\/\s*(?:\d+(?:\.\d*)?|\.\d+)|(?:\d+(?:\.\d*)?|\.\d+)\s*pi|pi|√\s*(?:\d+(?:\.\d*)?|\.\d+)|\d+(?:\.\d*)?|\.\d+)/g;
  for (const match of expanded.matchAll(token)) {
    const expression = match[0].replace(/\s/g, "");
    let number: number;
    if (expression.includes("/")) {
      const [numerator, denominator] = expression.split("/").map(Number);
      number = numerator! / denominator!;
    } else if (expression.includes("√")) {
      const sign = expression.startsWith("-") ? -1 : 1;
      number = sign * Math.sqrt(Number(expression.replace(/[+\-√]/g, "")));
    } else if (expression.includes("pi")) {
      const coefficient = expression.replace("pi", "");
      number = (coefficient === "" || coefficient === "+" ? 1 : coefficient === "-" ? -1 : Number(coefficient)) * Math.PI;
    } else {
      number = Number(expression);
    }
    if (Number.isFinite(number)) values.push(number);
  }
  return values;
}

export function normalizeShortText(value: string) {
  return latinDigits(value.normalize("NFKC"))
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function guidanceFor(diagnosis: AnswerDiagnosis, question?: TestQuestion) {
  const skill = question?.skill ? `«${question.skill}»` : "هذه المهارة";
  const hasChoices = Boolean(question?.choices?.length);
  switch (diagnosis) {
    case "skipped":
      return `اكتبي المعطيات والمطلوب أولًا، ثم ابدئي بأول خطوة في مهارة ${skill}.`;
    case "incomplete":
      return "أعيدي قراءة شرط السؤال وتحققي من كل اختيار صحيح قبل الانتقال.";
    case "extra_choices":
      return "اختبري كل اختيار على حدة بالقاعدة المناسبة.";
    case "wrong":
      return hasChoices
        ? `في مهارة ${skill}: عوّضي الخيار الذي اخترتِه في المعطيات لتري أين يختل الشرط، ثم قارني خطواتك بالشرح أعلاه.`
        : `في مهارة ${skill}: اكتبي القاعدة المستخدمة، وعوّضي المعطيات، ثم تحققي من الناتج بالتعويض.`;
    case "correct":
      return hasChoices
        ? `أحسنتِ. للتثبيت: حلّي السؤال دون النظر إلى الخيارات، ثم تحققي بالتعويض.`
        : `أحسنتِ. ثبّتي مهارة ${skill} بكتابة القاعدة والخطوة التي أوصلتك إلى الإجابة.`;
    case "self_review":
      return "قارني خطواتك بنموذج الإجابة وناقشي موضع الحل مع مساعد مسار عند الحاجة.";
  }
}

/** سؤال واحد، سؤالان، 3 أسئلة، 11 سؤالًا */
function questionCount(value: number) {
  if (value === 1) return "سؤال واحد";
  if (value === 2) return "سؤالين";
  const mod100 = value % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${value} أسئلة`;
  return `${value} سؤالًا`;
}

function responseType(question: TestQuestion) {
  return question.responseType ?? "single_choice";
}
function classifyAnswer(question: TestQuestion, value: string): AnswerDiagnosis {
  const type = responseType(question);
  if (type === "constructed_response") return "self_review";
  if (!value.trim()) return "skipped";
  if (type === "numeric") {
    const actual = parseNumericAnswer(value).sort((a, b) => a - b);
    const expected = [...(question.numericAnswers ?? [])].sort((a, b) => a - b);
    if (!actual.length || actual.length !== expected.length) return "wrong";
    const tolerance = 0.05;
    return actual.every((number, index) => Math.abs(number - expected[index]!) <= tolerance)
      ? "correct"
      : "wrong";
  }
  if (type === "short_text") {
    const answer = normalizeShortText(value);
    const accepted = question.acceptedAnswers?.length
      ? question.acceptedAnswers
      : question.modelAnswer
        ? [question.modelAnswer]
        : [];
    return accepted.some(candidate => normalizeShortText(candidate) === answer)
      ? "correct"
      : "wrong";
  }
  const ids = value ? [value] : [];
  if (answerIsCorrect(question.correctIds, ids)) return "correct";
  const correct = new Set(question.correctIds);
  const selected = new Set(ids);
  const hasExtra = [...selected].some(id => !correct.has(id));
  if (question.multiple && hasExtra) return "extra_choices";
  if (question.multiple && question.correctIds.some(id => !selected.has(id))) return "incomplete";
  return "wrong";
}

function makeAssistantPrompt(
  question: TestQuestion,
  selectedLabels: string[],
  userAnswer: string,
  correctLabels: string[]
) {
  const options = question.choices.map((choice, index) => `${index + 1}. ${choice.label}`).join("\n");
  return [
    "أريد مراجعة هذا السؤال من محاولة تدريبية.",
    `السؤال: ${question.prompt}`,
    question.stimulus ? `المعطيات: ${question.stimulus}` : "",
    options ? `الخيارات:\n${options}` : "",
    `إجابتي: ${responseType(question) === "single_choice" || responseType(question) === "true_false" ? (selectedLabels.join("، ") || "لم أجب") : (userAnswer || "لم أجب")}`,
    question.modelAnswer ? `نموذج الإجابة: ${question.modelAnswer}` : "",
    correctLabels.length ? `الإجابة الصحيحة: ${correctLabels.join("، ")}` : "",
    "اشرح لي الخطوات العملية والقاعدة المستخدمة دون الاكتفاء بذكر النتيجة.",
  ].filter(Boolean).join("\n");
}
function skillName(question: TestQuestion) {
  return question.skill?.trim() || "مهارة غير محددة";
}

export function buildQuizReport(
  questions: TestQuestion[],
  answers: Record<string, string[] | undefined>,
  options: QuizReportOptions = {}
): QuizReport {
  const reviewAllowed = options.reviewAllowed ?? true;
  const computed = questions.map(question => {
    const answerValues = Array.isArray(answers[question.id]) ? answers[question.id] ?? [] : [];
    const userAnswer = answerValues.join(", ");
    const type = responseType(question);
    const subjective = type === "constructed_response";
    const diagnosis = classifyAnswer(question, userAnswer);
    const correct = !subjective && diagnosis === "correct";
    const selectedLabels = question.choices.filter(choice => answerValues.includes(choice.id)).map(choice => choice.label);
    const correctLabels = question.choices.filter(choice => question.correctIds.includes(choice.id)).map(choice => choice.label);
    const item: QuizReportItem = {
      question: {
        id: question.id, prompt: question.prompt, stimulus: question.stimulus,
        figureUrl: question.figureUrl, figureAlt: question.figureAlt,
        skill: skillName(question), difficulty: question.difficulty, unit: question.unit,
        responseType: type, practiceStatus: question.practiceStatus, modelAnswer: question.modelAnswer,
      },
      answered: subjective ? Boolean(userAnswer.trim()) : Boolean(userAnswer.trim()),
      selectedCount: answerValues.length,
      correct,
      subjective,
      diagnosis,
      diagnosisLabel: diagnosisLabels[diagnosis],
      guidance: guidanceFor(diagnosis, question),
    };
    if (reviewAllowed) {
      item.review = {
        choices: question.choices,
        selectedIds: [...answerValues],
        selectedLabels,
        correctIds: [...question.correctIds],
        correctLabels,
        userAnswer: type === "single_choice" || type === "true_false" ? selectedLabels.join("، ") : userAnswer,
        modelAnswer: question.modelAnswer,
        responseType: type,
        explanation: question.explanation || "لا يتوفر شرح لهذا السؤال بعد.",
        assistantPrompt: makeAssistantPrompt(question, selectedLabels, userAnswer, correctLabels),
      };
    }
    return item;
  });

  const gradable = computed.filter(item => !item.subjective);
  const subjective = computed.filter(item => item.subjective);
  const correctCount = gradable.filter(item => item.correct).length;
  const answeredCount = gradable.filter(item => item.answered).length;
  const unansweredCount = gradable.length - answeredCount;
  const incorrectCount = answeredCount - correctCount;
  const skillMap = new Map<string, { total: number; correct: number; answered: number }>();
  questions.forEach((question, index) => {
    if (responseType(question) === "constructed_response") return;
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
    name, total: value.total, correct: value.correct, answered: value.answered,
    unanswered: value.total - value.answered,
    percentage: value.total ? Math.round((value.correct / value.total) * 100) : 0,
  }));
  const recommendations = skills.filter(skill => skill.correct < skill.total).map(
    skill => `راجعي مهارة «${skill.name}» (${questionCount(skill.total)} في هذه المحاولة)، ثم أعيدي التدريب.`
  );
  if (unansweredCount > 0) recommendations.push(`أكملي ${unansweredCount === 1 ? "السؤال المتروك" : `الأسئلة المتروكة (${unansweredCount})`} بعد قراءة المطلوب بهدوء.`);
  if (subjective.length) recommendations.push(`راجعي ذاتيًا الأسئلة الإنشائية (${subjective.length}) بمقارنة خطواتك مع نموذج الإجابة.`);
  if (!recommendations.length && gradable.length) recommendations.push("واصلي إلى عينة جديدة مع كتابة خطوات الحل لاختيار الطريقة بثبات.");

  return {
    reviewAllowed,
    total: gradable.length,
    correctCount,
    incorrectCount,
    answeredCount,
    unansweredCount,
    percentage: gradable.length ? Math.round((correctCount / gradable.length) * 100) : null,
    subjectiveCount: subjective.length,
    subjectiveAnsweredCount: subjective.filter(item => item.answered).length,
    skills,
    recommendations,
    items: reviewAllowed ? computed : [],
  };
}

export { classifyAnswer, diagnosisLabels };
