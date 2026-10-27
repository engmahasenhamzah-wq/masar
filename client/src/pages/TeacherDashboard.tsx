import { useState } from "react";
import { Link } from "wouter";
import {
  BookOpen,
  Check,
  CircleHelp,
  ClipboardList,
  FileQuestion,
  GraduationCap,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  UsersRound,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { QuestionEditor } from "@/components/masar/QuestionEditor";
import TestBuilder from "@/components/masar/TestBuilder";
import { questionCategoryLabels, useMasar } from "@/contexts/MasarContext";
import type { CurriculumEntry } from "@/lib/masar";

const tabs = [
  { key: "content", label: "الصفوف والأسئلة", Icon: BookOpen },
  { key: "tests", label: "الاختبارات", Icon: ClipboardList },
  { key: "rooms", label: "الغرف", Icon: UsersRound },
  { key: "results", label: "نتائج الطلبة", Icon: FileQuestion },
] as const;

type TeacherTab = (typeof tabs)[number]["key"];

export default function TeacherDashboard() {
  const {
    entries,
    addEntry,
    updateEntry,
    removeEntry,
    pointRules,
    updatePointRules,
  } = useMasar();
  const [tab, setTab] = useState<TeacherTab>("content");
  const [editing, setEditing] = useState<CurriculumEntry | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [notice, setNotice] = useState("");
  const published = entries.filter(entry => entry.published).length;
  const grades = new Set(entries.map(entry => entry.grade).filter(Boolean))
    .size;

  const saveQuestion = (
    entry: Omit<CurriculumEntry, "id" | "createdAt">,
    id?: string
  ) => {
    if (id) updateEntry(id, { ...entry, published: false });
    else addEntry(entry);
    setShowEditor(false);
    setEditing(null);
    setNotice(
      id
        ? "تم تحديث المسودة محليًا؛ أعد مراجعة المصدر ثم انشرها."
        : "أُضيفت المسودة لهذه المعاينة فقط."
    );
  };

  const publish = (entry: CurriculumEntry) => {
    if (
      !entry.published &&
      entry.category !== "general" &&
      (!entry.sourceName || !entry.sourceReference || !entry.sourceReviewed)
    ) {
      setNotice(
        "لا يمكن نشر سؤال منسوب إلى مصدر دون اسم المرجع وتفاصيله وتأكيد مراجعة حديثة."
      );
      return;
    }
    updateEntry(entry.id, { published: !entry.published });
    setNotice(
      entry.published
        ? "أُخفي السؤال من عرض الطلبة."
        : "نُشر السؤال في المعاينة بعد مراجعة المعلم."
    );
  };

  return (
    <SiteFrame active="home">
      <div className="page-container">
        <PageHeading
          eyebrow="لوحة المعلم"
          title="إدارة التعلّم"
          description="أضف الصف والوحدة والدرس والأسئلة والاختبارات. كل التعديلات في ذاكرة هذه المعاينة وليست بيانات منشورة أو محفوظة بشكل دائم."
          aside={
            <span className="tag is-sand">
              <ShieldAlert size={15} /> صلاحيات غير مفعّلة
            </span>
          }
        />
        <div className="workspace-header">
          <div className="workspace-header-copy">
            <span className="track-icon">
              <GraduationCap size={21} />
            </span>
            <div>
              <h2>مساحة المعلم</h2>
              <p>معاينة واجهة الإدارة؛ لا توجد حسابات طلاب أو سجلات نتائج.</p>
            </div>
          </div>
          <Link href="/admin" className="btn btn-secondary btn-small">
            لوحة مدير الموقع
          </Link>
        </div>
        <div className="workspace-grid" aria-label="ملخص معاينة المحتوى">
          <div className="metric-card">
            <span>صفوف بها محتوى</span>
            <strong>{grades}</strong>
          </div>
          <div className="metric-card">
            <span>أسئلة منشورة في الجلسة</span>
            <strong>{published}</strong>
          </div>
          <div className="metric-card">
            <span>نتائج طلاب محفوظة</span>
            <strong>٠</strong>
          </div>
        </div>
        <div
          className="workspace-tabs"
          role="tablist"
          aria-label="أقسام لوحة المعلم"
        >
          {tabs.map(({ key, label, Icon }) => (
            <button
              type="button"
              className="workspace-tab"
              role="tab"
              aria-selected={tab === key}
              key={key}
              onClick={() => {
                setTab(key);
                setNotice("");
              }}
            >
              {label}{" "}
              <Icon
                size={15}
                style={{ verticalAlign: "middle", marginInlineStart: ".2rem" }}
              />
            </button>
          ))}
        </div>
        {notice && (
          <div className="success-message" role="status" aria-live="polite">
            {notice}
          </div>
        )}

        {tab === "content" && (
          <section className="card-stack" style={{ marginTop: "1rem" }}>
            {showEditor ? (
              <QuestionEditor
                key={editing?.id ?? "new-question"}
                initial={editing}
                onSave={saveQuestion}
                onCancel={() => {
                  setShowEditor(false);
                  setEditing(null);
                }}
              />
            ) : (
              <div className="surface-card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h2 style={{ marginBottom: ".2rem" }}>
                      الصفوف والوحدات والأسئلة
                    </h2>
                    <p style={{ margin: 0, color: "var(--muted)" }}>
                      يرتبط كل سؤال بصف ووحدة ودرس ومهارة. لا تُنشر الأسئلة
                      المنهجية قبل توثيق المرجع.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-small"
                    onClick={() => {
                      setEditing(null);
                      setShowEditor(true);
                    }}
                  >
                    <Plus size={17} /> إضافة سؤال
                  </button>
                </div>
              </div>
            )}
            {entries.length === 0 ? (
              <div className="empty-state">
                <BookOpen size={27} />
                <h3>لا توجد أسئلة مضافة</h3>
                <p>
                  ابدأ بإضافة سؤال ومساره وصفه ووحدته. تبقى المسودة محلية إلى أن
                  ينشرها المعلم.
                </p>
              </div>
            ) : (
              <div className="data-list">
                {entries.map(entry => (
                  <article className="data-row" key={entry.id}>
                    <div>
                      <div className="learning-meta">
                        <span
                          className={`tag${entry.category === "general" ? " is-sand" : " is-olive"}`}
                        >
                          {questionCategoryLabels[entry.category]}
                        </span>
                        <span className="tag">
                          {entry.published ? "منشور للمعاينة" : "مسودة"}
                        </span>
                        {entry.grade && (
                          <span className="tag">{entry.grade}</span>
                        )}
                        {entry.unit && (
                          <span className="tag">{entry.unit}</span>
                        )}
                      </div>
                      <h3 style={{ marginTop: ".5rem" }}>{entry.prompt}</h3>
                      <p>
                        المهارة: {entry.skill} · المصدر:{" "}
                        {entry.sourceName || "غير محدد"} · المرجع:{" "}
                        {entry.sourceReference || "لا يوجد"}
                      </p>
                    </div>
                    <div className="data-row-actions">
                      <button
                        className="btn btn-secondary btn-small"
                        type="button"
                        onClick={() => {
                          setEditing(entry);
                          setShowEditor(true);
                        }}
                      >
                        <Pencil size={14} /> تعديل
                      </button>
                      <button
                        className="btn btn-quiet btn-small"
                        type="button"
                        onClick={() => publish(entry)}
                      >
                        {entry.published ? "إخفاء" : "نشر"} <Check size={14} />
                      </button>
                      <button
                        className="btn btn-danger btn-small"
                        type="button"
                        onClick={() => {
                          removeEntry(entry.id);
                          setNotice(
                            "حُذفت المسودة من ذاكرة المعاينة الحالية فقط."
                          );
                        }}
                        aria-label="حذف المسودة"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <div className="inline-notice">
              <CircleHelp size={17} />
              <p>
                يتطلب حفظ المحتوى وإدارة فصول متعددة قاعدة بيانات وحساب معلم
                موثق. تظهر الفلاتر في صفحة التدريب اعتمادًا على المحتوى المنشور
                فقط.
              </p>
            </div>
          </section>
        )}

        {tab === "tests" && (
          <section className="card-stack" style={{ marginTop: "1rem" }}>
            <div className="surface-card">
              <h2>إعدادات الاختبارات</h2>
              <label className="checkbox-line">
                <input
                  type="checkbox"
                  checked={pointRules.allowReview}
                  onChange={event =>
                    updatePointRules({
                      ...pointRules,
                      allowReview: event.target.checked,
                    })
                  }
                />
                <span>أتح للطالب مراجعة إجاباته بعد الاختبار.</span>
              </label>
              <p className="form-help" style={{ marginTop: ".5rem" }}>
                يُطبّق هذا الخيار على الاختبار التجريبي التالي في الجلسة. يلزم
                حفظ الإعداد في قاعدة البيانات للتطبيق الدائم.
              </p>
            </div>
            <TestBuilder />
            <div className="surface-card">
              <h2>مثال الاختبار العام</h2>
              <p style={{ color: "var(--muted)" }}>
                تضم المعاينة أربعة أسئلة رياضية أصلية لا تُنسب لأي منهج. يتوفر
                وضع دون مؤقت ووضع مؤقت مع نتيجة وشرح.
              </p>
              <Link href="/quiz" className="btn btn-secondary">
                فتح الاختبار
              </Link>
            </div>
          </section>
        )}

        {tab === "rooms" && (
          <section className="surface-card" style={{ marginTop: "1rem" }}>
            <h2>إدارة غرف المنافسة</h2>
            <p style={{ color: "var(--muted)" }}>
              أنشئ غرفة خاصة أو راجع رمز الانضمام من واجهة المعاينة. البث
              المباشر والترتيب يحتاجان إلى خدمة خادم فورية.
            </p>
            <Link className="btn btn-secondary" href="/rooms">
              فتح إدارة الغرف <UsersRound size={16} />
            </Link>
          </section>
        )}

        {tab === "results" && (
          <section className="section-block" style={{ marginTop: "1rem" }}>
            <div className="empty-state">
              <FileQuestion size={27} />
              <h3>لا توجد نتائج طلبة</h3>
              <p>
                لا توجد حسابات طلاب أو نتائج حقيقية في النموذج. عند تشغيل قاعدة
                البيانات، ستظهر نتائج الطلبة هنا بصلاحيات المعلم.
              </p>
            </div>
          </section>
        )}
      </div>
    </SiteFrame>
  );
}
