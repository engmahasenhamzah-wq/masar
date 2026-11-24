import type { BookPracticeQuestion, LearningCategory } from "../../shared/masar";
import { localTeacherRows } from "./local-teacher-question-bank.data";

type RawTeacherRow = {
  id: string;
  printed_page: number;
  question_number: string | number;
  subpart?: string | null;
  unit: string;
  topic: string;
  response_type: string;
  prompt: string;
  choices: Array<{ id: string; text: string }>;
  correct_answer: string | null;
  explanation: string | null;
  status: string;
  candidateInternational?: boolean;
  candidatePisa?: boolean;
  _source: "monthly" | "final_hindi" | "objective";
  _sourceTitle: string;
  _sourceYear: string;
};

type InternalLocalQuestion = BookPracticeQuestion & {
  additionalCategories: LearningCategory[];
  academicYear: string | null;
  source: {
    documentId: string;
    fileName: string;
    edition: string;
    printedPage: number;
    section: "تدريب محلي غير رسمي";
    questionNumber: string;
  };
};

const unitName = (raw: string) => raw.replace(/^الوحدة\s*[١٢٣٤1-4]+\s*:\s*/, "");
const rawRows = localTeacherRows as unknown as RawTeacherRow[];

const westernDigits: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};
const latinTrigNames: Array<[string, string]> = [
  ["جتا", "cos"], ["جا", "sin"], ["ظتا", "cot"],
  ["ظا", "tan"], ["قتا", "csc"], ["قا", "sec"],
];

function latinizeMathNotation(value: string): string {
  let result = value.replace(/[٠-٩]/g, digit => westernDigits[digit]);
  for (const [arabic, latin] of latinTrigNames) {
    const token = new RegExp(`(^|[^\\p{L}_])${arabic}(?=$|[^\\p{L}_])`, "gu");
    result = result.replace(token, (_match, prefix: string) => `${prefix}${latin}`);
  }
  result = result.replace(/(^|[^\p{L}_])د(?=\s*\()/gu, "$1f");
  for (const [arabic, latin] of [["س", "x"], ["ص", "y"]] as const) {
    const variable = new RegExp(`(^|[^\\p{L}_])${arabic}(?=$|[^\\p{L}_])`, "gu");
    result = result.replace(variable, (_match, prefix: string) => `${prefix}${latin}`);
  }
  return result;
}

export const localTeacherQuestions: InternalLocalQuestion[] = rawRows.map(row => {
  const isChoice = row.response_type === "single_choice" || row.response_type === "multiple_choice" || row.response_type === "true_false";
  const choices = isChoice ? row.choices.map(choice => ({ id: choice.id, label: latinizeMathNotation(choice.text) })) : [];
  const correctIds = isChoice && row.correct_answer
    ? choices.filter(choice => choice.id === row.correct_answer).map(choice => choice.id)
    : [];
  const categories: LearningCategory[] = [];
  if (row.candidateInternational) categories.push("international");
  if (row.candidatePisa) categories.push("pisa");
  const unit = unitName(row.unit);
  const sourceFileName = row._source === "monthly"
    ? "اختبار الشهر الأول المحلي 2018–2019"
    : row._source === "final_hindi"
      ? "اختبار نهاية الفصل المحلي 2018–2019"
      : "بنك أسئلة موضوعية محلي غير رسمي";
  return {
    id: row.id,
    category: "jordan",
    additionalCategories: categories,
    difficulty: "medium",
    practiceStatus: "local-unofficial",
    responseType: row.response_type === "true_false" ? "true_false" : isChoice ? "single_choice" : "constructed_response",
    prompt: latinizeMathNotation(row.prompt),
    choices,
    correctIds,
    multiple: false,
    explanation: isChoice
      ? latinizeMathNotation(row.explanation ?? "تم التحقق من مفتاح الاختيار ضمن المراجعة المحلية.")
      : latinizeMathNotation(row.explanation ?? "هذا السؤال للمراجعة الذاتية، ولا يدخل في الدرجة الآلية."),
    ...(isChoice ? {} : (row.correct_answer ? { modelAnswer: latinizeMathNotation(row.correct_answer) } : {})),
    skill: row.topic,
    unit,
    academicYear: row._sourceYear || null,
    source: {
      documentId: `local-teacher-bank-${row._source}`,
      fileName: sourceFileName,
      edition: row._sourceYear ? `مصدر محلي غير رسمي ${row._sourceYear}` : "مصدر محلي غير رسمي، السنة غير محددة",
      printedPage: row.printed_page,
      section: "تدريب محلي غير رسمي",
      questionNumber: `${row.question_number}${row.subpart ? `-${row.subpart}` : ""}`,
    },
  };
});
