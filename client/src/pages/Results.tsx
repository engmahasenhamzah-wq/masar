import { useMemo } from "react";
import { useLocation, Link } from "wouter";
import {
  Award,
  CheckCircle2,
  CircleHelp,
  Lightbulb,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";
import { formatArabicNumber } from "@/lib/masar";
import MathText from "@/components/masar/MathText";
import { buildQuizReport } from "@/lib/quiz-report";
import "@/styles/training.css";

function semesterLabel(value: string) {
  return value === "1"
    ? "الفصل الأول"
    : value === "2"
      ? "الفصل الثاني"
      : "الفصلان";
}

export default function Results() {
  const { quiz, activeQuestions, startQuiz } = useMasar();
  const [, navigate] = useLocation();
  const report = useMemo(
    () =>
      buildQuizReport(activeQuestions, quiz.answers, {
        reviewAllowed: quiz.reviewAllowed,
      }),
    [activeQuestions, quiz.answers, quiz.reviewAllowed]
  );
  const missedSkills = report.skills
    .filter(skill => skill.correct < skill.total)
    .map(skill => skill.name);
  const strongSkills = report.skills
    .filter(skill => skill.correct === skill.total)
    .map(skill => skill.name);
  const retry = () => {
    startQuiz(
      "practice",
      quiz.origin === "sample" ? undefined : activeQuestions,
      300,
      quiz.origin === "sample" ? undefined : quiz.origin,
      quiz.studyScope
    );
    navigate("/quiz");
  };

  return (
    <SiteFrame active="training">
      <div className="page-container">
        <PageHeading
          eyebrow="مراجعة التعلّم"
          title="نتيجة المحاولة"
          description="تقرير فوري للمحاولة الحالية فقط. لا تُحفظ الإجابات أو تُضاف إلى سجل طالب في هذا النموذج."
          aside={
            <span className="tag is-sand">
              <CircleHelp size={14} />
              {activeQuestions.some(question => question.practiceStatus === "local-unofficial")
                ? "تدريب محلي غير رسمي"
                : quiz.origin === "book"
                ? "اختبار موثق من النطاق المحدد"
                : quiz.origin === "teacher"
                  ? "تكليف"
                  : "عينة عامة غير منسوبة"}
            </span>
          }
        />
        {!quiz.started || !quiz.finished ? (
          <div className="empty-state">
            <Award size={28} />
            <h3>لا توجد نتيجة مكتملة</h3>
            <p>ابدئي اختبارًا، ثم عودي إلى هذه الصفحة بعد إنهاء الأسئلة.</p>
            <Link
              className="btn btn-primary"
              href="/training"
              style={{ marginTop: ".9rem" }}
            >
              العودة إلى التدريب
            </Link>
          </div>
        ) : (
          <>
            <section className="result-summary" aria-label="ملخص الدرجة">
              <div className="result-score">
                {report.percentage === null ? "—" : `${formatArabicNumber(report.percentage)}٪`}
                <span>{report.percentage === null ? "لا توجد درجة آلية" : "نسبة صحيحة"}</span>
              </div>
              <div>
                <span className="tag is-olive">
                  <Award size={14} />
                  {report.percentage === null
                    ? "مراجعة ذاتية دون درجة آلية"
                    : report.percentage === 100
                      ? "أحسنت، إجاباتك كلها صحيحة"
                      : "خطوة جديدة نحو الإتقان"}
                </span>
                <h2
                  style={{
                    margin: ".65rem 0 .2rem",
                    fontFamily: "Cairo, sans-serif",
                  }}
                >
                  نتيجتك في هذه العينة
                </h2>
                <p style={{ margin: 0, color: "var(--muted)" }}>
                  {report.total > 0
                    ? <>أجبتِ عن {formatArabicNumber(report.answeredCount)} من {formatArabicNumber(report.total)}: الصحيحة {formatArabicNumber(report.correctCount)}، والخاطئة {formatArabicNumber(report.incorrectCount)}، ودون إجابة {formatArabicNumber(report.unansweredCount)}.</>
                    : "لا توجد أسئلة قابلة للتصحيح آليًا في هذه المحاولة؛ تُراجع الإجابات الإنشائية ذاتيًا."}
                </p>
                {report.subjectiveCount > 0 && (
                  <p style={{ margin: ".35rem 0 0", color: "var(--muted)" }}>
                    أسئلة المراجعة الذاتية: {formatArabicNumber(report.subjectiveAnsweredCount)} من {formatArabicNumber(report.subjectiveCount)} أُجيب عنها؛ لا تدخل في مقام الدرجة الآلية.
                  </p>
                )}
                <p style={{ margin: ".45rem 0 0", color: "var(--muted)" }}>
                  نطاق الاختبار: الصف {quiz.studyScope.grade} ·{" "}
                  {semesterLabel(quiz.studyScope.semester)} ·{" "}
                  {quiz.studyScope.unit || "كل الوحدات"}
                  {quiz.studyScope.editionYear
                    ? ` · ${quiz.studyScope.editionYear}`
                    : ""}
                </p>
              </div>
            </section>

            <section
              className="section-block"
              aria-labelledby="skill-report-title"
            >
              <div className="section-heading">
                <div>
                  <div className="eyebrow">
                    <span className="eyebrow-line" /> تقرير المهارات
                  </div>
                  <h2 id="skill-report-title">نسبة كل مهارة وحجم عينتها</h2>
                </div>
              </div>
              <div className="surface-card">
                <div className="skill-bars">
                  {report.skills.map(skill => (
                    <div className="skill-row" key={skill.name}>
                      <span>{skill.name}</span>
                      <div
                        className="skill-row-bar"
                        role="progressbar"
                        aria-label={skill.name}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={skill.percentage}
                      >
                        <span style={{ width: `${skill.percentage}%` }} />
                      </div>
                      <strong>
                        {formatArabicNumber(skill.percentage)}% ·{" "}
                        {formatArabicNumber(skill.correct)}/
                        {formatArabicNumber(skill.total)}
                      </strong>
                    </div>
                  ))}
                </div>
                <div className="two-column" style={{ marginTop: "1rem" }}>
                  <div className="inline-notice">
                    <CheckCircle2 size={18} />
                    <p>
                      <strong>نقاط القوة في هذه المحاولة:</strong>{" "}
                      {!report.skills.length
                        ? "لا توجد مهارات قابلة للقياس آليًا في هذه العينة. قارني إجاباتك الإنشائية بنماذجها."
                        : strongSkills.length
                        ? strongSkills.join("، ")
                        : "لم تُسجل إجابة صحيحة بعد. راجعي الخطوات وجرّبي من جديد."}
                    </p>
                  </div>
                  <div className="inline-notice">
                    <Lightbulb size={18} />
                    <p>
                      <strong>مهارات تحتاج إلى مراجعة:</strong>{" "}
                      {!report.skills.length
                        ? "لا توجد مهارات قابلة للقياس آليًا في هذه العينة."
                        : missedSkills.length
                        ? missedSkills.join("، ")
                        : "أجبت عن جميع مهارات هذه العينة بشكل صحيح."}
                    </p>
                  </div>
                </div>
                <div className="inline-notice" style={{ marginTop: ".7rem" }}>
                  <Lightbulb size={18} />
                  <p>
                    <strong>الخطوة التالية:</strong>{" "}
                    {report.recommendations.join(" ")} توصية محدودة بالمحاولة
                    الحالية؛ ليست حكمًا عامًا على مستوى الطالبة.
                  </p>
                </div>
              </div>
            </section>

            {quiz.reviewAllowed ? (
              <section
                className="section-block"
                aria-labelledby="answer-review-title"
              >
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">
                      <span className="eyebrow-line" /> مراجعة الإجابات
                    </div>
                    <h2 id="answer-review-title">إجاباتك والحل والتوجيه</h2>
                    <p>
                      راجعي إجابتك وشرح السؤال وسبب الخطأ بعد انتهاء
                      المحاولة.
                    </p>
                  </div>
                </div>
                <div className="review-list">
                  {report.items.map(item => {
                    const review = item.review;
                    if (!review) return null;
                    return (
                      <article
                        key={item.question.id}
                        className={`review-item${item.subjective ? "" : item.correct ? " is-correct" : " is-incorrect"}`}
                      >
                        <div
                          className={`answer-status ${item.subjective || item.correct ? "good" : "bad"}`}
                        >
                          {item.subjective ? (
                            <><CircleHelp size={17} /> مراجعة ذاتية — لا تُحتسب خطأً</>
                          ) : item.correct ? (
                            <>
                              <CheckCircle2 size={17} /> إجابة صحيحة
                            </>
                          ) : (
                            <>
                              <XCircle size={17} /> {item.diagnosisLabel}
                            </>
                          )}
                        </div>
                        {item.question.stimulus && (
                          <p className="review-question-stimulus">
                            <MathText text={item.question.stimulus} />
                          </p>
                        )}
                        {item.question.figureUrl && (
                          <figure className="review-question-figure">
                            <img
                              src={item.question.figureUrl}
                              alt={item.question.figureAlt ?? "شكل داعم للسؤال"}
                              loading="lazy"
                            />
                          </figure>
                        )}
                        {item.question.practiceStatus === "local-unofficial" && (
                          <span className="tag is-sand">تدريب محلي غير رسمي · ليس اختبارًا دوليًا منشورًا</span>
                        )}
                        <h3>
                          <MathText text={item.question.prompt} />
                        </h3>
                        <p style={{ margin: ".15rem 0", color: "var(--muted)", whiteSpace: "pre-wrap" }}>
                          <strong>إجابتك:</strong>{" "}
                          {(review.userAnswer || review.selectedLabels.length) ? (
                            <MathText
                              text={review.userAnswer || review.selectedLabels.join("، ")}
                            />
                          ) : (
                            "لم تُجيبي"
                          )}
                        </p>
                        {item.subjective || item.question.responseType === "numeric" || item.question.responseType === "short_text" ? (
                          <p style={{ margin: ".15rem 0", color: "var(--muted)" }}>
                            <strong>نموذج الإجابة:</strong>{" "}
                            {review.modelAnswer ? (
                              <MathText text={review.modelAnswer} />
                            ) : (
                              "لا يتوفر نموذج إجابة موثق."
                            )}
                          </p>
                        ) : (
                          <p style={{ margin: ".15rem 0", color: "var(--muted)" }}>
                            <strong>الإجابة الصحيحة:</strong>{" "}
                            <MathText text={review.correctLabels.join("، ")} />
                          </p>
                        )}
                        <div
                          className="inline-notice"
                          style={{ marginTop: ".65rem" }}
                        >
                          <Lightbulb size={17} />
                          <p>
                            <strong>شرح السؤال:</strong>{" "}
                            <MathText text={review.explanation} />
                            <br />
                            <strong>توجيه عملي:</strong>{" "}
                            <MathText text={item.guidance} />
                          </p>
                        </div>
                        {!item.correct && (
                          <Link
                            className="arrow-link"
                            href={`/assistant?prompt=${encodeURIComponent(review.assistantPrompt)}`}
                            style={{ marginTop: ".7rem" }}
                          >
                            تدرّبي على الخطأ مع مساعد مسار{" "}
                            <RotateCcw size={15} />
                          </Link>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : (
              <div className="inline-notice" style={{ marginTop: "1.2rem" }}>
                <CircleHelp size={18} />
                <p>
                  مراجعة الإجابات والنماذج والشرح غير متاحة لهذه المحاولة؛ تظهر
                  الدرجة الآلية وعدد أسئلة المراجعة الذاتية دون كشف الإجابات.
                </p>
              </div>
            )}
            <div className="hero-actions" style={{ marginTop: "1.5rem" }}>
              <button type="button" className="btn btn-primary" onClick={retry}>
                <RotateCcw size={17} /> أعيدي التدريب
              </button>
              <Link className="btn btn-secondary" href="/training?tab=report">
                تقرير التدريب
              </Link>
              <Link className="btn btn-quiet" href="/training">
                اختاري اختبارًا آخر
              </Link>
              <Link className="btn btn-quiet" href="/assistant">
                اطلبي تلميحًا
              </Link>
            </div>
          </>
        )}
      </div>
    </SiteFrame>
  );
}
