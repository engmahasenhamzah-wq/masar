import { describe, expect, it } from "vitest";
import { answerIsCorrect, demoQuestions } from "../client/src/lib/masar";

describe("Masar original prototype questions", () => {
  it("keeps every supplied example general and explicitly un-attributed", () => {
    expect(demoQuestions).toHaveLength(4);
    expect(
      demoQuestions.every(question => question.category === "general")
    ).toBe(true);
  });
  it("uses unique question and choice identifiers", () => {
    expect(new Set(demoQuestions.map(question => question.id)).size).toBe(
      demoQuestions.length
    );
    for (const question of demoQuestions) {
      expect(new Set(question.choices.map(choice => choice.id)).size).toBe(
        question.choices.length
      );
      expect(
        question.correctIds.every(id =>
          question.choices.some(choice => choice.id === id)
        )
      ).toBe(true);
    }
  });
  it("provides both single-choice and multi-choice interaction examples", () => {
    expect(demoQuestions.some(question => question.multiple)).toBe(true);
    expect(demoQuestions.some(question => !question.multiple)).toBe(true);
  });
});

describe("exact choice scoring", () => {
  it("accepts the one correct option", () =>
    expect(answerIsCorrect(["b"], ["b"])).toBe(true));
  it("rejects an incorrect option", () =>
    expect(answerIsCorrect(["b"], ["a"])).toBe(false));
  it("rejects unanswered questions", () =>
    expect(answerIsCorrect(["b"], [])).toBe(false));
  it("accepts multiple correct options in either order", () =>
    expect(answerIsCorrect(["b", "d"], ["d", "b"])).toBe(true));
  it("rejects partially correct multi-selection", () =>
    expect(answerIsCorrect(["b", "d"], ["b"])).toBe(false));
  it("rejects extra options", () =>
    expect(answerIsCorrect(["b", "d"], ["a", "b", "d"])).toBe(false));
  it("does not count repeated selections as two correct answers", () =>
    expect(answerIsCorrect(["b", "d"], ["b", "b"])).toBe(false));
});
