import { useState } from "react";
import { Link } from "wouter";
import {
  CircleUserRound,
  GraduationCap,
  KeyRound,
  ShieldCheck,
  Upload,
  UserRoundCog,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";

export default function Auth() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const [avatarName, setAvatarName] = useState("");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(
      "هذه واجهة معاينة فقط: لم يُنشأ حساب، ولم تُرسل أو تُحفظ بيانات الدخول أو الصورة."
    );
  };

  return (
    <SiteFrame active="home">
      <div className="page-container">
        <PageHeading
          eyebrow="مساحة آمنة لكل متعلم"
          title={mode === "login" ? "تسجيل الدخول" : "إنشاء حساب"}
          description="صمّمت هذه الواجهة لشرح خطوات الحساب فقط. لا تستخدم بريدًا إلكترونيًا أو كلمة مرور حقيقية في النموذج الأولي."
        />
        <section className="form-card narrow" aria-labelledby="auth-title">
          <div
            className="segmented-control"
            role="group"
            aria-label="اختيار التسجيل أو الدخول"
          >
            <button
              type="button"
              aria-pressed={mode === "login"}
              onClick={() => {
                setMode("login");
                setMessage("");
              }}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              aria-pressed={mode === "signup"}
              onClick={() => {
                setMode("signup");
                setMessage("");
              }}
            >
              إنشاء حساب
            </button>
          </div>
          <h2
            id="auth-title"
            style={{ fontFamily: "Cairo, sans-serif", marginBottom: ".2rem" }}
          >
            {mode === "login" ? "أهلًا بعودتك" : "ابدأ رحلتك في مسار"}
          </h2>
          <p style={{ color: "var(--muted)", marginTop: 0 }}>
            التسجيل الحقيقي يحتاج إلى خادم وقاعدة بيانات وإعداد خدمة البريد وفق
            إعدادات آمنة.
          </p>
          <div className="inline-notice" style={{ marginBottom: "1rem" }}>
            <KeyRound size={18} />
            <p>
              <strong>حماية بياناتك:</strong> لا تدخل بيانات حقيقية هنا؛ لا
              تُرسل المدخلات لأي جهة ولا تُحفظ.
            </p>
          </div>
          <form className="form-grid" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <>
                <div className="form-field full">
                  <label htmlFor="signup-username">اسم المستخدم</label>
                  <input
                    id="signup-username"
                    name="username"
                    placeholder="اسم يظهر للمشاركين، دون بريدك الإلكتروني"
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="form-field full">
                  <label htmlFor="avatar-file">الصورة الشخصية (اختيارية)</label>
                  <input
                    id="avatar-file"
                    type="file"
                    accept="image/*"
                    onChange={event =>
                      setAvatarName(event.target.files?.[0]?.name ?? "")
                    }
                    aria-describedby="avatar-note"
                  />
                  <p id="avatar-note" className="form-help">
                    {avatarName
                      ? `تم اختيار ${avatarName} على هذا الجهاز فقط؛ لن تُرفع.`
                      : "رفع الصورة يحتاج إلى مساحة تخزين آمنة بعد تفعيل الحسابات."}
                  </p>
                </div>
              </>
            )}
            <div className="form-field full">
              <label htmlFor="account-email">البريد الإلكتروني</label>
              <input
                id="account-email"
                name="email"
                type="email"
                placeholder="name@example.com"
                autoComplete="off"
                required
              />
            </div>
            <div className="form-field full">
              <label htmlFor="account-password">كلمة المرور</label>
              <input
                id="account-password"
                name="password"
                type="password"
                placeholder="للمعاينة فقط — لا تدخل كلمة مرور حقيقية"
                autoComplete="new-password"
                required
              />
            </div>
            <div className="form-field full">
              <button type="submit" className="btn btn-primary">
                {mode === "login" ? "دخول تجريبي" : "معاينة إنشاء الحساب"}
                <CircleUserRound size={17} />
              </button>
            </div>
          </form>
          {message && (
            <div className="success-message" role="status" aria-live="polite">
              {message}
            </div>
          )}
          <div className="section-block" style={{ marginTop: "1.3rem" }}>
            <div className="form-help" style={{ marginBottom: ".55rem" }}>
              الأدوار التي تدعمها البنية المستقبلية:
            </div>
            <div className="auth-role-grid">
              <div className="auth-role">
                <GraduationCap size={18} />
                <strong>طالب</strong>
                <span>تدريب ومراجعة النتائج</span>
              </div>
              <div className="auth-role">
                <UserRoundCog size={18} />
                <strong>معلم</strong>
                <span>إدارة الصف والمحتوى</span>
              </div>
              <div className="auth-role">
                <ShieldCheck size={18} />
                <strong>مدير الموقع</strong>
                <span>إدارة الصلاحيات والمصادر</span>
              </div>
            </div>
          </div>
          <p className="form-help" style={{ marginTop: "1rem" }}>
            لا يختار المستخدم دوره الإداري من التسجيل. تتطلب الصلاحيات تحققًا من
            الهوية وتعيينًا على الخادم.
          </p>
        </section>
        <div style={{ maxWidth: 540, margin: "1rem auto 0" }}>
          <Link href="/training" className="arrow-link">
            العودة إلى التدريب
          </Link>
        </div>
      </div>
    </SiteFrame>
  );
}
