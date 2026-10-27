import {
  ArrowUpLeft,
  BookOpenCheck,
  Bot,
  CircleHelp,
  Compass,
  ExternalLink,
  GraduationCap,
  ShieldCheck,
  Swords,
} from "lucide-react";
import { Link } from "wouter";
import {
  ArrowLink,
  PageHeading,
  SiteFrame,
} from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";

const tracks = [
  {
    title: "الاختبارات الدولية",
    description:
      "تدرب على مهارات الرياضيات الدولية عبر محتوى يضيفه المعلم ويوثّق مصدره.",
    Icon: Compass,
  },
  {
    title: "رياضيات PISA",
    description:
      "مساحة للتفكير والتحليل وتطبيق الرياضيات في مواقف الحياة اليومية، بانتظار أسئلة موثقة.",
    Icon: CircleHelp,
  },
  {
    title: "المناهج الأردنية",
    description:
      "نظّم الدروس حسب الصف والوحدة والدرس، وأضف الأسئلة بعد مراجعة المصدر.",
    Icon: GraduationCap,
  },
];

export default function Home() {
  const { siteInfo, entries } = useMasar();
  const publishedCount = entries.filter(entry => entry.published).length;

  return (
    <SiteFrame active="home">
      <div className="page-container home-page">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" /> مساحة تعلّم رياضية عربية
            </div>
            <h1 id="hero-title">
              كل سؤال…
              <br />
              <span>خطوة في مسارك.</span>
            </h1>
            <p>
              تدرّب بهدوء، فكّر بعمق، واكتشف ما تستطيع إنجازه. محتوى واضح،
              ومساحة تتقدم فيها خطوةً خطوة.
            </p>
            <div className="hero-actions">
              <Link href="/training" className="btn btn-primary">
                ابدأ التدريب <ArrowUpLeft size={18} aria-hidden="true" />
              </Link>
              <Link href="/assistant" className="btn btn-secondary">
                اسأل مساعد مسار <Bot size={17} aria-hidden="true" />
              </Link>
            </div>
            <div className="hero-note">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>لا ننسب سؤالًا لمنهج أو PISA دون مصدر موثّق.</span>
            </div>
          </div>
          <div className="hero-art">
            <img
              src="/manus-storage/async-images/8ksNRnsbe3F2ViCx5vWJ8T/image-1.webp"
              alt="رسم تعليمي لمسار هندسي وكتاب مفتوح وأشكال رياضية بألوان زيتية وبيج"
            />
            <div className="hero-floating-note">
              <BookOpenCheck size={17} aria-hidden="true" />
              <span>ابدأ من سؤال واحد</span>
            </div>
          </div>
        </section>

        <section className="section-block" aria-labelledby="tracks-title">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> اختر اتجاهك
              </div>
              <h2 id="tracks-title">مسارات التعلّم</h2>
              <p>تُعرض الأسئلة بعد إضافتها ومراجعة مصادرها من لوحة المعلم.</p>
            </div>
            <ArrowLink href="/training">جميع المسارات</ArrowLink>
          </div>
          <div className="track-grid">
            {tracks.map(({ title, description, Icon }) => (
              <article className="track-card" key={title}>
                <span className="track-icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
                <div className="track-status">
                  <CircleHelp size={15} aria-hidden="true" />
                  <span>المحتوى الموثّق يُضاف من لوحة المعلم</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section-block" aria-labelledby="identity-title">
          <div className="identity-panel">
            <div className="identity-intro">
              <div className="eyebrow" style={{ color: "#e6e9dc" }}>
                <span className="eyebrow-line" /> هوية مسار
              </div>
              <h2 id="identity-title">بإشراف المدرسة</h2>
              <p>تُحدّث بيانات التعريف يدويًا من لوحة الإدارة.</p>
            </div>
            <div className="identity-details">
              <div className="identity-item">
                <span>إعداد الطالبة</span>
                <strong>{siteInfo.studentName}</strong>
              </div>
              <div className="identity-item">
                <span>المعلمة</span>
                <strong>{siteInfo.teacherName}</strong>
              </div>
              <div className="identity-item">
                <span>المدرسة</span>
                <strong>{siteInfo.schoolName}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="section-block" aria-label="مساحات إضافية">
          <div className="home-shortcuts">
            <article className="shortcut-card">
              <span className="track-icon">
                <Bot size={22} aria-hidden="true" />
              </span>
              <div>
                <h3>مساعد مسار</h3>
                <p>
                  واجهة لطلب تلميح أو شرح. الإجابات الحية غير مفعّلة قبل ربط
                  مصدر وخدمة ذكاء اصطناعي.
                </p>
                <Link className="arrow-link" href="/assistant">
                  استكشف المساعد <ArrowUpLeft size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
            <article className="shortcut-card">
              <span className="track-icon">
                <Swords size={22} aria-hidden="true" />
              </span>
              <div>
                <h3>غرف المنافسة</h3>
                <p>
                  صفحة إعداد الغرفة ورمز الانضمام جاهزة للمعاينة؛ لا توجد غرف
                  مباشرة متصلة الآن.
                </p>
                <Link className="arrow-link" href="/rooms">
                  تعرّف على المنافسات{" "}
                  <ArrowUpLeft size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
          <div className="inline-notice" style={{ marginTop: "1rem" }}>
            <ShieldCheck size={18} aria-hidden="true" />
            <p>
              <strong>محتوى مُراجع:</strong>{" "}
              {publishedCount === 0
                ? "لا توجد أسئلة منهجية منشورة في هذه المعاينة."
                : `هناك ${publishedCount} سؤال أضافه المعلم لهذه المعاينة.`}{" "}
              لا تُعرض بيانات حسابات أو نتائج طلاب.
            </p>
          </div>
        </section>

        <section className="section-block" aria-label="أدوات الاستكشاف">
          <PageHeading
            eyebrow="أنشطة استكشافية"
            title="ارسم الفكرة، ثم جرّبها"
            description="تتضمن مساحة مخصصة لروابط وأنشطة GeoGebra يضيفها مدير الموقع."
          />
          <div
            className="surface-card"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "1rem",
            }}
          >
            <div>
              <h3
                style={{
                  margin: "0 0 .25rem",
                  fontFamily: "Cairo, sans-serif",
                }}
              >
                اكتشف التمثيلات الرياضية
              </h3>
              <p style={{ margin: 0, color: "var(--muted)" }}>
                يمكن إضافة نشاط رسم بياني أو هندسة من لوحة الإدارة عند توفر رابط
                موثوق.
              </p>
            </div>
            <a
              href="https://www.geogebra.org/calculator"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              زيارة GeoGebra <ExternalLink size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}
