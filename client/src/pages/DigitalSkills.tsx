import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowUpLeft, Binary, BookOpen, Check, Code2, FileText, FlaskConical,
  GitBranch, NotebookPen, ShieldCheck, Sparkles, SquareFunction,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import "@/styles/digital-skills.css";

type Lesson = { id: string; unit: string; title: string; pages: string; topics: string[] };
const lessons: Lesson[] = [
  { id: "d1", unit: "تحليل البيانات", title: "البيانات والمعلومات", pages: "10–26", topics: ["البيانات والمعلومات والمعرفة", "التمثيل الثنائي", "النصوص والصور والصوت"] },
  { id: "d2", unit: "تحليل البيانات", title: "أنواع البيانات وطرائق تنظيمها", pages: "27–48", topics: ["البيانات الكمية والنوعية", "طرائق الجمع", "تنظيم البيانات وفرزها وتصفيتها"] },
  { id: "d3", unit: "تحليل البيانات", title: "التمثيل المرئي للبيانات", pages: "49–73", topics: ["البيانات الضخمة ومعالجتها", "اختيار المخططات", "الجداول المحورية والتمثيل التفاعلي"] },
  { id: "d4", unit: "تحليل البيانات", title: "تحليل البيانات", pages: "74–97", topics: ["تحليل البيانات في Excel", "الدوال والجداول المحورية", "التنبؤ وتفسير النتائج"] },
  { id: "p1", unit: "الخوارزميات والبرمجة", title: "مقدمة إلى المواقع الإلكترونية", pages: "116–124", topics: ["مكونات المواقع", "الوصول عبر DNS", "أنواع المواقع ولغات الويب"] },
  { id: "p2", unit: "الخوارزميات والبرمجة", title: "إنشاء صفحات إلكترونية", pages: "125–137", topics: ["بنية HTML", "الوسوم والعناصر والخصائص", "إنشاء صفحة ومعاينتها"] },
  { id: "p3", unit: "الخوارزميات والبرمجة", title: "تنسيق النصوص", pages: "138–156", topics: ["العناوين والفقرات", "اللغة واتجاه النص", "خصائص التنسيق"] },
  { id: "p4", unit: "الخوارزميات والبرمجة", title: "التعليقات والقوائم", pages: "157–167", topics: ["تعليقات HTML", "القوائم المرتبة وغير المرتبة", "أنماط القوائم"] },
  { id: "p5", unit: "الخوارزميات والبرمجة", title: "الصور", pages: "168–176", topics: ["إدراج صورة", "النص البديل وإمكانية الوصول", "صورة الخلفية"] },
  { id: "p6", unit: "الخوارزميات والبرمجة", title: "الوسائط المتعددة والارتباطات التشعبية", pages: "177–187", topics: ["الروابط ووجهاتها", "الصوت والفيديو", "مصادر الوسائط"] },
  { id: "p7", unit: "الخوارزميات والبرمجة", title: "الجداول", pages: "188–198", topics: ["صفوف وأعمدة وخلايا HTML", "عناوين الجداول", "تنسيق الحدود والأبعاد"] },
];
const paths = [
  { id: "overview", href: "/digital-skills", label: "المسار", Icon: BookOpen },
  { id: "tests", href: "/digital-skills/tests", label: "بنك الأسئلة والاختبارات", Icon: Check },
  { id: "summaries", href: "/digital-skills/summaries", label: "التلخيص", Icon: FileText },
  { id: "maps", href: "/digital-skills/maps", label: "الخرائط الذهنية", Icon: GitBranch },
  { id: "lab", href: "/digital-skills/lab", label: "مختبر HTML", Icon: FlaskConical },
  { id: "notebook", href: "/digital-skills/notebook", label: "دفتر الملاحظات", Icon: NotebookPen },
] as const;
type View = (typeof paths)[number]["id"];

export default function DigitalSkills() {
  const [location] = useLocation();
  const [pathname, query = ""] = location.split("?");
  const view = (paths.find(item => item.href === pathname)?.id ?? "overview") as View;
  const [unit, setUnit] = useState("الكل");
  const [lessonId, setLessonId] = useState(new URLSearchParams(query).get("lesson") ?? "d1");
  const [decimal, setDecimal] = useState("25");
  const [binary, setBinary] = useState("");
  const [html, setHtml] = useState("<!doctype html>\n<html lang=\"ar\" dir=\"rtl\">\n<head><meta charset=\"utf-8\"><title>تجربتي</title></head>\n<body>\n  <h1>مرحبًا في مختبر مسار</h1>\n  <p>اكتبي شيفرتك هنا.</p>\n</body>\n</html>");
  const [preview, setPreview] = useState(html);
  const selected = lessons.find(item => item.id === lessonId) ?? lessons[0];
  const filtered = useMemo(() => lessons.filter(item => unit === "الكل" || item.unit === unit), [unit]);
  useEffect(() => {
    const fromUrl = new URLSearchParams(query).get("lesson");
    if (fromUrl && lessons.some(item => item.id === fromUrl)) setLessonId(fromUrl);
  }, [query]);
  const [notes, setNotes] = useState(() => localStorage.getItem("masar.digital-notes") ?? "");
  const [saved, setSaved] = useState(false);
  const [assistantEnabled, setAssistantEnabled] = useState(() => localStorage.getItem("masar.mini-assistant") !== "off");
  const toggleAssistant = (checked: boolean) => { setAssistantEnabled(checked); localStorage.setItem("masar.mini-assistant", checked ? "on" : "off"); window.dispatchEvent(new Event("masar-mini-toggle")); };
  const convert = () => {
    const n = Number(decimal);
    if (!Number.isSafeInteger(n) || n < 0) { setBinary("أدخلي عددًا صحيحًا غير سالب."); return; }
    setBinary(`${n.toString(2)}₂`);
  };

  return <SiteFrame active="digital-skills">
    <div className="page-container digital-page">
      <PageHeading eyebrow="الصف العاشر · الفصل الدراسي الأول" title="المهارات الرقمية" description="مسار تعلّم ومختبرات قصيرة مبنية على فهرس كتاب الطالب. الأسئلة لا تظهر قبل اعتمادها ومراجعة مفاتيحها." aside={<span className="tag is-sand"><ShieldCheck size={15}/> مرجع الكتاب محدد</span>} />
      <nav className="digital-tabs" aria-label="أقسام المهارات الرقمية">
        {paths.map(({id,href,label,Icon}) => <Link key={id} href={href} className={`digital-tab ${view===id?"is-active":""}`} aria-current={view===id?"page":undefined}><Icon size={17}/><span>{label}</span></Link>)}
      </nav>
      {view === "overview" && <>
        <section className="digital-intro">
          <div><span className="eyebrow"><span className="eyebrow-line"/> كتاب الطالب · الفصل الأول</span><h2>خطوة رقمية، ومهارة قابلة للتطبيق</h2><p>تصفحي دروس الوحدتين، ثم انتقلي إلى تلخيص المصدر أو جرّبي الأدوات المحلية. لا تحتاج المختبرات إلى حساب أو إرسال بيانات.</p><div className="hero-actions"><Link className="btn btn-primary" href="/digital-skills/summaries">استكشفي الملخصات <ArrowUpLeft size={17}/></Link><Link className="btn btn-secondary" href="/digital-skills/lab">افتحي المختبر <FlaskConical size={17}/></Link></div></div>
          <div className="digital-illustration" aria-hidden="true"><Binary size={58}/><span>01</span><span>010</span><Code2 size={35}/></div>
        </section>
        <section className="section-block"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> وحدتا الفصل الأول</div><h2>اختاري الوحدة والدرس</h2></div></div><div className="digital-unit-grid">{["تحليل البيانات","الخوارزميات والبرمجة"].map(name=><article className="surface-card digital-unit" key={name}><span className="track-icon"><BookOpen size={21}/></span><h3>{name}</h3><p>{lessons.filter(x=>x.unit===name).length} دروس · الصفحات المطبوعة كما في فهرس الكتاب</p><div className="digital-lesson-list">{lessons.filter(x=>x.unit===name).map(x=><Link key={x.id} href={`/digital-skills/summaries?lesson=${x.id}`} className="digital-lesson-link"><span>{x.title}</span><small>ص {x.pages}</small></Link>)}</div></article>)}</div></section>
        <section className="surface-card digital-tools"><h2>أدوات تعلم آمنة</h2><p>المحوّل حتمي، ودفتر الملاحظات محفوظ على هذا الجهاز، ومعاينة HTML معزولة داخل إطار sandbox.</p><div className="digital-tool-links"><Link href="/digital-skills/lab"><SquareFunction/> محول عشري/ثنائي</Link><Link href="/digital-skills/lab"><Code2/> مساحة HTML</Link><Link href="/digital-skills/notebook"><NotebookPen/> ملاحظاتي</Link></div></section>
        <section className="surface-card mini-setting"><div><h3>مساعد مسار المصغّر</h3><p>تفضيل هذه المعاينة محفوظ محليًا؛ لن تظهر نافذة مصغّرة غير متصلة بخدمة المساعد.</p></div><label className="switch-label"><input type="checkbox" checked={assistantEnabled} onChange={e=>toggleAssistant(e.target.checked)}/><span>{assistantEnabled?"مفعّل للمعاينة":"متوقف"}</span></label></section>
      </>}
      {view === "tests" && <section className="surface-card digital-workspace"><PageHeading eyebrow="بنك أسئلة المهارات الرقمية" title="اختاري نطاق التدريب" description="الصف العاشر · الفصل الأول · وحدتا تحليل البيانات والخوارزميات والبرمجة."/><div className="form-grid"><div className="form-field"><label htmlFor="digital-unit">الوحدة</label><select id="digital-unit" value={unit} onChange={e=>{const nextUnit=e.target.value;setUnit(nextUnit);if(nextUnit!=="الكل"){const first=lessons.find(item=>item.unit===nextUnit);if(first)setLessonId(first.id);}}}><option>الكل</option><option>تحليل البيانات</option><option>الخوارزميات والبرمجة</option></select></div><div className="form-field"><label htmlFor="digital-lesson">الدرس</label><select id="digital-lesson" value={lessonId} onChange={e=>setLessonId(e.target.value)}>{filtered.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></div><div className="form-field"><label htmlFor="digital-count">عدد الأسئلة</label><select id="digital-count" disabled><option>غير متاح قبل اعتماد البنك</option></select></div></div><div className="inline-notice" role="status"><ShieldCheck size={19}/><p><strong>الاختبارات قيد الاعتماد التحريري.</strong> راجعنا مسودات أسئلة لكن لم ننشرها؛ يلزم تدقيق كل صياغة وإجابة ومصدر قبل إتاحتها. لا توجد اختبارات معتمدة لهذا النطاق في هذه المعاينة.</p></div><div className="empty-state"><Sparkles size={27}/><h3>لا توجد أسئلة معتمدة بعد</h3><p>لن ننشئ أسئلة منسوبة إلى PISA أو إلى المنهاج دون سند موثق ومراجعة دقيقة.</p></div></section>}
      {view === "summaries" && <section className="digital-summary-layout"><aside className="surface-card"><label htmlFor="summary-lesson">الدرس</label><select id="summary-lesson" value={lessonId} onChange={e=>setLessonId(e.target.value)}>{lessons.map(x=><option value={x.id} key={x.id}>{x.unit} · {x.title}</option>)}</select><div className="digital-source"><ShieldCheck size={16}/><span>المصدر: كتاب المهارات الرقمية، الصف العاشر، الفصل الأول · ص {selected.pages}</span></div></aside><article className="surface-card"><div className="learning-meta"><span className="tag is-sand">{selected.unit}</span><span className="tag">ص {selected.pages}</span></div><h2>{selected.title}</h2><p>ملخص موضوعي موجز مستند إلى عنوان الدرس ومحاوره في فهرس كتاب الطالب؛ لا يغني عن قراءة صفحات الكتاب، ولا يدّعي نقل التفاصيل غير المعروضة هنا.</p><h3>محاور الدرس</h3><ul className="digital-topic-list">{selected.topics.map(topic=><li key={topic}>{topic}</li>)}</ul><div className="inline-notice"><BookOpen size={17}/><p>للمراجعة الدقيقة افتحي الصفحات المطبوعة {selected.pages} في كتاب الطالب. تفاصيل المسائل المصورة والأمثلة تحتاج تحققًا من الصفحة الأصلية قبل استخدامها في سؤال.</p></div><Link className="arrow-link" href={`/digital-skills/maps?lesson=${selected.id}`}>عرض خريطة الدرس <ArrowUpLeft size={15}/></Link></article></section>}
      {view === "maps" && <section className="surface-card digital-workspace"><div className="learning-meta"><span className="tag is-sand">{selected.unit}</span><span className="tag">ص {selected.pages}</span></div><PageHeading eyebrow="تنظيم الأفكار" title={`خريطة: ${selected.title}`} description="خريطة أولية لمحاور الفهرس، وليست بديلًا عن المخططات والأمثلة التفصيلية في الكتاب."/><label htmlFor="map-lesson">اختاري الدرس</label><select id="map-lesson" value={lessonId} onChange={e=>setLessonId(e.target.value)}>{lessons.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select><div className="digital-map-root">{selected.title}</div><div className="digital-map-branches">{selected.topics.map((topic,i)=><div className="digital-map-branch" key={topic}><span className="map-number">{i+1}</span><strong>{topic}</strong><small>راجع صفحات {selected.pages}</small></div>)}</div><p className="form-help">خريطة قابلة للقراءة بلوحة المفاتيح؛ يُضاف التفصيل الدقيق بعد مراجعة الرسوم والأمثلة صفحةً صفحة.</p></section>}
      {view === "lab" && <div className="digital-lab-grid"><section className="surface-card"><div className="learning-meta"><span className="track-icon"><Binary size={19}/></span><span className="tag is-sand">حساب محلي حتمي</span></div><h2>محول عشري ↔ ثنائي</h2><p>للأعداد الصحيحة غير السالبة، دون استخدام الذكاء الاصطناعي.</p><div className="form-field"><label htmlFor="decimal-input">عدد عشري</label><input id="decimal-input" type="number" min="0" step="1" value={decimal} onChange={e=>setDecimal(e.target.value)}/></div><button className="btn btn-primary" type="button" onClick={convert}>حوّلي إلى ثنائي</button>{binary&&<p className="conversion-result" role="status">{decimal}₁₀ = <strong>{binary}</strong></p>}<p className="form-help">مثال تحقق: 25₁₀ = 11001₂.</p></section><section className="surface-card"><div className="learning-meta"><span className="track-icon"><Code2 size={19}/></span><span className="tag is-sand">لا يُرفع إلى الخادم</span></div><h2>مختبر HTML معزول</h2><p>الشيفرة محلية؛ تعمل المعاينة في إطار معزول ولا تشارك الصفحة أو ملفات المستخدم.</p><label htmlFor="html-lab">شيفرة HTML</label><textarea id="html-lab" className="code-editor" spellCheck={false} value={html} onChange={e=>setHtml(e.target.value)} rows={11}/><button className="btn btn-secondary" type="button" onClick={()=>setPreview(html)}>تحديث المعاينة</button><iframe title="معاينة HTML معزولة" sandbox="allow-scripts" srcDoc={preview} className="html-preview"/></section></div>}
      {view === "notebook" && <section className="surface-card digital-workspace"><PageHeading eyebrow="دفتر محلي" title="ملاحظاتي الرقمية" description="تُحفظ الملاحظات في تخزين المتصفح على هذا الجهاز فقط. لا تُرسل إلى الخادم؛ امسحيها من هنا متى شئتِ."/><label htmlFor="digital-notes">ملاحظاتك</label><textarea id="digital-notes" rows={12} value={notes} onChange={e=>{setNotes(e.target.value);setSaved(false);}} placeholder="اكتبي فكرة أو سؤالًا لمراجعته لاحقًا…"/><div className="hero-actions"><button className="btn btn-primary" type="button" onClick={()=>{localStorage.setItem("masar.digital-notes",notes);setSaved(true);}}>حفظ على هذا الجهاز</button><button className="btn btn-quiet" type="button" onClick={()=>{setNotes("");localStorage.removeItem("masar.digital-notes");setSaved(true);}}>مسح الملاحظات</button></div>{saved&&<p className="success-message" role="status">تم تحديث دفتر الملاحظات المحلي.</p>}</section>}
    </div>
  </SiteFrame>;
}
