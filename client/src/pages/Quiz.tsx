import { useEffect } from "react";
import { useLocation } from "wouter";
import {
  ArrowRight,
  Check,
  Clock3,
  Flag,
  Info,
  ListChecks,
  TimerReset,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";
import { formatArabicNumber } from "@/lib/masar";

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export default function Quiz() {
  const {
    quiz,
    activeQuestions,
    startQuiz,
    chooseAnswer,
    setQuizIndex,
    tickQuiz,
    finishQuiz,
  } = useMasar();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!quiz.started || quiz.finished || quiz.mode !== "timed") return;
    const interval = window.setInterval(tickQuiz, 1000);
    return () => window.clearInterval(interval);
  }, [quiz.started, quiz.finished, quiz.mode]);

  useEffect(() => {
    if (
      quiz.started &&
      !quiz.finished &&
      quiz.mode === "timed" &&
      quiz.secondsRemaining <= 0
    ) {
      finishQuiz();
    }
  }, [
    quiz.started,
    quiz.finished,
    quiz.mode,
    quiz.secondsRemaining,
    finishQuiz,
  ]);

  useEffect(() => {
    if (quiz.finished) navigate("/results");
  }, [quiz.finished, navigate]);

  const current = activeQuestions[quiz.currentIndex];
  const isGeneratedPisa =
    quiz.origin === "book" &&
    activeQuestions.some(
      question => question.practiceStatus === "generated-not-official"
    );
  const selected = current ? (quiz.answers[current.id] ?? []) : [];
  const start = (mode: "practice" | "timed") => startQuiz(mode);
  const submit = () => {
    finishQuiz();
    navigate("/results");
  };

  return (
    <SiteFrame active="training">
      <div className="page-container">
        <PageHeading
          eyebrow={
            isGeneratedPisa
              ? "تدريب بأسلوب PISA · مولّد وغير رسمي"
              : quiz.origin === "book"
                ? "اختبار ذاتي من النطاق المعتمد"
              : quiz.origin === "teacher"
                ? "تكليف"
                : "اختبار تجريبي عام"
          }
          title="تدرّب على طريقتك"
          description={
            isGeneratedPisa
              ? "هذه تمارين مولّدة مستندة إلى المادة المعتمدة للوحدتين الأولى والثانية؛ ليست أسئلة رسمية من PISA. لا تظهر تفاصيل مرجع المادة هنا."
              : quiz.origin === "book"
                ? "أسئلة الاختيار وخياراتها مطبوعة كما هي في المادة المعتمدة للنطاق الذي اخترته. راجع النتيجة بعد الإنهاء؛ ولا تظهر تفاصيل المرجع هنا."
              : quiz.origin === "teacher"
                ? "هذا تكليف للمعاينة؛ النتيجة لا تُرسل ولا تُحفظ في حساب طالب."
                : "هذه عينة رياضية أصلية من تصميم مسار للمعاينة فقط، ولا تمثل سؤالًا منسوبًا إلى أي منهج أو اختبار دولي."
          }
        />
        {!quiz.started ? (
          <section
            className="form-card narrow"
            aria-labelledby="quiz-intro-title"
          >
            <span className="track-icon">
              <ListChecks size={22} />
            </span>
            <h2 id="quiz-intro-title" style={{ marginBottom: ".2rem" }}>
              قبل أن تبدأ
            </h2>
            <p style={{ color: "var(--muted)", marginTop: 0 }}>
              تضم العينة أربعة أسئلة، وفيها سؤال يتيح اختيار أكثر من إجابة.
              تُحسب النتيجة محليًا في هذه الجلسة فقط.
            </p>
            <div className="inline-notice">
              <Info size={18} />
              <p>
                الأسئلة عامة وأصلية، ولم تُنسب إلى PISA أو المناهج الأردنية.
              </p>
            </div>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => start("practice")}
              >
                ابدأ دون مؤقت <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => start("timed")}
              >
                ابدأ بمؤقت <Clock3 size={17} />
              </button>
            </div>
          </section>
        ) : current ? (
          <div className="quiz-layout">
            <div className="quiz-topline">
              <span className="question-count">
                السؤال {formatArabicNumber(quiz.currentIndex + 1)} من{" "}
                {formatArabicNumber(activeQuestions.length)}
              </span>
              <div
                className="quiz-progress"
                role="progressbar"
                aria-label="تقدم الاختبار"
                aria-valuemin={0}
                aria-valuemax={activeQuestions.length}
                aria-valuenow={quiz.currentIndex + 1}
              >
                <span
                  style={{
                    width: `${((quiz.currentIndex + 1) / activeQuestions.length) * 100}%`,
                  }}
                />
              </div>
              {quiz.mode === "timed" ? (
                <div
                  className={`quiz-timer${quiz.secondsRemaining <= 30 ? " is-low" : ""}`}
                  aria-live="polite"
                  aria-label={`الوقت المتبقي ${formatTime(quiz.secondsRemaining)}`}
                >
                  <Clock3 size={17} aria-hidden="true" />
                  {formatTime(quiz.secondsRemaining)}
                </div>
              ) : (
                <span className="tag">
                  <TimerReset size={14} /> دون مؤقت
                </span>
              )}
            </div>
            <section
              className="quiz-question-card"
              aria-labelledby="question-text"
            >
              <div className="learning-meta">
                <span className="tag is-sand">
                  {current.practiceStatus === "generated-not-official"
                    ? "تدريب مولّد — ليس سؤالًا رسميًا من PISA"
                    : quiz.origin === "book"
                      ? "اختيار مطبوع موثق"
                    : quiz.origin === "teacher"
                      ? "سؤال تكليف"
                      : "سؤال عام للمعاينة"}
                </span>
                <span className="tag">{current.skill}</span>
                {current.difficulty && (
                  <span className="tag is-sand">
                    المستوى: {current.difficulty}
                  </span>
                  )}
              </div>
              {current.stimulus && (
                <p className="quiz-question-stimulus">{current.stimulus}</p>
              )}
              {current.figureUrl && (
                <figure className="quiz-question-figure">
                  <img
                    src={current.figureUrl}
                    alt={current.figureAlt ?? "شكل داعم للسؤال"}
                    loading="lazy"
                  />
                </figure>
              )}
              <h2 id="question-text">{current.prompt}</h2>
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="form-help" style={{ marginBottom: ".7rem" }}>
                  {current.multiple
                    ? "اختر كل الإجابات الصحيحة."
                    : "اختر إجابة واحدة."}
                </legend>
                <div className="choices-list">
                  {current.choices.map(choice => {
                    const checked = selected.includes(choice.id);
                    return (
                      <label
                        className={`choice-label${checked ? " is-selected" : ""}`}
                        key={choice.id}
                      >
                        <input
                          type={current.multiple ? "checkbox" : "radio"}
                          name={`answer-${current.id}`}
                          checked={checked}
                          onChange={() =>
                            chooseAnswer(
                              current.id,
                              choice.id,
                              current.multiple
                            )
                          }
                        />
                        <span>{choice.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <div className="quiz-hint">
                {current.multiple
                  ? "يمكنك تحديد أكثر من خيار."
                  : "تُسجل إجابتك عند اختيارها."}{" "}
                لا تُعرض صحة الإجابة قبل إنهاء الاختبار.
              </div>
              <div className="quiz-controls">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={quiz.currentIndex === 0}
                  onClick={() => setQuizIndex(quiz.currentIndex - 1)}
                >
                  <ArrowRight size={17} /> السابق
                </button>
                {quiz.currentIndex < activeQuestions.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setQuizIndex(quiz.currentIndex + 1)}
                  >
                    السؤال التالي <ArrowRight size={17} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={submit}
                  >
                    <Flag size={17} /> إنهاء الاختبار
                  </button>
                )}
              </div>
              {quiz.currentIndex < activeQuestions.length - 1 && (
                <button
                  type="button"
                  className="arrow-link"
                  style={{
                    marginTop: ".9rem",
                    border: 0,
                    background: "transparent",
                    padding: 0,
                  }}
                  onClick={() => setQuizIndex(quiz.currentIndex + 1)}
                >
                  تجاوز هذا السؤال
                </button>
              )}
            </section>
            <p
              className="form-help"
              style={{ textAlign: "center", marginTop: ".8rem" }}
            >
              النتيجة لا تُحفظ في حساب طالب في النموذج الأولي.
            </p>
          </div>
        ) : null}
      </div>
    </SiteFrame>
  );
}
