import { and, count, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import {
  learningSources,
  sourcePassages,
  sourceSyncRuns,
  sourceSyncSettings,
} from "../../drizzle/schema";
import { getDb } from "../db";
import type { LearningSource, AssistantSource } from "../../shared/masar";
import { GRADE10_UNITS } from "../../shared/grade10-curriculum";
import { grade10ScopeIsValid } from "../../shared/grade10-units";
import { createHash, randomUUID } from "node:crypto";

export const sha256 = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");
export const cleanSourceTitle = (value: string) =>
  value
    .replace(/[A-Za-z0-9_]*(?:lblType|lvComponent)[A-Za-z0-9_]*["']?>/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[<>"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
export async function database() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة بيانات فهرس المصادر غير متاحة حاليًا.");
  return db;
}

export async function listSources(
  grade = "",
  category = ""
): Promise<LearningSource[]> {
  const db = await database();
  const conditions = [];
  if (grade) conditions.push(eq(learningSources.grade, grade));
  if (["jordan", "pisa", "international"].includes(category))
    conditions.push(
      eq(
        learningSources.category,
        category as "jordan" | "pisa" | "international"
      )
    );
  const rows = await db
    .select()
    .from(learningSources)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(learningSources.grade, learningSources.title)
    .limit(1000);
  return rows.map(row => ({
    ...row,
    title: cleanSourceTitle(row.title),
    checkedAt: row.checkedAt.toISOString(),
    indexedAt: row.indexedAt?.toISOString() ?? null,
  }));
}

export async function catalogStats() {
  const rows = await listSources();
  return {
    sources: rows.length,
    verified2026: rows.filter(
      source => source.editionYear === "2026" && Boolean(source.editionEvidence)
    ).length,
    grades: new Set(
      rows
        .filter(source => source.category === "jordan")
        .map(source => source.grade)
        .filter(Boolean)
    ).size,
    indexed: rows.filter(source => source.contentStatus === "indexed").length,
    unreadable: rows.filter(
      source =>
        source.contentStatus === "unreadable" ||
        source.contentStatus === "failed"
    ).length,
    gradeCoverage: Array.from({ length: 12 }, (_, index) => {
      const grade = String(index + 1);
      const subset = rows.filter(
        source => source.grade === grade && source.category === "jordan"
      );
      return {
        grade,
        sources: subset.length,
        indexed: subset.filter(source => source.contentStatus === "indexed")
          .length,
        verified2026: subset.filter(
          source =>
            source.editionYear === "2026" && Boolean(source.editionEvidence)
        ).length,
      };
    }),
    notice:
      "هذا حصر للمصادر الموجودة، وليس إثباتًا لاكتمال جميع النماذج أو طبعة موحدة لعام ٢٠٢٦. سنة الطبعة تُعرض كما وثقتها الوثيقة؛ لا تساوي بالضرورة العام الدراسي.",
  };
}

export type SourceSeed = Omit<
  LearningSource,
  "id" | "contentStatus" | "checkedAt" | "indexedAt"
>;
export async function upsertSource(seed: SourceSeed) {
  seed = { ...seed, title: cleanSourceTitle(seed.title) };
  const db = await database();
  // A direct textbook PDF is one asset; an index/bulletin can substantiate distinct grade/semester records.
  const url = new URL(seed.url).toString();
  const directBook =
    /\.pdf(?:$|[?#])/i.test(url) &&
    !/^(?:www\.)?moe(?:hrd)?\.gov\.jo$/i.test(new URL(url).hostname);
  const urlHash = sha256(
    directBook
      ? url
      : [url, seed.grade, seed.semester, seed.documentKind, seed.title].join(
          "|"
        )
  );
  const id = `src-${urlHash.slice(0, 24)}`;
  const legacy = await db
    .select({ id: learningSources.id, urlHash: learningSources.urlHash })
    .from(learningSources)
    .where(eq(learningSources.url, seed.url))
    .limit(1);
  if (
    legacy[0]?.urlHash === sha256(seed.url) &&
    legacy[0].urlHash !== urlHash
  ) {
    await db
      .update(learningSources)
      .set({ ...seed, urlHash, checkedAt: new Date() })
      .where(eq(learningSources.id, legacy[0].id));
    return legacy[0].id;
  }
  // This table contains automatic-source records only; teacher-authored questions and corrections use their independent content store.
  await db
    .insert(learningSources)
    .values({
      ...seed,
      id,
      urlHash,
      checkedAt: new Date(),
      contentStatus: "catalogued",
    })
    .onDuplicateKeyUpdate({ set: { ...seed, checkedAt: new Date() } });
  return id;
}

export async function setSourceStatus(
  id: string,
  status: "indexed" | "failed" | "unreadable",
  hash?: string
) {
  const db = await database();
  await db
    .update(learningSources)
    .set({
      contentStatus: status,
      checkedAt: new Date(),
      ...(status === "indexed"
        ? { indexedAt: new Date(), contentHash: hash }
        : {}),
    })
    .where(eq(learningSources.id, id));
}

export async function replacePassages(
  sourceId: string,
  pages: { page: number; content: string; locationKind: "pdf" | "web" }[],
  hash: string
) {
  const db = await database();
  // The new index uses the same deterministic keys; no user authored content is deleted.
  await db.transaction(async tx => {
    await tx
      .delete(sourcePassages)
      .where(eq(sourcePassages.sourceId, sourceId));
    for (let offset = 0; offset < pages.length; offset += 100) {
      const batch = pages.slice(offset, offset + 100).map((passage, index) => ({
        sourceId,
        passageKey: sha256(`${sourceId}:${offset + index}:${passage.page}`),
        page: passage.page,
        locationKind: passage.locationKind,
        content: passage.content,
      }));
      if (batch.length) await tx.insert(sourcePassages).values(batch);
    }
    await tx
      .update(learningSources)
      .set({
        contentStatus: "indexed",
        contentHash: hash,
        indexedAt: new Date(),
        checkedAt: new Date(),
      })
      .where(eq(learningSources.id, sourceId));
  });
}

export function queryTerms(question: string): string[] {
  return [
    ...new Set(
      question
        .replace(/[٠-٩]/g, c => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter(
          term =>
            term.length > 2 &&
            ![
              "اشرح",
              "كيف",
              "أريد",
              "اريد",
              "رياضيات",
              "الصف",
              "المنهج",
              "وما",
              "على",
              "هذا",
              "هذه",
              "what",
              "the",
              "and",
            ].includes(term)
        )
    ),
  ].slice(0, 8);
}

export interface StudyFilters {
  academicYear?: string;
  editionYear?: string;
  editionNumber?: "all" | "first" | "second";
  semester?: "all" | "1" | "2";
  unit?: string;
  category?: "jordan" | "pisa" | "international";
}

export function normalizeArabicSearch(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\uFEFF]/g, "")
    .replace(/[أإآ]/g, "ا")
    .toLocaleLowerCase("ar");
}

export function grade10PassageMatchesUnit(
  unitName: string,
  semester: string,
  documentTitle: string,
  documentKind: string,
  page: number
) {
  const unit = GRADE10_UNITS.find(
    candidate => candidate.name === unitName && candidate.semester === semester
  );
  if (!unit) return false;
  const isWorkbook = /تمارين|workbook/i.test(
    `${documentTitle} ${documentKind}`
  );
  const startPage = isWorkbook ? unit.workbookPage : unit.studentBookPage;
  if (!startPage) return false;
  const nextUnit = GRADE10_UNITS.find(
    candidate =>
      candidate.semester === unit.semester &&
      candidate.number === unit.number + 1
  );
  const nextPage = nextUnit
    ? isWorkbook
      ? nextUnit.workbookPage
      : nextUnit.studentBookPage
    : undefined;
  return page >= startPage && (nextPage === undefined || page < nextPage);
}

export async function retrievePassages(
  question: string,
  grade = "",
  sourceIds: string[] = [],
  filters: StudyFilters = {}
) {
  if (
    grade === "10" &&
    !grade10ScopeIsValid(filters.unit ?? "", filters.semester)
  )
    return [];
  const db = await database();
  const unitTerms = filters.unit ? queryTerms(filters.unit) : [];
  const questionTerms = queryTerms(question);
  const terms = [...new Set([...unitTerms, ...questionTerms])].slice(0, 12);
  if (!terms.length && !sourceIds.length) return [];
  const verifiedGrade10Unit =
    grade === "10" && filters.unit
      ? GRADE10_UNITS.find(
          unit =>
            unit.name === filters.unit &&
            (filters.semester === "all" ||
              !filters.semester ||
              unit.semester === filters.semester)
        )
      : undefined;
  const conditions = [eq(learningSources.contentStatus, "indexed")];
  if (grade) conditions.push(eq(learningSources.grade, grade));
  if (filters.category)
    conditions.push(eq(learningSources.category, filters.category));
  if (sourceIds.length)
    conditions.push(inArray(learningSources.id, sourceIds.slice(0, 6)));
  if (filters.academicYear) {
    const years = filters.academicYear.match(/^(20\d{2})-(20\d{2})$/);
    if (years) {
      const pattern = `%${years[1]}%${years[2]}%`;
      conditions.push(
        or(
          like(learningSources.editionEvidence, pattern),
          like(learningSources.verificationNote, pattern),
          like(learningSources.title, pattern),
          like(learningSources.url, `%${years[1]}-${years[2]}%`)
        )!
      );
    }
  }
  if (filters.semester !== "all" && filters.semester) {
    const semesterWord = filters.semester === "1" ? "الأول" : "الثاني";
    conditions.push(
      or(
        like(learningSources.semester, `%${semesterWord}%`),
        like(learningSources.title, `%${semesterWord}%`)
      )!
    );
  }
  const rows = await db
    .select({ source: learningSources, passage: sourcePassages })
    .from(sourcePassages)
    .innerJoin(learningSources, eq(sourcePassages.sourceId, learningSources.id))
    .where(and(...conditions))
    .limit(1000);
  const editionMatch = (source: (typeof rows)[number]["source"]) => {
    if (!filters.editionYear) return true;
    const primary = source.editionYear.match(/20\d{2}/)?.[0] ?? "";
    if (filters.editionYear === "2020-2025")
      return (
        primary === "2020" &&
        /2025/.test(`${source.editionYear} ${source.editionEvidence}`)
      );
    return primary === filters.editionYear;
  };
  const editionNumberMatch = (source: (typeof rows)[number]["source"]) => {
    if (!filters.editionNumber || filters.editionNumber === "all") return true;
    const fileYear = source.editionYear.match(/20\d{2}/)?.[0] ?? "";
    const evidence = `${source.editionYear} ${source.editionEvidence}`.split(
      /سجل الوزارة|سجل وزارة|كتيّب الوزارة|كتيب الوزارة/,
      1
    )[0];
    if (filters.editionNumber === "first")
      return (
        fileYear !== "2026" &&
        /الطبعة الأولى|طبعة أولى|طبعة اولى|تجريبية/i.test(evidence)
      );
    return fileYear === "2026" && /الطبعة الثانية|طبعة ثانية/i.test(evidence);
  };
  const ranked = rows
    .filter(row => {
      if (!editionMatch(row.source) || !editionNumberMatch(row.source))
        return false;
      if (!verifiedGrade10Unit) return true;
      return grade10PassageMatchesUnit(
        verifiedGrade10Unit.name,
        verifiedGrade10Unit.semester,
        row.source.title,
        row.source.documentKind,
        row.passage.page
      );
    })
    .map(row => ({
      ...row,
      score: terms.reduce((score, term) => {
        const normalizedTerm = normalizeArabicSearch(term);
        if (normalizedTerm.length < 2) return score;
        const normalizedContent = normalizeArabicSearch(row.passage.content);
        const occurrences = normalizedContent.split(normalizedTerm).length - 1;
        return score + (unitTerms.includes(term) ? 3 : 1) * occurrences;
      }, 0),
    }))
    .filter(
      row =>
        Boolean(verifiedGrade10Unit) || row.score > 0 || sourceIds.length > 0
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  return ranked.map(
    ({ source, passage }, index) =>
      ({
        id: `C${index + 1}`,
        sourceId: source.id,
        title: cleanSourceTitle(source.title),
        url: source.url,
        publisher: source.publisher,
        kind: source.category === "jordan" ? "مصدر مناهج" : "نموذج رسمي منشور",
        year: source.editionYear,
        page: passage.locationKind === "pdf" ? passage.page : undefined,
        locationKind: passage.locationKind,
        verificationNote: source.verificationNote,
        snippet: passage.content.slice(0, 2200),
      }) satisfies AssistantSource & { sourceId: string }
  );
}

export async function latestSync() {
  const db = await database();
  const runs = await db
    .select()
    .from(sourceSyncRuns)
    .orderBy(desc(sourceSyncRuns.startedAt))
    .limit(1);
  const successes = await db
    .select()
    .from(sourceSyncRuns)
    .where(inArray(sourceSyncRuns.status, ["success", "partial"]))
    .orderBy(desc(sourceSyncRuns.finishedAt))
    .limit(1);
  const settings = await db
    .select()
    .from(sourceSyncSettings)
    .where(eq(sourceSyncSettings.id, "official-sources"))
    .limit(1);
  return {
    status: runs[0]?.status ?? "not_started",
    lastSuccessAt: successes[0]?.finishedAt?.toISOString() ?? null,
    scheduleRegistered: Boolean(settings[0]?.taskUid),
    lastRun: runs[0]
      ? {
          ...runs[0],
          startedAt: runs[0].startedAt.toISOString(),
          finishedAt: runs[0].finishedAt?.toISOString() ?? null,
        }
      : null,
  };
}

export async function beginSync(triggerKind: string) {
  const db = await database();
  const id = randomUUID();
  await db.insert(sourceSyncRuns).values({
    id,
    status: "running",
    triggerKind,
    note: "استيراد مصادر عامة مع توثيق سنة الطبعة وحالة القراءة",
  });
  return id;
}
export async function finishSync(
  id: string,
  found: number,
  indexed: number,
  failed: number,
  note: string
) {
  const db = await database();
  await db
    .update(sourceSyncRuns)
    .set({
      status: failed ? (indexed ? "partial" : "failed") : "success",
      foundCount: found,
      indexedCount: indexed,
      failedCount: failed,
      note,
      finishedAt: new Date(),
    })
    .where(eq(sourceSyncRuns.id, id));
}
