import { describe, expect, it } from "vitest";
import {
  extractGeoGebraPlan,
  normalizeGeoGebraEquation,
  validateGeoGebraPlan,
} from "../shared/geogebra";

describe("GeoGebra plan validation", () => {
  it("accepts relations, declared points, and shapes in sequence", () => {
    expect(
      validateGeoGebraPlan({
        reason: "منحنى ونقطتان وقطعة مستقيمة",
        commands: [
          "y = x^2",
          "A=(0,0)",
          "B=(2,4)",
          "Segment(A,B)",
          "Circle(A,2)",
          "Polygon(A,B,A)",
        ],
      })
    ).toBeNull();

    expect(
      validateGeoGebraPlan({
        reason: "منحنى ونقطتان وقطعة مستقيمة",
        commands: [
          "y = x^2",
          "A=(0,0)",
          "B=(2,4)",
          "Segment(A,B)",
          "Circle(A,2)",
          "Polygon(A,B,C)",
        ],
      })
    ).toBeNull();

    expect(
      validateGeoGebraPlan({
        reason: "منحنى ونقطتان وقطعة مستقيمة",
        commands: ["y = x^2", "A=(0,0)", "B=(2,4)", "Segment(A,B)"],
      })
    ).toEqual({
      reason: "منحنى ونقطتان وقطعة مستقيمة",
      commands: ["y=x^2", "A=(0,0)", "B=(2,4)", "Segment(A,B)"],
    });
  });

  it("rejects shapes that guess undeclared points or redeclare points", () => {
    expect(
      validateGeoGebraPlan({
        reason: "شكل",
        commands: ["Segment(A,B)", "A=(0,0)", "B=(1,1)"],
      })
    ).toBeNull();
    expect(
      validateGeoGebraPlan({
        reason: "شكل",
        commands: ["A=(0,0)", "A=(1,1)"],
      })
    ).toBeNull();
    expect(
      validateGeoGebraPlan({
        reason: "شكل",
        commands: ["A=(0,0)", "Circle(A,-2)"],
      })
    ).toBeNull();
  });

  it("allows only the restricted expression grammar", () => {
    expect(
      validateGeoGebraPlan({
        reason: "علاقة",
        commands: ["x^2 + y^2 = 1", "y=sqrt(x)+sin(x)"],
      })
    ).toEqual({
      reason: "علاقة",
      commands: ["x^2+y^2=1", "y=sqrt(x)+sin(x)"],
    });
    for (const command of [
      "Execute(JavaScript('alert(1)'))",
      "RunScript(foo)",
      "URL(https://example.com)",
      "SetValue(A,1)",
      "y=x;RunScript(foo)",
      "y=x,1",
      "y=2x",
      "y=foo(x)",
      "y=1\ny=2",
      "y=1//2",
    ]) {
      expect(
        validateGeoGebraPlan({ reason: "علاقة", commands: [command] })
      ).toBeNull();
    }
  });

  it("enforces command and plan limits", () => {
    expect(
      validateGeoGebraPlan({
        reason: "كثير من الأوامر",
        commands: Array.from({ length: 9 }, (_, index) => `y=x+${index}`),
      })
    ).toBeNull();
    expect(
      validateGeoGebraPlan({
        reason: "أمر طويل",
        commands: [`y=${"x+".repeat(80)}x`],
      })
    ).toBeNull();
  });
});

describe("GeoGebra plan extraction", () => {
  it("extracts only a valid terminal geogebra JSON fence", () => {
    const result = extractGeoGebraPlan(
      'الشرح قبل الرسم.\n```geogebra\n{"reason":"قطع مستقيم","commands":["A=(0,0)","B=(1,1)","Segment(A,B)"]}\n```'
    );
    expect(result).toEqual({
      reply: "الشرح قبل الرسم.",
      plan: {
        reason: "قطع مستقيم",
        commands: ["A=(0,0)", "B=(1,1)", "Segment(A,B)"],
      },
    });
  });

  it("removes an invalid fenced block without exposing it in the reply", () => {
    expect(
      extractGeoGebraPlan(
        'شرح آمن\n```geogebra\n{"reason":"غير صالح","commands":["Execute(foo)"]}\n```'
      )
    ).toEqual({ reply: "شرح آمن" });
  });

  it("does not activate a valid-looking block when text follows it", () => {
    const result = extractGeoGebraPlan(
      'شرح\n```geogebra\n{"reason":"رسم","commands":["y=x"]}\n```\nنص لاحق'
    );
    expect(result.plan).toBeUndefined();
    expect(result.reply).toBe("شرح\nنص لاحق");
  });
});

describe("legacy equation normalization", () => {
  it("keeps the existing y/f(x) compatibility export safe", () => {
    expect(normalizeGeoGebraEquation(" f(x) = ٢ × x − ١ ")).toBe("y=2*x-1");
    expect(normalizeGeoGebraEquation("y=sqrt(x^2)+abs(x)")).toBe(
      "y=sqrt(x^2)+abs(x)"
    );
    expect(normalizeGeoGebraEquation("y=Execute(foo)")).toBeNull();
  });
});
