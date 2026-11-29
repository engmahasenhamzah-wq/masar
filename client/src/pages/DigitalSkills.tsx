import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowUpLeft, Binary, BookOpen, Check, Code2, ExternalLink, FileText,
  GitBranch, NotebookPen, ShieldCheck, Sparkles, SquareFunction,
} from "lucide-react";
import { PageHeading, SiteFrame } from "@/components/masar/SiteFrame";
import { useMasar } from "@/contexts/MasarContext";
import digitalSkillsBank from "@/data/digital-skills-bank.json";
import "@/styles/digital-skills.css";

type MindNode = { label: string; description: string; children?: MindNode[] };
type BankChoice = string | { id: string; text: string };
type BankQuestion = {
  id: string;
  prompt_ar: string;
  response_type: string;
  difficulty: "medium" | "advanced" | "very_advanced";
  choices?: BankChoice[];
  answer?: unknown;
  explanation_steps?: string | string[];
  skill?: string;
};
type BankLesson = {
  id: string;
  unit: string;
  lesson: string;
  summary: { quick: string; medium: string; detailed: string };
  mindMap: { root: string; nodes: MindNode[] };
  questions: BankQuestion[];
};
type TestRun = { questions: BankQuestion[]; finished: boolean };
type View = "overview" | "tests" | "summaries" | "maps" | "lab" | "notebook" | "tags";

const lessons = digitalSkillsBank as BankLesson[];
const paths: { id: View; href: string; label: string; Icon: typeof BookOpen }[] = [
  { id: "overview", href: "/digital-skills", label: "المسار", Icon: BookOpen },
  { id: "tests", href: "/digital-skills/tests", label: "بنك الأسئلة والاختبارات", Icon: Check },
  { id: "summaries", href: "/digital-skills/summaries", label: "التلخيص", Icon: FileText },
  { id: "maps", href: "/digital-skills/maps", label: "الخرائط الذهنية", Icon: GitBranch },
  { id: "lab", href: "/digital-skills/lab", label: "الأدوات الرقمية", Icon: SquareFunction },
  { id: "notebook", href: "/digital-skills/notebook", label: "ملاحظاتي", Icon: NotebookPen },
  { id: "tags", href: "/digital-skills/tags", label: "معاني الوسوم", Icon: Code2 },
];
const difficultyLabels = {
  medium: "متوسط",
  advanced: "متقدم",
  very_advanced: "متقدم جدًا",
} as const;

const htmlTagMeanings = [
  ["<!DOCTYPE html>", "يبيّن للمتصفح أن الوثيقة مكتوبة بلغة HTML."],
  ["<html> … </html>", "العنصر الجذر الذي يضم وسوم صفحة الويب، ويحدّد بداية الصفحة ونهايتها."],
  ["<head> … </head>", "يضم معلومات تعريفية عن الصفحة، ولا يظهر محتواه مباشرةً للمستخدم."],
  ["<title> … </title>", "يحدّد عنوان الصفحة الذي يظهر في تبويب المتصفح."],
  ["<body> … </body>", "يضم محتوى صفحة الويب الظاهر، مثل العناوين والفقرات والروابط والصور."],
  ["<h1> … </h1> إلى <h6> … </h6>", "وسوم العناوين؛ يبدأ التسلسل بالعنوان الأعلى مستوىً <h1> وينتهي بالأدنى <h6>."],
  ["<p> … </p>", "يُستخدم لكتابة فقرة نصية."],
  ["<br>", "ينقل النص إلى سطر جديد؛ عنصر فارغ لا يحتاج إلى وسم إغلاق."],
  ["<hr>", "يُظهر فاصلًا أفقيًا؛ يَرِد في أسئلة الكتاب ضمن أمثلة الوسوم التي لا تحتاج إلى وسم إغلاق."],
  ["<b> … </b>", "يعرض النص بخط غامق."],
  ["<i> … </i>", "يعرض النص بخط مائل."],
  ["<u> … </u>", "يعرض النص مسطرًا."],
  ["<sub> … </sub>", "يكتب النص أسفل السطر، مثل الرموز في بعض المعادلات الكيميائية."],
  ["<sup> … </sup>", "يكتب النص أعلى السطر، مثل الأسس."],
  ["<del> … </del>", "يظهر النص كأنه محذوف ومشطوب بخط."],
  ["<small> … </small>", "يعرض النص بحجم أصغر."],
  ["<!-- تعليق -->", "يضيف تعليقًا داخل الكود لا يظهر في صفحة المتصفح."],
  ["<ul> … </ul>", "ينشئ قائمة نقطية غير مرتبة؛ تضاف عناصرها باستخدام <li>."],
  ["<ol> … </ol>", "ينشئ قائمة مرتبة أو مرقمة؛ تضاف عناصرها باستخدام <li>."],
  ["<li> … </li>", "يضيف عنصرًا إلى قائمة."],
  ["<img>", "يضمّن صورة في الصفحة، وهو عنصر لا يحتاج إلى وسم إغلاق."],
  ["<a> … </a>", "ينشئ ارتباطًا تشعبيًا للتنقل بين الصفحات."],
  ["<video> … </video>", "يضيف فيديو إلى صفحة الويب."],
  ["<Audio> … </Audio>", "يضيف ملفًا صوتيًا إلى الصفحة؛ يظهر اسم الوسم بهذا الشكل في مثال الكتاب."],
  ["<table> … </table>", "يعرّف جدولًا."],
  ["<tr> … </tr>", "يعرّف صفًا في الجدول."],
  ["<td> … </td>", "يعرّف خلية بيانات في الجدول."],
] as const;

function choiceId(choice: BankChoice): string {
  return typeof choice === "string" ? choice : choice.id;
}
function choiceText(choice: BankChoice): string {
  return typeof choice === "string" ? choice : choice.text;
}
function choicesFor(question: BankQuestion): BankChoice[] {
  if (question.response_type === "true_false" && !question.choices?.length) return ["صح", "خطأ"];
  return question.choices ?? [];
}
function normalizedText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .toLocaleLowerCase("ar")
    .replace(/[\s\u200f\u200e]+/g, " ")
    .trim();
}
function normalizedNumber(value: string): number | null {
  const western = value
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/٫/g, ".")
    .replace(/[٬,\s]/g, "")
    .trim();
  if (!western || !Number.isFinite(Number(western))) return null;
  return Number(western);
}
function canAutoGrade(question: BankQuestion): boolean {
  return question.answer !== undefined && question.answer !== null &&
    ["single_choice", "true_false", "numeric", "fill"].includes(question.response_type);
}
function isCorrect(question: BankQuestion, response: string): boolean {
  if (!canAutoGrade(question)) return false;
  if (question.response_type === "numeric") {
    const given = normalizedNumber(response);
    const expected = normalizedNumber(String(question.answer));
    return given !== null && expected !== null && given === expected;
  }
  if (question.response_type === "fill") {
    return normalizedText(response) === normalizedText(String(question.answer));
  }
  const expected = typeof question.answer === "boolean"
    ? question.answer ? "صح" : "خطأ"
    : String(question.answer);
  return normalizedText(response) === normalizedText(expected);
}
function explanationItems(question: BankQuestion): string[] {
  const explanation = question.explanation_steps;
  if (!explanation) return [];
  return Array.isArray(explanation) ? explanation : [explanation];
}
function answerLabel(value: unknown, question: BankQuestion): string {
  if (typeof value === "boolean") return value ? "صح" : "خطأ";
  const asText = String(value);
  const match = choicesFor(question).find(choice => choiceId(choice) === asText);
  return match ? choiceText(match) : asText;
}
function ModelAnswer({ question }: { question: BankQuestion }) {
  if (question.answer === undefined || question.answer === null) {
    return <p>لا يتوفر نموذج إجابة لهذا السؤال في البنك؛ استخدمي نقاط الشرح للمراجعة الذاتية.</p>;
  }
  const answer = question.answer;
  if (Array.isArray(answer)) {
    return <ol>{answer.map((item, index) => <li key={index}>{answerLabel(item, question)}</li>)}</ol>;
  }
  if (typeof answer === "object") {
    return <dl className="digital-answer-map">{Object.entries(answer as Record<string, unknown>).map(([key, value]) => (
      <div key={key}><dt>{key}</dt><dd>{answerLabel(value, question)}</dd></div>
    ))}</dl>;
  }
  return <p dir={question.response_type.startsWith("code") ? "ltr" : undefined}>{answerLabel(answer, question)}</p>;
}
function MindMapBranch({ node, index }: { node: MindNode; index: number }) {
  return <li key={`${node.label}-${index}`}>
    <strong>{node.label}</strong>{node.description && <span> — {node.description}</span>}
    {!!node.children?.length && <ul>{node.children.map((child, childIndex) => <MindMapBranch key={`${child.label}-${childIndex}`} node={child} index={childIndex} />)}</ul>}
  </li>;
}

export default function DigitalSkills() {
  const [location] = useLocation();
  const [pathname, query = ""] = location.split("?");
  const view = (paths.find(item => item.href === pathname)?.id ?? "overview") as View;
  const { siteInfo } = useMasar();
  const initialLesson = new URLSearchParams(query).get("lesson");
  const [lessonId, setLessonId] = useState(lessons.some(item => item.id === initialLesson) ? initialLesson! : lessons[0].id);
  const selected = lessons.find(item => item.id === lessonId) ?? lessons[0];
  const units = useMemo(() => Array.from(new Set(lessons.map(item => item.unit))), []);
  const [decimal, setDecimal] = useState("25");
  const [notes, setNotes] = useState(() => localStorage.getItem("masar.digital-notes") ?? "");
  const [saved, setSaved] = useState(false);
  const [testUnit, setTestUnit] = useState("الكل");
  const [testLesson, setTestLesson] = useState("الكل");
  const [testDifficulty, setTestDifficulty] = useState<BankQuestion["difficulty"]>("medium");
  const [questionCount, setQuestionCount] = useState(10);
  const [testRun, setTestRun] = useState<TestRun | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [testNotice, setTestNotice] = useState("");

  useEffect(() => {
    const fromUrl = new URLSearchParams(query).get("lesson");
    if (fromUrl && lessons.some(item => item.id === fromUrl)) setLessonId(fromUrl);
  }, [query]);

  const testCandidates = useMemo(() => lessons
    .filter(item => testUnit === "الكل" || item.unit === testUnit)
    .filter(item => testLesson === "الكل" || item.id === testLesson)
    .flatMap(item => item.questions)
    .filter(question => question.difficulty === testDifficulty)
    .filter(question => question.response_type === "single_choice" && choicesFor(question).length === 4 && question.answer !== undefined && question.answer !== null), [testUnit, testLesson, testDifficulty]);

  useEffect(() => {
    setQuestionCount(current => Math.min(current, Math.max(1, testCandidates.length)));
  }, [testCandidates.length]);

  const [binaryInput, setBinaryInput] = useState("11001");
  const [conversion, setConversion] = useState<{ text: string; error: boolean } | null>(null);
  // التحويل بـ BigInt حتى تعمل الأعداد الكبيرة دون فقدان الدقة
  const convert = () => {
    const value = decimal.trim();
    if (!/^\d+$/.test(value)) {
      setConversion({ text: "أدخلي عددًا صحيحًا غير سالب (أرقام فقط، دون كسور أو إشارة سالبة).", error: true });
      return;
    }
    const number = BigInt(value);
    setConversion({ text: `${number.toString()}₁₀ = ${number.toString(2)}₂`, error: false });
  };
  const convertBack = () => {
    const value = binaryInput.trim();
    if (!/^[01]+$/.test(value)) {
      setConversion({ text: "العدد الثنائي يتكوّن من الرقمين 0 و1 فقط.", error: true });
      return;
    }
    const number = BigInt(`0b${value}`);
    setConversion({ text: `${value}₂ = ${number.toString()}₁₀`, error: false });
  };
  const startTest = () => {
    if (!testCandidates.length) {
      setTestNotice("لا توجد أسئلة بهذا المستوى في النطاق المحدد. اختاري مستوى أو نطاقًا آخر.");
      setTestRun(null);
      return;
    }
    const pool = [...testCandidates];
    for (let index = pool.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
    }
    const requested = Math.min(20, Math.max(1, Math.floor(questionCount) || 1));
    const selected = pool.slice(0, Math.min(requested, pool.length)).map(question => {
      const choices = [...choicesFor(question)];
      for (let index = choices.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [choices[index], choices[swapIndex]] = [choices[swapIndex], choices[index]];
      }
      return { ...question, choices };
    });
    setTestRun({ questions: selected, finished: false });
    setAnswers({});
    setTestNotice("");
  };
  const finishTest = () => setTestRun(current => current ? { ...current, finished: true } : current);
  const answerQuestion = (questionId: string, value: string) => setAnswers(current => ({ ...current, [questionId]: value }));

  const autoQuestions = testRun?.questions.filter(canAutoGrade) ?? [];
  const manualQuestions = testRun?.questions.filter(question => !canAutoGrade(question)) ?? [];
  const correctQuestions = autoQuestions.filter(question => isCorrect(question, answers[question.id] ?? ""));
  const incorrectQuestions = autoQuestions.filter(question => !isCorrect(question, answers[question.id] ?? ""));
  const percent = autoQuestions.length ? Math.round(correctQuestions.length / autoQuestions.length * 100) : null;
  const reviewSkills = Array.from(new Set(incorrectQuestions.map(question => question.skill).filter((skill): skill is string => Boolean(skill))));
  const assistantHref = (question: BankQuestion) => `/assistant?prompt=${encodeURIComponent(`أريد مناقشة هذا السؤال في المهارات الرقمية وشرح طريقة التفكير فيه دون الاكتفاء بإعطاء الإجابة: ${question.prompt_ar}`)}`;

  return <SiteFrame active="digital-skills">
    <div className="page-container digital-page" dir="rtl">
          <PageHeading eyebrow="الصف العاشر · الفصل الدراسي الأول" title="المهارات الرقمية" description="اختاري درسًا للمراجعة أو التدريب، ثم تابعي نتيجتك وخطوات الحل." aside={<span className="tag is-sand"><ShieldCheck size={15}/> دروس الكتاب</span>} />
      <section className="surface-card digital-profile" aria-label="بيانات المسار">
        <span><strong>الطالبة:</strong> {siteInfo.studentName}</span>
        <span><strong>المدرسة:</strong> {siteInfo.schoolName}</span>
        <span><strong>المشرفة:</strong> {siteInfo.digitalSupervisorName}</span>
      </section>
      <nav className="digital-tabs" aria-label="أقسام المهارات الرقمية">
        {paths.map(({ id, href, label, Icon }) => <Link key={id} href={href} className={`digital-tab ${view === id ? "is-active" : ""}`} aria-current={view === id ? "page" : undefined}><Icon size={17}/><span>{label}</span></Link>)}
      </nav>

      {view === "overview" && <>
        <section className="digital-intro">
          <div><span className="eyebrow"><span className="eyebrow-line"/> وحدتان · 11 درسًا</span><h2>خطوة رقمية، ومهارة قابلة للتطبيق</h2><p>اختاري درسًا لمراجعة ملخصه وخريطته الذهنية، أو ابدئي اختبارًا حسب الوحدة والدرس والمستوى.</p><div className="hero-actions"><Link className="btn btn-primary" href="/digital-skills/summaries">استكشفي الملخصات <ArrowUpLeft size={17}/></Link><Link className="btn btn-secondary" href="/digital-skills/tests">ابدئي اختبارًا <Check size={17}/></Link></div></div>
          <div className="digital-illustration" aria-hidden="true"><Binary size={58}/><span>01</span><span>010</span><Code2 size={35}/></div>
        </section>
        <section className="section-block"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> وحدتا الفصل الأول</div><h2>اختاري الوحدة والدرس</h2></div></div><div className="digital-unit-grid">{units.map(name => <article className="surface-card digital-unit" key={name}><span className="track-icon"><BookOpen size={21}/></span><h3>{name}</h3><p>{lessons.filter(item => item.unit === name).length} دروس</p><div className="digital-lesson-list">{lessons.filter(item => item.unit === name).map(item => <Link key={item.id} href={`/digital-skills/summaries?lesson=${item.id}`} className="digital-lesson-link"><span>{item.lesson}</span><small>الملخص والخريطة</small></Link>)}</div></article>)}</div></section>
        <section className="surface-card digital-tools"><h2>أدوات تعلم</h2><p>المحوّل الحسابي يعمل داخل الصفحة. المواقع الخارجية تفتح في تبويب جديد وتُدار خارج مسار.</p><div className="digital-tool-links"><Link href="/digital-skills/lab"><SquareFunction/> محول عشري/ثنائي</Link><Link href="/digital-skills/notebook"><NotebookPen/> ملاحظاتي المحلية</Link><Link href="/digital-skills/lab"><ExternalLink/> الأدوات الخارجية والتنبيهات</Link></div></section>
      </>}

      {view === "tests" && <section className="surface-card digital-workspace">
          <PageHeading eyebrow="بنك أسئلة المهارات الرقمية" title="اختبار الدرس" description="اختاري الوحدة والدرس والمستوى، ثم حددي عددًا لا يتجاوز الأسئلة المتاحة في الدرس. يتغير ترتيب الأسئلة والبدائل بين المحاولات." />
        <div className="form-grid">
          <div className="form-field"><label htmlFor="digital-unit">الوحدة</label><select id="digital-unit" value={testUnit} onChange={event => { setTestUnit(event.target.value); setTestLesson("الكل"); setTestRun(null); }}><option value="الكل">كل الوحدات</option>{units.map(unit => <option key={unit} value={unit}>{unit}</option>)}</select></div>
          <div className="form-field"><label htmlFor="digital-lesson">الدرس</label><select id="digital-lesson" value={testLesson} onChange={event => { setTestLesson(event.target.value); setTestRun(null); }}><option value="الكل">كل دروس النطاق</option>{lessons.filter(item => testUnit === "الكل" || item.unit === testUnit).map(item => <option key={item.id} value={item.id}>{item.lesson}</option>)}</select></div>
          <div className="form-field"><label htmlFor="digital-difficulty">المستوى</label><select id="digital-difficulty" value={testDifficulty} onChange={event => { setTestDifficulty(event.target.value as BankQuestion["difficulty"]); setTestRun(null); }}><option value="medium">متوسط</option><option value="advanced">متقدم</option><option value="very_advanced">متقدم جدًا</option></select></div>
          <div className="form-field"><label htmlFor="digital-count">عدد الأسئلة</label><input id="digital-count" type="number" min={1} max={Math.min(20, Math.max(1, testCandidates.length))} step={1} value={questionCount} onChange={event => setQuestionCount(Math.min(20, Math.max(1, Math.min(testCandidates.length || 1, Number(event.target.value) || 1))))} /></div>
        </div>
        <p className="form-help">الأسئلة المتاحة في هذا النطاق والمستوى: {testCandidates.length}. يعرض الاختبار جميع الأسئلة المتاحة إذا كان العدد المحدد أكبر من عددها.</p>
        <button className="btn btn-primary" type="button" onClick={startTest}>إنشاء اختبار محلي <Sparkles size={17}/></button>
        {testNotice && <p className="inline-notice" role="status">{testNotice}</p>}
        {testRun && <div className="digital-test-run" aria-live="polite">
          <h2>أسئلة الاختبار <span className="tag">{testRun.questions.length} سؤالًا</span></h2>
          {testRun.questions.map((question, index) => {
            const questionChoices = choicesFor(question);
            const isChoice = question.response_type === "single_choice" || question.response_type === "true_false";
            const codeAnswer = question.response_type.startsWith("code");
            return <article className="surface-card digital-question" key={question.id}>
              <div className="learning-meta"><span className="tag is-sand">{difficultyLabels[question.difficulty]}</span><span className="tag">{canAutoGrade(question) ? "تصحيح آلي" : "مراجعة ذاتية"}</span></div>
              <h3><span className="digital-question-number">{index + 1}.</span> {question.prompt_ar}</h3>
              {isChoice ? <fieldset className="digital-choice-list" disabled={testRun.finished}>
                <legend className="form-help">اختاري إجابة واحدة</legend>
                {questionChoices.map(choice => <label className="digital-choice" key={choiceId(choice)}><input type="radio" name={`answer-${question.id}`} value={choiceId(choice)} checked={answers[question.id] === choiceId(choice)} onChange={event => answerQuestion(question.id, event.target.value)} /> <span>{choiceText(choice)}</span></label>)}
              </fieldset> : question.response_type === "numeric" || question.response_type === "fill" ? <div className="form-field"><label htmlFor={`answer-${question.id}`}>{question.response_type === "numeric" ? "الإجابة الرقمية أو النصية" : "أكملي الفراغ"}</label><input id={`answer-${question.id}`} type="text" inputMode={question.response_type === "numeric" ? "decimal" : "text"} value={answers[question.id] ?? ""} disabled={testRun.finished} onChange={event => answerQuestion(question.id, event.target.value)} /></div> : <div className="form-field"><label htmlFor={`answer-${question.id}`}>{codeAnswer ? "اكتبي أو راجعي الشيفرة نصيًا؛ لن تُشغّل." : question.response_type === "match" ? "اكتبي المطابقات التي توصلتِ إليها." : question.response_type === "order" ? "اكتبي الترتيب المقترح." : "اكتبي إجابتك."}</label><textarea id={`answer-${question.id}`} rows={codeAnswer ? 5 : 3} className={codeAnswer ? "code-editor" : undefined} dir={codeAnswer ? "ltr" : "rtl"} spellCheck={!codeAnswer} value={answers[question.id] ?? ""} disabled={testRun.finished} onChange={event => answerQuestion(question.id, event.target.value)} /></div>}
              {testRun.finished && <section className="digital-review" aria-label="مراجعة السؤال"><h4>{canAutoGrade(question) ? isCorrect(question, answers[question.id] ?? "") ? "إجابة صحيحة" : "تحتاج إلى مراجعة" : "مراجعة ذاتية — غير داخلة في النسبة"}</h4><p><strong>إجابتك:</strong> {answers[question.id]?.trim() || "لم تُكتب إجابة"}</p><div><strong>نموذج الإجابة:</strong><ModelAnswer question={question}/></div><div><strong>الشرح:</strong>{explanationItems(question).length ? <ol>{explanationItems(question).map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ol> : <p>لا يتوفر شرح تفصيلي في البنك لهذا السؤال.</p>}</div>{question.skill && <p><strong>المهارة:</strong> {question.skill}</p>}<Link className="arrow-link" href={assistantHref(question)}>ناقشي السؤال مع مساعد مسار <ArrowUpLeft size={15}/></Link></section>}
            </article>;
          })}
          {!testRun.finished && <button type="button" className="btn btn-secondary" onClick={finishTest}>إنهاء الاختبار وعرض المراجعة</button>}
          {testRun.finished && <section className="surface-card digital-results" aria-live="polite"><h2>نتيجة الاختبار</h2>{percent === null ? <p>لا توجد أسئلة قابلة للتصحيح الآلي في هذه المحاولة؛ تُراجع الإجابات ذاتيًا.</p> : <p><strong>{percent}%</strong> — {correctQuestions.length} من {autoQuestions.length} إجابة صحيحة آليًا. الأسئلة ذات المراجعة الذاتية ({manualQuestions.length}) مستثناة من النسبة.</p>}<h3>الأخطاء التي أمكن تصحيحها آليًا</h3>{incorrectQuestions.length ? <ul>{incorrectQuestions.map(question => <li key={question.id}>{question.skill ?? question.prompt_ar} — إجابتك: {answers[question.id]?.trim() || "لم تُكتب إجابة"}</li>)}</ul> : <p>لا توجد أخطاء آلية في هذه المحاولة.</p>}<h3>مهارات تحتاج مراجعة</h3>{reviewSkills.length ? <ul>{reviewSkills.map(skill => <li key={skill}>{skill}</li>)}</ul> : <p>لا توجد مهارات محددة من الإجابات الآلية الخاطئة؛ راجعي ذاتيًا الأسئلة البنائية والبرمجية إن وجدت.</p>}<p><strong>التوصية:</strong> {reviewSkills.length ? `راجعي أولًا: ${reviewSkills.join("، ")}، ثم أعيدي التدريب على المستوى نفسه.` : "راجعي نماذج الإجابة والشرح للأسئلة ذاتية المراجعة، ثم اختاري درسًا آخر لتوسيع التدريب."}</p>{testRun.questions[0] && <Link className="arrow-link" href={assistantHref(testRun.questions[0])}>ناقشي سؤالًا من الاختبار مع مساعد مسار <ArrowUpLeft size={15}/></Link>}</section>}
        </div>}
      </section>}

      {view === "summaries" && <section className="digital-summary-layout">
        <aside className="surface-card"><label htmlFor="summary-lesson">الدرس</label><select id="summary-lesson" value={lessonId} onChange={event => setLessonId(event.target.value)}>{lessons.map(item => <option value={item.id} key={item.id}>{item.unit} · {item.lesson}</option>)}</select><p className="form-help">تُعرض الملخصات التعليمية فقط دون صفحات الكتاب أو مواد المصدر.</p></aside>
        <article className="surface-card"><div className="learning-meta"><span className="tag is-sand">{selected.unit}</span></div><h2>{selected.lesson}</h2><h3>ملخص سريع</h3><p>{selected.summary.quick}</p><details><summary>ملخص موسّع</summary><p>{selected.summary.medium}</p></details><details><summary>تفاصيل الدرس</summary><p>{selected.summary.detailed}</p></details><Link className="arrow-link" href={`/digital-skills/maps?lesson=${selected.id}`}>عرض خريطة الدرس <ArrowUpLeft size={15}/></Link></article>
      </section>}

      {view === "maps" && <section className="surface-card digital-workspace"><div className="learning-meta"><span className="tag is-sand">{selected.unit}</span></div><PageHeading eyebrow="تنظيم الأفكار" title={`خريطة: ${selected.lesson}`} description="خريطة الدرس مبنية مباشرة على بنية mindMap في بنك المحتوى."/><div className="form-field"><label htmlFor="map-lesson">اختاري الدرس</label><select id="map-lesson" value={lessonId} onChange={event => setLessonId(event.target.value)}>{lessons.map(item => <option key={item.id} value={item.id}>{item.lesson}</option>)}</select></div><div className="digital-map-root">{selected.mindMap.root}</div><ul className="digital-map-tree">{selected.mindMap.nodes.map((node, index) => <MindMapBranch key={`${node.label}-${index}`} node={node} index={index}/>)}</ul><Link className="arrow-link" href={`/digital-skills/summaries?lesson=${selected.id}`}>العودة إلى ملخص الدرس <ArrowUpLeft size={15}/></Link></section>}

      {view === "lab" && <div className="digital-lab-grid"><section className="surface-card"><div className="learning-meta"><span className="track-icon"><Binary size={19}/></span><span className="tag is-sand">حساب محلي</span></div><h2>محول عشري ↔ ثنائي</h2><p>للأعداد الصحيحة غير السالبة؛ لا تُرسل المدخلات إلى خدمة خارجية.</p><div className="form-field"><label htmlFor="decimal-input">عدد عشري</label><input id="decimal-input" type="text" inputMode="numeric" dir="ltr" value={decimal} onChange={event => setDecimal(event.target.value)}/></div><button className="btn btn-primary" type="button" onClick={convert}>حوّلي إلى ثنائي</button><div className="form-field" style={{ marginTop: ".9rem" }}><label htmlFor="binary-input">عدد ثنائي</label><input id="binary-input" type="text" inputMode="numeric" dir="ltr" value={binaryInput} onChange={event => setBinaryInput(event.target.value)}/></div><button className="btn btn-secondary" type="button" onClick={convertBack}>حوّلي إلى عشري</button>{conversion && (conversion.error ? <p className="error-message" role="alert">{conversion.text}</p> : <p className="conversion-result" role="status"><bdi dir="ltr"><strong>{conversion.text}</strong></bdi></p>)}<p className="form-help">مثال: <bdi dir="ltr">25₁₀ = 11001₂</bdi>.</p></section>
        <section className="surface-card"><div className="learning-meta"><span className="track-icon"><ExternalLink size={19}/></span><span className="tag is-sand">مواقع خارجية</span></div><h2>محرر نصوص عبر الإنترنت</h2><p>يفتح هذا الرابط موقعًا خارجيًا؛ يُدار المحتوى أو يُرسل وفق طريقة عمل ذلك الموقع. لا نضمن خصوصيته، لذا لا تكتبي فيه معلومات حساسة أو شخصية.</p><a className="btn btn-secondary" href="https://onlinenotepad.net/app/" target="_blank" rel="noopener noreferrer">فتح Online Notepad <ExternalLink size={16}/></a><h2>NotebookLM</h2><p>يمكنك رفع الكتاب أو المحتوى يدويًا بنفسك داخل NotebookLM. لا يوجد توليد آلي للمحتوى ولا رفع تلقائي إلى Google من هذه الصفحة.</p><a className="btn btn-secondary" href="https://notebooklm.google.com/" target="_blank" rel="noopener noreferrer">فتح NotebookLM <ExternalLink size={16}/></a></section></div>}

      {view === "tags" && <section className="surface-card digital-workspace"><PageHeading eyebrow="HTML في الكتاب" title="وسوم HTML ومعانيها" description="وسوم HTML التي يعرضها الكتاب في أمثلته وأنشطته، مع وظيفة كل وسم."/><div className="digital-glossary">{htmlTagMeanings.map(([tag, meaning]) => <article className="digital-glossary-item" key={tag}><h3><code dir="ltr" className="html-tag-token">{tag}</code></h3><p>{meaning}</p></article>)}</div></section>}
      {view === "notebook" && <section className="surface-card digital-workspace"><PageHeading eyebrow="دفتر محلي" title="ملاحظاتي الرقمية" description="تُحفظ الملاحظات في تخزين المتصفح على هذا الجهاز فقط؛ لا تُرسل إلى قاعدة البيانات."/><label htmlFor="digital-notes">ملاحظاتك</label><textarea id="digital-notes" rows={12} value={notes} onChange={event => { setNotes(event.target.value); setSaved(false); }} placeholder="اكتبي فكرة أو سؤالًا لمراجعته لاحقًا…"/><div className="hero-actions"><button className="btn btn-primary" type="button" onClick={() => { localStorage.setItem("masar.digital-notes", notes); setSaved(true); }}>حفظ على هذا الجهاز</button><button className="btn btn-quiet" type="button" onClick={() => { setNotes(""); localStorage.removeItem("masar.digital-notes"); setSaved(true); }}>مسح الملاحظات</button></div>{saved && <p className="success-message" role="status">تم تحديث دفتر الملاحظات المحلي.</p>}</section>}
    </div>
  </SiteFrame>;
}
