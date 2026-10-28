import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import {
  ArrowUpLeft,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";

export default function Auth() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [avatarName, setAvatarName] = useState("");
  const [notice, setNotice] = useState("");

  const switchMode = (next: "login" | "signup") => {
    setMode(next);
    setShowPassword(false);
    setNotice("");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(
      "تم التحقق من النموذج فقط. لا يوجد اتصال بحسابات فعلية، ولم تُرسل بياناتك أو تُحفظ."
    );
  };

  return (
    <SiteFrame active="home">
      <div className="page-container">
        <PageHeading
          eyebrow="مساحتك التعليمية"
          title={mode === "login" ? "متابعة التعلّم" : "إنشاء حساب جديد"}
          description="دخول مختصر للمتعلم؛ يمكن متابعة التدريب دون إنشاء حساب في هذه المعاينة."
        />
        <section className="form-card narrow" aria-labelledby="auth-title">
          <div
            className="segmented-control"
            role="group"
            aria-label="اختيار تسجيل الدخول أو إنشاء حساب"
          >
            <button
              type="button"
              aria-pressed={mode === "login"}
              onClick={() => switchMode("login")}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              aria-pressed={mode === "signup"}
              onClick={() => switchMode("signup")}
            >
              حساب جديد
            </button>
          </div>

          <h2 id="auth-title" className="auth-title">
            {mode === "login" ? "أهلًا بعودتك" : "ابدئي في مسار"}
          </h2>
          <p className="auth-intro">
            {mode === "login"
              ? "أدخلي بريدك وكلمة المرور للمتابعة."
              : "أنشئي اسمًا يظهر لكِ في مساحتك التعليمية."}
          </p>

          <div className="inline-notice auth-security" role="note">
            <KeyRound size={18} aria-hidden="true" />
            <p>
              <strong>نسخة معاينة:</strong> لا تدخلي كلمة مرور حقيقية؛ الحسابات
              غير موصولة بعد.
            </p>
          </div>

          <form className="form-grid" onSubmit={submit}>
            {mode === "signup" && (
              <>
                <div className="form-field full">
                  <label htmlFor="signup-username">اسم المستخدم</label>
                  <input
                    id="signup-username"
                    name="username"
                    type="text"
                    autoComplete="nickname"
                    placeholder="اسم يظهر لكِ في مسار"
                    maxLength={32}
                    required
                  />
                </div>
                <div className="form-field full">
                  <label htmlFor="avatar-file">الصورة الرمزية (اختيارية)</label>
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
                      ? `اختير الملف ${avatarName} على هذا الجهاز فقط؛ لم يُرفع.`
                      : "لا تُرفع الصورة في وضع المعاينة."}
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
                inputMode="email"
                autoComplete="email"
                placeholder="name@example.com"
                required
              />
            </div>
            <div className="form-field full">
              <label htmlFor="account-password">كلمة المرور</label>
              <div className="auth-password-wrap">
                <input
                  id="account-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  placeholder="للمعاينة فقط"
                  required
                  minLength={8}
                />
                <button
                  className="auth-password-toggle"
                  type="button"
                  aria-label={
                    showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                  }
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(value => !value)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {mode === "login" && (
              <div className="form-field full auth-forgot-row">
                <button
                  type="button"
                  className="auth-text-button"
                  onClick={() =>
                    setNotice(
                      "استعادة كلمة المرور ستتاح بعد ربط خدمة الحسابات والبريد."
                    )
                  }
                >
                  نسيت كلمة المرور؟
                </button>
              </div>
            )}
            <div className="form-field full">
              <button type="submit" className="btn btn-primary">
                {mode === "login" ? "متابعة" : "معاينة إنشاء الحساب"}
                <UserRound size={17} aria-hidden="true" />
              </button>
            </div>
          </form>

          {notice && (
            <div className="success-message" role="status" aria-live="polite">
              {notice}
            </div>
          )}
          <div className="auth-guest">
            <ShieldCheck size={18} aria-hidden="true" />
            <p>لا تريدين التسجيل الآن؟ يمكنك التدرب كزائرة.</p>
            <Link className="btn btn-secondary btn-small" href="/training">
              ابدئي التدريب <ArrowUpLeft size={15} aria-hidden="true" />
            </Link>
          </div>
          <p className="form-help" style={{ marginTop: "1rem" }}>
            تتطلب الحسابات الحقيقية تسجيلًا آمنًا وتحديد الأدوار على الخادم. لا
            يمكن اختيار صلاحية المعلم أو المدير من نموذج التسجيل.
          </p>
        </section>
      </div>
    </SiteFrame>
  );
}
