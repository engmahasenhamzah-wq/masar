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
  academicYear: "",
  editionYear: "2026",
  editionNumber: "second",
  semester: "1",
  unit: "المعادلات",
  difficultyLevels: ["medium", "advanced"],
  ...overrides,
});

const units = [
  "المعادلات",
  "الدائرة",
  "حساب المثلثات",
  "تطبيقات المثلثات",
] as const;

describe("grade 10 student-book question bank", () => {
  it("keeps the 20 printed items separate from 10 generated, non-official PISA-style exercises", () => {
    const evidence = getBookQuestionEvidence();
    const printed = evidence.filter(item => item.provenance === "printed-source");
    const generated = evidence.filter(
      item => item.provenance === "generated-not-official"
    );
    expect(evidence).toHaveLength(30);
    expect(new Set(evidence.map(item => item.id)).size).toBe(30);
    expect(printed).toHaveLength(20);
    expect(printed.filter(item => item.category === "jordan")).toHaveLength(17);
    expect(printed.filter(item => item.category === "international")).toHaveLength(3);
    expect(generated).toHaveLength(10);
    expect(generated.every(item => item.category === "pisa")).toBe(true);
    expect(
      new Set(printed.map(item => item.sourceSection))
    ).toEqual(
      new Set(["اختبار نهاية الوحدة", "تدريب على الاختبارات الدولية"])
    );
  });

  it("maps the new solutions guide only to matching questions in the first two units", () => {
    const evidence = getBookQuestionEvidence();
    const mapped = evidence.filter(
      item => item.provenance === "printed-source" && item.supportingSolutionGuide
    );
    const expectedPages: Record<string, number> = {
      "g10-s1-u1-jordan-q1": 22,
      "g10-s1-u1-jordan-q2": 22,
      "g10-s1-u1-jordan-q3": 22,
      "g10-s1-u2-jordan-q1": 51,
      "g10-s1-u2-jordan-q2": 51,
      "g10-s1-u2-jordan-q3": 51,
      "g10-s1-u2-jordan-q4": 51,
      "g10-s1-u2-jordan-q5": 52,
      "g10-s1-u2-jordan-q6": 52,
      "g10-s1-u2-international-q15": 54,
    };
    expect(mapped).toHaveLength(10);
    expect(
      Object.fromEntries(
        mapped.map(item => [item.id, item.supportingSolutionGuide?.pdfPage])
      )
    ).toEqual(expectedPages);
    expect(mapped.every(item => ["المعادلات", "الدائرة"].includes(item.unit))).toBe(true);
    expect(mapped.some(item => item.category === "international")).toBe(true);
    expect(mapped.some(item => item.category === "pisa")).toBe(false);
    expect(mapped.every(item => item.supportingSolutionGuide?.academicYear === "2026-2027")).toBe(true);
  });

  it("maps each generated PISA-style exercise to the relevant first- or second-unit solution page only", () => {
    const generated = getBookQuestionEvidence().filter(
      item => item.provenance === "generated-not-official"
    );
    const expectedPages: Record<string, number> = {
      "g10-s1-u1-pisa-generated-q1": 24,
      "g10-s1-u1-pisa-generated-q2": 24,
      "g10-s1-u1-pisa-generated-q3": 17,
      "g10-s1-u1-pisa-generated-q4": 23,
      "g10-s1-u2-pisa-generated-q1": 51,
      "g10-s1-u2-pisa-generated-q2": 34,
      "g10-s1-u2-pisa-generated-q3": 49,
      "g10-s1-u2-pisa-generated-q4": 46,
      "g10-s1-u2-pisa-generated-q5": 36,
      "g10-s1-u2-pisa-generated-q6": 33,
    };
    expect(generated).toHaveLength(10);
    expect(generated.every(item => item.category === "pisa")).toBe(true);
    expect(generated.every(item => ["المعادلات", "الدائرة"].includes(item.unit))).toBe(true);
    expect(
      Object.fromEntries(
        generated.map(item => [item.id, item.supportingSolutionGuide?.pdfPage])
      )
    ).toEqual(expectedPages);
    expect(
      generated.every(
        item => item.supportingSolutionGuide?.academicYear === "2026-2027"
      )
    ).toBe(true);
  });

  it("applies the documented school year only to questions mapped to the solutions guide", () => {
    const documentedUnit = selectBookQuestions(
      makeInput({ unit: "المعادلات", academicYear: "2026-2027" })
    );
    expect(documentedUnit.availableCount).toBe(3);
    expect(documentedUnit.questions).toHaveLength(3);

    const otherUnit = selectBookQuestions(
      makeInput({ unit: "حساب المثلثات", academicYear: "2026-2027" })
    );
    expect(otherUnit.availableCount).toBe(0);
    expect(otherUnit.questions).toHaveLength(0);
    expect(otherUnit.notice).toContain("2026-2027");

    const unspecifiedYear = selectBookQuestions(
      makeInput({ unit: "حساب المثلثات", academicYear: "" })
    );
    expect(unspecifiedYear.availableCount).toBe(4);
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

  it("serves generated PISA-style exercises only for the first two units", () => {
    const expectedCounts: Record<(typeof units)[number], number> = {
      المعادلات: 4,
      الدائرة: 6,
      "حساب المثلثات": 0,
      "تطبيقات المثلثات": 0,
    };
    for (const unit of units) {
      const result = selectBookQuestions(makeInput({ category: "pisa", unit }));
      expect(result.questions).toHaveLength(expectedCounts[unit]);
      expect(result.availableCount).toBe(expectedCounts[unit]);
      expect(result.questions.every(question => question.category === "pisa")).toBe(true);
      expect(
        result.questions.every(
          question => question.practiceStatus === "generated-not-official"
        )
      ).toBe(true);
      if (expectedCounts[unit] === 0) {
        expect(result.notice).toContain("«المعادلات»");
        expect(result.notice).toContain("«الدائرة»");
      } else {
        expect(result.notice).toContain("ليست أسئلة PISA رسمية");
      }
    }
  });

  it("uses four choices, one verified answer, and the advanced level for every generated exercise", () => {
    const expectedAnswers: Record<string, string> = {
      "g10-s1-u1-pisa-generated-q1": "b",
      "g10-s1-u1-pisa-generated-q2": "a",
      "g10-s1-u1-pisa-generated-q3": "b",
      "g10-s1-u1-pisa-generated-q4": "b",
      "g10-s1-u2-pisa-generated-q1": "b",
      "g10-s1-u2-pisa-generated-q2": "b",
      "g10-s1-u2-pisa-generated-q3": "a",
      "g10-s1-u2-pisa-generated-q4": "c",
      "g10-s1-u2-pisa-generated-q5": "a",
      "g10-s1-u2-pisa-generated-q6": "b",
    };
    const questions = (["المعادلات", "الدائرة"] as const).flatMap(unit =>
      selectBookQuestions(
        makeInput({ category: "pisa", unit, questionCount: 20 })
      ).questions
    );
    expect(questions).toHaveLength(10);
    expect(
      Object.fromEntries(questions.map(question => [question.id, question.correctIds[0]]))
    ).toEqual(expectedAnswers);
    for (const question of questions) {
      expect(question.difficulty).toBe("advanced");
      expect(question.practiceStatus).toBe("generated-not-official");
      expect(question.multiple).toBe(false);
      expect(question.choices).toHaveLength(4);
      expect(question.correctIds).toHaveLength(1);
      expect(question.choices.some(choice => choice.id === question.correctIds[0])).toBe(true);
      expect(question.explanation.trim()).not.toBe("");
      expect(question).not.toHaveProperty("source");
      expect(question).not.toHaveProperty("sourcePage");
      expect(question).not.toHaveProperty("sourceSection");
      expect(question).not.toHaveProperty("sourceGuidePage");
      expect(question).not.toHaveProperty("solutionGuide");
      expect(question).not.toHaveProperty("sourceFile");
      expect(question).not.toHaveProperty("url");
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
    expect(new Set(result.questions.map(question => question.id))).toEqual(new Set([
      "g10-s1-u1-jordan-q1",
      "g10-s1-u1-jordan-q2",
      "g10-s1-u1-jordan-q3",
    ]));
  });

  it("filters by a selected academic year only where the source documents that year", () => {
    const documentedUnit = selectBookQuestions(
      makeInput({ unit: "المعادلات", academicYear: "2026-2027" })
    );
    expect(documentedUnit.availableCount).toBe(3);
    expect(documentedUnit.questions).toHaveLength(3);

    const undocumentedUnit = selectBookQuestions(
      makeInput({ unit: "حساب المثلثات", academicYear: "2026-2027" })
    );
    expect(undocumentedUnit.availableCount).toBe(0);
    expect(undocumentedUnit.questions).toHaveLength(0);
    expect(undocumentedUnit.notice).toContain("2026-2027");

    const noYearFilter = selectBookQuestions(
      makeInput({ unit: "حساب المثلثات", academicYear: "" })
    );
    expect(noYearFilter.availableCount).toBe(4);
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
      expect(question).not.toHaveProperty("solutionGuide");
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

  it("defaults to the highest available level and randomizes a unique question sample and its choices", () => {
    const input = makeInput({
      unit: "المعادلات",
      questionCount: 2,
      difficultyLevels: [],
    });
    const baseline = selectBookQuestions(input, () => 0.999999999);
    const shuffled = selectBookQuestions(input, () => 0);

    expect(baseline.questions).toHaveLength(2);
    expect(baseline.questions.every(question => question.difficulty === "advanced")).toBe(true);
    expect(new Set(shuffled.questions.map(question => question.id)).size).toBe(2);
    expect(shuffled.questions.map(question => question.id)).not.toEqual(
      baseline.questions.map(question => question.id)
    );

    for (const question of shuffled.questions) {
      const original = baseline.questions.find(item => item.id === question.id)!;
      expect(question.choices.map(choice => choice.id).sort()).toEqual(
        original.choices.map(choice => choice.id).sort()
      );
      expect(question.choices.map(choice => choice.id)).not.toEqual(
        original.choices.map(choice => choice.id)
      );
      expect(question.correctIds).toEqual(original.correctIds);
      expect(
        question.correctIds.map(id => question.choices.find(choice => choice.id === id)?.label)
      ).toEqual(
        original.correctIds.map(id => original.choices.find(choice => choice.id === id)?.label)
      );
    }
  });

  it("randomly samples a different eligible item on repeat requests without changing source text", () => {
    const input = makeInput({
      unit: "المعادلات",
      questionCount: 1,
      difficultyLevels: ["advanced"],
    });
    const first = selectBookQuestions(input, () => 0.999999999).questions[0];
    const second = selectBookQuestions(input, () => 0).questions[0];
    expect(first.id).not.toBe(second.id);
    expect(first.prompt).not.toBe("");
    expect(second.prompt).not.toBe("");
  });

  it("shuffles PISA-style questions and choices while preserving the generated marker and correct labels", () => {
    const input = makeInput({
      category: "pisa",
      unit: "الدائرة",
      questionCount: 6,
      difficultyLevels: ["advanced"],
    });
    const originalOrder = selectBookQuestions(input, () => 0.999999999);
    const shuffledOrder = selectBookQuestions(input, () => 0);
    expect(shuffledOrder.questions.map(question => question.id)).not.toEqual(
      originalOrder.questions.map(question => question.id)
    );
    for (const question of shuffledOrder.questions) {
      const original = originalOrder.questions.find(item => item.id === question.id)!;
      expect(question.practiceStatus).toBe("generated-not-official");
      expect(question.choices.map(choice => choice.id).sort()).toEqual(
        original.choices.map(choice => choice.id).sort()
      );
      expect(question.choices.map(choice => choice.id)).not.toEqual(
        original.choices.map(choice => choice.id)
      );
      expect(
        question.correctIds.map(id => question.choices.find(choice => choice.id === id)?.label)
      ).toEqual(
        original.correctIds.map(id => original.choices.find(choice => choice.id === id)?.label)
      );
    }
  });

  it("returns no additions for an unknown skill or for a PISA unit outside the first two", () => {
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
    expect(pisaOptions.notice).toContain("«المعادلات»");
    expect(pisaOptions.notice).toContain("«الدائرة»");

    const bothSemesters = getBookQuestionOptions(
      makeInput({ category: "pisa", semester: "all" })
    );
    expect(bothSemesters.availableCount).toBe(0);
    expect(bothSemesters.notice).toContain("الفصل الأول فقط");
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
      { semester: "all" },
      { editionYear: "2025" },
      { editionNumber: "first" },
      { unit: "الوحدة غير المتاحة" },
    ];
    for (const mismatch of mismatches) {
      const result = selectBookQuestions(makeInput(mismatch));
      expect(result.questions).toHaveLength(0);
      expect(result.availableCount).toBe(0);
      if (mismatch.semester === "2" || mismatch.semester === "all") {
        expect(result.notice).toContain("الفصل الأول فقط");
      } else {
        expect(result.notice).toContain("لم نستخدم مادة من نطاق آخر");
      }
    }
  });
});
