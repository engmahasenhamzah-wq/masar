import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowUpLeft,
  BookOpenCheck,
  CheckCircle2,
  CircleHelp,
  ClipboardCheck,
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
import LilacAccent from "@/components/masar/LilacAccent";
import {
  useMasar,
  type StudyScope,
  type TestQuestion,
} from "@/contexts/MasarContext";
import {
  generateMasarSelfTest,
  isAbortError,
  type LearningCategory,
  type MasarGeneratedQuestion,
} from "@/lib/assistant-api";
import { formatArabicNumber } from "@/lib/masar";
import { buildQuizReport, type QuizReport } from "@/lib/quiz-report";
import "@/styles/training.css";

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

type GeneratedTest = {
  questions: MasarGeneratedQuestion[];
  notice: string;
  category: LearningCategory;
  scope: StudyScope;
};

function scopeKey(category: LearningCategory, scope: StudyScope) {
  return [
    category,
    scope.grade,
    scope.academicYear,
    scope.editionYear,
    scope.editionNumber,
    scope.semester,
    scope.unit,
  ].join("\u001f");
}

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

function TrainingAttemptReport({
  report,
  hasAttempt,
}: {
  report: QuizReport;
  hasAttempt: boolean;
}) {
  if (!hasAttempt || !report.total) {
    return (
      <div className="empty-state">
        <ClipboardCheck size={28} />
        <h3>لا توجد محاولة مكتملة بعد</h3>
        <p>أنشئي تدريبًا أو ابدئي العينة العامة ثم عودي إلى هذا التبويب.</p>
      </div>
    );
  }

  const mistakes = report.items.filter(item => !item.correct);
  return (
    <section
      className="training-report-shell"
      aria-labelledby="training-report-title"
    >
      <div className="training-report-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> قراءة العينة الحالية
          </div>
          <h2 id="training-report-title">تقرير المحاولة</h2>
          <p>
            هذه النسب تخص أسئلة هذه المحاولة فقط، ولا تقيس مستوى الطالب كله.
          </p>
        </div>
        <Link className="btn btn-secondary btn-small" href="/results">
          افتحي التفاصيل <ArrowUpLeft size={15} />
        </Link>
      </div>

      <div className="training-report-metrics" aria-label="ملخص التقرير">
        <div className="training-report-metric">
          <span>النسبة الصحيحة</span>
          <strong>{formatArabicNumber(report.percentage)}٪</strong>
        </div>
        <div className="training-report-metric">
          <span>إجابات صحيحة</span>
          <strong>
            {formatArabicNumber(report.correctCount)} /{" "}
            {formatArabicNumber(report.total)}
          </strong>
        </div>
        <div className="training-report-metric">
          <span>إجابات خاطئة</span>
          <strong>{formatArabicNumber(report.incorrectCount)}</strong>
        </div>
        <div className="training-report-metric">
          <span>غير مُجابة</span>
          <strong>{formatArabicNumber(report.unansweredCount)}</strong>
        </div>
      </div>

      <section
        className="training-report-section"
        aria-labelledby="training-skills-title"
      >
        <h3 id="training-skills-title">نسب المهارات وحجم العينة</h3>
        {report.skills.length ? (
          <div className="training-skill-list">
            {report.skills.map(skill => (
              <div className="training-skill-row" key={skill.name}>
                <span>{skill.name}</span>
                <div
                  className="training-skill-bar"
                  role="progressbar"
                  aria-label={skill.name}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={skill.percentage}
                >
                  <span style={{ width: `${skill.percentage}%` }} />
                </div>
                <small>
                  {formatArabicNumber(skill.percentage)}٪ ·{" "}
                  {formatArabicNumber(skill.correct)}/
                  {formatArabicNumber(skill.total)} سؤال
                </small>
              </div>
            ))}
          </div>
        ) : (
          <p className="form-help">لا توجد مهارات في هذه المحاولة.</p>
        )}
      </section>

      <section
        className="training-report-section"
        aria-labelledby="training-next-title"
      >
        <h3 id="training-next-title">توصيات الخطوة التالية</h3>
        <ul className="training-report-recommendations">
          {report.recommendations.map(recommendation => (
            <li key={recommendation}>{recommendation}</li>
          ))}
        </ul>
      </section>

      {report.reviewAllowed ? (
        <section
          className="training-report-section"
          aria-labelledby="training-mistakes-title"
        >
          <h3 id="training-mistakes-title">تدريب أخطائي وتوجيه عملي</h3>
          {mistakes.length ? (
            <div className="training-report-mistakes">
              {mistakes.map(item => (
                <article
                  className="training-report-mistake"
                  key={item.question.id}
                >
                  <h4>{item.question.prompt}</h4>
                  <p>
                    <strong>{item.diagnosisLabel}:</strong> {item.guidance}
                  </p>
                  {item.review && (
                    <>
                      <p>
                        <strong>شرح السؤال:</strong> {item.review.explanation}
                      </p>
                      <Link
                        className="arrow-link"
                        href={`/assistant?prompt=${encodeURIComponent(item.review.assistantPrompt)}`}
                      >
                        راجعيه مع مساعد مسار <ArrowUpLeft size={15} />
                      </Link>
                    </>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="form-help">
              لا توجد أخطاء مجابة في هذه المحاولة؛ واصلي التدريب مع كتابة خطوات
              الحل.
            </p>
          )}
        </section>
      ) : (
        <div className="inline-notice" role="status">
          <CircleHelp size={18} />
          <p>
            مراجعة السؤال والإجابة والشرح غير متاحة لهذه المحاولة؛ يظهر الملخص
            العام والمهارات فقط.
          </p>
        </div>
      )}
    </section>
  );
}

export default function Training() {
  const {
    studyScope,
    updateStudyScope,
    startQuiz,
    assignments,
    quiz,
    activeQuestions,
  } = useMasar();
  const [, navigate] = useLocation();
  const [category, setCategory] = useState<LearningCategory>(() => {
    const value = new URLSearchParams(window.location.search).get("track");
    return value === "pisa" || value === "international" ? value : "jordan";
  });
  const [activeTab, setActiveTab] = useState<"customize" | "report">(() =>
    new URLSearchParams(window.location.search).get("tab") === "report"
      ? "report"
      : "customize"
  );
  const [generated, setGenerated] = useState<GeneratedTest | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef<AbortController | null>(null);
  const requestVersionRef = useRef(0);
  const currentScopeKey = scopeKey(category, studyScope);
  const currentScopeKeyRef = useRef(currentScopeKey);
  currentScopeKeyRef.current = currentScopeKey;

  const currentReport = useMemo(
    () =>
      buildQuizReport(activeQuestions, quiz.answers, {
        reviewAllowed: quiz.reviewAllowed,
      }),
    [activeQuestions, quiz.answers, quiz.reviewAllowed]
  );

  useEffect(() => () => requestRef.current?.abort(), []);

  const invalidateGenerated = () => {
    requestVersionRef.current += 1;
    requestRef.current?.abort();
    requestRef.current = null;
    setLoading(false);
    setGenerated(null);
  };

  const handleCategoryChange = (next: LearningCategory) => {
    invalidateGenerated();
    setCategory(next);
    setError("");
  };

  const handleScopeChange = (next: StudyScope) => {
    invalidateGenerated();
    updateStudyScope(next);
    setError("");
  };

  const createTest = async () => {
    if (loading) return;
    setError("");
    setGenerated(null);
    setLoading(true);
    requestRef.current?.abort();
    const controller = new AbortController();
    const requestId = ++requestVersionRef.current;
    const requestedScope = { ...studyScope };
    const requestedKey = scopeKey(category, requestedScope);
    requestRef.current = controller;
    try {
      const result = await generateMasarSelfTest(
        {
          category,
          grade: category === "jordan" ? requestedScope.grade : "",
          academicYear:
            category === "jordan" ? requestedScope.academicYear : "",
          editionYear: category === "jordan" ? requestedScope.editionYear : "",
          editionNumber:
            category === "jordan" ? requestedScope.editionNumber : "all",
          semester: category === "jordan" ? requestedScope.semester : "all",
          unit: category === "jordan" ? requestedScope.unit : "",
        },
        controller.signal
      );
      if (
        controller.signal.aborted ||
        requestId !== requestVersionRef.current ||
        requestedKey !== currentScopeKeyRef.current
      ) {
        return;
      }
      const difficultyRank = { سهل: 0, متوسط: 1, متقدم: 2 };
      setGenerated({
        questions: result.questions
          .slice()
          .sort(
            (left, right) =>
              difficultyRank[left.difficulty] - difficultyRank[right.difficulty]
          ),
        notice: result.notice,
        category,
        scope: requestedScope,
      });
    } catch (requestError) {
      if (
        !isAbortError(requestError) &&
        requestId === requestVersionRef.current &&
        requestedKey === currentScopeKeyRef.current
      ) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "تعذر إنشاء اختبار من مادة متاحة؛ جرّبي لاحقًا."
        );
      }
    } finally {
      if (
        !controller.signal.aborted &&
        requestId === requestVersionRef.current
      ) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  };

  const beginGenerated = (mode: "practice" | "timed") => {
    if (!generated?.questions.length) return;
    startQuiz(
      mode,
      generated.questions.map(mapGeneratedQuestion),
      300,
      "generated",
      generated.scope
    );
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
      assignment.duration > 0 ? assignment.duration * 60 : 300,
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
          description="خصّصي التدريب أولًا، ثم راجعي تقرير المحاولة الحالية ونسب المهارات والتوجيه العملي."
          aside={
            <div className="training-heading-aside">
              <LilacAccent className="training-lilac-accent" />
              <span className="tag is-olive">
                <ShieldCheck size={15} aria-hidden="true" /> لا نعرض سؤالًا
                رسميًا غير موثّق
              </span>
            </div>
          }
        />

        <div
          className="training-tabs"
          role="tablist"
          aria-label="الاختبار والتدريب"
        >
          <button
            type="button"
            className="training-tab"
            role="tab"
            aria-selected={activeTab === "customize"}
            onClick={() => setActiveTab("customize")}
          >
            <Sparkles size={16} /> تخصيص وإنشاء اختبار
          </button>
          <button
            type="button"
            className="training-tab"
            role="tab"
            aria-selected={activeTab === "report"}
            onClick={() => setActiveTab("report")}
          >
            <ClipboardCheck size={16} /> تقرير المحاولة الحالية
          </button>
        </div>

        {activeTab === "report" ? (
          <TrainingAttemptReport
            report={currentReport}
            hasAttempt={quiz.started && quiz.finished}
          />
        ) : (
          <>
            <section
              className="selftest-builder"
              aria-labelledby="selftest-title"
            >
              <div className="selftest-builder-heading">
                <div>
                  <div className="eyebrow">
                    <span className="eyebrow-line" /> خطوة ١ · خصّصي نطاقك
                  </div>
                  <h2 id="selftest-title">أنشئي اختبارًا ذاتيًا</h2>
                  <p>
                    اختاري الصف والفصل والوحدة هنا، ثم افتحي خيارات العام
                    والطبعة المتقدمة عند الحاجة. النتيجة والشرح يظهران بعد
                    الإنهاء.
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
                    onClick={() => handleCategoryChange(id)}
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

              <StudyScopeFilters
                value={studyScope}
                onChange={handleScopeChange}
                idPrefix="training-scope"
                advancedCollapsed
                variant="embedded"
              />

              <div className="selftest-action-row">
                <p>
                  <CircleHelp size={16} /> تُنشأ الأسئلة من مقتطفات مفهرسة
                  مناسبة فقط؛ إذا لم يتوفر محتوى مطابق، سنوضح ذلك بدل اختلاق
                  سؤال منسوب للمنهج.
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
                      <Loader2 className="assistant-spin" size={17} /> جارٍ
                      إعداد الاختبار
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
                      {generated.category === "jordan"
                        ? `الصف ${generated.scope.grade} · ${generated.scope.semester === "all" ? "الفصلان" : `الفصل ${generated.scope.semester}`} · ${generated.scope.unit}`
                        : tracks.find(track => track.id === generated.category)
                            ?.title}
                    </strong>
                    <small>{generated.notice}</small>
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
                    اسألي مساعد مسار، اختاري مستوى الصف والنطاق، ثم انتقلي إلى
                    تمثيل المسألة في GeoGebra عند توفر صيغة رياضية واضحة.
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
                    تعتمد عليها الإجابات داخليًا؛ مراجعتها واختيار نطاقها
                    موجودان في موضع واحد ضمن الشكاوى والاقتراحات.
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
                  هذه أسئلة أصلية للمعاينة فقط، وليست من المنهاج الأردني أو PISA
                  أو اختبار دولي منشور.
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
                الملفات التي أمكن التحقق منها؛ مواد الفصل الثاني الحالية لا
                تُنسب إلى طبعة 2026.
              </p>
            </div>
            <div style={{ marginTop: ".8rem" }}>
              <Link className="arrow-link" href="/feedback?review=sources">
                راجعي حالة الطبعة أو أرسلي ملاحظة <ArrowUpLeft size={15} />
              </Link>
            </div>
          </>
        )}
      </div>
    </SiteFrame>
  );
}
