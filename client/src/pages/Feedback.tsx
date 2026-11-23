import { useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, MessageSquareText, ShieldCheck } from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";
import SourceLibrary from "@/components/masar/SourceLibrary";

export default function Feedback() {
  const { addFeedback } = useMasar();
  const reviewFromLink = new URLSearchParams(window.location.search).get("review") === "sources";
  const [type, setType] = useState(reviewFromLink ? "مراجعة مصدر" : "اقتراح");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [sourceReviewOpen, setSourceReviewOpen] = useState(reviewFromLink);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!subject.trim() || !details.trim()) {
      setError("أدخل موضوع الرسالة وتفاصيلها؛ المسافات وحدها لا تكفي.");
      setSent(false);
      return;
    }
    // Public prototype: never retain the user's text in the shared preview dashboard.
    addFeedback({
      type: `${type} · بيانات توضيحية`,
      subject: "مثال تجريبي لدورة مراجعة الرسائل",
      details:
        "هذه رسالة توضيحية عامة لمعاينة حالات المراجعة والرد. لا تحتوي النص الذي كتبه المستخدم ولا أي بيانات شخصية.",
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
          description="أرسل ملاحظة أو راجع بيانات المصادر من مساحة واحدة. لا تكتب بيانات شخصية؛ الإرسال الحقيقي يحتاج إلى خادم وصلاحيات خاصة."
        />
        <section className="form-card" aria-labelledby="feedback-title">
          <div className="learning-meta">
            <span className="track-icon">
              <MessageSquareText size={21} />
            </span>
            <span className="tag is-sand">معاينة فقط</span>
          </div>
          <h2 id="feedback-title" className="auth-title">
            ما الذي تود مشاركته؟
          </h2>
          <p style={{ color: "var(--muted)", marginTop: 0 }}>
            اختر نوع الرسالة، ويمكنك اختيار «مراجعة مصدر» إذا لاحظت خطأً في مرجع.
            لا نطلب بريدًا أو اسمًا.
          </p>
          <div className="inline-notice" style={{ marginBottom: "1rem" }}>
            <ShieldCheck size={18} />
            <p>
              <strong>خصوصية المعاينة:</strong> لا يُحفظ النص الذي تكتبه ولا يظهر
              في لوحة الإدارة العامة. بعد الضغط يُمسح، وتُضاف رسالة توضيحية جاهزة
              بدلًا منه لمعاينة دورة المراجعة.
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
                <option>مراجعة مصدر</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="feedback-subject">الموضوع</label>
              <input
                id="feedback-subject"
                value={subject}
                onChange={event => setSubject(event.target.value)}
                placeholder={type === "مراجعة مصدر" ? "اسم المرجع أو رقم الصفحة" : "عنوان مختصر للمعاينة"}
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
                placeholder={type === "مراجعة مصدر" ? "اذكر ما تريد تصحيحه، مثل سنة الطبعة أو الصف أو الفصل، دون بيانات شخصية." : "جرّب كتابة تفاصيل عامة دون معلومات شخصية"}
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

        <details
          className="source-review-shell"
          id="source-review"
          open={sourceReviewOpen}
          onToggle={event => setSourceReviewOpen(event.currentTarget.open)}
        >
          <summary>
            <span><ShieldCheck size={18} aria-hidden="true" /> مراجعة المصادر المعتمدة</span>
            <span className="tag">اختر الصف والطبعة والوحدة</span>
          </summary>
          <div className="source-review-body">
            <p>
              يعتمد مساعد مسار على سجلات رسمية داخلية؛ هذه هي المساحة الوحيدة
              لعرض تفاصيلها. سنة الطبعة منفصلة عن العام الدراسي، وقد لا يتوفر ملف
              قابل للقراءة لكل إصدار. اختيار الوحدة يوجّه الاسترجاع؛ ولا يُنشئ
              محتوى غير موجود في المادة المفهرسة.
            </p>
            {sourceReviewOpen && (
              <article
                className="book-question-source-note"
                aria-label="بيانات مراجعة بنك الصف العاشر"
              >
                <div className="book-question-source-heading">
                  <ShieldCheck size={20} aria-hidden="true" />
                  <div>
                    <h3>كتاب الطالب للرياضيات · الصف العاشر · الفصل الأول</h3>
                    <p>نسخة مرفقة للمشروع · الطبعة الثانية 2026/1447</p>
                  </div>
                </div>
                <p>
                  <strong>التغطية:</strong> 20 سؤال اختيار من متعدد مطبوعًا، منها
                  17 في اختبارات نهاية الوحد و3 في التدريب على الاختبارات الدولية.
                  لم يظهر سؤال موسوم PISA في النسخة المدققة.
                </p>
                <p>
                  <strong>مواضع التدقيق:</strong> الصفحات المطبوعة 31، 62–63،
                  96–97، 130–132. البنود المفتوحة، والبند الملتبس أو الذي لا يملك
                  خيارًا صحيحًا مطبوعًا، مستبعدة.
                </p>
              </article>
            )}
            {sourceReviewOpen && <SourceLibrary reviewMode />}
          </div>
        </details>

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
