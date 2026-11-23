import { describe, expect, it } from "vitest";
import { isSelfTestResponse } from "./assistant-api";
import { buildQuizReport } from "./quiz-report";
import type { TestQuestion } from "../contexts/MasarContext";

const localTrueFalseQuestion: TestQuestion = {
  id: "local-tf-1",
  category: "jordan",
  difficulty: "medium",
  practiceStatus: "local-unofficial",
  responseType: "true_false",
  prompt: "العبارة صحيحة أم خاطئة؟",
  choices: [
    { id: "true", label: "صحيحة" },
    { id: "false", label: "خاطئة" },
  ],
  correctIds: ["true"],
  multiple: false,
  explanation: "اختبري العبارة بالتعويض في العلاقة المعطاة.",
  skill: "التحقق من العبارة",
  unit: "الدائرة",
};

describe("local true/false practice items", () => {
  it("accepts a local true/false item through the student API response validator", () => {
    const response = {
      questions: [localTrueFalseQuestion],
      category: "jordan",
      requestedCount: 1,
      availableCount: 1,
      notice: "تدريب محلي غير رسمي.",
    };
    expect(isSelfTestResponse(response)).toBe(true);

    expect(
      isSelfTestResponse({
        ...response,
        questions: [{ ...localTrueFalseQuestion, choices: [...localTrueFalseQuestion.choices, { id: "c", label: "غير ذلك" }] }],
      }),
    ).toBe(false);
    expect(
      isSelfTestResponse({
        ...response,
        questions: [{ ...localTrueFalseQuestion, correctIds: ["true", "false"] }],
      }),
    ).toBe(false);
  });

  it("grades true/false answers and presents the selected and correct labels for review", () => {
    const report = buildQuizReport(
      [localTrueFalseQuestion],
      { "local-tf-1": ["true"] },
    );
    const item = report.items[0]!;

    expect(report.total).toBe(1);
    expect(report.correctCount).toBe(1);
    expect(report.percentage).toBe(100);
    expect(item.correct).toBe(true);
    expect(item.review?.responseType).toBe("true_false");
    expect(item.review?.selectedLabels).toEqual(["صحيحة"]);
    expect(item.review?.correctLabels).toEqual(["صحيحة"]);
    expect(item.review?.choices).toHaveLength(2);

    const wrong = buildQuizReport(
      [localTrueFalseQuestion],
      { "local-tf-1": ["false"] },
    );
    expect(wrong.correctCount).toBe(0);
    expect(wrong.incorrectCount).toBe(1);
    expect(wrong.percentage).toBe(0);
    expect(wrong.items[0]?.review?.userAnswer).toBe("خاطئة");
  });
});
