import { describe, expect, it } from "vitest";
import { retrieveDigitalSkillsPassages } from "./digital-skills-catalog";

describe("digital skills catalog", () => {
  it("retrieves the source-backed binary conversion lesson for a digital skills query", () => {
    const passages = retrieveDigitalSkillsPassages("كيف أحول عددًا عشريًا إلى ثنائي؟", "10");
    expect(passages[0]?.title).toContain("البيانات والمعلومات");
    expect(passages[0]?.snippet).toContain("البواقي");
    expect(passages[0]?.page).toBe(10);
  });

  it("retrieves HTML tables separately from the mathematics catalog", () => {
    const passages = retrieveDigitalSkillsPassages("ما الفرق بين th و td في جدول HTML؟", "10");
    expect(passages[0]?.title).toContain("الجداول");
    expect(passages[0]?.snippet).toContain("عنوان الخلية");
  });

  it("does not attach digital lessons to an unrelated math query", () => {
    expect(retrieveDigitalSkillsPassages("حل المعادلة 2x + 3 = 7", "10")).toEqual([]);
  });

  it("does not retrieve grade-ten content for a different grade", () => {
    expect(retrieveDigitalSkillsPassages("ما عاصمة الأردن؟", "8")).toEqual([]);
  });
});
