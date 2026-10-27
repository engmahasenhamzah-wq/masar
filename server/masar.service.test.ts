import { describe, expect, it } from "vitest";
import {
  officialUrl,
  isPublicAddress,
  safeCitationUrl,
  documentLinks,
} from "./masar/safe-web";
import {
  nativeCitations,
  constrainReplyLinks,
  constrainCitationMarkers,
} from "./masar/assistant-service";
import { makePassages } from "./masar/document-indexer";
import { queryTerms } from "./masar/catalog-store";

describe("official source URL boundary", () => {
  it("allows a verified publisher and its subdomains", () =>
    expect(officialUrl("https://pisa2022-questions.oecd.org/").hostname).toBe(
      "pisa2022-questions.oecd.org"
    ));
  it("rejects an unrelated site", () =>
    expect(() => officialUrl("https://example.com/file.pdf")).toThrow());
  it("rejects private-address URLs", () =>
    expect(() => officialUrl("http://127.0.0.1/file.pdf")).toThrow());
  it("rejects credentials on a trusted domain", () =>
    expect(() =>
      officialUrl("https://user:secret@nccd.gov.jo/doc.pdf")
    ).toThrow());
  it("rejects non-HTTP protocols", () =>
    expect(() => officialUrl("file:///etc/passwd")).toThrow());
  it("does not accept a lookalike suffix", () =>
    expect(() => officialUrl("https://nccd.gov.jo.example.com/")).toThrow());
  it("identifies IPv4 private, loopback and metadata addresses", () => {
    for (const value of [
      "10.0.0.1",
      "127.0.0.1",
      "169.254.169.254",
      "172.16.0.1",
      "192.168.1.2",
    ])
      expect(isPublicAddress(value)).toBe(false);
    expect(isPublicAddress("8.8.8.8")).toBe(true);
  });
  it("rejects private IPv6 and mapped private IPv4", () => {
    for (const value of ["::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])
      expect(isPublicAddress(value)).toBe(false);
  });
  it("requires HTTPS for clickable citation links", () => {
    expect(safeCitationUrl("javascript:alert(1)")).toBeNull();
    expect(safeCitationUrl("http://nccd.gov.jo/")).toBeNull();
    expect(safeCitationUrl("https://nccd.gov.jo/")).toBe(
      "https://nccd.gov.jo/"
    );
  });
});

describe("provenance from actual native web annotations", () => {
  it("does not treat plain model links as evidence of a web search", () =>
    expect(
      nativeCitations({
        choices: [{ message: { content: "https://example.com/" } }],
      })
    ).toEqual([]));
  it("extracts and deduplicates annotated source URLs", () => {
    const citation = {
      type: "url_citation",
      url_citation: { title: "OECD", url: "https://oecd.org/" },
    };
    expect(
      nativeCitations({
        choices: [
          { message: { metadata: { annotations: [citation, citation] } } },
        ],
      })
    ).toHaveLength(1);
  });
  it("rejects unsafe native annotations", () =>
    expect(
      nativeCitations({
        choices: [
          {
            message: {
              metadata: {
                annotations: [
                  {
                    type: "url_citation",
                    url_citation: { title: "unsafe", url: "http://127.0.0.1/" },
                  },
                ],
              },
            },
          },
        ],
      })
    ).toEqual([]));
  it("removes links not backed by context or native citations", () => {
    const out = constrainReplyLinks(
      "راجع https://unknown.example/book و https://oecd.org/",
      [
        {
          id: "W1",
          title: "OECD",
          url: "https://oecd.org/",
          publisher: "OECD",
          kind: "web",
        },
      ]
    );
    expect(out).not.toContain("https://unknown.example/book");
    expect(out).toContain("https://oecd.org/");
  });
});

describe("passage extraction and deterministic query terms", () => {
  it("labels HTML snippets without fabricating PDF provenance", () => {
    expect(
      makePassages(
        ["نص صفحة ويب تعليمية قابل للاسترجاع. ".repeat(10)],
        "web"
      )[0].locationKind
    ).toBe("web");
  });
  it("does not display unknown citation markers as verified sources", () => {
    const sources = [
      {
        id: "C1",
        title: "كتاب",
        url: "https://nccd.gov.jo/",
        publisher: "NCCD",
        kind: "مصدر",
      },
    ];
    expect(
      constrainCitationMarkers("مرجع [C1] وزعم [C99] و [W4]", sources)
    ).toBe("مرجع [C1] وزعم [مرجع غير متحقق] و [مرجع غير متحقق]");
  });
  it("does not index empty or clearly unreadable pages", () => {
    expect(makePassages(["", "short", "\uFFFD".repeat(200)])).toEqual([]);
  });
  it("preserves PDF page numbers and limits passage size", () => {
    const parts = makePassages([
      "",
      "تدريب رياضي واضح على النسبة المئوية. ".repeat(200),
    ]);
    expect(
      parts.every(part => part.page === 2 && part.content.length <= 2600)
    ).toBe(true);
  });
  it("deduplicates terms and removes common prompt words", () =>
    expect(queryTerms("اشرح النسبة المئوية النسبة الصف السادس")).toEqual([
      "النسبة",
      "المئوية",
      "السادس",
    ]));
});
