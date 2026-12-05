import { useState } from "react";
import { Link } from "wouter";
import {
  Clock3,
  KeyRound,
  ShieldCheck,
  Swords,
  Trophy,
  UsersRound,
  Zap,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";
import { formatQuestionCount } from "@/lib/masar";

export default function Rooms() {
  const { pointRules } = useMasar();
  const [roomCode, setRoomCode] = useState("");
  const [roomMessage, setRoomMessage] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [unit, setUnit] = useState("");
  const [questionCount, setQuestionCount] = useState("10");
  const [answerDuration, setAnswerDuration] = useState("20");
  const [showLobby, setShowLobby] = useState(false);

  const previewRoom = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRoomMessage(
      `إعداد معاينة فقط: ${classLevel || "صف غير محدد"} · ${unit || "وحدة غير محددة"} · ${formatQuestionCount(Number(questionCount))} · ${answerDuration} ثانية للإجابة. لم تُنشأ غرفة ولم يتصل مشاركون.`
    );
    setShowLobby(true);
  };
  const joinRoom = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRoomMessage(
      roomCode.trim()
        ? "تعذّر التحقق من الرمز في المعاينة؛ لا توجد خدمة غرف مباشرة متصلة."
        : "أدخل رمز الغرفة للمتابعة. لا يُرسل الرمز أو يُتحقق منه فعليًا في النموذج."
    );
  };

  return (
    <SiteFrame active="rooms">
      <div className="page-container">
        <PageHeading
          eyebrow="تحدٍّ تعليمي"
          title="غرف المنافسة"
          description="قريبًا: سباقات رياضية مباشرة مع زميلاتك. هذه الصفحة معاينة للشكل فقط، ولا تعمل المنافسات بعد."
          aside={
            <span className="tag is-sand">
              <UsersRound size={15} /> قريبًا
            </span>
          }
        />
        <div className="inline-notice" style={{ marginBottom: "1rem" }}>
          <ShieldCheck size={18} />
          <p>
            <strong>الخصوصية والنقاط:</strong> البريد الإلكتروني غير ظاهر في
            واجهة المشاركين. ترتيب المستخدمين وسجل النقاط لن يعملا قبل إضافة
            حسابات آمنة وخادم فوري وقاعدة بيانات.
          </p>
        </div>
        <div className="two-column">
          <section className="surface-card" aria-labelledby="create-room-title">
            <div className="learning-meta">
              <span className="track-icon">
                <Swords size={21} />
              </span>
              <span className="tag">غرفة خاصة</span>
            </div>
            <h2 id="create-room-title" style={{ margin: ".8rem 0 .25rem" }}>
              أنشئي منافسة
            </h2>
            <p style={{ marginTop: 0, color: "var(--muted)" }}>
              اختاري إعدادات السباق. الزر يعرض معاينة فقط، ولا ينشئ غرفة حقيقية بعد.
            </p>
            <form className="form-grid" onSubmit={previewRoom}>
              <div className="form-field">
                <label htmlFor="room-grade">الصف</label>
                <input
                  id="room-grade"
                  value={classLevel}
                  onChange={event => setClassLevel(event.target.value)}
                  placeholder="يُضاف الصف من لوحة المعلم"
                />
              </div>
              <div className="form-field">
                <label htmlFor="room-unit">الوحدة</label>
                <input
                  id="room-unit"
                  value={unit}
                  onChange={event => setUnit(event.target.value)}
                  placeholder="اسم الوحدة"
                />
              </div>
              <div className="form-field">
                <label htmlFor="room-count">عدد الأسئلة</label>
                <select
                  id="room-count"
                  value={questionCount}
                  onChange={event => setQuestionCount(event.target.value)}
                >
                  <option value="5">5 أسئلة</option>
                  <option value="10">10 أسئلة</option>
                  <option value="15">15 سؤالًا</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="room-duration">مدة الإجابة</label>
                <select
                  id="room-duration"
                  value={answerDuration}
                  onChange={event => setAnswerDuration(event.target.value)}
                >
                  <option value="10">10 ثوانٍ</option>
                  <option value="20">20 ثانية</option>
                  <option value="30">30 ثانية</option>
                  <option value="45">45 ثانية</option>
                </select>
              </div>
              <div className="form-field full">
                <button type="submit" className="btn btn-primary">
                  معاينة إعداد الغرفة <Zap size={17} />
                </button>
              </div>
            </form>
          </section>

          <section className="card-stack">
            <div className="surface-card" aria-labelledby="join-room-title">
              <span className="track-icon">
                <KeyRound size={21} />
              </span>
              <h2 id="join-room-title" style={{ margin: ".8rem 0 .25rem" }}>
                انضمي برمز
              </h2>
              <p style={{ marginTop: 0, color: "var(--muted)" }}>
                هذه الميزة قريبًا: سيعمل الانضمام بالرمز بعد تفعيل غرف المنافسة.
              </p>
              <form className="form-field" onSubmit={joinRoom}>
                <label htmlFor="room-code">رمز الغرفة</label>
                <input
                  id="room-code"
                  value={roomCode}
                  onChange={event => setRoomCode(event.target.value)}
                  placeholder="أدخلي الرمز الذي شاركته المعلمة"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  className="btn btn-secondary"
                  style={{ marginTop: ".65rem" }}
                >
                  تحققي من الرمز
                </button>
              </form>
            </div>
            <div className="surface-card" aria-labelledby="points-title">
              <div className="learning-meta">
                <span className="track-icon">
                  <Trophy size={21} />
                </span>
                <span className="tag is-olive">قاعدة أولية</span>
              </div>
              <h2 id="points-title" style={{ margin: ".8rem 0 .2rem" }}>
                كيف تُحتسب النقاط؟
              </h2>
              <ul className="point-rule-list">
                <li>
                  <span>رصيد البداية المقترح لكل مستخدم</span>
                  <strong>50 نقطة</strong>
                </li>
                <li>
                  <span>إجابة صحيحة</span>
                  <strong>+{pointRules.correctAnswer}</strong>
                </li>
                <li>
                  <span>الفوز بالمنافسة</span>
                  <strong>+{pointRules.competitionWin}</strong>
                </li>
                <li>
                  <span>مكافأة سرعة الإجابة (حد أعلى)</span>
                  <strong>+{pointRules.speedBonus}</strong>
                </li>
              </ul>
              <p className="form-help">
                قيم الزيادة قواعد قابلة للتعديل من معاينة الإدارة. لا تُحتسب
                نقاط فعلية قبل تشغيل خدمة المنافسة ومنع تكرار المحاولة على
                الخادم.
              </p>
              <p className="form-help" style={{ marginTop: ".5rem" }}>
                قاعدة السرعة المقترحة للإجابة الصحيحة: تقريب (الحد الأعلى ×
                الوقت المتبقي ÷ مدة الإجابة). لا مكافأة سرعة للإجابة الخاطئة،
                ولا نقاط للمحاولة نفسها مرتين.
              </p>
            </div>
          </section>
        </div>

        {roomMessage && (
          <div className="success-message" role="status" aria-live="polite">
            {roomMessage}
          </div>
        )}
        {showLobby && (
          <section
            className="surface-card"
            style={{ marginTop: "1rem" }}
            aria-labelledby="lobby-title"
          >
            <div className="learning-meta">
              <span className="tag is-sand">غرفة انتظار توضيحية</span>
              <span className="tag">ليست غرفة مباشرة</span>
            </div>
            <h2 id="lobby-title" style={{ margin: ".7rem 0 .3rem" }}>
              بانتظار تفعيل المنافسة
            </h2>
            <div className="workspace-grid">
              <div className="metric-card">
                <span>رمز الغرفة</span>
                <strong>غير مُنشأ</strong>
              </div>
              <div className="metric-card">
                <span>مشاركون متصلون</span>
                <strong>0</strong>
              </div>
              <div className="metric-card">
                <span>مدة الإجابة المحددة</span>
                <strong>{answerDuration} ثانية</strong>
              </div>
            </div>
            <div className="two-column" style={{ marginTop: ".8rem" }}>
              <div className="empty-state">
                <UsersRound size={23} />
                <h3>قائمة المشاركين</h3>
                <p>
                  تظهر أسماء المستخدمين والصور الرمزية فقط. لا يوجد مشاركون ولا
                  حسابات وهمية.
                </p>
              </div>
              <div className="empty-state">
                <Trophy size={23} />
                <h3>لوحة نتائج الغرفة</h3>
                <p>الترتيب والنقاط وزمن الإجابة ستظهر بعد تشغيل الخادم.</p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              style={{ marginTop: ".8rem" }}
              onClick={() => setShowLobby(false)}
            >
              إغلاق معاينة غرفة الانتظار
            </button>
          </section>
        )}
        <section
          className="section-block"
          aria-label="الغرف المتاحة وسجل المنافسات"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> حالة الغرف
              </div>
              <h2>المنافسات الجارية</h2>
              <p>
                تُعرض أسماء المستخدمين وصورهم الرمزية فقط بعد تفعيل الحسابات.
              </p>
            </div>
          </div>
          <div className="empty-state">
            <Swords size={28} aria-hidden="true" />
            <h3>لا توجد غرف متاحة الآن</h3>
            <p>
              عندما يُفعّل الخادم الفوري ويُنشئ المعلم غرفة، سيظهر رمز الانضمام
              والوقت المتبقي ولوحة الترتيب هنا.
            </p>
            <div style={{ marginTop: ".8rem" }}>
              <span className="tag">
                <Clock3 size={14} /> لا يوجد مؤقت نشط
              </span>
            </div>
          </div>
        </section>
        <section className="section-block" aria-labelledby="history-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> سجلّك
              </div>
              <h2 id="history-title">النقاط والمنافسات السابقة</h2>
            </div>
          </div>
          <div className="empty-state">
            <Trophy size={27} />
            <h3>سجل المنافسات فارغ</h3>
            <p>
              لا توجد حسابات أو نتائج تجريبية. ستظهر نقاط المستخدم وترتيبه بعد
              تسجيل الدخول وتفعيل قاعدة البيانات.
            </p>
          </div>
          <Link
            href="/login"
            className="arrow-link"
            style={{ marginTop: ".9rem" }}
          >
            عن الحسابات المطلوبة <ShieldCheck size={16} />
          </Link>
        </section>
      </div>
    </SiteFrame>
  );
}
