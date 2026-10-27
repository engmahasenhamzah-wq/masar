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
import {
  ArrowLink,
  PageHeading,
  SiteFrame,
} from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";
import { answerIsCorrect, formatArabicNumber } from "@/lib/masar";

export default function Results() {
  const { quiz, activeQuestions, startQuiz } = useMasar();
  const [, navigate] = useLocation();
  const report = useMemo(
    () =>
      activeQuestions.map(question => {
        const selected = quiz.answers[question.id] ?? [];
        return {
          question,
          selected,
          correct: answerIsCorrect(question.correctIds, selected),
          chosenLabels: question.choices
            .filter(choice => selected.includes(choice.id))
            .map(choice => choice.label),
          correctLabels: question.choices
            .filter(choice => question.correctIds.includes(choice.id))
            .map(choice => choice.label),
        };
      }),
    [activeQuestions, quiz.answers]
  );
  const correctCount = report.filter(item => item.correct).length;
  const skills = useMemo(() => {
    const bySkill = new Map<string, { total: number; correct: number }>();
    report.forEach(({ question, correct }) => {
      const current = bySkill.get(question.skill) ?? { total: 0, correct: 0 };
      bySkill.set(question.skill, {
        total: current.total + 1,
        correct: current.correct + (correct ? 1 : 0),
      });
    });
    return [...bySkill.entries()].map(([name, value]) => ({ name, ...value }));
  }, [report]);
  const missedSkills = skills
    .filter(skill => skill.correct < skill.total)
    .map(skill => skill.name);
  const strongSkills = skills
    .filter(skill => skill.correct === skill.total)
    .map(skill => skill.name);
  const retry = () => {
    startQuiz(
      "practice",
      quiz.origin === "teacher" ? activeQuestions : undefined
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
              {quiz.origin === "teacher"
                ? "محتوى أضافه المعلم"
                : "عينة عامة غير منسوبة لمصدر"}
            </span>
          }
        />
        {!quiz.started || !quiz.finished ? (
          <div className="empty-state">
            <Award size={28} />
            <h3>لا توجد نتيجة مكتملة</h3>
            <p>ابدأ اختبارًا، ثم عد إلى هذه الصفحة بعد إنهاء الأسئلة.</p>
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
                {formatArabicNumber(correctCount)} /{" "}
                {formatArabicNumber(report.length)}
                <span>الإجابات الصحيحة</span>
              </div>
              <div>
                <span className="tag is-olive">
                  <Award size={14} />
                  {correctCount === report.length
                    ? "أحسنت، إجاباتك كلها صحيحة"
                    : "خطوة جديدة نحو الإتقان"}
                </span>
                <h2
                  style={{
                    margin: ".65rem 0 .2rem",
                    fontFamily: "Cairo, sans-serif",
                  }}
                >
                  نتيجتك في التدريب
                </h2>
                <p style={{ margin: 0, color: "var(--muted)" }}>
                  أجبت عن{" "}
                  {formatArabicNumber(
                    report.filter(item => item.selected.length > 0).length
                  )}{" "}
                  من {formatArabicNumber(report.length)} أسئلة.{" "}
                  {formatArabicNumber(report.length - correctCount)} إجابات
                  خاطئة أو غير مُجابة تحتاج إلى مراجعة.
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
                  <h2 id="skill-report-title">أين تقدّمت؟</h2>
                </div>
              </div>
              <div className="surface-card">
                <div className="skill-bars">
                  {skills.map(skill => (
                    <div className="skill-row" key={skill.name}>
                      <span>{skill.name}</span>
                      <div
                        className="skill-row-bar"
                        role="progressbar"
                        aria-label={skill.name}
                        aria-valuemin={0}
                        aria-valuemax={skill.total}
                        aria-valuenow={skill.correct}
                      >
                        <span
                          style={{
                            width: `${(skill.correct / skill.total) * 100}%`,
                          }}
                        />
                      </div>
                      <strong>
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
                      {strongSkills.length
                        ? strongSkills.join("، ")
                        : "لم تُسجل إجابة صحيحة بعد. راجع الخطوات وجرّب من جديد."}
                    </p>
                  </div>
                  <div className="inline-notice">
                    <Lightbulb size={18} />
                    <p>
                      <strong>مهارات تحتاج إلى مراجعة:</strong>{" "}
                      {missedSkills.length
                        ? missedSkills.join("، ")
                        : "أجبت عن جميع مهارات هذه العينة بشكل صحيح."}
                    </p>
                  </div>
                </div>
                <div className="inline-notice" style={{ marginTop: ".7rem" }}>
                  <Lightbulb size={18} />
                  <p>
                    <strong>الخطوة التالية:</strong>{" "}
                    {missedSkills.length
                      ? "راجع الحلول المتاحة، ثم أعد المحاولة أو اطلب تلميحًا من مساعد مسار."
                      : "اختر اختبارًا آخر من المسارات المنشورة."}{" "}
                    توصية محدودة بالمحاولة الحالية؛ ليست حكمًا عامًا على مستوى
                    الطالب.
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
                    <h2 id="answer-review-title">إجاباتك والحل</h2>
                    <p>المراجعة متاحة حسب إعداد المعلم عند بداية المحاولة.</p>
                  </div>
                </div>
                <div className="review-list">
                  {report.map(
                    ({ question, correct, chosenLabels, correctLabels }) => (
                      <article
                        key={question.id}
                        className={`review-item${correct ? " is-correct" : " is-incorrect"}`}
                      >
                        <div
                          className={`answer-status ${correct ? "good" : "bad"}`}
                        >
                          {correct ? (
                            <>
                              <CheckCircle2 size={17} /> إجابة صحيحة
                            </>
                          ) : (
                            <>
                              <XCircle size={17} /> إجابة خاطئة أو غير مُجابة
                            </>
                          )}
                        </div>
                        <h3>{question.prompt}</h3>
                        {question.sourceName && (
                          <p className="form-help">
                            المصدر الذي أضافه المعلم: {question.sourceName} ·{" "}
                            {question.sourceReference}
                          </p>
                        )}
                        <p
                          style={{ margin: ".15rem 0", color: "var(--muted)" }}
                        >
                          <strong>إجابتك:</strong>{" "}
                          {chosenLabels.length
                            ? chosenLabels.join("، ")
                            : "لم تُجب"}
                        </p>
                        <p
                          style={{ margin: ".15rem 0", color: "var(--muted)" }}
                        >
                          <strong>الإجابة الصحيحة:</strong>{" "}
                          {correctLabels.join("، ")}
                        </p>
                        <div
                          className="inline-notice"
                          style={{ marginTop: ".65rem" }}
                        >
                          <Lightbulb size={17} />
                          <p>
                            <strong>شرح مبسط:</strong>{" "}
                            {question.explanation ||
                              "لم يضف المعلم شرحًا لهذا السؤال بعد."}
                          </p>
                        </div>
                      </article>
                    )
                  )}
                </div>
              </section>
            ) : (
              <div className="inline-notice" style={{ marginTop: "1.2rem" }}>
                <CircleHelp size={18} />
                <p>
                  أوقف المعلم مراجعة الإجابات لهذه المحاولة؛ تظهر الدرجة وتقرير
                  المهارات فقط.
                </p>
              </div>
            )}
            <div className="hero-actions" style={{ marginTop: "1.5rem" }}>
              <button type="button" className="btn btn-primary" onClick={retry}>
                <RotateCcw size={17} /> أعد التدريب
              </button>
              <Link className="btn btn-secondary" href="/training">
                اختر اختبارًا آخر
              </Link>
              <Link className="btn btn-quiet" href="/assistant">
                اطلب تلميحًا
              </Link>
            </div>
            <div style={{ marginTop: "1rem" }}>
              <ArrowLink href="/teacher">
                إعداد مراجعة الإجابات في لوحة المعلم
              </ArrowLink>
            </div>
          </>
        )}
      </div>
    </SiteFrame>
  );
}
