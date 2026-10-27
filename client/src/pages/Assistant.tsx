import { useState } from "react";
import { Link } from "wouter";
import {
  Bot,
  BookOpen,
  ExternalLink,
  Lightbulb,
  LockKeyhole,
  Send,
  Sparkles,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";

export default function Assistant() {
  const { entries, geoActivities, aiProvider } = useMasar();
  const [question, setQuestion] = useState("");
  const [submittedQuestion, setSubmittedQuestion] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [level, setLevel] = useState("شرح مبسط");
  const [sourceId, setSourceId] = useState("");
  const verifiedSources = entries.filter(
    entry => entry.published && entry.category !== "general" && entry.sourceName
  );

  const submitQuestion = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!question.trim()) return;
    setSubmittedQuestion(question.trim());
    setQuestion("");
  };

  return (
    <SiteFrame active="assistant">
      <div className="page-container">
        <PageHeading
          eyebrow="مساندتك في التفكير"
          title="مساعد مسار"
          description="مساحة مستقلة للتلميحات وشرح الخطوات والتدريبات الإضافية. لن ينسب المساعد إجابة إلى مصدر غير متاح."
          aside={
            <span className="tag is-sand">
              <LockKeyhole size={14} /> {aiProvider}
            </span>
          }
        />
        <div className="two-column">
          <section>
            <div
              className="form-grid surface-card"
              style={{ marginBottom: ".8rem" }}
            >
              <div className="form-field">
                <label htmlFor="assistant-level">مستوى الشرح</label>
                <select
                  id="assistant-level"
                  value={level}
                  onChange={event => setLevel(event.target.value)}
                >
                  <option>شرح مبسط</option>
                  <option>شرح متوسط</option>
                  <option>تفكير أعمق</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="assistant-source">المصدر المطلوب</label>
                <select
                  id="assistant-source"
                  value={sourceId}
                  onChange={event => setSourceId(event.target.value)}
                >
                  <option value="">دون مصدر محدد</option>
                  {verifiedSources.map(entry => (
                    <option key={entry.id} value={entry.id}>
                      {entry.sourceName} {entry.unit && `· ${entry.unit}`}
                    </option>
                  ))}
                </select>
              </div>
              <p className="form-help" style={{ gridColumn: "1 / -1" }}>
                اختيارات معاينة فقط؛ لا تُرسل إلى خدمة. عند غياب مصدر موثّق
                يُصرّح بذلك.
              </p>
            </div>
            <div className="assistant-window" aria-label="نافذة مساعد مسار">
              <div className="assistant-window-head">
                <span className="track-icon">
                  <Bot size={21} />
                </span>
                <div>
                  <h2>مساعد مسار</h2>
                  <p>الإجابة الحية غير موصولة في هذه المعاينة</p>
                </div>
              </div>
              <div className="assistant-body" aria-live="polite">
                {!submittedQuestion ? (
                  <div className="assistant-empty">
                    <span className="track-icon">
                      <Sparkles size={21} />
                    </span>
                    <h3>فكّر بصوت عالٍ</h3>
                    <p>
                      اكتب مسألة أو سؤالًا تربويًا أو إرشاديًا. سيبيّن النموذج
                      بوضوح عند غياب إجابة موثّقة.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="assistant-message user-message">
                      <p>{submittedQuestion}</p>
                    </div>
                    <div className="assistant-message">
                      <p>
                        <strong>
                          لا توجد خدمة ذكاء اصطناعي متصلة في هذه المعاينة.
                        </strong>{" "}
                        لم يُرسل سؤالك إلى أي جهة. بعد إضافة مصادر موثقة وربط
                        الخدمة من الخادم، سيظهر اسم المصدر أو الوحدة مع الإجابة.
                      </p>
                      <p style={{ marginTop: ".55rem" }}>
                        يمكنك استكشاف المثال التعليمي العام أدناه؛ وهو توضيحي
                        ولا يُنسب إلى منهج.
                      </p>
                    </div>
                  </>
                )}
              </div>
              <form className="assistant-compose" onSubmit={submitQuestion}>
                <label htmlFor="assistant-prompt" className="sr-only">
                  اكتب سؤالك لمساعد مسار
                </label>
                <textarea
                  id="assistant-prompt"
                  value={question}
                  onChange={event => setQuestion(event.target.value)}
                  placeholder="اكتب سؤالك الرياضي أو التربوي…"
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  aria-label="إرسال السؤال للمعاينة"
                >
                  <Send size={17} /> اسأل
                </button>
              </form>
            </div>
            <p className="form-help" style={{ marginTop: ".55rem" }}>
              المحتوى المكتوب يبقى في واجهة الصفحة فقط حتى مغادرتها؛ لا ترسل
              معلومات شخصية.
            </p>
          </section>

          <aside className="card-stack">
            <div className="surface-card">
              <div className="learning-meta">
                <span className="track-icon">
                  <BookOpen size={20} />
                </span>
                <span className="tag">مصادر موثقة</span>
              </div>
              <h2 style={{ margin: ".8rem 0 .25rem" }}>مصادر الإجابة</h2>
              {verifiedSources.length ? (
                <div className="activity-list">
                  {verifiedSources.map(entry => (
                    <div className="activity-link" key={entry.id}>
                      <div>
                        <strong>{entry.sourceName}</strong>
                        <div className="form-help">
                          {entry.unit || entry.lesson || entry.category}
                        </div>
                      </div>
                      <span className="tag is-olive">مضاف من المعلم</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state" style={{ padding: "1.2rem" }}>
                  <p>
                    لا توجد مصادر موثقة مضافة بعد. لن تُنسب إجابة إلى المنهج في
                    غياب المصدر.
                  </p>
                  <Link
                    href="/teacher"
                    className="arrow-link"
                    style={{ marginTop: ".55rem" }}
                  >
                    إضافة محتوى موثق
                  </Link>
                </div>
              )}
            </div>
            <div className="surface-card">
              <div className="learning-meta">
                <span className="track-icon">
                  <Lightbulb size={20} />
                </span>
                <span className="tag is-sand">مثال توضيحي</span>
              </div>
              <h2 style={{ margin: ".8rem 0 .25rem" }}>تلميح قبل الحل</h2>
              <div className="demo-step">
                <h3>المسألة: ١٢ + ١٨</h3>
                <p>مثال عام من تصميم النموذج، وليس منسوبًا إلى مصدر تعليمي.</p>
              </div>
              <div className="hero-actions" style={{ marginTop: ".7rem" }}>
                <button
                  className="btn btn-secondary btn-small"
                  type="button"
                  onClick={() => {
                    setShowHint(value => !value);
                    setShowSolution(false);
                  }}
                >
                  {showHint ? "إخفاء التلميح" : "أرني تلميحًا"}
                </button>
                <button
                  className="btn btn-quiet btn-small"
                  type="button"
                  onClick={() => {
                    setShowSolution(value => !value);
                    setShowHint(false);
                  }}
                >
                  {showSolution ? "إخفاء الحل" : "أظهر الحل"}
                </button>
              </div>
              {showHint && (
                <div className="inline-notice" style={{ marginTop: ".75rem" }}>
                  <Lightbulb size={17} />
                  <p>اجمع العشرات أولًا، ثم اجمع الآحاد.</p>
                </div>
              )}
              {showSolution && (
                <div className="inline-notice" style={{ marginTop: ".75rem" }}>
                  <CheckCircleIcon />
                  <p>١٢ + ١٨ = (١٠ + ١٠) + (٢ + ٨) = ٢٠ + ١٠ = ٣٠.</p>
                </div>
              )}
              {showSolution && (
                <p className="form-help" style={{ marginTop: ".6rem" }}>
                  تدريب إضافي عام: جرّب جمع ١٤ + ١٦ بالطريقة نفسها. لا يُنسب هذا
                  التدريب إلى مصدر.
                </p>
              )}
            </div>
          </aside>
        </div>

        <section className="section-block" aria-labelledby="geogebra-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> استكشف الرسم
              </div>
              <h2 id="geogebra-title">أنشطة GeoGebra</h2>
              <p>
                يمكن للإدارة إضافة روابط مناسبة للرسوم البيانية والهندسة
                والتمثيلات الرياضية.
              </p>
            </div>
            <Link href="/admin" className="arrow-link">
              إدارة الروابط
            </Link>
          </div>
          <div className="surface-card">
            {geoActivities.length ? (
              <div className="activity-list">
                {geoActivities.map(activity => (
                  <a
                    className="activity-link"
                    href={activity.url}
                    target="_blank"
                    rel="noreferrer"
                    key={activity.id}
                  >
                    <span>
                      <strong>{activity.title}</strong>
                      <span
                        style={{
                          display: "block",
                          color: "var(--muted)",
                          fontSize: ".87rem",
                        }}
                      >
                        {activity.description}
                      </span>
                    </span>
                    <ExternalLink size={17} aria-label="يفتح في نافذة جديدة" />
                  </a>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: "1.35rem" }}>
                <p>
                  لم تُضف أنشطة خاصة بعد. يمكنك استخدام أداة الرسوم مباشرة أو
                  إضافة رابط نشاط من لوحة الإدارة.
                </p>
                <a
                  href="https://www.geogebra.org/calculator"
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-small"
                  style={{ marginTop: ".75rem" }}
                >
                  فتح حاسبة GeoGebra <ExternalLink size={15} />
                </a>
              </div>
            )}
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}

function CheckCircleIcon() {
  return (
    <span aria-hidden="true" style={{ flex: "0 0 auto", fontWeight: 900 }}>
      ✓
    </span>
  );
}
