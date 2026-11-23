import {
  ArrowUpLeft,
  BookOpenCheck,
  Bot,
  CircleHelp,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "wouter";
import { SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";
import LilacAccent from "@/components/masar/LilacAccent";

const tracks = [
  {
    title: "المنهاج الأردني · الصف العاشر",
    description:
      "اختاري الفصل والوحدة والطبعة، ثم ابدئي تدريبًا قصيرًا أو اختبارًا ذاتيًا.",
    icon: GraduationCap,
    link: "/training?grade=10",
    action: "اختيار اختبار",
  },
  {
    title: "رياضيات PISA",
    description:
      "تدريب على التفكير والتطبيق في مواقف الحياة عند توفر نموذج رسمي قابل للتحقق.",
    icon: CircleHelp,
    link: "/training?track=pisa",
    action: "استكشاف التدريب",
  },
  {
    title: "الاختبارات الدولية",
    description:
      "نماذج منشورة ومراجعة؛ لا تُنسب الأسئلة إلى اختبار دولي دون سند موثوق.",
    icon: Sparkles,
    link: "/training?track=international",
    action: "عرض المسار",
  },
];

export default function Home() {
  const { siteInfo } = useMasar();

  return (
    <SiteFrame active="home">
      <div className="page-container home-page">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" /> تعلّم ذاتي · خطوة بخطوة
            </div>
            <h1 id="hero-title">
              اختاري وحدة اليوم…
              <br />
              <span>واختبري فهمك.</span>
            </h1>
            <p>
              حدّدي الصف والفصل والطبعة والوحدة. تدرّبي دون مؤقت أو اختبري نفسك
              بوقت واضح، ثم راجعي خطوات الحل.
            </p>
            <div className="hero-actions">
              <Link href="/training?grade=10" className="btn btn-primary">
                ابدئي اختبارًا ذاتيًا{" "}
                <ArrowUpLeft size={18} aria-hidden="true" />
              </Link>
              <Link href="/assistant" className="btn btn-secondary">
                اسألي مساعد مسار <Bot size={17} aria-hidden="true" />
              </Link>
            </div>
            <div className="hero-note">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>
                لا نعرض سؤالًا منهجيًا إلا إذا كان مصدره قابلًا للتحقق.
              </span>
            </div>
          </div>
          <div className="hero-art">
            <LilacAccent className="home-lilac-accent" />
            <img
              src="/manus-storage/async-images/8ksNRnsbe3F2ViCx5vWJ8T/image-1.webp"
              alt="رسم تعليمي لكتاب مفتوح ومسار هندسي وأشكال رياضية بألوان زيتية وبيج"
            />
            <div className="hero-floating-note">
              <BookOpenCheck size={17} aria-hidden="true" />
              <span>ابدئي بسؤال واحد</span>
            </div>
          </div>
        </section>

        <section
          className="section-block"
          aria-labelledby="training-paths-title"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> تعلّمي بطريقتك
              </div>
              <h2 id="training-paths-title">اختاري مسار التدريب</h2>
              <p>
                الصف العاشر هو الأولوية؛ وتظهر الوحدات بحسب ما تم التحقق منه.
              </p>
            </div>
          </div>
          <div className="track-grid">
            {tracks.map(({ title, description, icon: Icon, link, action }) => (
              <article className="track-card" key={title}>
                <span className="track-icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
                <Link className="arrow-link" href={link}>
                  {action} <ArrowUpLeft size={16} aria-hidden="true" />
                </Link>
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
              <h2 id="identity-title">مساحة تعلّم للرباحية الشمالية</h2>
              <p>تقدّمي وفق مستواك، وراجعي المحاولة بنفسك.</p>
            </div>
            <div
              className="identity-details"
              style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
            >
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

        <section className="section-block" aria-label="مساعد مسار">
          <article className="shortcut-card">
            <span className="track-icon">
              <Bot size={22} aria-hidden="true" />
            </span>
            <div>
              <h3>مساعد مسار</h3>
              <p>
                اسألي عن مسألة، اطلبي تلميحًا، أو انتقلي من الشرح إلى تمثيل
                رياضي تفاعلي عند توفر صيغة واضحة.
              </p>
              <Link className="arrow-link" href="/assistant">
                افتحي المحادثة <ArrowUpLeft size={16} aria-hidden="true" />
              </Link>
            </div>
          </article>
          <div className="inline-notice" style={{ marginTop: "1rem" }}>
            <ShieldCheck size={18} aria-hidden="true" />
            <p>
              <strong>المصادر موثّقة في الخلفية.</strong> تظهر مراجعتها في صفحة
              الشكاوى والاقتراحات فقط. قد لا تتوفر اختبارات لبعض الطبعات أو
              الوحدات بعد.
            </p>
          </div>
        </section>
      </div>
    </SiteFrame>
  );
}
