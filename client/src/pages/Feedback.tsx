import { useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, MessageSquareText, ShieldCheck } from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";

export default function Feedback() {
  const { addFeedback } = useMasar();
  const [type, setType] = useState("اقتراح");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!subject.trim() || !details.trim()) {
      setError("أدخل موضوع الرسالة وتفاصيلها؛ المسافات وحدها لا تكفي.");
      setSent(false);
      return;
    }
    // Public prototype: never retain the user's text in the shared preview dashboard.
    addFeedback({
      type: "اقتراح · بيانات توضيحية",
      subject: "مثال تجريبي لدورة مراجعة الرسائل",
      details:
        "هذه رسالة توضيحية عامة لمعاينة حالات المراجعة والرد. لا تحتوي النص الذي كتبه المستخدم ولا أي بيانات شخصية. مثال الاقتراح: إضافة تعليمات أوضح قبل التدريب.",
    });
    setSubject("");
    setDetails("");
    setError("");
    setSent(true);
  };

  return (
    <SiteFrame active="home">
      <div className="page-container">
        <PageHeading
          eyebrow="نستمع ونحسّن"
          title="الشكاوى والاقتراحات"
          description="واجهة توضيحية للإرسال. لا تكتب بيانات شخصية؛ الرسائل الفعلية تحتاج إلى خادم وصلاحيات خاصة قبل تشغيلها."
        />
        <section className="form-card" aria-labelledby="feedback-title">
          <div className="learning-meta">
            <span className="track-icon">
              <MessageSquareText size={21} />
            </span>
            <span className="tag is-sand">معاينة فقط</span>
          </div>
          <h2
            id="feedback-title"
            style={{
              margin: ".75rem 0 .3rem",
              fontFamily: "Cairo, sans-serif",
            }}
          >
            ما الذي تود مشاركته؟
          </h2>
          <p style={{ color: "var(--muted)", marginTop: 0 }}>
            يتضمن النموذج نوع الرسالة وموضوعها وتفاصيلها. لا نطلب بريدًا أو
            اسمًا.
          </p>
          <div className="inline-notice" style={{ marginBottom: "1rem" }}>
            <ShieldCheck size={18} />
            <p>
              <strong>خصوصية المعاينة:</strong> لا يُحفظ النص الذي تكتبه ولا
              يظهر في لوحة الإدارة العامة. بعد الضغط يُمسح، وتُضاف رسالة توضيحية
              جاهزة بدلًا منه لمعاينة دورة المراجعة.
            </p>
          </div>
          <form className="form-grid" onSubmit={submit}>
            <div className="form-field">
              <label htmlFor="feedback-type">نوع الرسالة</label>
              <select
                id="feedback-type"
                value={type}
                onChange={event => setType(event.target.value)}
              >
                <option>اقتراح</option>
                <option>شكوى</option>
                <option>مشكلة تقنية</option>
                <option>استفسار</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="feedback-subject">الموضوع</label>
              <input
                id="feedback-subject"
                value={subject}
                onChange={event => setSubject(event.target.value)}
                placeholder="عنوان مختصر للمعاينة"
                required
                maxLength={100}
              />
            </div>
            <div className="form-field full">
              <label htmlFor="feedback-details">التفاصيل</label>
              <textarea
                id="feedback-details"
                value={details}
                onChange={event => setDetails(event.target.value)}
                placeholder="جرّب كتابة تفاصيل عامة دون معلومات شخصية"
                required
                maxLength={1500}
              />
            </div>
            <div className="form-field full">
              <button type="submit" className="btn btn-primary">
                معاينة الإرسال والمراجعة <MessageSquareText size={17} />
              </button>
            </div>
          </form>
          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}
          {sent && (
            <div className="success-message" role="status" aria-live="polite">
              <CheckCircle2
                size={17}
                style={{ verticalAlign: "middle", marginInlineEnd: ".35rem" }}
              />
              اكتملت معاينة الإرسال. لم تُرسل رسالتك إلى المدرسة ولم يُحفظ نصها.
              أُضيف مثال توضيحي جاهز إلى لوحة المعاينة لمراجعة الحالة والرد.
            </div>
          )}
        </section>
        <div
          className="inline-notice"
          style={{ maxWidth: 720, margin: "1rem auto 0" }}
        >
          <MessageSquareText size={18} />
          <p>
            مراجعة الرسائل الحقيقية للمعلم أو المدير فقط تحتاج مصادقة وصلاحيات
            على الخادم.{" "}
            <Link className="arrow-link" href="/admin">
              معاينة المراجعة ببيانات توضيحية
            </Link>
          </p>
        </div>
      </div>
    </SiteFrame>
  );
}
