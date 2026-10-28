import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowUpLeft,
  BookOpenCheck,
  CheckCircle2,
  CircleHelp,
  Clock3,
  FileQuestion,
  GraduationCap,
  Lightbulb,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import StudyScopeFilters from "@/components/masar/StudyScopeFilters";
import { useMasar, type TestQuestion } from "@/contexts/MasarContext";
import {
  generateMasarSelfTest,
  isAbortError,
  type LearningCategory,
  type MasarGeneratedQuestion,
} from "@/lib/assistant-api";

const tracks: Array<{
  id: LearningCategory;
  title: string;
  detail: string;
  Icon: typeof GraduationCap;
}> = [
  {
    id: "jordan",
    title: "المنهاج الأردني",
    detail:
      "اختاري الصف والفصل والطبعة والوحدة. أولوية المحتوى الحالي للصف العاشر.",
    Icon: GraduationCap,
  },
  {
    id: "pisa",
    title: "تدريب على التفكير بأسلوب PISA",
    detail:
      "المسائل السياقية لا تُنسب إلى PISA إلا إذا دعمها مصدر منشور موثّق.",
    Icon: Lightbulb,
  },
  {
    id: "international",
    title: "الاختبارات الدولية",
    detail: "تدريب جديد من المراجع المفهرسة، لا نسخة من اختبار منشور.",
    Icon: Sparkles,
  },
];

const gradeOptions = Array.from({ length: 12 }, (_, index) =>
  String(index + 1)
);

function mapGeneratedQuestion(question: MasarGeneratedQuestion): TestQuestion {
  return {
    id: question.id,
    category: question.category,
    prompt: question.prompt,
    choices: question.choices,
    correctIds: question.correctIds,
    multiple: question.multiple,
    explanation: question.explanation,
    skill: question.skill,
    unit: question.unit,
    difficulty: question.difficulty,
  };
}

export default function Training() {
  const { studyScope, updateStudyScope, startQuiz, assignments } = useMasar();
  const [, navigate] = useLocation();
  const [category, setCategory] = useState<LearningCategory>(() => {
    const value = new URLSearchParams(window.location.search).get("track");
    return value === "pisa" || value === "international" ? value : "jordan";
  });
  const [generated, setGenerated] = useState<MasarGeneratedQuestion[] | null>(
    null
  );
  const [generatedNotice, setGeneratedNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  const createTest = async () => {
    if (loading) return;
    setError("");
    setGenerated(null);
    setGeneratedNotice("");
    setLoading(true);
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const result = await generateMasarSelfTest(
        {
          category,
          grade: category === "jordan" ? studyScope.grade : "",
          academicYear: category === "jordan" ? studyScope.academicYear : "",
          editionYear: category === "jordan" ? studyScope.editionYear : "",
          editionNumber:
            category === "jordan" ? studyScope.editionNumber : "all",
          semester: category === "jordan" ? studyScope.semester : "all",
          unit: category === "jordan" ? studyScope.unit : "",
        },
        controller.signal
      );
      const difficultyRank = { سهل: 0, متوسط: 1, متقدم: 2 };
      setGenerated(
        result.questions
          .slice()
          .sort(
            (left, right) =>
              difficultyRank[left.difficulty] - difficultyRank[right.difficulty]
          )
      );
      setGeneratedNotice(result.notice);
    } catch (requestError) {
      if (!isAbortError(requestError)) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "تعذر إنشاء اختبار من مادة متاحة؛ جرّبي لاحقًا."
        );
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const beginGenerated = (mode: "practice" | "timed") => {
    if (!generated?.length) return;
    startQuiz(mode, generated.map(mapGeneratedQuestion), 300, "generated");
    navigate("/quiz");
  };

  const beginDemo = (mode: "practice" | "timed") => {
    startQuiz(mode);
    navigate("/quiz");
  };

  const beginAssignmentTest = (assignment: (typeof assignments)[number]) => {
    if (assignment.type !== "test" || !assignment.questions?.length) return;
    startQuiz(
      assignment.duration > 0 ? "timed" : "practice",
      assignment.questions,
      assignment.duration || 300,
      "teacher"
    );
    navigate("/quiz");
  };

  return (
    <SiteFrame active="training">
      <div className="page-container training-page">
        <PageHeading
          eyebrow="تعلّم واختبر نفسك"
          title="تدريب ذاتي، بخطوتين"
          description="اختاري نطاق الدراسة، أنشئي تدريبًا من المادة التي أمكن فهرستها، ثم راجعي الإجابات والشرح بعد المحاولة."
          aside={
            <span className="tag is-olive">
              <ShieldCheck size={15} aria-hidden="true" /> لا نعرض سؤالًا رسميًا
              غير موثّق
            </span>
          }
        />

        <section className="selftest-builder" aria-labelledby="selftest-title">
          <div className="selftest-builder-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> اختبارك التالي
              </div>
              <h2 id="selftest-title">أنشئي اختبارًا ذاتيًا</h2>
              <p>
                خمسة أسئلة اختيار من متعدد؛ قد يتيح السؤال اختيار إجابة واحدة أو
                أكثر. النتيجة والشرح يظهران بعد الإنهاء.
              </p>
            </div>
            <span className="selftest-count">
              <FileQuestion size={17} /> ٥ أسئلة
            </span>
          </div>

          <div
            className="selftest-track-options"
            role="group"
            aria-label="اختاري مسار التدريب"
          >
            {tracks.map(({ id, title, detail, Icon }) => (
              <button
                key={id}
                type="button"
                className={`selftest-track-option${category === id ? " is-selected" : ""}`}
                aria-pressed={category === id}
                onClick={() => {
                  setCategory(id);
                  setGenerated(null);
                  setGeneratedNotice("");
                  setError("");
                }}
              >
                <span className="selftest-track-icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="selftest-track-copy">
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </span>
                <span className="selftest-track-check" aria-hidden="true">
                  {category === id ? "✓" : ""}
                </span>
              </button>
            ))}
          </div>

          {category === "jordan" ? (
            <StudyScopeFilters
              value={studyScope}
              onChange={updateStudyScope}
              idPrefix="training-scope"
              advancedCollapsed
            />
          ) : (
            <label
              className="study-scope-field training-grade-only"
              htmlFor="training-grade"
            >
              <span>مستوى الصف (للتكييف فقط)</span>
              <select
                id="training-grade"
                value={studyScope.grade}
                onChange={event =>
                  updateStudyScope({ ...studyScope, grade: event.target.value })
                }
              >
                {gradeOptions.map(grade => (
                  <option key={grade} value={grade}>
                    الصف {grade}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="selftest-action-row">
            <p>
              <CircleHelp size={16} /> تُنشأ الأسئلة من مقتطفات مفهرسة مناسبة
              فقط؛ إذا لم يتوفر محتوى مطابق، سنوضح ذلك بدل اختلاق سؤال منسوب
              للمنهج.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void createTest()}
              disabled={
                loading ||
                (category === "jordan" &&
                  studyScope.grade === "10" &&
                  !studyScope.unit)
              }
            >
              {loading ? (
                <>
                  <Loader2 className="assistant-spin" size={17} /> جارٍ إعداد
                  الاختبار
                </>
              ) : (
                <>
                  <Sparkles size={17} /> أنشئي الاختبار
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="error-message selftest-message" role="alert">
              <span>{error}</span>
              <Link href="/assistant" className="arrow-link">
                اسألي مساعد مسار <ArrowUpLeft size={15} />
              </Link>
            </div>
          )}

          {generated && (
            <div
              className="generated-test-ready"
              role="status"
              aria-live="polite"
            >
              <div className="generated-test-ready-copy">
                <span className="tag is-olive">
                  <CheckCircle2 size={14} /> جاهز للمحاولة
                </span>
                <strong>
                  {category === "jordan"
                    ? `الصف ${studyScope.grade} · ${studyScope.unit}`
                    : tracks.find(track => track.id === category)?.title}
                </strong>
                <small>{generatedNotice}</small>
              </div>
              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-small"
                  onClick={() => beginGenerated("practice")}
                >
                  دون مؤقت <BookOpenCheck size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  onClick={() => beginGenerated("timed")}
                >
                  ٥ دقائق <Clock3 size={16} />
                </button>
              </div>
            </div>
          )}
        </section>

        <section
          className="selftest-two-actions"
          aria-label="أدوات التعلم الذاتي"
        >
          <article className="shortcut-card">
            <span className="track-icon">
              <Sparkles size={21} aria-hidden="true" />
            </span>
            <div>
              <h3>تحتاجين تلميحًا قبل الحل؟</h3>
              <p>
                اسألي مساعد مسار، اختاري مستوى الصف والنطاق، ثم انتقلي إلى تمثيل
                المسألة في GeoGebra عند توفر صيغة رياضية واضحة.
              </p>
              <Link className="arrow-link" href="/assistant">
                افتحي مساعد مسار <ArrowUpLeft size={15} />
              </Link>
            </div>
          </article>
          <article className="shortcut-card">
            <span className="track-icon">
              <ShieldCheck size={21} aria-hidden="true" />
            </span>
            <div>
              <h3>المراجع ليست مبعثرة</h3>
              <p>
                تعتمد عليها الإجابات داخليًا؛ مراجعتها واختيار نطاقها موجودان في
                موضع واحد ضمن الشكاوى والاقتراحات.
              </p>
              <Link className="arrow-link" href="/feedback?review=sources">
                مراجعة المصادر <ArrowUpLeft size={15} />
              </Link>
            </div>
          </article>
        </section>

        {assignments.length > 0 && (
          <section
            className="section-block"
            aria-labelledby="teacher-assignments-title"
          >
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" /> مساحة مستقلة للواجبات
                </div>
                <h2 id="teacher-assignments-title">
                  تكليفات أُضيفت في هذه الجلسة
                </h2>
              </div>
            </div>
            <div className="card-stack">
              {assignments.map(item => (
                <article className="learning-card" key={item.id}>
                  <span className="learning-icon">
                    <BookOpenCheck size={20} />
                  </span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>
                      الصف {item.grade} · {item.unit} ·{" "}
                      {item.type === "test"
                        ? `اختبار ${item.duration} دقيقة`
                        : "واجب"}
                    </p>
                    <p>{item.instructions}</p>
                    <small className="form-help">
                      {item.dueAt
                        ? `موعد التسليم: ${item.dueAt}`
                        : "تكليف بلا موعد محدد"}{" "}
                      · معاينة محلية غير مرسلة فعليًا
                    </small>
                    {item.type === "test" &&
                      (item.questions?.length ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-small"
                          style={{ marginTop: ".6rem" }}
                          onClick={() => beginAssignmentTest(item)}
                        >
                          ابدئي اختبار المعاينة <FileQuestion size={15} />
                        </button>
                      ) : (
                        <small className="form-help">
                          لا يحتوي هذا التكليف أسئلة قابلة للحل.
                        </small>
                      ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <details className="training-demo-details">
          <summary>تجربة واجهة الاختبار بأسئلة عامة غير منسوبة</summary>
          <div className="training-demo-body">
            <p>
              هذه أسئلة أصلية للمعاينة فقط، وليست من المنهاج الأردني أو PISA أو
              اختبار دولي منشور.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => beginDemo("practice")}
              >
                جرّبي دون مؤقت <BookOpenCheck size={16} />
              </button>
              <button
                type="button"
                className="btn btn-quiet btn-small"
                onClick={() => beginDemo("timed")}
              >
                جرّبي بمؤقت <Clock3 size={16} />
              </button>
            </div>
          </div>
        </details>

        <div className="inline-notice" style={{ marginTop: "1rem" }}>
          <CircleHelp size={17} aria-hidden="true" />
          <p>
            لا تتوفر أسئلة موثقة لبعض الطبعات بعد. يبدأ محتوى الصف العاشر من
            الملفات التي أمكن التحقق منها؛ مواد الفصل الثاني الحالية لا تُنسب
            إلى طبعة 2026.
          </p>
        </div>
        <div style={{ marginTop: ".8rem" }}>
          <Link className="arrow-link" href="/feedback?review=sources">
            راجعي حالة الطبعة أو أرسلي ملاحظة <ArrowUpLeft size={15} />
          </Link>
        </div>
      </div>
    </SiteFrame>
  );
}
