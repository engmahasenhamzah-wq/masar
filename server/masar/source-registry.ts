import type { SourceSeed } from "./catalog-store";
import manifest from "./source-manifest.json";

// Generated from the completed, source-verified research by scripts/compile-source-registry.py.
// Metadata includes mismatched and older editions, explicitly labelled; it does not mean all 2026 PDFs are available.
export const SOURCE_MANIFEST = manifest as SourceSeed[];
export const CATALOG_ROOTS = [
  {
    url: "https://nccd.gov.jo/Ar/Pages/textbooks",
    publisher: "المركز الوطني لتطوير المناهج",
    category: "jordan" as const,
  },
  {
    url: "https://pisa2022-questions.oecd.org/",
    publisher: "OECD",
    category: "pisa" as const,
  },
  {
    url: "https://www.oecd.org/en/about/programmes/pisa/pisa-test.html",
    publisher: "OECD",
    category: "pisa" as const,
  },
  {
    url: "https://moehrd.gov.jo/ar/node/16967",
    publisher: "وزارة التربية والتعليم وتنمية الموارد البشرية",
    category: "jordan" as const,
  },
];
