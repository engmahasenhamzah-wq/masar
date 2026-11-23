import { describe, expect, it } from "vitest";
import { buildQuizReport } from "../client/src/lib/quiz-report";
import type { TestQuestion } from "../client/src/contexts/MasarContext";

const questions: TestQuestion[] = [
  {
    id: "q-single",
    category: "general",
    prompt: "ما ناتج ٢ + ٢؟",
    choices: [
      { id: "a", label: "٣" },
      { id: "b", label: "٤" },
    ],
    correctIds: ["b"],
    multiple: false,
    explanation: "نجمع العددين فنحصل على ٤.",
    skill: "الحساب",
  },
  {
    id: "q-incomplete",
    category: "general",
    prompt: "اختاري العددين الأوليين.",
    choices: [
      { id: "a", label: "٢" },
      { id: "b", label: "٣" },
      { id: "c", label: "٤" },
    ],
    correctIds: ["a", "b"],
    multiple: true,
    explanation: "العددان ٢ و٣ أوليان.",
    skill: "التفكير العددي",
  },
  {
    id: "q-skipped",
    category: "general",
    prompt: "ما محيط المربع؟",
    choices: [{ id: "a", label: "١٦" }],
    correctIds: ["a"],
    multiple: false,
    explanation: "المحيط يساوي أربعة أمثال طول الضلع.",
    skill: "القياس",
  },
  {
    id: "q-extra",
    category: "general",
    prompt: "اختاري كل الكسور الصحيحة.",
    choices: [
      { id: "a", label: "١/٢" },
      { id: "b", label: "٢/٤" },
      { id: "c", label: "٣/٢" },
    ],
    correctIds: ["a", "b"],
    multiple: true,
    explanation: "الكسران متكافئان.",
    skill: "الكسور",
  },
];

describe("deterministic quiz report", () => {
  it("counts correct, incorrect, unanswered, skills, and structural diagnoses", () => {
    const report = buildQuizReport(questions, {
      "q-single": ["b"],
      "q-incomplete": ["a"],
      "q-skipped": [],
      "q-extra": ["a", "b", "c"],
    });

    expect(report).toMatchObject({
      total: 4,
      correctCount: 1,
      incorrectCount: 2,
      answeredCount: 3,
      unansweredCount: 1,
      percentage: 25,
    });
    expect(report.items.map(item => item.diagnosis)).toEqual([
      "correct",
      "incomplete",
      "skipped",
      "extra_choices",
    ]);
    expect(report.skills).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "الحساب",
          total: 1,
          correct: 1,
          percentage: 100,
        }),
        expect.objectContaining({
          name: "التفكير العددي",
          total: 1,
          correct: 0,
          percentage: 0,
        }),
      ])
    );
    expect(report.items[1]?.guidance).toContain("شرط السؤال");
    expect(report.items[1]?.review?.assistantPrompt).toContain(
      "الإجابة الصحيحة"
    );
  });

  it("does not expose item answers or explanations when review is disabled", () => {
    const report = buildQuizReport(
      questions,
      { "q-single": ["a"] },
      { reviewAllowed: false }
    );

    expect(report.reviewAllowed).toBe(false);
    expect(report.items).toEqual([]);
    expect(report.skills[0]).toEqual(
      expect.objectContaining({ total: 1, correct: 0, percentage: 0 })
    );
    expect(JSON.stringify(report)).not.toContain("نجمع العددين");
    expect(JSON.stringify(report)).not.toContain("الإجابة الصحيحة");
  });
});

describe("open-answer grading and self-review", () => {
  const openQuestions: TestQuestion[] = [
    {
      id: "open-numeric",
      category: "jordan",
      responseType: "numeric",
      prompt: "أوجد الجذور.",
      choices: [],
      correctIds: [],
      multiple: false,
      numericAnswers: [-3, 0, 3],
      explanation: "حلل المعادلة ثم ساوِ كل عامل بالصفر.",
      modelAnswer: "الجذور −3، 0، 3.",
      skill: "الجذور",
    },
    {
      id: "open-text",
      category: "jordan",
      responseType: "short_text",
      prompt: "أدخل الكلمة والعدد.",
      choices: [],
      correctIds: [],
      multiple: false,
      acceptedAnswers: ["كِتاب 2026"],
      explanation: "إجابة قصيرة.",
      skill: "الكتابة",
    },
    {
      id: "open-constructed",
      category: "jordan",
      responseType: "constructed_response",
      prompt: "حل وفسر.",
      choices: [],
      correctIds: [],
      multiple: false,
      modelAnswer: "نموذج حل موثق.",
      explanation: "خطوات الحل.",
      skill: "الاستدلال",
    },
  ];

  it("normalizes Arabic numerals and diacritics while keeping constructed work out of automatic scoring", () => {
    const report = buildQuizReport(openQuestions, {
      "open-numeric": ["٠، −٣، ٣"],
      "open-text": ["كتاب   ٢٠٢٦"],
      "open-constructed": ["أكتب خطوات الحل كاملة"],
    });
    expect(report).toMatchObject({
      total: 2,
      correctCount: 2,
      incorrectCount: 0,
      percentage: 100,
      subjectiveCount: 1,
      subjectiveAnsweredCount: 1,
    });
    expect(report.items.map(item => item.diagnosis)).toEqual([
      "correct",
      "correct",
      "self_review",
    ]);
    expect(report.skills.some(skill => skill.name === "الاستدلال")).toBe(false);
    expect(report.items[2]?.review?.modelAnswer).toBe("نموذج حل موثق.");
    expect(report.items[2]?.review?.assistantPrompt).toContain("أكتب خطوات الحل كاملة");
  });

  it("accepts a compact plus-minus root set and marks a constructed-only score as not applicable", () => {
    const numeric = buildQuizReport([openQuestions[0]!], {
      "open-numeric": ["٠، ±٣"],
    });
    expect(numeric.items[0]?.diagnosis).toBe("correct");

    const constructedOnly = buildQuizReport([openQuestions[2]!], {
      "open-constructed": ["أكتب خطوات الحل كاملة"],
    });
    expect(constructedOnly).toMatchObject({
      total: 0,
      percentage: null,
      subjectiveCount: 1,
      subjectiveAnsweredCount: 1,
    });
  });

  it("scores an incorrect numeric/text response only against auto-gradable items", () => {
    const report = buildQuizReport(openQuestions, {
      "open-numeric": ["٠٫٦٤٥"],
      "open-text": ["غير صحيح"],
      "open-constructed": [],
    });
    expect(report).toMatchObject({
      total: 2,
      correctCount: 0,
      incorrectCount: 2,
      unansweredCount: 0,
      percentage: 0,
      subjectiveCount: 1,
      subjectiveAnsweredCount: 0,
    });
    expect(report.items[0]?.review?.modelAnswer).toBe("الجذور −3، 0، 3.");
    const hidden = buildQuizReport(openQuestions, {}, { reviewAllowed: false });
    expect(hidden.items).toEqual([]);
    expect(hidden.subjectiveCount).toBe(1);
  });
});
