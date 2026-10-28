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
