import { describe, expect, it } from "vitest";
import { redactSourceMetadata } from "./masar/assistant-service";
import type { AssistantSource } from "../shared/masar";

const sources: AssistantSource[] = [
  {
    id: "C1",
    title: "كتاب الرياضيات للصف العاشر الفصل الأول 2026",
    publisher: "المركز الوطني لتطوير المناهج الأردنية",
    url: "https://curriculum.example.invalid/books/grade10.pdf",
    kind: "مقتطف كتاب",
  },
];

describe("student-facing source privacy", () => {
  it("removes source names, publisher, and links defensively", () => {
    const result = redactSourceMetadata(
      "استندت إلى كتاب الرياضيات للصف العاشر الفصل الأول 2026 من المركز الوطني لتطوير المناهج الأردنية. https://curriculum.example.invalid/books/grade10.pdf",
      sources
    );
    expect(result).not.toContain(sources[0]!.title);
    expect(result).not.toContain(sources[0]!.publisher);
    expect(result).not.toContain("https://");
    expect(result).toContain("مرجع تعليمي");
  });
});
