import { describe, expect, it } from "vitest";
import { GRADE10_UNITS as internalUnits } from "../shared/grade10-curriculum";
import {
  GRADE10_UNITS as publicUnits,
  grade10ScopeIsValid,
} from "../shared/grade10-units";
import {
  grade10PassageMatchesUnit,
  normalizeArabicSearch,
} from "./masar/catalog-store";

describe("grade ten verified passage scope", () => {
  it("rejects unknown units and units from another semester", () => {
    expect(grade10ScopeIsValid("المعادلات", "1")).toBe(true);
    expect(grade10ScopeIsValid("المعادلات", "2")).toBe(false);
    expect(grade10ScopeIsValid("الاقترانات", "1")).toBe(false);
    expect(grade10ScopeIsValid("وحدة غير موثقة", "all")).toBe(false);
    expect(grade10ScopeIsValid("الاقترانات", "all")).toBe(true);
  });

  it("public selectors agree with the verified map without carrying source URLs", () => {
    expect(publicUnits).toEqual(
      internalUnits.map(({ id, number, name, semester }) => ({
        id,
        number,
        name,
        semester,
      }))
    );
    expect(
      publicUnits.some(
        unit => "sourceUrl" in unit || "verificationNote" in unit
      )
    ).toBe(false);
  });

  it("normalizes Arabic diacritics before searching extracted PDF text", () => {
    expect(normalizeArabicSearch("اَلْمُعَادَلات")).toBe("المعادلات");
    expect(normalizeArabicSearch("الاقْتِرانات")).toBe("الاقترانات");
  });

  it("limits the 2026 first-semester equations unit to its verified workbook pages", () => {
    const title = "الرياضيات — كتاب التمارين، الصف العاشر، الفصل الدراسي الأول";
    expect(
      grade10PassageMatchesUnit("المعادلات", "1", title, "كتاب تمارين", 6)
    ).toBe(true);
    expect(
      grade10PassageMatchesUnit("المعادلات", "1", title, "كتاب تمارين", 14)
    ).toBe(true);
    expect(
      grade10PassageMatchesUnit("المعادلات", "1", title, "كتاب تمارين", 15)
    ).toBe(false);
  });

  it("does not apply workbook pagination to a student book without a verified page map", () => {
    expect(
      grade10PassageMatchesUnit(
        "المعادلات",
        "1",
        "كتاب الطالب للصف العاشر",
        "كتاب الطالب",
        6
      )
    ).toBe(false);
  });

  it("keeps second-semester student-book units distinct by their printed page starts", () => {
    const title = "كتاب الطالب للصف العاشر، الفصل الدراسي الثاني";
    expect(
      grade10PassageMatchesUnit("الاقترانات", "2", title, "كتاب الطالب", 6)
    ).toBe(true);
    expect(
      grade10PassageMatchesUnit("الاقترانات", "2", title, "كتاب الطالب", 51)
    ).toBe(true);
    expect(
      grade10PassageMatchesUnit("الاقترانات", "2", title, "كتاب الطالب", 52)
    ).toBe(false);
    expect(
      grade10PassageMatchesUnit("الاقترانات", "1", title, "كتاب الطالب", 6)
    ).toBe(false);
  });
});
