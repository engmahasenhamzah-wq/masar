import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  ExternalLink,
  FileWarning,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { useMasar } from "@/contexts/MasarContext";
import StudyScopeFilters from "@/components/masar/StudyScopeFilters";
import {
  academicYearFromSource,
  editionNumberFromSource,
  fileEditionFromSource,
} from "@/lib/study-scope";
import {
  getMasarSources,
  isAbortError,
  MasarApiError,
  type MasarSource,
} from "@/lib/assistant-api";
import "@/styles/sources.css";

type SourceCategory = "jordan" | "pisa" | "international";
type CategoryFilter = SourceCategory | "all";

type SourceRecord = MasarSource & {
  indexedAt?: string | null;
  verificationNote?: string;
};

type GradeCoverage = {
  grade: string;
  sources: number;
  indexed: number;
  verified2026: number;
};

type Coverage = {
  sources: number;
  verified2026: number;
  grades: number;
  indexed: number;
  unreadable: number;
  gradeCoverage: GradeCoverage[];
  notice: string;
};

type SyncRun = {
  foundCount: number;
  indexedCount: number;
  failedCount: number;
  note: string;
};

type AutomaticSync = {
  status: string;
  lastSuccessAt: string | null;
  scheduleRegistered: boolean;
  lastRun: SyncRun | null;
};

type SourcesPayload = {
  sources: SourceRecord[];
  coverage: Record<string, unknown>;
  automaticSync?: unknown;
};

type SourceLibraryProps = {
  compact?: boolean;
  initialCategory?: SourceCategory;
  reviewMode?: boolean;
};

const gradeOptions = Array.from({ length: 12 }, (_, index) =>
  String(index + 1)
);

const categoryLabels: Record<CategoryFilter, string> = {
  all: "كل المصادر",
  jordan: "الأردن",
  pisa: "PISA",
  international: "دولي",
};

const sourceStatusLabels: Record<string, string> = {
  indexed: "مفهرس",
  catalogued: "مرجع فقط",
  unreadable: "تعذرت القراءة",
  failed: "تعذرت القراءة",
};

function asNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function normalizeCoverage(value: Record<string, unknown>): Coverage {
  const gradeCoverage = Array.isArray(value.gradeCoverage)
    ? value.gradeCoverage.reduce<GradeCoverage[]>((rows, item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          return rows;
        }
        const row = item as Record<string, unknown>;
        const grade = asString(row.grade);
        if (!grade) return rows;
        rows.push({
          grade,
          sources: asNumber(row.sources),
          indexed: asNumber(row.indexed),
          verified2026: asNumber(row.verified2026),
        });
        return rows;
      }, [])
    : [];

  return {
    sources: asNumber(value.sources),
    verified2026: asNumber(value.verified2026),
    grades: asNumber(value.grades),
    indexed: asNumber(value.indexed),
    unreadable: asNumber(value.unreadable),
    gradeCoverage,
    notice: asString(value.notice),
  };
}

function normalizeAutomaticSync(value: unknown): AutomaticSync | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const rawLastRun = record.lastRun;
  let lastRun: SyncRun | null = null;
  if (
    rawLastRun &&
    typeof rawLastRun === "object" &&
    !Array.isArray(rawLastRun)
  ) {
    const run = rawLastRun as Record<string, unknown>;
    lastRun = {
      foundCount: asNumber(run.foundCount),
      indexedCount: asNumber(run.indexedCount),
      failedCount: asNumber(run.failedCount),
      note: asString(run.note),
    };
  }

  return {
    status: asString(record.status),
    lastSuccessAt:
      record.lastSuccessAt === null ? null : asString(record.lastSuccessAt),
    scheduleRegistered: record.scheduleRegistered === true,
    lastRun,
  };
}

function normalizeSearch(value: string) {
  return value.trim().toLocaleLowerCase("ar");
}

function normalizeGrade(value: string) {
  const arabicDigits = value.replace(/[٠-٩]/g, digit =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
  );
  const numericMatch = arabicDigits.match(/(?:^|\D)(1[0-2]|[1-9])(?:\D|$)/);
  if (numericMatch) return numericMatch[1];

  const words: Record<string, string> = {
    الأول: "1",
    الاول: "1",
    الثاني: "2",
    الثالث: "3",
    الرابع: "4",
    الخامس: "5",
    السادس: "6",
    السابع: "7",
    الثامن: "8",
    التاسع: "9",
    العاشر: "10",
    الحادي: "11",
    الحاديعشر: "11",
    الثانيعشر: "12",
  };
  const compact = value.replace(/[\sـ]/g, "");
  return words[compact] ?? value;
}

function isSafeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

function formatDate(value: string | null | undefined) {
  if (!value) return "غير متاح";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ar-JO", {
    dateStyle: "medium",
  }).format(date);
}

function sourceStatus(status: string) {
  return sourceStatusLabels[status] ?? "مرجع فقط";
}

function sourceStatusClass(status: string) {
  if (status === "indexed") return "is-indexed";
  if (status === "unreadable" || status === "failed") return "is-unreadable";
  return "is-catalogued";
}

function StatusIcon({ status }: { status: string }) {
  if (status === "indexed")
    return <CheckCircle2 size={15} aria-hidden="true" />;
  if (status === "unreadable" || status === "failed") {
    return <FileWarning size={15} aria-hidden="true" />;
  }
  return <CircleDashed size={15} aria-hidden="true" />;
}

export default function SourceLibrary({
  compact = false,
  initialCategory = "jordan",
  reviewMode = false,
}: SourceLibraryProps) {
  const { studyScope, updateStudyScope } = useMasar();
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const grade = studyScope.grade;
  const [search, setSearch] = useState("");
  const [documentKind, setDocumentKind] = useState("all");
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [coverage, setCoverage] = useState<Coverage | null>(null);
  const [automaticSync, setAutomaticSync] = useState<AutomaticSync | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const loadSources = useCallback(
    async (signal: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const response = await getMasarSources(grade, signal);
        const payload = response as SourcesPayload;
        setSources(payload.sources ?? []);
        setCoverage(normalizeCoverage(payload.coverage ?? {}));
        setAutomaticSync(normalizeAutomaticSync(payload.automaticSync));
      } catch (requestError) {
        if (isAbortError(requestError)) return;
        const message =
          requestError instanceof MasarApiError
            ? requestError.message
            : "تعذر تحميل مكتبة المصادر. أعد المحاولة بعد قليل.";
        setError(message);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [grade]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadSources(controller.signal);
    return () => controller.abort();
  }, [loadSources, reloadToken]);

  const categorySources = useMemo(
    () =>
      category === "all"
        ? sources
        : sources.filter(source => source.category === category),
    [category, sources]
  );

  const documentKinds = useMemo(
    () =>
      Array.from(
        new Set(
          categorySources
            .map(source => source.documentKind.trim())
            .filter(Boolean)
        )
      ).sort((left, right) => left.localeCompare(right, "ar")),
    [categorySources]
  );

  const filteredSources = useMemo(() => {
    const normalizedSearch = normalizeSearch(search);
    return categorySources.filter(source => {
      const matchesSearch =
        !normalizedSearch ||
        normalizeSearch(source.title).includes(normalizedSearch) ||
        normalizeSearch(source.publisher).includes(normalizedSearch);
      const matchesYear =
        !studyScope.academicYear ||
        academicYearFromSource(source) === studyScope.academicYear;
      const matchesEditionYear =
        !studyScope.editionYear ||
        fileEditionFromSource(source) === studyScope.editionYear;
      const sourceEditionNumber = editionNumberFromSource(source);
      const matchesEditionNumber =
        studyScope.editionNumber === "all" ||
        sourceEditionNumber === studyScope.editionNumber;
      const matchesSemester =
        studyScope.semester === "all" ||
        (studyScope.semester === "1" && /الأول|الاول/.test(source.semester)) ||
        (studyScope.semester === "2" && /الثاني/.test(source.semester));
      const matchesDocument =
        documentKind === "all" || source.documentKind === documentKind;
      return (
        matchesSearch &&
        matchesYear &&
        matchesEditionYear &&
        matchesEditionNumber &&
        matchesSemester &&
        matchesDocument
      );
    });
  }, [categorySources, documentKind, search, studyScope]);

  const gradeGaps = useMemo(() => {
    const covered = new Set(
      categorySources
        .filter(source => source.grade)
        .map(source => normalizeGrade(source.grade))
    );
    return gradeOptions.filter(option => !covered.has(option));
  }, [categorySources]);

  const resetFilters = () => {
    setSearch("");
    setDocumentKind("all");
  };

  const handleRetry = () => setReloadToken(token => token + 1);

  return (
    <section
      className={`sources-library${compact ? " is-compact" : ""}`}
      aria-busy={loading}
      aria-labelledby="source-library-title"
    >
      <div className="sources-library-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> فهرس المصادر
          </div>
          <h2 id="source-library-title">
            {reviewMode ? "مراجعة بيانات المناهج والمراجع" : compact ? "مصادر يمكن الرجوع إليها" : "مكتبة الأصول التعليمية"}
          </h2>
          <p>
            {compact
              ? "تفاصيل مرجعية للمراجعة في هذه المساحة فقط؛ لا يعني وجود السجل أن نص الكتاب كاملًا مفهرس."
              : "اعرض بيانات المصدر وحالته وروابطه الأصلية؛ لا يعني وجود المرجع أن النص كاملًا محفوظ محليًا."}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-small sources-refresh"
          onClick={handleRetry}
          disabled={loading}
          aria-label="إعادة تحميل المصادر"
        >
          <RefreshCw size={16} aria-hidden="true" />
          إعادة تحميل
        </button>
      </div>

      <div className="sources-tabs" role="tablist" aria-label="فئة المصدر">
        {(Object.keys(categoryLabels) as CategoryFilter[]).map(item => (
          <button
            type="button"
            role="tab"
            key={item}
            id={`source-tab-${item}`}
            aria-selected={category === item}
            aria-controls="source-results"
            className="sources-tab"
            onClick={() => setCategory(item)}
          >
            {categoryLabels[item]}
          </button>
        ))}
      </div>

      <div className="sources-filters" aria-label="فلاتر مراجعة المصادر">
        <StudyScopeFilters
          value={studyScope}
          onChange={updateStudyScope}
          idPrefix="source-review-scope"
          compact
        />
        <label
          className="sources-field sources-search-field"
          htmlFor="source-search"
        >
          <span>بحث في العنوان أو الناشر</span>
          <span className="sources-input-wrap">
            <Search size={17} aria-hidden="true" />
            <input
              id="source-search"
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="مثال: وزارة التربية"
              autoComplete="off"
            />
          </span>
        </label>
        <label className="sources-field" htmlFor="source-kind">
          <span>نوع الوثيقة</span>
          <span className="sources-select-wrap">
            <select
              id="source-kind"
              value={documentKind}
              onChange={event => setDocumentKind(event.target.value)}
            >
              <option value="all">كل الأنواع</option>
              {documentKinds.map(kind => (
                <option value={kind} key={kind}>
                  {kind}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </label>
      </div>

      {loading && (
        <div
          className="sources-state sources-loading"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="sources-spinner" size={24} aria-hidden="true" />
          <div>
            <strong>جارٍ تحميل فهرس المصادر…</strong>
            <p>نقرأ بيانات الأصول المنشورة وحالة الفهرسة.</p>
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="sources-state sources-error" role="alert">
          <AlertCircle size={23} aria-hidden="true" />
          <div>
            <strong>تعذر تحميل المكتبة</strong>
            <p>{error}</p>
            <button
              type="button"
              className="btn btn-danger btn-small"
              onClick={handleRetry}
            >
              <RefreshCw size={15} aria-hidden="true" />
              إعادة المحاولة
            </button>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          {coverage && (
            <CoverageSummary
              coverage={coverage}
              automaticSync={automaticSync}
              gradeGaps={gradeGaps}
              compact={compact}
            />
          )}

          <div
            className="sources-results-head"
            id="source-results"
            role="status"
            aria-live="polite"
          >
            <div>
              <span className="sources-results-kicker">النتائج الحالية</span>
              <strong>{filteredSources.length} مصدر</strong>
            </div>
            {(search || documentKind !== "all") && (
              <button
                type="button"
                className="sources-reset"
                onClick={resetFilters}
              >
                إعادة ضبط الفلاتر
              </button>
            )}
          </div>

          {sources.length === 0 ? (
            <div className="sources-state sources-empty" role="status">
              <ShieldCheck size={28} aria-hidden="true" />
              <h3>لا توجد مصادر بعد</h3>
              <p>
                يجري الاستيراد التلقائي للمصادر الحقيقية لهذا الفهرس. لا حاجة
                إلى إدراجها يدويًا من المعلم.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={handleRetry}
              >
                <RefreshCw size={15} aria-hidden="true" />
                فحص جديد
              </button>
            </div>
          ) : filteredSources.length === 0 ? (
            <div className="sources-state sources-empty" role="status">
              <Search size={28} aria-hidden="true" />
              <h3>لا توجد مصادر مطابقة</h3>
              <p>جرّب فئة أو صفًا أو سنة طبعة أو نوع وثيقة مختلفًا.</p>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={resetFilters}
              >
                إعادة ضبط الفلاتر
              </button>
            </div>
          ) : (
            <div className="sources-grid">
              {filteredSources.map(source => (
                <SourceCard key={source.id} source={source} scope={studyScope} />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function CoverageSummary({
  coverage,
  automaticSync,
  gradeGaps,
  compact,
}: {
  coverage: Coverage;
  automaticSync: AutomaticSync | null;
  gradeGaps: string[];
  compact: boolean;
}) {
  return (
    <section
      className="sources-coverage"
      aria-labelledby="sources-coverage-title"
    >
      <div className="sources-coverage-heading">
        <div>
          <span className="sources-results-kicker">الصورة العامة</span>
          <h3 id="sources-coverage-title">ملخص التغطية والفجوات</h3>
        </div>
        <span className="sources-coverage-badge">
          <CalendarCheck2 size={15} aria-hidden="true" />
          بيانات الفهرس
        </span>
      </div>
      <div className="sources-metrics">
        <div>
          <span>سجلات المصادر</span>
          <strong>{coverage.sources}</strong>
        </div>
        <div>
          <span>موثّقة الطبعة 2026</span>
          <strong>{coverage.verified2026}</strong>
        </div>
        <div>
          <span>صفوف لها تغطية</span>
          <strong>{coverage.grades}</strong>
        </div>
        <div>
          <span>قابل للاسترجاع</span>
          <strong>{coverage.indexed}</strong>
        </div>
        <div>
          <span>تعذرت قراءته</span>
          <strong>{coverage.unreadable}</strong>
        </div>
      </div>
      <div className="sources-coverage-details">
        <p>
          <strong>الفجوات الحالية:</strong>{" "}
          {gradeGaps.length
            ? `لا يظهر مصدر في الصفوف ${gradeGaps.join("، ")} ضمن الفئة المختارة.`
            : "تظهر مصادر في كل الصفوف 1–12 ضمن الفئة المختارة."}
        </p>
        {coverage.notice && <p>{coverage.notice}</p>}
        {automaticSync ? (
          <div className="sources-sync-note">
            <span className="sources-sync-dot" aria-hidden="true" />
            <div>
              <strong>
                {automaticSync.scheduleRegistered
                  ? "التحديث المستمر مسجّل"
                  : "التحديث المستمر غير مسجّل"}
              </strong>
              <span>
                {automaticSync.scheduleRegistered
                  ? `آخر نجاح: ${formatDate(automaticSync.lastSuccessAt)}`
                  : "يتطلب التحديث المستمر نشر الخدمة وتسجيل الجدولة."}
              </span>
              {automaticSync.lastRun && !compact && (
                <span>
                  آخر تشغيل: عُثر على {automaticSync.lastRun.foundCount}، وفُهرس{" "}
                  {automaticSync.lastRun.indexedCount}، وتعذّر{" "}
                  {automaticSync.lastRun.failedCount}.
                  {automaticSync.lastRun.note
                    ? ` ${automaticSync.lastRun.note}`
                    : ""}
                </span>
              )}
            </div>
          </div>
        ) : (
          <p className="sources-sync-missing">
            معلومات التحديث المستمر غير متاحة في هذه الاستجابة.
          </p>
        )}
      </div>
    </section>
  );
}

function SourceCard({
  source,
  scope,
}: {
  source: SourceRecord;
  scope: import("@/contexts/MasarContext").StudyScope;
}) {
  const safeUrl = isSafeHttpsUrl(source.url);
  const params = new URLSearchParams({
    grade: scope.grade,
    academicYear: scope.academicYear,
    editionYear: scope.editionYear,
    editionNumber: scope.editionNumber,
    semester: scope.semester,
    unit: scope.unit,
  });
  const assistantHref = `/assistant?${params.toString()}`;

  return (
    <article className="source-card">
      <div className="source-card-topline">
        <span className="tag is-olive">{categoryLabels[source.category]}</span>
        <span
          className={`source-status ${sourceStatusClass(source.contentStatus)}`}
        >
          <StatusIcon status={source.contentStatus} />
          {sourceStatus(source.contentStatus)}
        </span>
      </div>
      <h3>{source.title}</h3>
      <p className="source-publisher">{source.publisher}</p>

      <dl className="source-details">
        <div>
          <dt>الصف</dt>
          <dd>{source.grade || "غير محدد"}</dd>
        </div>
        <div>
          <dt>الفصل</dt>
          <dd>{source.semester || "غير محدد"}</dd>
        </div>
        <div>
          <dt>نوع الوثيقة</dt>
          <dd>{source.documentKind || "غير محدد"}</dd>
        </div>
        <div>
          <dt>سنة الطبعة</dt>
          <dd>{source.editionYear || "غير محددة"}</dd>
        </div>
      </dl>

      <div className="source-evidence">
        <span>إسناد سنة الطبعة</span>
        <p>{source.editionEvidence || "لم يرد إسناد تفصيلي في السجل."}</p>
      </div>

      <div className="source-card-foot">
        <div className="source-checked">
          <CalendarCheck2 size={15} aria-hidden="true" />
          <span>تم التحقق: {formatDate(source.checkedAt)}</span>
        </div>
        <span className="source-card-actions-label">
          {source.indexedAt ? `فُهرس: ${formatDate(source.indexedAt)}` : ""}
        </span>
      </div>

      <div className="source-actions">
        {safeUrl ? (
          <a
            className="btn btn-secondary btn-small"
            href={source.url}
            target="_blank"
            rel="noreferrer noopener"
          >
            <ExternalLink size={15} aria-hidden="true" />
            أصل المصدر
          </a>
        ) : (
          <span className="source-unsafe-link" role="note">
            <FileWarning size={15} aria-hidden="true" />
            رابط الأصل غير متاح بأمان
          </span>
        )}
        <Link className="btn btn-primary btn-small" href={assistantHref}>
          <MessageCircle size={15} aria-hidden="true" />
          ناقش هذا المصدر
        </Link>
      </div>
      {source.verificationNote && (
        <p className="source-verification-note">
          <AlertCircle size={14} aria-hidden="true" />
          {source.verificationNote}
        </p>
      )}
    </article>
  );
}
