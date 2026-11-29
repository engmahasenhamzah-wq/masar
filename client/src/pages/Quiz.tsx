import { useEffect, useRef } from "react";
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
import MathText from "@/components/masar/MathText";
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

  const questionCardRef = useRef<HTMLElement | null>(null);
  const firstRenderRef = useRef(true);

  // عند الانتقال إلى سؤال آخر نصعد إلى أول بطاقة السؤال
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    const card = questionCardRef.current;
    if (!card) return;
    const top = card.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [quiz.currentIndex]);

  const current = activeQuestions[quiz.currentIndex];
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
            quiz.origin === "book"
              ? "اختبار ذاتي من النطاق المعتمد"
              : quiz.origin === "teacher"
                ? "تكليف"
                : "اختبار تجريبي عام"
          }
          title="تدرّبي على طريقتك"
          description={
            quiz.origin === "book"
              ? "أسئلة متحققة من القسم المحدد، وقد تكون اختيارًا أو إجابة مفتوحة. راجعي النتيجة بعد الإنهاء."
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
              قبل أن تبدئي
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
                ابدئي دون مؤقت <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => start("timed")}
              >
                ابدئي بمؤقت <Clock3 size={17} />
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
              ref={questionCardRef}
              className="quiz-question-card"
              aria-labelledby="question-text"
            >
              <div className="learning-meta">
                <span className="tag is-sand">
                  {current.practiceStatus === "local-unofficial"
                    ? "تدريب محلي غير رسمي"
                    : quiz.origin === "book"
                      ? current.responseType === "constructed_response"
                        ? "مراجعة ذاتية"
                        : current.responseType === "numeric" || current.responseType === "short_text"
                          ? "سؤال مفتوح موثق"
                          : "سؤال موثق"
                    : quiz.origin === "teacher"
                      ? "سؤال تكليف"
                      : "سؤال عام للمعاينة"}
                </span>
                {current.practiceStatus === "local-unofficial" && (
                  <span className="tag is-sand">ليس اختبارًا دوليًا منشورًا</span>
                )}
                <span className="tag">
                  <MathText text={current.skill} multiline={false} />
                </span>
                {current.difficulty && (
                  <span className="tag is-sand">
                    المستوى: {current.difficulty}
                  </span>
                  )}
              </div>
              {current.stimulus && (
                <p className="quiz-question-stimulus">
                  <MathText text={current.stimulus} />
                </p>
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
              <h2 id="question-text">
                <MathText text={current.prompt} />
              </h2>
              {(current.responseType ?? "single_choice") === "single_choice" || current.responseType === "true_false" ? (
                <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="form-help" style={{ marginBottom: ".7rem" }}>
                    {current.multiple ? "اختاري كل الإجابات الصحيحة." : "اختاري إجابة واحدة."}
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
                        <span>
                          <MathText text={choice.label} multiline={false} />
                        </span>
                      </label>
                    );
                  })}
                  </div>
                </fieldset>
              ) : (
                <label className="form-field" htmlFor={`answer-${current.id}`}>
                  <span>
                    {current.responseType === "constructed_response"
                      ? "اكتبي حلّك وخطواتك (مراجعة ذاتية؛ لا تدخل في الدرجة الآلية)."
                      : current.responseType === "numeric"
                        ? "اكتبي الإجابة العددية؛ يمكن إدخال أكثر من قيمة مفصولة بفاصلة."
                        : "اكتبي إجابتك النصية."}
                  </span>
                  <textarea
                    id={`answer-${current.id}`}
                    rows={current.responseType === "constructed_response" ? 7 : 3}
                    value={selected[0] ?? ""}
                    onChange={event => chooseAnswer(current.id, event.target.value, false)}
                    placeholder="اكتبي إجابتك هنا…"
                    dir="auto"
                  />
                </label>
              )}
              <div className="quiz-hint">
                {current.responseType === "constructed_response"
                  ? "هذه المسألة إنشائية للمراجعة الذاتية، ويمكنك مناقشة حلك مع مساعد مسار بعد الاختبار."
                  : current.responseType === "numeric" || current.responseType === "short_text"
                    ? "تُسجل إجابتك النصية محليًا في المحاولة. لا تُعرض صحة الإجابة قبل إنهاء الاختبار."
                    : current.multiple
                      ? "يمكنك تحديد أكثر من خيار. لا تُعرض صحة الإجابة قبل إنهاء الاختبار."
                      : "تُسجل إجابتك عند اختيارها. لا تُعرض صحتها قبل إنهاء الاختبار."}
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
