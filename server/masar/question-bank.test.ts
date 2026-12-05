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
  it("keeps unique provenance records and includes the explicitly local PISA practice bank", () => {
    const evidence = getBookQuestionEvidence();
    expect(evidence).toHaveLength(132);
    expect(new Set(evidence.map(item => item.id)).size).toBe(132);
    expect(evidence.filter(item => item.category === "jordan")).toHaveLength(117);
    expect(evidence.filter(item => item.category === "international")).toHaveLength(5);
    expect(evidence.filter(item => item.category === "pisa")).toHaveLength(10);
    expect(evidence.filter(item => item.provenance === "local-unofficial")).toHaveLength(58);
    expect(evidence.filter(item => item.eligibleCategories.includes("pisa")).map(item => item.id)).toHaveLength(14);
    expect(new Set(evidence.map(item => item.sourceSection))).toEqual(
      new Set(["اختبار نهاية الوحدة", "تدريب على الاختبارات الدولية", "تدريب محلي غير رسمي"])
    );
  });

  it("renders local mathematics digits, variables, and trigonometric ratios in Latin notation", () => {
    const question = selectBookQuestions(
      makeInput({ category: "international", unit: "حساب المثلثات" })
    ).questions.find(item => item.id === "marwa-g10-p13-q9");
    expect(question).toBeDefined();
    expect(question?.prompt).toContain("4 سم");
    expect(question?.prompt).toContain("6 سم");
    expect(question?.prompt).toContain("sin");
    expect(question?.prompt).not.toMatch(/[٠-٩]/);
    expect(question?.choices.some(choice => /[٠-٩]/.test(choice.label))).toBe(false);

    const functionQuestion = selectBookQuestions(
      makeInput({ category: "international", unit: "المعادلات" })
    ).questions.find(item => item.id === "marwa-g10-p7-q11");
    expect(functionQuestion?.prompt).toContain("y = |x − 2| + 3");
    expect(functionQuestion?.prompt).toContain("f(x)=|x|");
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

  it("filters by the indexed school year while retaining the partial question batch", () => {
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
    expect(unspecifiedYear.questions.every(question => question.choices.length === 4 && question.correctIds.length === 1)).toBe(true);
  });

  it("returns only verified Jordanian four-option, single-answer questions in each unit", () => {
    for (const unit of units) {
      const result = selectBookQuestions(makeInput({ category: "jordan", unit }));
      expect(result.questions.length).toBe(Math.min(result.availableCount, 20));
      expect(result.questions.every(question => question.choices.length === 4 && question.correctIds.length === 1 && (!question.responseType || question.responseType === "single_choice"))).toBe(true);
      expect(result.questions.every(question => question.category === "jordan")).toBe(true);
      expect(result.questions.every(question => question.unit === unit)).toBe(true);
    }
  });

  it("uses only four-choice international-section questions in each unit", () => {
    for (const unit of units) {
      const result = selectBookQuestions(
        makeInput({ category: "international", unit })
      );
      expect(result.questions.length).toBe(result.availableCount);
      expect(result.questions.every(question => question.choices.length === 4 && question.correctIds.length === 1 && (!question.responseType || question.responseType === "single_choice"))).toBe(true);
      expect(result.questions.every(question => question.category === "international")).toBe(true);
      expect(result.questions.every(question => question.unit === unit)).toBe(true);
    }
  });

  it("combines eligible four-option Jordanian/international items with non-official PISA practice in the first two units", () => {
    const equations = selectBookQuestions(makeInput({ category: "pisa", unit: "المعادلات" }));
    expect(equations.availableCount).toBeGreaterThan(4);
    expect(equations.questions.every(question => question.choices.length === 4 && question.correctIds.length === 1)).toBe(true);
    expect(equations.questions.filter(question => question.practiceStatus === "generated-not-official").length).toBeGreaterThan(0);
    expect(equations.notice).toContain("تم تجهيز");
    expect(selectBookQuestions(makeInput({ category: "pisa", unit: "الدائرة" })).availableCount).toBeGreaterThan(0);
    for (const unit of ["حساب المثلثات", "تطبيقات المثلثات"]) {
      expect(selectBookQuestions(makeInput({ category: "pisa", unit })).questions.every(question => question.practiceStatus !== "generated-not-official")).toBe(true);
    }
    expect(getBookQuestionEvidence().filter(item => item.category === "pisa").every(item => item.provenance === "generated-not-official")).toBe(true);
  });

  it("excludes flagged rows and never returns teacher-file references in student questions", () => {
    const localQuestions = selectBookQuestions(
      makeInput({ category: "international", unit: "المعادلات", questionCount: 20 })
    ).questions.filter(question => question.practiceStatus === "local-unofficial");
    expect(localQuestions.length).toBeGreaterThan(0);
    const serialized = JSON.stringify(localQuestions);
    for (const excludedId of [
      "hindi-2018-19-p01-q1-5",
      "hindi-2018-19-p02-q1-8",
      "marwa-g10-p5-q5",
      "marwa-g10-p12-q5",
      "marwa-g10-p15-q1",
    ]) expect(serialized).not.toContain(excludedId);
    expect(serialized).not.toContain("local-teacher-bank");
    expect(serialized).not.toContain("sourceFile");
    expect(serialized).not.toContain("printedPage");
  });

  it("never serves open, ambiguous, or two-choice questions in the three practice tracks", () => {
    const questions = units.flatMap(unit =>
      ( ["jordan", "international"] as const).flatMap(category =>
        selectBookQuestions(makeInput({ category, unit, questionCount: 20 })).questions
      )
    );
    expect(questions.every(question => question.choices.length === 4 && question.correctIds.length === 1)).toBe(true);
    expect(questions.every(question => !question.responseType || question.responseType === "single_choice")).toBe(true);
    expect(questions.every(question => !("source" in question) && !("sourceSection" in question) && !("fileName" in question))).toBe(true);
  });

  it("caps a request at available questions and never fills from another unit or track", () => {
    const result = selectBookQuestions(
      makeInput({ category: "jordan", unit: "المعادلات", questionCount: 20 })
    );
    expect(result.requestedCount).toBe(20);
    expect(result.availableCount).toBeGreaterThan(0);
    expect(result.questions).toHaveLength(Math.min(result.availableCount, 20));
    expect(new Set(result.questions.map(question => question.id)).size).toBe(20);
  });

  it("includes only source batches that document the selected year", () => {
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
    expect(noYearFilter.questions.every(question => question.choices.length === 4 && question.correctIds.length === 1)).toBe(true);
  });

  it("returns only four-option, single-answer questions with verified keys", () => {
    const allQuestions = units.flatMap(unit =>
      (["jordan", "international"] as const).flatMap(category => {
        const base = makeInput({ category, unit, questionCount: 20 });
        const options = getBookQuestionOptions(base);
        return options.skills.flatMap(skill =>
          selectBookQuestions({ ...base, skills: [skill.name] }).questions
        );
      })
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
    const mcqs = allQuestions.filter(question => !question.responseType || question.responseType === "single_choice");
    const printedMcqs = mcqs.filter(question => question.id.startsWith("g10-s1-"));
    expect(printedMcqs).toHaveLength(20);
    expect(Object.fromEntries(printedMcqs.map(question => [question.id, question.correctIds[0]]))).toEqual(expectedAnswers);
    for (const question of mcqs) {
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
    expect(options.availableCount).toBeGreaterThan(0);
    expect(options.skills.length).toBeGreaterThan(0);
    expect(
      options.skills.reduce((sum, item) => sum + item.availableCount, 0)
    ).toBe(options.availableCount);
    expect(options.difficultyCounts.medium + options.difficultyCounts.advanced).toBe(options.availableCount);
    expect(options).not.toHaveProperty("source");
    expect(options).not.toHaveProperty("sourcePage");
    expect(options).not.toHaveProperty("url");
  });

  it("describes the chord-length figure with its correct center and projection labels", () => {
    const question = selectBookQuestions(
      makeInput({ category: "jordan", unit: "الدائرة" })
    ).questions.find(item => item.id === "g10-s1-u2-jordan-q2");
    expect(question).toBeDefined();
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
      questionCount: 20,
      difficultyLevels: ["advanced"],
    });
    const baseline = selectBookQuestions(input, () => 0.999999999);
    const shuffled = selectBookQuestions(input, () => 0);

    expect(baseline.questions.length).toBeGreaterThan(1);
    expect(shuffled.questions).toHaveLength(baseline.questions.length);
    expect(baseline.questions.every(question => question.difficulty === "advanced")).toBe(true);
    expect(new Set(shuffled.questions.map(question => question.id)).size).toBe(shuffled.questions.length);
    expect(shuffled.questions.map(question => question.id)).not.toEqual(
      baseline.questions.map(question => question.id)
    );

    for (const question of shuffled.questions) {
      const original = baseline.questions.find(item => item.id === question.id)!;
      expect(question.choices.map(choice => choice.id).sort()).toEqual(
        original.choices.map(choice => choice.id).sort()
      );
      if (question.choices.length) {
        expect(question.choices.map(choice => choice.id)).not.toEqual(original.choices.map(choice => choice.id));
        expect(question.correctIds).toEqual(original.correctIds);
        expect(question.correctIds.map(id => question.choices.find(choice => choice.id === id)?.label)).toEqual(
          original.correctIds.map(id => original.choices.find(choice => choice.id === id)?.label)
        );
      } else {
        expect(question.correctIds).toEqual([]);
      }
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

  it("returns no additions for an unknown skill and keeps source-track items separate from generated PISA material", () => {
    const unknownSkill = selectBookQuestions(
      makeInput({ skills: ["مهارة غير موجودة في البنك"] })
    );
    expect(unknownSkill.questions).toHaveLength(0);
    expect(unknownSkill.notice).toContain("المهارات");

    const pisaOptions = getBookQuestionOptions(
      makeInput({ category: "pisa", unit: "تطبيقات المثلثات" })
    );
    expect(pisaOptions.availableCount).toBeGreaterThan(0);
    expect(pisaOptions.skills.length).toBeGreaterThan(0);
    expect(pisaOptions.notice).toContain("التدريب السياقي");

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
