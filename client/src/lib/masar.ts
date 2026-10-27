export type QuestionCategory = "general" | "international" | "pisa" | "jordan";

export interface Choice {
  id: string;
  label: string;
}

export interface DemoQuestion {
  id: string;
  category: "general";
  prompt: string;
  choices: Choice[];
  correctIds: string[];
  explanation: string;
  skill: string;
  multiple: boolean;
}

export interface CurriculumEntry extends Omit<DemoQuestion, "category"> {
  category: QuestionCategory;
  grade: string;
  unit: string;
  lesson: string;
  difficulty: string;
  sourceName: string;
  sourceReference: string;
  sourceReviewed: boolean;
  published: boolean;
  createdAt: string;
}

/** Original examples for interface preview only; not attributed to PISA or any curriculum. */
export const demoQuestions: DemoQuestion[] = [
  {
    id: "demo-percent",
    category: "general",
    prompt: "كم يساوي ٢٥٪ من ٨٠؟",
    choices: [
      { id: "a", label: "١٠" },
      { id: "b", label: "٢٠" },
      { id: "c", label: "٢٥" },
      { id: "d", label: "٤٠" },
    ],
    correctIds: ["b"],
    explanation: "٢٥٪ تعني ربع الكمية. نحسب ٨٠ ÷ ٤ = ٢٠.",
    skill: "النسب المئوية",
    multiple: false,
  },
  {
    id: "demo-perimeter",
    category: "general",
    prompt: "مستطيل طوله ٩ سم وعرضه ٤ سم. ما محيطه؟",
    choices: [
      { id: "a", label: "١٣ سم" },
      { id: "b", label: "٢٦ سم" },
      { id: "c", label: "٣٦ سم" },
      { id: "d", label: "٧٢ سم" },
    ],
    correctIds: ["b"],
    explanation: "محيط المستطيل = ٢ × (الطول + العرض) = ٢ × (٩ + ٤) = ٢٦ سم.",
    skill: "القياس والهندسة",
    multiple: false,
  },
  {
    id: "demo-prime",
    category: "general",
    prompt: "أيّ العددين أوليان؟ اختر كل الإجابات الصحيحة.",
    choices: [
      { id: "a", label: "٩" },
      { id: "b", label: "١١" },
      { id: "c", label: "١٥" },
      { id: "d", label: "١٧" },
    ],
    correctIds: ["b", "d"],
    explanation: "العددان ١١ و١٧ لا يقبلان القسمة إلا على ١ وعلى نفسيهما.",
    skill: "التفكير العددي",
    multiple: true,
  },
  {
    id: "demo-mean",
    category: "general",
    prompt: "ما المتوسط الحسابي للأعداد ٤ و٦ و٨؟",
    choices: [
      { id: "a", label: "٥" },
      { id: "b", label: "٦" },
      { id: "c", label: "٧" },
      { id: "d", label: "١٨" },
    ],
    correctIds: ["b"],
    explanation: "نجمع الأعداد ثم نقسم المجموع على عددها: (٤ + ٦ + ٨) ÷ ٣ = ٦.",
    skill: "البيانات والإحصاء",
    multiple: false,
  },
];

export function answerIsCorrect(
  correctIds: string[],
  selectedIds: string[]
): boolean {
  if (correctIds.length !== selectedIds.length) return false;
  const selected = new Set(selectedIds);
  return correctIds.every(id => selected.has(id));
}

export function formatArabicNumber(value: number): string {
  return new Intl.NumberFormat("ar-JO").format(value);
}
