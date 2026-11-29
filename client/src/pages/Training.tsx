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
import MathText from "@/components/masar/MathText";
import {
  useMasar,
  type StudyScope,
  type TestQuestion,
} from "@/contexts/MasarContext";
import {
  createMasarSelfTest,
  getMasarSelfTestOptions,
  isAbortError,
  type LearningCategory,
  type MasarBookQuestion,
  type MasarSelfTestOptionsResponse,
  type QuestionDifficulty,
} from "@/lib/assistant-api";
import { formatArabicNumber, formatQuestionCount } from "@/lib/masar";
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
    detail: "أسئلة الكتاب والاختبارات المرفقة، مرتبة بحسب الصف والوحدة والمهارة.",
    Icon: GraduationCap,
  },
  {
    id: "pisa",
    title: "تدريب على التفكير بأسلوب PISA",
    detail: "مواقف حياتية لتدريب التفكير والتحليل وتطبيق الرياضيات.",
    Icon: Lightbulb,
  },
  {
    id: "international",
    title: "الاختبارات الدولية",
    detail: "أسئلة وتدريبات مصنفة بحسب الوحدة والمهارات الرياضية.",
    Icon: Sparkles,
  },
];

type PreparedTest = {
  questions: MasarBookQuestion[];
  notice: string;
  category: LearningCategory;
  scope: StudyScope;
  skills: string[];
  difficultyLevels: QuestionDifficulty[];
  requestedCount: number;
  availableCount: number;
};

const difficultyLabels: Record<QuestionDifficulty, string> = {
  medium: "متوسط",
  advanced: "متقدم",
};

function scopeKey(
  category: LearningCategory,
  scope: StudyScope,
  questionCount: number,
  skills: string[],
  difficultyLevels: QuestionDifficulty[]
) {
  return [
    category,
    scope.grade,
    scope.academicYear,
    scope.editionYear,
    scope.editionNumber,
    scope.semester,
    scope.unit,
    questionCount,
    JSON.stringify([...skills].sort()),
    JSON.stringify([...difficultyLevels].sort()),
  ].join("\u001f");
}

function mapBookQuestion(question: MasarBookQuestion): TestQuestion {
  return {
    id: question.id,
    category: question.category,
    practiceStatus: question.practiceStatus,
    difficulty: difficultyLabels[question.difficulty],
    responseType: question.responseType,
    prompt: question.prompt,
    stimulus: question.stimulus,
    choices: question.choices,
    correctIds: question.correctIds,
    multiple: question.multiple,
    explanation: question.explanation,
    modelAnswer: question.modelAnswer,
    numericAnswers: question.numericAnswers,
    acceptedAnswers: question.acceptedAnswers,
    skill: question.skill,
    unit: question.unit,
    figureUrl: question.figureUrl,
    figureAlt: question.figureAlt,
  };
}

function TrainingAttemptReport({
  report,
  hasAttempt,
}: {
  report: QuizReport;
  hasAttempt: boolean;
}) {
  if (!hasAttempt || (!report.total && !report.subjectiveCount)) {
    return (
      <div className="empty-state">
        <ClipboardCheck size={28} />
        <h3>لا توجد محاولة مكتملة بعد</h3>
        <p>أنشئي تدريبًا أو ابدئي العينة العامة ثم عودي إلى هذا التبويب.</p>
      </div>
    );
  }

  const mistakes = report.items.filter(item => !item.correct && !item.subjective);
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
          <strong>{report.percentage === null ? "—" : `${formatArabicNumber(report.percentage)}٪`}</strong>
        </div>
        <div className="training-report-metric">
          <span>إجابات صحيحة</span>
          <strong>
            {report.total > 0
              ? `${formatArabicNumber(report.correctCount)} / ${formatArabicNumber(report.total)}`
              : "—"}
          </strong>
        </div>
        <div className="training-report-metric">
          <span>إجابات خاطئة</span>
          <strong>{report.total > 0 ? formatArabicNumber(report.incorrectCount) : "—"}</strong>
        </div>
        <div className="training-report-metric">
          <span>غير مُجابة</span>
          <strong>{report.total > 0 ? formatArabicNumber(report.unansweredCount) : "—"}</strong>
        </div>
        <div className="training-report-metric">
          <span>مراجعة ذاتية (خارج الدرجة)</span>
          <strong>
            {formatArabicNumber(report.subjectiveAnsweredCount)} / {formatArabicNumber(report.subjectiveCount)}
          </strong>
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
                  {formatQuestionCount(skill.total)}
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
  const [generated, setGenerated] = useState<PreparedTest | null>(null);
  const [questionCount, setQuestionCount] = useState(5);
  const [testOptions, setTestOptions] =
    useState<MasarSelfTestOptionsResponse | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [difficultyLevels, setDifficultyLevels] = useState<QuestionDifficulty[]>([
    "medium",
    "advanced",
  ]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  const [optionsRetry, setOptionsRetry] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef<AbortController | null>(null);
  const generatedCardRef = useRef<HTMLDivElement | null>(null);
  const requestVersionRef = useRef(0);
  const currentScopeKey = scopeKey(
    category,
    studyScope,
    questionCount,
    selectedSkills,
    difficultyLevels
  );
  const currentScopeKeyRef = useRef(currentScopeKey);
  currentScopeKeyRef.current = currentScopeKey;

  const currentReport = useMemo(
    () =>
      buildQuizReport(activeQuestions, quiz.answers, {
        reviewAllowed: quiz.reviewAllowed,
      }),
    [activeQuestions, quiz.answers, quiz.reviewAllowed]
  );

  const selectedAvailableCount = testOptions?.skills
    .filter(skill => selectedSkills.includes(skill.name))
    .reduce(
      (total, skill) =>
        total +
        difficultyLevels.reduce(
          (skillTotal, level) => skillTotal + skill.difficultyCounts[level],
          0
        ),
      0
    ) ?? 0;

  useEffect(() => () => requestRef.current?.abort(), []);

  // بعد تجهيز الاختبار ننقل الطالبة إلى بطاقة «جاهز للمحاولة» حتى لا تظن أن الزر لم يعمل
  useEffect(() => {
    if (!generated) return;
    const card = generatedCardRef.current;
    if (!card) return;
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    card.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "center",
    });
  }, [generated]);

  useEffect(() => {
    if (studyScope.grade !== "10" || !studyScope.unit) {
      setTestOptions(null);
      setOptionsLoading(false);
      setOptionsError("");
      setSelectedSkills([]);
      setDifficultyLevels(["medium", "advanced"]);
      return;
    }
    const controller = new AbortController();
    setOptionsLoading(true);
    setOptionsError("");
    setTestOptions(null);
    setSelectedSkills([]);
    void getMasarSelfTestOptions(
      {
        category,
        grade: studyScope.grade,
        academicYear: studyScope.academicYear,
        editionYear: studyScope.editionYear,
        editionNumber: studyScope.editionNumber,
        semester: studyScope.semester,
        unit: studyScope.unit,
      },
      controller.signal
    )
      .then(options => {
        if (controller.signal.aborted) return;
        setTestOptions(options);
        setSelectedSkills(options.skills.map(skill => skill.name));
        // نبدأ بكل المستويات المتاحة حتى لا يقلّ عدد الأسئلة دون أن تنتبه الطالبة
        setDifficultyLevels(
          (["medium", "advanced"] as QuestionDifficulty[]).filter(
            level => options.difficultyCounts[level] > 0
          )
        );
      })
      .catch(requestError => {
        if (!isAbortError(requestError) && !controller.signal.aborted) {
          setOptionsError(
            requestError instanceof Error
              ? requestError.message
              : "تعذر تحميل المهارات المتاحة لهذا النطاق."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setOptionsLoading(false);
      });
    return () => controller.abort();
  }, [
    category,
    studyScope.grade,
    studyScope.academicYear,
    studyScope.editionYear,
    studyScope.editionNumber,
    studyScope.semester,
    studyScope.unit,
    optionsRetry,
  ]);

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

  const handleQuestionCountChange = (value: string) => {
    if (!value.trim()) return;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    const next = Math.min(20, Math.max(1, Math.trunc(parsed)));
    if (next === questionCount) return;
    invalidateGenerated();
    setQuestionCount(next);
    setError("");
  };

  const toggleSkill = (skill: string) => {
    invalidateGenerated();
    setSelectedSkills(current =>
      current.includes(skill)
        ? current.filter(item => item !== skill)
        : [...current, skill]
    );
    setError("");
  };

  const toggleDifficulty = (level: QuestionDifficulty) => {
    invalidateGenerated();
    setDifficultyLevels(current =>
      current.includes(level)
        ? current.filter(item => item !== level)
        : [...current, level]
    );
    setError("");
  };

  const createTest = async () => {
    if (loading || optionsLoading || optionsError) return;
    setError("");
    setGenerated(null);
    setLoading(true);
    requestRef.current?.abort();
    const controller = new AbortController();
    const requestId = ++requestVersionRef.current;
    const requestedScope = { ...studyScope };
    const requestedCount = questionCount;
    const requestedSkills = [...selectedSkills];
    const requestedDifficultyLevels = [...difficultyLevels];
    const requestedKey = scopeKey(
      category,
      requestedScope,
      requestedCount,
      requestedSkills,
      requestedDifficultyLevels
    );
    requestRef.current = controller;
    try {
      const result = await createMasarSelfTest(
        {
          category,
          questionCount: requestedCount,
          grade: requestedScope.grade,
          academicYear: requestedScope.academicYear,
          editionYear: requestedScope.editionYear,
          editionNumber: requestedScope.editionNumber,
          semester: requestedScope.semester,
          unit: requestedScope.unit,
          skills: requestedSkills,
          difficultyLevels: requestedDifficultyLevels,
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
      setGenerated({
        questions: result.questions,
        notice: result.notice,
        category,
        scope: requestedScope,
        // نعرض فقط المهارات والمستويات التي جاءت منها الأسئلة فعلًا
        skills: Array.from(
          new Set(result.questions.map(question => question.skill))
        ),
        difficultyLevels: (["medium", "advanced"] as QuestionDifficulty[]).filter(
          level => result.questions.some(question => question.difficulty === level)
        ),
        requestedCount: result.requestedCount,
        availableCount: result.availableCount,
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

  const beginBookTest = (mode: "practice" | "timed") => {
    if (!generated?.questions.length) return;
    startQuiz(
      mode,
      generated.questions.map(mapBookQuestion),
      300,
      "book",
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
          aside={<LilacAccent className="training-lilac-accent" />}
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
                    <span className="eyebrow-line" /> خطوة 1 · خصّصي نطاقك
                  </div>
                  <h2 id="selftest-title">أنشئي اختبارًا ذاتيًا</h2>
                  <p>
                    اختاري الصف والفصل والوحدة هنا، ثم افتحي خيارات العام
                    والطبعة المتقدمة عند الحاجة. النتيجة والشرح يظهران بعد
                    الإنهاء.
                  </p>
                </div>
                <span className="selftest-count">
                  <FileQuestion size={17} /> حتى 20 سؤالًا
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

              <section
                className="selftest-focus-options"
                aria-labelledby="selftest-focus-title"
              >
                <div>
                  <h3 id="selftest-focus-title">اختاري المهارات والمستوى</h3>
                  <p>
                    {category === "pisa"
                      ? "ركّزي على تفسير المعلومات واختيار الطريقة الرياضية المناسبة للموقف."
                      : "تُعرض المهارات المسجلة في الأسئلة المتحققة لهذه الوحدة، بما فيها الأسئلة المفتوحة."}
                  </p>
                </div>
                {optionsLoading && (
                  <p className="selftest-options-status" role="status">
                    <Loader2 className="assistant-spin" size={16} /> جارٍ
                    تحميل المهارات المتاحة للوحدة
                  </p>
                )}
                {optionsError && (
                  <div className="selftest-options-error" role="alert">
                    <span>{optionsError}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-small"
                      onClick={() => setOptionsRetry(value => value + 1)}
                    >
                      إعادة المحاولة
                    </button>
                  </div>
                )}
                {!optionsLoading && !optionsError && !testOptions && (
                  <p className="form-help" role="note">
                    اختاري وحدة من نطاق الصف العاشر الموثق لتحميل المهارات
                    المتاحة.
                  </p>
                )}
                {!optionsLoading &&
                  !optionsError &&
                  testOptions &&
                  testOptions.skills.length === 0 && (
                    <div className="selftest-options-empty" role="status">
                      <CircleHelp size={18} /> <span>{testOptions.notice}</span>
                    </div>
                  )}
                {!optionsLoading &&
                  !optionsError &&
                  Boolean(testOptions?.skills.length) && (
                    <div className="selftest-focus-groups">
                      <fieldset className="selftest-focus-group">
                        <legend>المهارات المراد تطويرها</legend>
                        <div className="selftest-skill-options">
                          {testOptions?.skills.map((skill, index) => {
                            const matchingCount = difficultyLevels.reduce(
                              (sum, level) =>
                                sum + skill.difficultyCounts[level],
                              0
                            );
                            return (
                              <label
                                className="selftest-filter-option"
                                key={skill.name}
                                htmlFor={`selftest-skill-${index}`}
                              >
                                <input
                                  id={`selftest-skill-${index}`}
                                  type="checkbox"
                                  checked={selectedSkills.includes(skill.name)}
                                  disabled={
                                    matchingCount === 0 &&
                                    !selectedSkills.includes(skill.name)
                                  }
                                  onChange={() => toggleSkill(skill.name)}
                                />
                                <span>
                                  <strong>
                                    <MathText text={skill.name} multiline={false} />
                                  </strong>
                                  <small>
                                    {formatQuestionCount(matchingCount)}
                                  </small>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                        <div className="selftest-filter-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-small"
                            onClick={() => {
                              invalidateGenerated();
                              setSelectedSkills(
                                testOptions?.skills.map(skill => skill.name) ??
                                  []
                              );
                            }}
                          >
                            تحديد كل المهارات
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-small"
                            onClick={() => {
                              invalidateGenerated();
                              setSelectedSkills([]);
                            }}
                          >
                            مسح التحديد
                          </button>
                        </div>
                      </fieldset>
                      <fieldset className="selftest-focus-group">
                        <legend>مستوى الأسئلة</legend>
                        <div className="selftest-level-options">
                          {(["medium", "advanced"] as const).map(level => {
                            const count =
                              testOptions?.skills
                                .filter(skill =>
                                  selectedSkills.includes(skill.name)
                                )
                                .reduce(
                                  (sum, skill) =>
                                    sum + skill.difficultyCounts[level],
                                  0
                                ) ?? 0;
                            const levelCount =
                              testOptions?.difficultyCounts[level] ?? 0;
                            return (
                              <label
                                className="selftest-filter-option"
                                key={level}
                              >
                                <input
                                  type="checkbox"
                                  checked={difficultyLevels.includes(level)}
                                  disabled={levelCount === 0}
                                  onChange={() => toggleDifficulty(level)}
                                />
                                <span>
                                  <strong>{difficultyLabels[level]}</strong>
                                  <small>
                                    {formatQuestionCount(count)}
                                  </small>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                      <p className="selftest-filter-summary" role="status">
                        المتاح وفق تحديدك: {formatQuestionCount(selectedAvailableCount)}.
                      </p>
                      {selectedSkills.length > 0 &&
                        difficultyLevels.length > 0 &&
                        selectedAvailableCount === 0 && (
                          <p className="selftest-options-status" role="status">
                            لا توجد أسئلة تطابق الجمع بين هذه المهارات وهذا
                            المستوى؛ غيّري أحد التحديدين.
                          </p>
                        )}
                      <p className="selftest-difficulty-note" id="selftest-focus-note">
                        المستوى تقدير تدريبي بحسب خطوات الحل؛ اختاري المستوى
                        والمهارات التي ترغبين في تطويرها.
                      </p>
                      {(testOptions?.skills.length ?? 0) > 0 &&
                        selectedSkills.length === 0 && (
                          <p className="selftest-options-status" role="status">
                            حددي مهارة واحدة على الأقل لإنشاء اختبار مركز.
                          </p>
                        )}
                      {difficultyLevels.length === 0 && (
                        <p className="selftest-options-status" role="status">
                          حددي مستوى واحدًا على الأقل.
                        </p>
                      )}
                    </div>
                  )}
              </section>

              <label
                className="selftest-question-count-field"
                htmlFor="selftest-question-count"
              >
                <span>عدد الأسئلة المطلوبة</span>
                <input
                  id="selftest-question-count"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={20}
                  step={1}
                  value={questionCount}
                  onChange={event =>
                    handleQuestionCountChange(event.currentTarget.value)
                  }
                  aria-describedby="selftest-question-count-help"
                />
                <small id="selftest-question-count-help">
                  {category === "pisa"
                    ? "اختاري من 1 إلى 20 سؤالًا من بنك التدريب المتاح في هذا النطاق."
                    : "اختاري من 1 إلى 20 سؤالًا. سيظهر عدد الأسئلة المتحققة المطابقة."}
                </small>
              </label>

              <div className="selftest-action-row">
                <p>
                  <CircleHelp size={16} /> {category === "pisa"
                    ? "تدرّبي على تحليل المواقف وتطبيق الرياضيات في الحياة اليومية."
                    : "يطابق البنك الصف والفصل وسنة الطبعة ورقمها والوحدة؛ تُقدّم فقط الأسئلة ذات أربعة بدائل ومفتاح واحد موثق."}
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void createTest()}
                  disabled={
                    loading ||
                    optionsLoading ||
                    Boolean(optionsError) ||
                    (testOptions !== null && testOptions.availableCount === 0) ||
                    (Boolean(testOptions?.skills.length) &&
                      (selectedSkills.length === 0 ||
                        difficultyLevels.length === 0 ||
                        selectedAvailableCount === 0)) ||
                    (studyScope.grade === "10" && !studyScope.unit)
                  }
                >
                  {loading || optionsLoading ? (
                    <>
                      <Loader2 className="assistant-spin" size={17} /> جارٍ
                      تجهيز الأسئلة المطابقة
                    </>
                  ) : testOptions?.availableCount === 0 ? (
                    <>
                      <CircleHelp size={17} /> لا توجد أسئلة مطابقة
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={17} /> {category === "pisa"
                        ? "ابدئي التدريب السياقي"
                        : "جهّزي الاختبار الموثق"}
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
                  ref={generatedCardRef}
                  className={`generated-test-ready${generated.questions.length ? "" : " is-empty"}`}
                  role="status"
                  aria-live="polite"
                >
                  <div className="generated-test-ready-copy">
                    {generated.questions.length ? (
                      <span className="tag is-olive">
                        <CheckCircle2 size={14} /> جاهز للمحاولة
                      </span>
                    ) : (
                      <span className="tag is-sand">
                        <CircleHelp size={14} /> لا توجد أسئلة مطابقة
                      </span>
                    )}
                    <strong>
                      {`الصف ${generated.scope.grade} · ${generated.scope.semester === "all" ? "الفصلان" : `الفصل ${generated.scope.semester}`} · ${generated.scope.unit || "كل الوحدات"}`}
                    </strong>
                    <small>
                      {generated.questions.length
                        ? `جاهز: ${formatQuestionCount(generated.questions.length)} من المتاح (${formatArabicNumber(generated.availableCount)})، والمطلوب ${formatArabicNumber(generated.requestedCount)}.`
                        : generated.category === "pisa"
                          ? "لا توجد أسئلة متاحة في هذا النطاق حاليًا."
                          : `لا يتوفر سؤال موثق لمسار ${tracks.find(track => track.id === generated.category)?.title ?? "المسار المختار"} في هذا النطاق.`}
                    </small>
                    <small>{generated.notice}</small>
                    {generated.skills.length > 0 && (
                      <small>
                        المهارات: {generated.skills.join("، ")}
                      </small>
                    )}
                    <small>
                      المستوى: {generated.difficultyLevels
                        .map(level => difficultyLabels[level])
                        .join("، ")}
                    </small>
                  </div>
                  {generated.questions.length > 0 && (
                    <div className="hero-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-small"
                        onClick={() => beginBookTest("practice")}
                      >
                        دون مؤقت <BookOpenCheck size={16} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        onClick={() => beginBookTest("timed")}
                      >
                        بمؤقت 5 دقائق <Clock3 size={16} />
                      </button>
                    </div>
                  )}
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
