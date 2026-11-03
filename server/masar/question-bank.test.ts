import { describe, expect, it } from "vitest";
import type { SelfTestInput } from "../../shared/masar";
import {
  getBookQuestionEvidence,
  getBookQuestionOptions,
  selectBookQuestions,
} from "./question-bank";

const makeInput = (overrides: Partial<SelfTestInput> = {}): SelfTestInput => ({
  category: "jordan",
  questionCount: 20,
  grade: "10",
  academicYear: "2026-2027",
  editionYear: "2026",
  editionNumber: "second",
  semester: "1",
  unit: "المعادلات",
  ...overrides,
});

const units = [
  "المعادلات",
  "الدائرة",
  "حساب المثلثات",
  "تطبيقات المثلثات",
] as const;

describe("grade 10 student-book question bank", () => {
  it("contains 20 unique, source-audited questions in the two documented sections", () => {
    const evidence = getBookQuestionEvidence();
    expect(evidence).toHaveLength(20);
    expect(new Set(evidence.map(item => item.id)).size).toBe(20);
    expect(evidence.filter(item => item.category === "jordan")).toHaveLength(17);
    expect(evidence.filter(item => item.category === "international")).toHaveLength(3);
    expect(evidence.some(item => item.category === "pisa")).toBe(false);
    expect(
      new Set(evidence.map(item => item.sourceSection))
    ).toEqual(
      new Set(["اختبار نهاية الوحدة", "تدريب على الاختبارات الدولية"])
    );
  });

  it("returns only the Jordanian unit-test MCQs belonging to the selected unit", () => {
    const expectedCounts: Record<(typeof units)[number], number> = {
      المعادلات: 3,
      الدائرة: 6,
      "حساب المثلثات": 4,
      "تطبيقات المثلثات": 4,
    };
    for (const unit of units) {
      const result = selectBookQuestions(makeInput({ category: "jordan", unit }));
      expect(result.questions).toHaveLength(expectedCounts[unit]);
      expect(result.questions.every(question => question.category === "jordan")).toBe(true);
      expect(result.questions.every(question => question.unit === unit)).toBe(true);
    }
  });

  it("uses international MCQs only where they are explicitly printed for the selected unit", () => {
    const expectedCounts: Record<(typeof units)[number], number> = {
      المعادلات: 0,
      الدائرة: 1,
      "حساب المثلثات": 0,
      "تطبيقات المثلثات": 2,
    };
    for (const unit of units) {
      const result = selectBookQuestions(
        makeInput({ category: "international", unit })
      );
      expect(result.questions).toHaveLength(expectedCounts[unit]);
      expect(result.questions.every(question => question.category === "international")).toBe(true);
      expect(result.questions.every(question => question.unit === unit)).toBe(true);
    }
  });

  it("keeps the PISA track honestly empty instead of relabeling contextual questions", () => {
    for (const unit of units) {
      const result = selectBookQuestions(makeInput({ category: "pisa", unit }));
      expect(result.questions).toHaveLength(0);
      expect(result.availableCount).toBe(0);
      expect(result.notice).toContain("PISA");
      expect(result.notice).toContain("برج بيزا");
    }
  });

  it("caps a request at available questions and never fills from another unit or track", () => {
    const result = selectBookQuestions(
      makeInput({ category: "jordan", unit: "المعادلات", questionCount: 20 })
    );
    expect(result.requestedCount).toBe(20);
    expect(result.availableCount).toBe(3);
    expect(result.questions).toHaveLength(3);
    expect(result.notice).toContain("المتاح 3 من 20");
    expect(result.questions.map(question => question.id)).toEqual([
      "g10-s1-u1-jordan-q1",
      "g10-s1-u1-jordan-q2",
      "g10-s1-u1-jordan-q3",
    ]);
  });

  it("returns only four-option, single-answer questions with verified keys", () => {
    const allQuestions = units.flatMap(unit =>
      (["jordan", "international"] as const).flatMap(category =>
        selectBookQuestions(makeInput({ category, unit })).questions
      )
    );
    const expectedAnswers: Record<string, string> = {
      "g10-s1-u1-jordan-q1": "c",
      "g10-s1-u1-jordan-q2": "d",
      "g10-s1-u1-jordan-q3": "c",
      "g10-s1-u2-jordan-q1": "c",
      "g10-s1-u2-jordan-q2": "b",
      "g10-s1-u2-jordan-q3": "b",
      "g10-s1-u2-jordan-q4": "d",
      "g10-s1-u2-jordan-q5": "c",
      "g10-s1-u2-jordan-q6": "d",
      "g10-s1-u2-international-q15": "b",
      "g10-s1-u3-jordan-q1": "b",
      "g10-s1-u3-jordan-q2": "d",
      "g10-s1-u3-jordan-q3": "c",
      "g10-s1-u3-jordan-q4": "a",
      "g10-s1-u4-jordan-q1": "d",
      "g10-s1-u4-jordan-q2": "b",
      "g10-s1-u4-jordan-q4": "b",
      "g10-s1-u4-jordan-q5": "c",
      "g10-s1-u4-international-q24": "b",
      "g10-s1-u4-international-q25": "d",
    };
    expect(allQuestions).toHaveLength(20);
    expect(Object.fromEntries(allQuestions.map(question => [question.id, question.correctIds[0]]))).toEqual(expectedAnswers);
    for (const question of allQuestions) {
      expect(["medium", "advanced"]).toContain(question.difficulty);
      expect(question.multiple).toBe(false);
      expect(question.correctIds).toHaveLength(1);
      expect(question.choices).toHaveLength(4);
      expect(question.choices.some(choice => choice.id === question.correctIds[0])).toBe(true);
      expect(question).not.toHaveProperty("source");
      expect(question).not.toHaveProperty("sourceName");
      expect(question).not.toHaveProperty("sourceReference");
      expect(question).not.toHaveProperty("sourcePage");
      expect(question).not.toHaveProperty("sourceSection");
      expect(question).not.toHaveProperty("publisher");
      expect(question).not.toHaveProperty("url");
    }
  });

  it("lists only skills and medium/advanced counts available in the selected unit and track", () => {
    const options = getBookQuestionOptions(
      makeInput({ category: "jordan", unit: "الدائرة" })
    );
    expect(options.availableCount).toBe(6);
    expect(options.skills.length).toBeGreaterThan(0);
    expect(
      options.skills.reduce((sum, item) => sum + item.availableCount, 0)
    ).toBe(6);
    expect(options.difficultyCounts.medium + options.difficultyCounts.advanced).toBe(6);
    expect(options).not.toHaveProperty("source");
    expect(options).not.toHaveProperty("sourcePage");
    expect(options).not.toHaveProperty("url");
  });

  it("describes the chord-length figure with its correct center and projection labels", () => {
    const question = selectBookQuestions(
      makeInput({ category: "jordan", unit: "الدائرة" })
    ).questions.find(item => item.id === "g10-s1-u2-jordan-q2");
    expect(question?.figureAlt).toContain("مركزها C");
    expect(question?.figureAlt).toContain("عند N");
  });

  it("filters questions to the selected skill and difficulty without changing the bank", () => {
    const options = getBookQuestionOptions(
      makeInput({ category: "jordan", unit: "الدائرة" })
    );
    const advancedSkill = options.skills.find(
      item => item.difficultyCounts.advanced > 0
    );
    expect(advancedSkill).toBeDefined();
    const result = selectBookQuestions(
      makeInput({
        category: "jordan",
        unit: "الدائرة",
        skills: [advancedSkill!.name],
        difficultyLevels: ["advanced"],
      })
    );
    expect(result.availableCount).toBe(advancedSkill!.difficultyCounts.advanced);
    expect(result.questions.length).toBe(result.availableCount);
    expect(
      result.questions.every(
        question =>
          question.skill === advancedSkill!.name &&
          question.difficulty === "advanced"
      )
    ).toBe(true);
    expect(result.questions.map(question => question.id)).toEqual([
      "g10-s1-u2-jordan-q3",
    ]);
  });

  it("returns no additions for an unknown skill or for the unverified PISA track", () => {
    const unknownSkill = selectBookQuestions(
      makeInput({ skills: ["مهارة غير موجودة في البنك"] })
    );
    expect(unknownSkill.questions).toHaveLength(0);
    expect(unknownSkill.notice).toContain("المهارات");

    const pisaOptions = getBookQuestionOptions(
      makeInput({ category: "pisa", unit: "تطبيقات المثلثات" })
    );
    expect(pisaOptions.availableCount).toBe(0);
    expect(pisaOptions.skills).toHaveLength(0);
    expect(pisaOptions.notice).toContain("PISA");
  });

  it("excludes ambiguous or invalid items rather than repairing their choices", () => {
    const ids = units.flatMap(unit =>
      selectBookQuestions(makeInput({ category: "jordan", unit })).questions.map(
        question => question.id
      )
    );
    expect(ids).not.toContain("g10-s1-u3-jordan-q5");
    expect(ids).not.toContain("g10-s1-u4-jordan-q3");
  });

  it("rejects counts outside the inclusive 1–20 range", () => {
    for (const questionCount of [0, 21]) {
      let caught: unknown;
      try {
        selectBookQuestions(makeInput({ questionCount }));
      } catch (error) {
        caught = error;
      }
      expect(caught).toMatchObject({ statusCode: 400 });
    }
  });

  it("does not serve another grade, semester, year, or edition as a substitute", () => {
    const mismatches: Partial<SelfTestInput>[] = [
      { grade: "9" },
      { semester: "2" },
      { editionYear: "2025" },
      { editionNumber: "first" },
      { unit: "الوحدة غير المتاحة" },
    ];
    for (const mismatch of mismatches) {
      const result = selectBookQuestions(makeInput(mismatch));
      expect(result.questions).toHaveLength(0);
      expect(result.availableCount).toBe(0);
      expect(result.notice).toContain("لم نستخدم مادة من نطاق آخر");
    }
  });
});
