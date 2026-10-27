import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  CircleHelp,
  Clock3,
  FileQuestion,
  Globe2,
  GraduationCap,
  Lightbulb,
  ListFilter,
} from "lucide-react";
import { Link } from "wouter";
import {
  ArrowLink,
  PageHeading,
  SiteFrame,
} from "@/components/masar/SiteFrame";
import { questionCategoryLabels, useMasar } from "@/contexts/MasarContext";
import type { QuestionCategory } from "@/lib/masar";
import SourceLibrary from "@/components/masar/SourceLibrary";
import "@/styles/sources.css";

const officialTracks: {
  category: QuestionCategory;
  Icon: typeof Globe2;
  summary: string;
}[] = [
  {
    category: "international",
    Icon: Globe2,
    summary: "يجمع النظام النماذج الرسمية المنشورة تلقائيًا مع ناشرها ومرجعها.",
  },
  {
    category: "pisa",
    Icon: Lightbulb,
    summary:
      "مراجع PISA المنشورة تلقائيًا؛ لا يُنسب تدريب عام إلى PISA بلا سند.",
  },
  {
    category: "jordan",
    Icon: GraduationCap,
    summary:
      "فهرسة المنهاج حسب الصف والفصل، مع سنة الطبعة الحقيقية وحالة قراءة كل مصدر.",
  },
];

function ConnectionStateDemo() {
  const [status, setStatus] = useState<"idle" | "loading" | "offline">("idle");
  const simulate = () => {
    setStatus("loading");
    window.setTimeout(() => setStatus("offline"), 900);
  };

  return (
    <section
      className="surface-card"
      aria-labelledby="connection-demo-title"
      style={{ marginTop: "1rem" }}
    >
      <div className="learning-meta">
        <span className="tag">حالات الخدمة</span>
        <span className="tag is-sand">محاكاة الواجهة</span>
      </div>
      <h2
        id="connection-demo-title"
        style={{ margin: ".65rem 0 .2rem", fontFamily: "Cairo, sans-serif" }}
      >
        كيف تظهر حالة الاتصال؟
      </h2>
      <p className="form-help">
        مثال تفاعلي لحالات التحميل والانقطاع؛ هذه المعاينة لا ترسل طلب شبكة.
      </p>
      {status === "loading" && (
        <div className="inline-notice" role="status" aria-live="polite">
          <span className="animate-pulse" aria-hidden="true">
            ●
          </span>
          <p>
            <strong>جارٍ تحميل المحتوى…</strong> يجري عرض مؤشر التحميل التوضيحي.
          </p>
        </div>
      )}
      {status === "offline" && (
        <div className="error-message" role="alert">
          <strong>تعذّر الاتصال بخدمة المحتوى.</strong> هذه حالة محاكاة فقط؛ لا
          تعكس حالة الخادم الفعلية. تعرض مكتبة المصادر حالة اتصال حقيقية.
        </div>
      )}
      {status === "idle" && (
        <div className="inline-notice">
          <CircleHelp size={17} />
          <p>عند غياب الاتصال، يُعرض تنبيه واضح مع خيار إعادة المحاولة.</p>
        </div>
      )}
      <button
        type="button"
        className="btn btn-secondary btn-small"
        style={{ marginTop: ".7rem" }}
        onClick={simulate}
        disabled={status === "loading"}
      >
        {status === "offline" ? "محاكاة إعادة المحاولة" : "جرّب حالة التحميل"}
      </button>
    </section>
  );
}

export default function Training() {
  const { entries, startQuiz, practiceTests } = useMasar();
  const [, navigate] = useLocation();
  const [gradeFilter, setGradeFilter] = useState("all");
  const [unitFilter, setUnitFilter] = useState("all");
  const [lessonFilter, setLessonFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [skillFilter, setSkillFilter] = useState("all");
  const publicEntries = entries.filter(entry => entry.published);
  const grades = useMemo(
    () => [...new Set(publicEntries.map(entry => entry.grade).filter(Boolean))],
    [entries]
  );
  const units = useMemo(
    () => [...new Set(publicEntries.map(entry => entry.unit).filter(Boolean))],
    [entries]
  );
  const skills = useMemo(
    () => [...new Set(publicEntries.map(entry => entry.skill).filter(Boolean))],
    [entries]
  );
  const lessons = useMemo(
    () => [
      ...new Set(publicEntries.map(entry => entry.lesson).filter(Boolean)),
    ],
    [entries]
  );
  const filtered = publicEntries.filter(
    entry =>
      (gradeFilter === "all" || entry.grade === gradeFilter) &&
      (unitFilter === "all" || entry.unit === unitFilter) &&
      (lessonFilter === "all" || entry.lesson === lessonFilter) &&
      (difficultyFilter === "all" || entry.difficulty === difficultyFilter) &&
      (skillFilter === "all" || entry.skill === skillFilter)
  );
  const filteredTests = practiceTests.filter(
    test =>
      (gradeFilter === "all" || test.grade === gradeFilter) &&
      (unitFilter === "all" || test.unit === unitFilter) &&
      (difficultyFilter === "all" || test.difficulty === difficultyFilter) &&
      (skillFilter === "all" || test.skill === skillFilter)
  );
  const availableByTrack = (category: QuestionCategory) =>
    filtered.filter(entry => entry.category === category);
  const begin = (mode: "practice" | "timed") => {
    startQuiz(mode);
    navigate("/quiz");
  };

  return (
    <SiteFrame active="training">
      <div className="page-container">
        <PageHeading
          eyebrow="تعلّم على مهل"
          title="مسارات التدريب"
          description="رتّب المحتوى حسب الصف والوحدة ومستوى الصعوبة والمهارة. تظهر الأسئلة المنهجية بعد أن يضيفها المعلم ويراجع مصدرها."
          aside={
            <span className="tag is-olive">
              <CheckCircle2 size={15} /> {publicEntries.length} سؤال مضاف
            </span>
          }
        />
        <div className="inline-notice" style={{ marginBottom: "1rem" }}>
          <CircleHelp size={18} aria-hidden="true" />
          <p>
            <strong>توثيق المحتوى:</strong> لم نضف أسئلة منسوبة إلى PISA أو
            المناهج الأردنية. لا تظهر الأسئلة المنهجية إلا بعد إضافتها ومراجعة
            مرجعها من{" "}
            <Link className="arrow-link" href="/teacher">
              لوحة المعلم
            </Link>
            .
          </p>
        </div>
        <div className="filter-bar" aria-label="فلاتر الأسئلة المنشورة">
          <div className="form-field">
            <label htmlFor="grade-filter">الصف</label>
            <select
              id="grade-filter"
              value={gradeFilter}
              onChange={event => setGradeFilter(event.target.value)}
            >
              <option value="all">كل الصفوف</option>
              {grades.map(grade => (
                <option value={grade} key={grade}>
                  {grade}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="unit-filter">الوحدة</label>
            <select
              id="unit-filter"
              value={unitFilter}
              onChange={event => setUnitFilter(event.target.value)}
            >
              <option value="all">كل الوحدات</option>
              {units.map(unit => (
                <option value={unit} key={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="difficulty-filter">الصعوبة</label>
            <select
              id="difficulty-filter"
              value={difficultyFilter}
              onChange={event => setDifficultyFilter(event.target.value)}
            >
              <option value="all">كل المستويات</option>
              <option>سهل</option>
              <option>متوسط</option>
              <option>متقدم</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="skill-filter">المهارة</label>
            <select
              id="skill-filter"
              value={skillFilter}
              onChange={event => setSkillFilter(event.target.value)}
            >
              <option value="all">كل المهارات</option>
              {skills.map(skill => (
                <option value={skill} key={skill}>
                  {skill}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="lesson-filter">الدرس</label>
            <select
              id="lesson-filter"
              value={lessonFilter}
              onChange={event => setLessonFilter(event.target.value)}
            >
              <option value="all">كل الدروس</option>
              {lessons.map(lesson => (
                <option value={lesson} key={lesson}>
                  {lesson}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card-stack">
          {officialTracks.map(({ category, Icon, summary }) => {
            const items = availableByTrack(category);
            return (
              <section
                className="learning-card"
                key={category}
                aria-label={questionCategoryLabels[category]}
              >
                <span className="learning-icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <div>
                  <h3>{questionCategoryLabels[category]}</h3>
                  <p>
                    {items.length
                      ? `${items.length} سؤال منشور من المعلم.`
                      : summary}
                  </p>
                  {items.length > 0 && (
                    <div className="learning-meta">
                      <span className="tag is-olive">مصدر مضاف من المعلم</span>
                      <span className="tag">{items[0].sourceName}</span>
                    </div>
                  )}
                </div>
                <span className="tag">
                  {items.length
                    ? `${items.length} سؤال محلي`
                    : "المراجع في المكتبة"}
                </span>
                {items.length > 0 && (
                  <div
                    className="hero-actions"
                    style={{ gridColumn: "1 / -1", marginTop: 0 }}
                  >
                    <button
                      className="btn btn-primary btn-small"
                      type="button"
                      onClick={() => {
                        startQuiz("practice", items);
                        navigate("/quiz");
                      }}
                    >
                      حل أسئلة هذا المسار
                    </button>
                    <button
                      className="btn btn-secondary btn-small"
                      type="button"
                      onClick={() => {
                        startQuiz("timed", items);
                        navigate("/quiz");
                      }}
                    >
                      حل بمؤقت · ٥ دقائق
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <section
          className="section-block"
          aria-labelledby="automatic-library-title"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> إدراج النظام التلقائي
              </div>
              <h2 id="automatic-library-title">المنهاج والنماذج من مصادرها</h2>
            </div>
            <Link href="/sources" className="arrow-link">
              فتح المكتبة كاملة
            </Link>
          </div>
          <p className="form-help">
            هذه مراجع حقيقية مسجلة ومفهرسة من الخادم، وليست أسئلة مولّدة منسوبة
            للكتاب. استكشف المصدر في المساعد؛ تبقى أسئلة المعلم وإضافاته
            اختيارية ومستقلة.
          </p>
          <SourceLibrary compact />
        </section>

        <ConnectionStateDemo />

        <section
          className="section-block"
          aria-labelledby="teacher-tests-title"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> اختبارات المعلم
              </div>
              <h2 id="teacher-tests-title">اختبارات جاهزة للحل</h2>
            </div>
            <Link href="/teacher" className="arrow-link">
              إدارة الاختبارات
            </Link>
          </div>
          {filteredTests.length ? (
            <div className="card-stack">
              {filteredTests.map(test => {
                const questions = test.questionIds
                  .map(id => publicEntries.find(entry => entry.id === id))
                  .filter((entry): entry is (typeof entries)[number] =>
                    Boolean(entry)
                  );
                const intact = questions.length === test.questionIds.length;
                return (
                  <article className="learning-card" key={test.id}>
                    <span className="learning-icon">
                      <BookOpenCheck size={21} />
                    </span>
                    <div>
                      <h3>{test.title}</h3>
                      <p>
                        {test.questionIds.length} أسئلة ·{" "}
                        {test.mode === "timed"
                          ? `${test.duration / 60} دقائق`
                          : "دون مؤقت"}
                      </p>
                      <div className="learning-meta">
                        <span className="tag is-sand">محلي لهذه الجلسة</span>
                        {test.grade && (
                          <span className="tag">{test.grade}</span>
                        )}
                        {test.unit && <span className="tag">{test.unit}</span>}
                      </div>
                      {!intact && (
                        <p className="form-help">
                          سؤال مرتبط غير منشور حاليًا؛ اطلب مراجعة الاختبار من
                          المعلم.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-small"
                      disabled={!intact}
                      onClick={() => {
                        startQuiz(test.mode, questions, test.duration);
                        navigate("/quiz");
                      }}
                    >
                      ابدأ الاختبار
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <FileQuestion size={25} />
              <h3>
                {practiceTests.length
                  ? "لا توجد اختبارات تطابق الفلاتر"
                  : "لا توجد اختبارات أضافها المعلم بعد"}
              </h3>
              <p>
                من لوحة المعلم، انشر أسئلة ثم أنشئ اختبارًا وحدد نمطه ومدة الحل.
              </p>
            </div>
          )}
        </section>

        {filtered.length > 0 && (
          <section className="section-block" aria-labelledby="published-title">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" /> محتوى أضافه المعلم
                </div>
                <h2 id="published-title">الأسئلة المنشورة</h2>
              </div>
            </div>
            <div className="card-stack">
              {filtered.map(entry => (
                <article className="surface-card" key={entry.id}>
                  <div className="learning-meta">
                    <span className="tag is-olive">
                      {questionCategoryLabels[entry.category]}
                    </span>
                    {entry.grade && <span className="tag">{entry.grade}</span>}
                    {entry.unit && <span className="tag">{entry.unit}</span>}
                    {entry.lesson && (
                      <span className="tag">{entry.lesson}</span>
                    )}
                    <span className="tag">{entry.difficulty}</span>
                  </div>
                  <h3 style={{ margin: ".7rem 0 .25rem" }}>{entry.prompt}</h3>
                  <p style={{ margin: 0, color: "var(--muted)" }}>
                    المهارة: {entry.skill} · المصدر:{" "}
                    {entry.sourceName || "سؤال أضافه المعلم"}
                  </p>
                  <p className="form-help" style={{ marginTop: ".35rem" }}>
                    {entry.sourceReference}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {publicEntries.length === 0 && (
          <div className="empty-state" style={{ marginTop: "1.2rem" }}>
            <ListFilter size={27} aria-hidden="true" />
            <h3>لا توجد أسئلة موثقة بعد</h3>
            <p>
              عند إضافة المعلم سؤالًا ومصدره ونشره، سيظهر هنا مرتبًا حسب الصف
              والوحدة والمهارة.
            </p>
            <Link
              href="/teacher"
              className="btn btn-secondary btn-small"
              style={{ marginTop: ".9rem" }}
            >
              فتح لوحة المعلم <BookOpen size={16} aria-hidden="true" />
            </Link>
          </div>
        )}

        {publicEntries.length > 0 && filtered.length === 0 && (
          <div className="empty-state" style={{ marginTop: "1rem" }}>
            <ListFilter size={25} />
            <h3>لا توجد أسئلة تطابق الاختيارات</h3>
            <p>جرّب صفًا أو وحدة أخرى، أو أعد ضبط الفلاتر.</p>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              style={{ marginTop: ".7rem" }}
              onClick={() => {
                setGradeFilter("all");
                setUnitFilter("all");
                setLessonFilter("all");
                setDifficultyFilter("all");
                setSkillFilter("all");
              }}
            >
              إعادة ضبط الفلاتر
            </button>
          </div>
        )}
        {availableByTrack("general").length > 0 && (
          <div className="surface-card" style={{ marginTop: "1rem" }}>
            <h3>أسئلة عامة أضافها المعلم</h3>
            <p className="form-help">
              محتوى غير منسوب إلى PISA أو المنهاج الأردني.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-small"
              style={{ marginTop: ".7rem" }}
              onClick={() => {
                startQuiz("practice", availableByTrack("general"));
                navigate("/quiz");
              }}
            >
              التدرب على الأسئلة العامة المضافة
            </button>
          </div>
        )}

        <section className="demo-box" aria-labelledby="demo-test-title">
          <div className="learning-meta">
            <span className="tag is-sand">
              <FileQuestion size={14} /> عينة عامة أصلية
            </span>
            <span className="tag">غير منسوبة لمصدر</span>
            <span className="tag">
              <Clock3 size={14} /> بمؤقت أو بدونه
            </span>
          </div>
          <h2 id="demo-test-title" style={{ marginTop: ".65rem" }}>
            تدريب عام للمعاينة
          </h2>
          <p>
            أسئلة رياضية أصلية أُعدّت لشرح طريقة عمل الاختبار، وليست من أسئلة
            PISA أو المنهاج الأردني.
          </p>
          <div className="hero-actions" style={{ marginTop: ".5rem" }}>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => begin("practice")}
            >
              تدرب دون مؤقت <BookOpenCheck size={17} />
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => begin("timed")}
            >
              ابدأ بمؤقت <Clock3 size={17} />
            </button>
          </div>
        </section>
        <div style={{ marginTop: "1rem" }}>
          <ArrowLink href="/assistant">
            تحتاج إلى تلميح؟ جرّب مساعد مسار
          </ArrowLink>
        </div>
      </div>
    </SiteFrame>
  );
}
