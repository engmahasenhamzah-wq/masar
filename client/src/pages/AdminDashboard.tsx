import { useState } from "react";
import { Link } from "wouter";
import {
  BookMarked,
  Bot,
  Check,
  CircleHelp,
  ExternalLink,
  FileText,
  KeyRound,
  MessageSquare,
  Plus,
  Save,
  Settings2,
  ShieldAlert,
  Trash2,
  UserCog,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import LiveServiceState from "@/components/masar/LiveServiceState";
import { questionCategoryLabels, useMasar } from "@/contexts/MasarContext";

const tabs = [
  { key: "identity", label: "الهوية", Icon: Settings2 },
  { key: "content", label: "المحتوى والمصادر", Icon: BookMarked },
  { key: "points", label: "قواعد النقاط", Icon: Check },
  { key: "ai", label: "مساعد الذكاء الاصطناعي", Icon: Bot },
  { key: "roles", label: "المستخدمون والأدوار", Icon: UserCog },
  { key: "feedback", label: "الشكاوى والاقتراحات", Icon: MessageSquare },
] as const;

type AdminTab = (typeof tabs)[number]["key"];

export default function AdminDashboard() {
  const {
    siteInfo,
    updateSiteInfo,
    pointRules,
    updatePointRules,
    entries,
    updateEntry,
    aiProvider,
    setAiProvider,
    geoActivities,
    addGeoActivity,
    messages,
    updateFeedback,
    recommendations,
    addRecommendation,
    removeRecommendation,
  } = useMasar();
  const [tab, setTab] = useState<AdminTab>("identity");
  const [formInfo, setFormInfo] = useState(siteInfo);
  const [notice, setNotice] = useState("");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityUrl, setActivityUrl] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [recommendationDraft, setRecommendationDraft] = useState("");
  const published = entries.filter(entry => entry.published).length;
  const sources = entries.filter(
    entry => entry.sourceName && entry.category !== "general"
  );

  const saveIdentity = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateSiteInfo(formInfo);
    setNotice(
      "تم تحديث نصوص الهوية لهذه المعاينة فقط. لا تُحفظ التغييرات بعد مغادرة الجلسة."
    );
  };

  const addActivity = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const parsed = new URL(activityUrl);
      if (parsed.protocol !== "https:") throw new Error("https required");
      addGeoActivity({
        title: activityTitle.trim(),
        url: parsed.toString(),
        description: activityDescription.trim(),
      });
      setActivityTitle("");
      setActivityUrl("");
      setActivityDescription("");
      setNotice("أُضيف رابط النشاط إلى هذه المعاينة المحلية.");
    } catch {
      setNotice("أدخل رابط HTTPS صالحًا للنشاط.");
    }
  };

  const addRecommendationItem = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!recommendationDraft.trim()) return;
    addRecommendation(recommendationDraft.trim());
    setRecommendationDraft("");
    setNotice("أضيفت التوصية للمعاينة الحالية فقط.");
  };

  return (
    <SiteFrame active="home">
      <div className="page-container">
        <PageHeading
          eyebrow="لوحة مدير الموقع"
          title="إعدادات مسار"
          description="إدارة الواجهة والمحتوى وقواعد النقاط والروابط. هذه لوحة معاينة عامة وليست نظام صلاحيات؛ لا تحتوي بيانات مستخدمين حقيقية."
          aside={
            <span className="tag is-sand">
              <ShieldAlert size={15} /> صلاحيات غير مفعّلة
            </span>
          }
        />
        <div className="inline-notice" style={{ marginBottom: "1rem" }}>
          <KeyRound size={18} />
          <p>
            <strong>أمان التكامل:</strong> لا تُدخل مفاتيح API في المتصفح. تُضاف
            المفاتيح مستقبلًا كأسرار على الخادم، ولا تظهر ضمن لوحة المتصفح.
          </p>
        </div>
        <div
          className="workspace-tabs"
          role="tablist"
          aria-label="إعدادات مدير الموقع"
        >
          {tabs.map(({ key, label, Icon }) => (
            <button
              type="button"
              role="tab"
              aria-selected={tab === key}
              className="workspace-tab"
              key={key}
              onClick={() => {
                setTab(key);
                setNotice("");
              }}
            >
              {label}{" "}
              <Icon
                size={15}
                style={{ verticalAlign: "middle", marginInlineStart: ".2rem" }}
              />
            </button>
          ))}
        </div>
        {notice && (
          <div className="success-message" role="status" aria-live="polite">
            {notice}
          </div>
        )}

        {tab === "identity" && (
          <section
            className="form-card"
            style={{ maxWidth: "none", marginTop: "1rem" }}
          >
            <h2 style={{ fontFamily: "Cairo, sans-serif" }}>
              بيانات الصفحة الرئيسية
            </h2>
            <p style={{ color: "var(--muted)" }}>
              القيم الابتدائية محفوظة كما وردت في الطلب؛ التعديل هنا مؤقت
              للمعاينة.
            </p>
            <form className="form-grid" onSubmit={saveIdentity}>
              <div className="form-field">
                <label htmlFor="student-name">إعداد الطالبة</label>
                <input
                  id="student-name"
                  value={formInfo.studentName}
                  onChange={event =>
                    setFormInfo({
                      ...formInfo,
                      studentName: event.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field">
                <label htmlFor="teacher-name">المعلمة</label>
                <input
                  id="teacher-name"
                  value={formInfo.teacherName}
                  onChange={event =>
                    setFormInfo({
                      ...formInfo,
                      teacherName: event.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field full">
                <label htmlFor="school-name">المدرسة</label>
                <input
                  id="school-name"
                  value={formInfo.schoolName}
                  onChange={event =>
                    setFormInfo({ ...formInfo, schoolName: event.target.value })
                  }
                />
              </div>
              <div className="form-field full">
                <button type="submit" className="btn btn-primary">
                  <Save size={17} /> حفظ للمعاينة
                </button>
              </div>
            </form>
            <div className="inline-notice" style={{ marginTop: "1rem" }}>
              <CircleHelp size={18} />
              <p>
                الاسم الحالي يظهر في الرئيسية. يتطلب حفظ التحديثات بين الجلسات
                قاعدة بيانات وصلاحية مدير موقع موثقة.
              </p>
            </div>
          </section>
        )}

        {tab === "content" && (
          <section className="card-stack" style={{ marginTop: "1rem" }}>
            <div className="surface-card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h2 style={{ marginBottom: ".2rem" }}>المحتوى والمصادر</h2>
                  <p style={{ margin: 0, color: "var(--muted)" }}>
                    الأسئلة التي يضيفها المعلم: {entries.length}. المنشور منها
                    في المعاينة: {published}.
                  </p>
                </div>
                <Link href="/teacher" className="btn btn-secondary btn-small">
                  إدارة الأسئلة <FileText size={15} />
                </Link>
              </div>
              {sources.length ? (
                <div className="data-list" style={{ marginTop: "1rem" }}>
                  {sources.map(entry => (
                    <div className="data-row" key={entry.id}>
                      <div>
                        <h3>
                          {entry.sourceName} —{" "}
                          {questionCategoryLabels[entry.category]}
                        </h3>
                        <p>
                          {entry.sourceReference} · {entry.grade} · {entry.unit}
                        </p>
                      </div>
                      <span
                        className={`tag${entry.published ? " is-olive" : ""}`}
                      >
                        {entry.published ? "ظاهر للطلبة في المعاينة" : "مسودة"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state" style={{ marginTop: "1rem" }}>
                  <BookMarked size={25} />
                  <h3>لا توجد مصادر مضافة</h3>
                  <p>
                    لا يعرض النظام محتوى منسوبًا إلى مصدر قبل إدخاله من المعلم
                    ومراجعته.
                  </p>
                </div>
              )}
            </div>
            <div className="surface-card">
              <h2>التوصيات التعليمية</h2>
              <p className="form-help">
                أضف توجيهات عامة لمراجعتها لاحقًا. لا تُنسب إلى نتيجة طالب في
                المعاينة.
              </p>
              <form className="hero-actions" onSubmit={addRecommendationItem}>
                <input
                  className="control-input"
                  value={recommendationDraft}
                  onChange={event => setRecommendationDraft(event.target.value)}
                  placeholder="نص التوصية"
                  aria-label="نص التوصية"
                />
                <button type="submit" className="btn btn-primary btn-small">
                  <Plus size={16} /> إضافة
                </button>
              </form>
              {recommendations.length > 0 && (
                <div className="data-list" style={{ marginTop: ".8rem" }}>
                  {recommendations.map((item, index) => (
                    <div className="data-row" key={`${item}-${index}`}>
                      <div>
                        <h3>{item}</h3>
                        <p>توصية معاينة — تحتاج اعتماد المعلم قبل النشر.</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-small"
                        onClick={() => removeRecommendation(index)}
                      >
                        <Trash2 size={14} /> حذف
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="surface-card">
              <h2>روابط GeoGebra</h2>
              <p className="form-help">
                أضف نشاطًا باستخدام رابط HTTPS. الواجهة لا تستضيف ملفات أو تضمن
                صحة الرابط.
              </p>
              <form className="form-grid" onSubmit={addActivity}>
                <div className="form-field">
                  <label htmlFor="activity-title">اسم النشاط</label>
                  <input
                    id="activity-title"
                    value={activityTitle}
                    onChange={event => setActivityTitle(event.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="activity-url">رابط النشاط</label>
                  <input
                    id="activity-url"
                    type="url"
                    value={activityUrl}
                    onChange={event => setActivityUrl(event.target.value)}
                    placeholder="https://www.geogebra.org/..."
                    required
                  />
                </div>
                <div className="form-field full">
                  <label htmlFor="activity-description">وصف مختصر</label>
                  <input
                    id="activity-description"
                    value={activityDescription}
                    onChange={event =>
                      setActivityDescription(event.target.value)
                    }
                    required
                  />
                </div>
                <div className="form-field full">
                  <button type="submit" className="btn btn-secondary btn-small">
                    <Plus size={16} /> إضافة رابط
                  </button>
                </div>
              </form>
              {geoActivities.length > 0 && (
                <div className="activity-list" style={{ marginTop: ".7rem" }}>
                  {geoActivities.map(activity => (
                    <a
                      className="activity-link"
                      href={activity.url}
                      target="_blank"
                      rel="noreferrer"
                      key={activity.id}
                    >
                      <span>{activity.title}</span>
                      <ExternalLink size={15} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {tab === "points" && (
          <section className="surface-card" style={{ marginTop: "1rem" }}>
            <h2>قواعد نقاط المنافسة</h2>
            <p style={{ color: "var(--muted)" }}>
              الرصيد الابتدائي ثابت عند ٥٠ نقطة. مقادير الزيادة قابلة للتعديل
              أدناه للمعاينة فقط.
            </p>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="points-correct">زيادة الإجابة الصحيحة</label>
                <input
                  id="points-correct"
                  type="number"
                  min={0}
                  max={100}
                  value={pointRules.correctAnswer}
                  onChange={event =>
                    updatePointRules({
                      ...pointRules,
                      correctAnswer: Number(event.target.value),
                    })
                  }
                />
              </div>
              <div className="form-field">
                <label htmlFor="points-win">زيادة الفوز بالمنافسة</label>
                <input
                  id="points-win"
                  type="number"
                  min={0}
                  max={200}
                  value={pointRules.competitionWin}
                  onChange={event =>
                    updatePointRules({
                      ...pointRules,
                      competitionWin: Number(event.target.value),
                    })
                  }
                />
              </div>
              <div className="form-field">
                <label htmlFor="points-speed">حد مكافأة السرعة</label>
                <input
                  id="points-speed"
                  type="number"
                  min={0}
                  max={50}
                  value={pointRules.speedBonus}
                  onChange={event =>
                    updatePointRules({
                      ...pointRules,
                      speedBonus: Number(event.target.value),
                    })
                  }
                />
              </div>
            </div>
            <div className="inline-notice" style={{ marginTop: "1rem" }}>
              <CircleHelp size={17} />
              <p>
                الاحتساب الدائم ومنع تكرار المحاولة يتطلبان معرّف محاولة فريدًا
                وقاعدة بيانات؛ لا تُسجّل نقاط في النموذج.
              </p>
            </div>
          </section>
        )}

        {tab === "ai" && (
          <section className="card-stack" style={{ marginTop: "1rem" }}>
            <LiveServiceState />
            <div className="surface-card">
              <div className="learning-meta">
                <span className="track-icon">
                  <Bot size={20} />
                </span>
                <span className="tag is-sand">
                  إعداد مزود إضافي · معاينة فقط
                </span>
              </div>
              <h2 style={{ margin: ".8rem 0 .2rem" }}>
                مساحة خدمات API إضافية
              </h2>
              <p style={{ color: "var(--muted)" }}>
                المساعد الحقيقي يستخدم المزود المعروض أعلاه. هذا الخيار توضيحي
                لخدمة إضافية ولا يغير خدمة الخادم من لوحة عامة.
              </p>
              <div className="form-field">
                <label htmlFor="ai-provider">مزود الخدمة</label>
                <select
                  id="ai-provider"
                  value={aiProvider}
                  onChange={event => {
                    setAiProvider(event.target.value);
                    setNotice(
                      "تغيّر الخيار للمعاينة فقط، ولم تُرسل أي طلبات API."
                    );
                  }}
                >
                  <option>غير موصول</option>
                  <option>خدمة إضافية متوافقة — تتطلب صلاحيات خادم</option>
                  <option>مصدر API إضافي — يتطلب إعدادًا آمنًا</option>
                  <option>مزود مخصص — يتطلب إعدادًا آمنًا</option>
                </select>
              </div>
            </div>
            <div className="inline-notice">
              <KeyRound size={18} />
              <p>
                <strong>مفاتيح API:</strong> غير موجودة في هذه الواجهة. تُحفظ في
                أسرار الخادم ولا تُعرض في المتصفح.
              </p>
            </div>
            <div className="surface-card">
              <h2>مصادر المساعد</h2>
              <p style={{ color: "var(--muted)" }}>
                يجمع النظام المصادر تلقائيًا، ويستخدم المساعد البحث العام إلى
                جانب المراجع المفهرسة. يذكر السند المتاح ويصرح بغياب مصدر موثق،
                ولا يُلزم المعلم أو المدير بإدراج البيانات.
              </p>
              <Link className="btn btn-secondary btn-small" href="/assistant">
                فتح واجهة المساعد <Bot size={16} />
              </Link>
            </div>
          </section>
        )}

        {tab === "roles" && (
          <section className="card-stack" style={{ marginTop: "1rem" }}>
            <div className="surface-card">
              <h2>الأدوار والصلاحيات</h2>
              <div className="role-chips">
                <span className="role-chip">
                  طالب · التدريب والنتائج الخاصة
                </span>
                <span className="role-chip">معلم · إدارة الصف والمحتوى</span>
                <span className="role-chip">
                  مدير الموقع · المصادر والإعدادات
                </span>
              </div>
              <div className="empty-state" style={{ marginTop: "1rem" }}>
                <UserCog size={26} />
                <h3>لا يوجد مستخدمون مسجلون</h3>
                <p>
                  لم تُنشأ حسابات تجريبية. عند ربط المصادقة وقاعدة البيانات
                  ستُعرض قوائم المستخدمين للمدير المخوّل فقط.
                </p>
              </div>
            </div>
            <div className="inline-notice">
              <ShieldAlert size={18} />
              <p>
                هذه اللوحة ليست محمية بتسجيل دخول. لا تُستخدم لإدارة مستخدمين أو
                بيانات حساسة قبل إضافة تحقق الأدوار على الخادم.
              </p>
            </div>
          </section>
        )}

        {tab === "feedback" && (
          <section className="surface-card" style={{ marginTop: "1rem" }}>
            <h2>مراجعة الشكاوى والاقتراحات</h2>
            <p style={{ color: "var(--muted)" }}>
              هذه أمثلة توضيحية عامة فقط؛ لا يظهر هنا النص الذي كتبه المستخدم.
              الرسائل الحقيقية تُتاح للمعلم أو المدير المخوّل بعد تشغيل المصادقة
              على الخادم.
            </p>
            {messages.length === 0 ? (
              <div className="empty-state">
                <MessageSquare size={26} />
                <h3>لا توجد أمثلة رسائل في المعاينة</h3>
                <p>
                  جرّب نموذج الملاحظات لإضافة رسالة توضيحية جاهزة، دون حفظ نصك.
                </p>
                <Link
                  href="/feedback"
                  className="btn btn-secondary btn-small"
                  style={{ marginTop: ".8rem" }}
                >
                  فتح نموذج الرسائل
                </Link>
              </div>
            ) : (
              <div className="data-list">
                {messages.map(message => (
                  <FeedbackReview
                    key={message.id}
                    message={message}
                    onUpdate={patch => updateFeedback(message.id, patch)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </SiteFrame>
  );
}

function FeedbackReview({
  message,
  onUpdate,
}: {
  message: ReturnType<typeof useMasar>["messages"][number];
  onUpdate: (patch: {
    status?: "new" | "reviewing" | "resolved";
    reply?: string;
  }) => void;
}) {
  const [replyDraft, setReplyDraft] = useState(message.reply);
  const statusLabel =
    message.status === "new"
      ? "جديدة"
      : message.status === "reviewing"
        ? "قيد المراجعة"
        : "تم الرد";
  return (
    <article className="surface-card">
      <div className="learning-meta">
        <span className="tag is-sand">{message.type}</span>
        <span className={`status-pill status-${message.status}`}>
          {statusLabel}
        </span>
      </div>
      <h3 style={{ margin: ".55rem 0 .2rem" }}>{message.subject}</h3>
      <p style={{ whiteSpace: "pre-wrap" }}>{message.details}</p>
      <div className="form-grid">
        <div className="form-field full">
          <label htmlFor={`reply-${message.id}`}>الرد التوضيحي</label>
          <textarea
            id={`reply-${message.id}`}
            value={replyDraft}
            onChange={event => setReplyDraft(event.target.value)}
            placeholder="اكتب ردًا عامًا دون معلومات شخصية"
          />
          <p className="form-help">
            الرد محلي وغير مُرسل. لا يمكن وسم الرسالة «تم الرد» دون نص.
          </p>
        </div>
        <div
          className="form-field full"
          style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}
        >
          <button
            type="button"
            className="btn btn-primary btn-small"
            disabled={!replyDraft.trim()}
            onClick={() =>
              onUpdate({ reply: replyDraft.trim(), status: "resolved" })
            }
          >
            <Check size={15} /> حفظ الرد
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() => onUpdate({ status: "reviewing" })}
          >
            قيد المراجعة
          </button>
          <button
            type="button"
            className="btn btn-quiet btn-small"
            onClick={() => onUpdate({ status: "new" })}
          >
            إعادة فتح
          </button>
        </div>
      </div>
    </article>
  );
}
