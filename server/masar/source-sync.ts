import {
  beginSync,
  finishSync,
  listSources,
  upsertSource,
} from "./catalog-store";
import { SOURCE_MANIFEST, CATALOG_ROOTS } from "./source-registry";
import {
  decodeHtml,
  documentLinks,
  fetchOfficial,
  htmlText,
  officialUrl,
} from "./safe-web";
import { indexDocument } from "./document-indexer";
import type { SourceSeed } from "./catalog-store";
import mysql from "mysql2/promise";

function deriveGrade(title: string): string {
  const match = title.match(
    /(?:الصف\s+)?(الثاني عشر|الحادي عشر|العاشر|التاسع|الثامن|السابع|السادس|الخامس|الرابع|الثالث|الثاني|الأول|الاول)/
  );
  const labels = [
    "الأول",
    "الثاني",
    "الثالث",
    "الرابع",
    "الخامس",
    "السادس",
    "السابع",
    "الثامن",
    "التاسع",
    "العاشر",
    "الحادي عشر",
    "الثاني عشر",
  ];
  return match
    ? String(labels.indexOf(match[1] === "الاول" ? "الأول" : match[1]) + 1)
    : "";
}

function mathDocuments(
  html: string,
  base: string,
  grade: string
): SourceSeed[] {
  return [
    ...html.matchAll(
      /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
    ),
  ]
    .flatMap(match => {
      try {
        const url = officialUrl(
          new URL(decodeHtml(match[1]), base).toString()
        ).toString();
        if (!/\.pdf(?:$|[?#])/i.test(url)) return [];
        const position = match.index ?? 0;
        const context = htmlText(
          html.slice(
            Math.max(0, position - 650),
            position + match[0].length + 200
          )
        );
        const description = `${decodeURIComponent(url)} ${context}`;
        const label = htmlText(match[2])
          .replace(
            /[^\s<>"']*(?:lblType|lvComponent|Root_Storage)[^\s]*["']?>?/gi,
            " "
          )
          .replace(/[<>"']/g, " ")
          .trim();
        // Context can contain another subject's row. Only the file name or link label establishes its subject here.
        if (
          !/الرياضيات|رياضيات|mathematics|maths|math[-_ ]/i.test(
            `${decodeURIComponent(url)} ${label}`
          )
        )
          return [];
        const filename = decodeURIComponent(
          new URL(url).pathname.split("/").at(-1) ?? "وثيقة"
        ).replace(/\.pdf$/i, "");
        const title = (
          label.length > 8 &&
          /رياضيات|mathematics/i.test(label) &&
          !/lblType|lvComponent|[<>"']/i.test(label)
            ? label
            : `الرياضيات — الصف ${grade || "غير محدد"} — ${filename}`
        ).slice(0, 490);
        return [
          {
            title,
            url,
            publisher: "المركز الوطني لتطوير المناهج",
            category: "jordan" as const,
            grade,
            semester: /الفصل.{0,25}(الثاني|ثاني)/.test(context)
              ? "الفصل الثاني"
              : /الفصل.{0,25}(الأول|الاول|أول)/.test(context)
                ? "الفصل الأول"
                : "غير محدد",
            documentKind: /التمارين|تمارين/.test(context)
              ? "كتاب تمارين"
              : /دليل.{0,20}المعلم/.test(context)
                ? "دليل معلم"
                : "وثيقة رياضيات",
            editionYear: "غير متحقق",
            editionEvidence:
              "اكتُشفت من فهرس رسمي تلقائيًا؛ لم تُستنتج سنة الطبعة من مسار الملف أو السنة الدراسية.",
            verificationNote:
              "رابط PDF اكتُشف من سياق رياضيات في فهرس NCCD. تحتاج مطابقة سنة الطبعة من الوثيقة نفسها أو الكتيب الرسمي؛ السنة غير متحققة حتى ذلك.",
          },
        ];
      } catch {
        return [];
      }
    })
    .slice(0, 80);
}

async function discoverCatalogSources(): Promise<SourceSeed[]> {
  const result: SourceSeed[] = [];
  for (const root of CATALOG_ROOTS) {
    try {
      const data = await fetchOfficial(root.url, 3 * 1024 * 1024);
      const html = data.bytes.toString("utf8");
      if (root.category === "jordan") {
        const grades = [
          ...html.matchAll(
            /<a\b[^>]*href\s*=\s*["']([^"']*TextBooksGrade[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi
          ),
        ].map(match => ({
          url: new URL(decodeHtml(match[1]), root.url).toString(),
          grade: deriveGrade(htmlText(match[2])),
        }));
        const unique = [
          ...new Map(grades.map(item => [item.url, item])).values(),
        ].slice(0, 24);
        for (const page of unique) {
          try {
            const data = await fetchOfficial(page.url, 3 * 1024 * 1024);
            result.push(
              ...mathDocuments(
                data.bytes.toString("utf8"),
                page.url,
                page.grade
              )
            );
          } catch {
            /* Another source can still succeed. */
          }
        }
      }
      if (!/nccd\.gov\.jo$/i.test(new URL(root.url).hostname)) {
        for (const link of documentLinks(html, root.url).filter(link => /\.pdf(?:$|[?#])/i.test(link.url) && /رياضيات|mathematics|maths|math\b|released.*(?:items|units)/i.test(`${decodeURIComponent(link.url)} ${link.title}`))) {
          result.push({
            title: link.title,
            url: link.url,
            publisher: root.publisher,
            category: root.category,
            grade: "",
            semester: "غير محدد",
            documentKind: root.category === "pisa" ? "مادة رياضيات محررة من OECD" : "وثيقة رياضيات منشورة من الوزارة",
            editionYear: "غير متحقق",
            editionEvidence: "اكتُشفت تلقائيًا من فهرس الناشر الرسمي؛ اسم الملف أو العام الدراسي ليس دليل الطبعة.",
            verificationNote: `فهرس الإسناد: ${root.url}. يتطلب إسناد سنة الطبعة دليلًا من بيانات الوثيقة؛ لا تعني هذه الوثيقة جمع كل النماذج.`,
          });
        }
      }
      // Dynamic PISA activities remain linked to their official page; a HTML shell is not treated as its question content.
    } catch {
      /* A publisher outage is recorded by final availability and never replaced with fabricated data. */
    }
  }
  return result;
}

export async function syncOfficialSources(
  options: { triggerKind?: string; maxIndex?: number; discover?: boolean } = {}
) {
  if (!process.env.DATABASE_URL) throw new Error("Database is not available");
  const lock = await mysql.createConnection(process.env.DATABASE_URL);
  const [result] = await lock.query<mysql.RowDataPacket[]>(
    "SELECT GET_LOCK('masar_official_source_sync', 0) AS acquired"
  );
  if (result[0]?.acquired !== 1) {
    await lock.end();
    return { alreadyRunning: true, found: 0, indexed: 0, failed: 0 };
  }
  let runId = "";
  let found = 0,
    indexed = 0,
    failed = 0;
  try {
    runId = await beginSync(options.triggerKind ?? "initial-task");
    const discovered =
      options.discover === false ? [] : await discoverCatalogSources();
    // Reviewed manifest metadata overrides lower-confidence live discovery, never the reverse.
    const seeds = [...discovered, ...SOURCE_MANIFEST];
    for (const seed of seeds) {
      try {
        // This one public Drive folder is explicitly linked from the verified Ministry archive. It is metadata-only, never fetched here.
        if (
          seed.url !==
          "https://drive.google.com/drive/folders/0ByJ9ly5VuLQ_Nlh1MzBPTnhPY1k"
        )
          officialUrl(seed.url);
        await upsertSource(seed);
        found++;
      } catch {
        failed++;
      }
    }
    await lock.ping();
    const sources = await listSources();
    const pending = sources
      .filter(source => {
        const url = new URL(source.url);
        const permittedText =
          source.category !== "international" &&
          ((/(^|\.)nccd\.gov\.jo$/i.test(url.hostname) &&
            /\.pdf$/i.test(url.pathname)) ||
            (/(^|\.)oecd\.org$/i.test(url.hostname) &&
              (/\.pdf$/i.test(url.pathname) ||
                /released-items-from/.test(url.pathname))));
        return (
          permittedText &&
          (source.contentStatus !== "indexed" ||
            !source.indexedAt ||
            Date.now() - Date.parse(source.indexedAt) > 7 * 24 * 60 * 60 * 1000)
        );
      })
      .sort(
        (a, b) =>
          Number(a.contentStatus !== "catalogued") -
            Number(b.contentStatus !== "catalogued") ||
          Date.parse(a.checkedAt) - Date.parse(b.checkedAt)
      )
      .slice(0, Math.min(options.maxIndex ?? 40, 100));
    for (let offset = 0; offset < pending.length; offset += 3) {
      // Keep the same database advisory-lock session alive during finite I/O work; this is not an unattended scheduler.
      await lock.ping();
      const statuses: ("indexed" | "unreadable" | "failed")[] = [];
      for (const source of pending.slice(offset, offset + 3)) {
        await lock.ping();
        statuses.push(await indexDocument(source));
        // Respect publisher capacity; never bypass TLS checks or a publisher access failure.
        await new Promise(resolve => setTimeout(resolve, 750));
      }
      indexed += statuses.filter(status => status === "indexed").length;
      failed += statuses.filter(status => status !== "indexed").length;
      console.log(
        `Source indexing progress: ${Math.min(offset + 3, pending.length)}/${pending.length}; indexed ${indexed}; unavailable ${failed}`
      );
    }
    await finishSync(
      runId,
      found,
      indexed,
      failed,
      `فُهرست ${indexed} مصادر في هذه الدفعة، وتعذرت ${failed} ملفات/روابط. لا تعني هذه الدفعة اكتمال جميع كتب ٢٠٢٦ أو النماذج. اكتشاف الفهارس ${options.discover === false ? "لم يُنفذ في هذه الدفعة" : "فُعّل"}.`
    );
    return {
      runId,
      found,
      indexed,
      failed,
      totalSources: sources.length,
      remaining: Math.max(
        0,
        sources.filter(source => source.contentStatus === "catalogued").length -
          pending.length
      ),
    };
  } catch (error) {
    if (runId)
      await finishSync(
        runId,
        found,
        indexed,
        failed + 1,
        "تعذّر إكمال الاستيراد؛ البيانات الموجودة لم تُستبدل بأخرى غير موثقة."
      );
    throw error;
  } finally {
    try {
      await lock.query("SELECT RELEASE_LOCK('masar_official_source_sync')");
    } catch {
      // MySQL releases a session lock when its connection closes; don't turn an already persisted final result into a false failure.
      console.warn("Source sync lock connection was already closed during cleanup.");
    } finally {
      await lock.end().catch(() => undefined);
    }
  }
}
