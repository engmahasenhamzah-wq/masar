import { useEffect, useState } from "react";
import { ChevronDown, CircleHelp, Loader2 } from "lucide-react";
import type { StudyScope } from "@/contexts/MasarContext";
import { getMasarStudyOptions, isAbortError } from "@/lib/assistant-api";
import { labelEdition, type StudyOptions } from "@/lib/study-scope";
import {
  GRADE10_UNITS,
  grade10UnitsForSemester,
} from "@/lib/grade10-curriculum";

type Props = {
  value: StudyScope;
  onChange: (next: StudyScope) => void;
  idPrefix: string;
  compact?: boolean;
  advancedCollapsed?: boolean;
  variant?: "default" | "embedded";
};

const gradeOptions = [
  "10",
  ...Array.from({ length: 9 }, (_, index) => String(index + 1)),
  "11",
  "12",
];

export default function StudyScopeFilters({
  value,
  onChange,
  idPrefix,
  compact = false,
  advancedCollapsed = false,
  variant = "default",
}: Props) {
  const [options, setOptions] = useState<StudyOptions>({
    schoolYears: [],
    editionYears: [],
    editionNumbers: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    void getMasarStudyOptions(value.grade, controller.signal)
      .then(setOptions)
      .catch(requestError => {
        if (!isAbortError(requestError)) {
          setOptions({ schoolYears: [], editionYears: [], editionNumbers: [] });
          setError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [value.grade]);

  const units =
    value.grade !== "10"
      ? []
      : value.semester === "all"
        ? GRADE10_UNITS
        : grade10UnitsForSemester(value.semester);
  const patch = (next: Partial<StudyScope>) => onChange({ ...value, ...next });
  const setSemester = (semester: StudyScope["semester"]) => {
    if (value.grade === "10" && semester === "1")
      patch({
        semester,
        unit: "",
        editionYear: "2026",
        editionNumber: "second",
      });
    else if (value.grade === "10" && semester === "2")
      patch({
        semester,
        unit: "",
        editionYear: "2020-2025",
        editionNumber: "first",
      });
    else patch({ semester, unit: "" });
  };
  const setEditionYear = (editionYear: string) => {
    const editionNumber =
      editionYear === "2026"
        ? "second"
        : editionYear === "2020-2025"
          ? "first"
          : value.editionNumber;
    patch({ editionYear, editionNumber });
  };
  const advancedFields = (
    <div className="study-scope-advanced-grid">
      <label className="study-scope-field" htmlFor={`${idPrefix}-school-year`}>
        <span>العام الدراسي</span>
        <span className="study-scope-select">
          <select
            id={`${idPrefix}-school-year`}
            value={value.academicYear}
            onChange={event => patch({ academicYear: event.target.value })}
          >
            <option value="">غير محدد</option>
            {[
              ...new Set(
                [value.academicYear, ...options.schoolYears].filter(Boolean)
              ),
            ]
              .sort()
              .reverse()
              .map(year => (
                <option key={year} value={year}>
                  {year.replace("-", "–")}
                </option>
              ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
      <label className="study-scope-field" htmlFor={`${idPrefix}-edition-year`}>
        <span>سنة الطبعة في الملف</span>
        <span className="study-scope-select">
          <select
            id={`${idPrefix}-edition-year`}
            value={value.editionYear}
            onChange={event => setEditionYear(event.target.value)}
          >
            <option value="">كل الطبعات المتاحة</option>
            {[
              ...new Set(
                [value.editionYear, ...options.editionYears].filter(Boolean)
              ),
            ]
              .sort((a, b) => b.localeCompare(a))
              .map(year => (
                <option key={year} value={year}>
                  {labelEdition(year)}
                </option>
              ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
      <label
        className="study-scope-field"
        htmlFor={`${idPrefix}-edition-number`}
      >
        <span>رقم الطبعة</span>
        <span className="study-scope-select">
          <select
            id={`${idPrefix}-edition-number`}
            value={value.editionNumber}
            onChange={event =>
              patch({
                editionNumber: event.target
                  .value as StudyScope["editionNumber"],
              })
            }
          >
            <option value="all">أي طبعة</option>
            <option value="first">الأولى / التجريبية</option>
            <option value="second">الثانية</option>
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
    </div>
  );

  return (
    <div
      className={`study-scope-grid${compact ? " is-compact" : ""}${variant === "embedded" ? " study-scope-grid--embedded" : ""}`}
      style={
        variant === "embedded"
          ? {
              padding: 0,
              border: 0,
              borderRadius: 0,
              background: "transparent",
            }
          : undefined
      }
      aria-label="اختيار نطاق الدراسة"
    >
      <label className="study-scope-field" htmlFor={`${idPrefix}-grade`}>
        <span>الصف</span>
        <span className="study-scope-select">
          <select
            id={`${idPrefix}-grade`}
            value={value.grade}
            onChange={event => patch({ grade: event.target.value, unit: "" })}
          >
            {gradeOptions.map(grade => (
              <option key={grade} value={grade}>
                الصف {grade}
              </option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
      <label className="study-scope-field" htmlFor={`${idPrefix}-semester`}>
        <span>الفصل الدراسي</span>
        <span className="study-scope-select">
          <select
            id={`${idPrefix}-semester`}
            value={value.semester}
            onChange={event =>
              setSemester(event.target.value as StudyScope["semester"])
            }
          >
            <option value="all">الفصلان</option>
            <option value="1">الفصل الأول</option>
            <option value="2">الفصل الثاني</option>
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
      <label className="study-scope-field" htmlFor={`${idPrefix}-unit`}>
        <span>الوحدة</span>
        <span className="study-scope-select">
          <select
            id={`${idPrefix}-unit`}
            value={value.unit}
            onChange={event => patch({ unit: event.target.value })}
            disabled={!units.length}
          >
            <option value="">
              {units.length
                ? "اختاري وحدة"
                : "لا تتوفر بيانات وحدة موثقة لهذا النطاق"}
            </option>
            {units.map(unit => (
              <option key={unit.id} value={unit.name}>
                الفصل {unit.semester} · الوحدة {unit.number}: {unit.name}
              </option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
      {advancedCollapsed ? (
        <details className="study-scope-advanced">
          <summary>
            خيارات العام والطبعة المتقدمة{" "}
            <span>
              {value.academicYear || "العام غير محدد"} ·{" "}
              {value.editionYear
                ? labelEdition(value.editionYear)
                : "كل الطبعات"}
            </span>
          </summary>
          {advancedFields}
        </details>
      ) : (
        advancedFields
      )}
      {loading && (
        <p className="study-scope-status" role="status">
          <Loader2 size={14} className="assistant-spin" /> جارٍ تحميل خيارات
          الطبعات
        </p>
      )}
      {error && (
        <p className="study-scope-status is-error" role="status">
          <CircleHelp size={14} /> تعذر تحميل بيانات الفهرس؛ لا نخمن خيارات
          الطبعات.
        </p>
      )}
      {value.grade === "10" && value.semester === "2" && (
        <p className="study-scope-note" role="note">
          المتاح الذي أمكن تدقيقه للفصل الثاني هو ملف طبعة أولى تجريبية 2020
          وإعادات حتى 2025، وليس ملف طبعة 2026. العام الدراسي وسنة الطبعة حقلان
          منفصلان.
        </p>
      )}
      {value.grade === "10" && value.semester === "1" && (
        <p className="study-scope-note" role="note">
          الأسئلة المطبوعة المتاحة هنا للطبعة الثانية 2026/1447 والفصل الأول
          فقط. بيانات كتاب الطالب لا تحدد عامًا دراسيًا منفصلًا؛ دليل الحلول
          المرفق يوثق العام 2026/2027 للوحدتين الأولى والثانية فقط، ولا نعممه
          على بقية الوحدات. عند ترك العام غير محدد تبقى أسئلة الكتاب والبنود
          المحلية غير الرسمية الموسومة متاحة، بما فيها البنود التي لم يثبت عامها؛
          واختيار عام محدد يعرض فقط ما وُثق لذلك العام.
        </p>
      )}
    </div>
  );
}
