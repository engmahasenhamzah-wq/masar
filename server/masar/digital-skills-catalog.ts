import type { AssistantSource } from "../../shared/masar";
import { normalizeArabicSearch, queryTerms } from "./catalog-store";

type DigitalLesson = {
  id: string;
  title: string;
  unit: "تحليل البيانات" | "الخوارزميات والبرمجة";
  pages: [number, number];
  topics: string[];
  evidence: string;
};

// Summaries are concise paraphrases of the visually checked lesson pages; no question drafts are indexed.
const lessons: DigitalLesson[] = [
  { id: "D1", title: "البيانات والمعلومات", unit: "تحليل البيانات", pages: [10,26], topics: ["بيانات معلومات معرفة", "ثنائي عشري تحويل", "بت بايت", "ASCII Unicode", "بكسل صوت"], evidence: "يميّز الدرس بين البيانات الخام، والمعلومات التي تكتسب معنى بالسياق والتنظيم، والمعرفة التي تنشأ من فهم المعلومات واستخدامها. يمثل الحاسوب الأنواع المختلفة من البيانات بالثنائي 0 و1؛ والبايت ثمانية بتات. للتحويل من عشري إلى ثنائي تُقسم القيمة تكرارًا على 2 وتُقرأ البواقي من الأخير إلى الأول، وللتحويل العكسي تجمع قيم الخانات بحسب قوى 2. يعرض الدرس كذلك ترميز النصوص، وتمثيل الصور بالبكسلات والصوت بالعينات." },
  { id: "D2", title: "أنواع البيانات وطرائق تنظيمها", unit: "تحليل البيانات", pages: [27,48], topics: ["كمية نوعية منظمة غير منظمة", "استبانة مقابلة جمع", "فرز تصفية تجميع Excel"], evidence: "يصنف الدرس البيانات بحسب طبيعتها إلى كمية (متصلة أو منفصلة) ونوعية (اسمية أو ترتيبية)، وبحسب تنظيمها إلى منظمة وغير منظمة. تُختار طريقة جمع البيانات وفق سؤال البحث؛ ويمكن الجمع بين طرائق نوعية وكمية. بعد الجمع تنظف البيانات وتُصنف، وتساعد أدوات الجداول الإلكترونية على الفرز والترشيح والتجميع؛ الفرز يغير الترتيب، والفلترة تعرض السجلات المطابقة لشروط." },
  { id: "D3", title: "التمثيل المرئي للبيانات", unit: "تحليل البيانات", pages: [49,73], topics: ["بيانات ضخمة الحجم السرعة التنوع القيمة الصحة", "مخطط دائري شريطي خطي انتشار", "تمثيل تفاعلي جدول محوري"], evidence: "يعرض الدرس خصائص البيانات الضخمة: الحجم والسرعة والقيمة والتنوع والصحة/الموثوقية، وعمليات تحويل البيانات وتعميمها وتبسيطها وتمثيلها. يختار الرسم وفق طبيعة البيانات والغرض والجمهور؛ الدائري للنسب من الكل، والشريطي للمقارنة، والخطي للتغير الزمني، والانتشار لاستكشاف علاقة متغيرين. ويناقش الجداول المحورية والتمثيل التفاعلي والتحقق من دقة العرض." },
  { id: "D4", title: "تحليل البيانات", unit: "تحليل البيانات", pages: [74,97], topics: ["Excel تحليل تنظيف دوال", "PivotTable جدول محوري", "تنبؤ توقع خط اتجاه خطأ"], evidence: "يصف الدرس تحليل البيانات بأنه فحص وتجهيز وتنظيف وتنظيم وتمثيل وتلخيص للبيانات لاستخراج أنماط تدعم الفهم والقرار. يتدرب على دوال Excel النصية والإحصائية والشرطية، والجداول المحورية لتلخيص البيانات. أما التنبؤ فيعتمد على البيانات والافتراضات، وتُراجع قيمه بمقارنته بالقيمة الفعلية؛ لا يثبت الارتباط وحده السببية، ولا ينبغي عرض التوقع على أنه حقيقة مؤكدة." },
  { id: "P1", title: "مقدمة إلى المواقع الإلكترونية", unit: "الخوارزميات والبرمجة", pages: [116,124], topics: ["موقع صفحة DNS IP خادم", "ثابت ديناميكي", "HTML CSS JavaScript PHP Python"], evidence: "الموقع مجموعة صفحات مترابطة تضم محتوى وروابط ووسائط وتُستضاف على خادم ويب. يشرح الدرس مكونات الموقع ومسار الطلب من المتصفح إلى DNS للعثور على عنوان IP ثم إلى خادم الاستضافة الذي يعيد الصفحة. ويقارن المواقع الثابتة والمواقع الديناميكية، ويعرض وظائف HTML لبنية الصفحة وCSS للمظهر وJavaScript للتفاعل، مع لغات أخرى للمواقع الديناميكية." },
  { id: "P2", title: "إنشاء صفحات إلكترونية", unit: "الخوارزميات والبرمجة", pages: [125,137], topics: ["HTML بنية head body title", "وسوم عناصر خصائص", "dir rtl ltr حفظ صفحة"], evidence: "تعرض بنية HTML عنصر html الذي يضم head للمعلومات ومنها title، وbody للمحتوى الظاهر. يشرح الدرس الوسوم والعناصر والخصائص، ثم خطوات كتابة الشيفرة وحفظها بامتداد html وفتحها في المتصفح لمراجعة الناتج. ويستخدم dir=rtl للاتجاه من اليمين إلى اليسار وdir=ltr للاتجاه المعاكس." },
  { id: "P3", title: "تنسيق النصوص", unit: "الخوارزميات والبرمجة", pages: [138,156], topics: ["h1 h6 عناوين فقرة br hr", "lang ar en", "CSS font-size color background-color text-align"], evidence: "ينظم HTML النصوص بالعناوين h1 إلى h6 والفقرات؛ وbr يفصل سطرًا، بينما hr ينشئ فاصلًا أفقيًا. تعرض أمثلة الدرس lang لتحديد لغة المحتوى، وخصائص CSS مثل font-size وcolor وbackground-color وfont-family وtext-align. يميز بين التنسيق العام وتنسيق عنصر بعينه، ويشدد على وضوح الصفحة واتساقها وسهولة قراءتها." },
  { id: "P4", title: "التعليقات والقوائم", unit: "الخوارزميات والبرمجة", pages: [157,167], topics: ["تعليق HTML لا يظهر", "ul قائمة غير مرتبة", "ol مرتبة li list-style-type"], evidence: "صيغة تعليق HTML هي <!-- نص التعليق -->؛ تستخدم للتوثيق ولا تظهر كنص في صفحة المتصفح. تستخدم القائمة غير المرتبة ul، والمرتبة ol، ويكتب كل عنصر بالوسم li. ويعرض الدرس list-style-type لتغيير شكل تنقيط القائمة غير المرتبة بقيم منها disk وcircle وsquare وnone." },
  { id: "P5", title: "الصور", unit: "الخوارزميات والبرمجة", pages: [168,176], topics: ["img src alt صورة", "width height", "background-image no-repeat"], evidence: "يستخدم الدرس img لإدراج صورة، وتحدد src المسار بينما تقدم alt وصفًا بديلًا يدعم الوصول عند تعذر عرض الصورة. يمكن ضبط الأبعاد، وتعيين صورة خلفية عبر background-image في CSS. ويشدد على المسار الصحيح، وحجم الصورة وحقوق استخدامها." },
  { id: "P6", title: "الوسائط المتعددة والارتباطات التشعبية", unit: "الخوارزميات والبرمجة", pages: [177,187], topics: ["a href رابط وجهة", "video audio controls", "source نوع ملف امتداد"], evidence: "يحيط الوسم a بالنص أو العنصر الظاهر كرابط، وتحدد href وجهته. يضمّن video الفيديو وaudio الصوت، ويعرض controls أدوات التشغيل؛ وتتيح source تحديد مصدر الوسيط، ويمكن تقديم بدائل ليختار المتصفح ما يدعمه. يفرق الدرس بين امتداد الملف ونوع الوسيط." },
  { id: "P7", title: "الجداول", unit: "الخوارزميات والبرمجة", pages: [188,198], topics: ["table tr صف", "th عنوان td بيانات", "caption width height CSS border"], evidence: "ينظم الجدول المعلومات في صفوف وأعمدة: table يحتوي الجدول، وtr ينشئ الصف، وth لعنوان الخلية وtd للبيانات. يستخدم caption لعنوان الجدول داخل بنية الجدول، وتضبط قواعد CSS حدود الجدول وبعض أبعاده؛ وتُحسب النسب المئوية بالنسبة إلى العنصر الحاوي بحسب شرح الدرس." },
];

export function retrieveDigitalSkillsPassages(question: string, grade: string, unit = "") {
  const normalized = normalizeArabicSearch(question);
  const explicitlyDigital = /مهارات\s*رقمية|رقمي|حاسوب|برمجة|html|css|excel|بيانات|data|موقع إلكتروني|تحليل البيانات|الخوارزميات والبرمجة|ثنائي|عشري|binary/i.test(`${question} ${unit}`);
  if (grade !== "10" || !explicitlyDigital) return [];
  const terms = queryTerms(question).map(normalizeArabicSearch);
  if (!terms.length) return [];
  return lessons
    .map(lesson => {
      const searchable = normalizeArabicSearch(`${lesson.title} ${lesson.unit} ${lesson.topics.join(" ")} ${lesson.evidence}`);
      const score = terms.reduce((total, term) => total + (searchable.includes(term) ? 1 : 0), 0);
      const unitMatch = unit && normalizeArabicSearch(unit).includes(normalizeArabicSearch(lesson.unit));
      const focusedMatch = (lesson.id === "D1" && /ثنائي|عشري|binary|تحويل/i.test(question)) || (lesson.id === "P7" && /\bth\b|\btd\b|جدول|table/i.test(question));
      return { lesson, score: score + (unitMatch ? 2 : 0) + (focusedMatch ? 10 : 0) };
    })
    .filter(item => item.score >= 1)
    .sort((a,b) => b.score-a.score)
    .slice(0,3)
    .map(({lesson}, index) => ({
      id: `C${101+index}`,
      sourceId: "digital-skills-book-grade-10-term-1",
      title: `المهارات الرقمية – ${lesson.title}`,
      url: "/digital-skills/summaries",
      publisher: "كتاب الطالب للمهارات الرقمية، الصف العاشر، الفصل الأول",
      kind: "كتاب مدرسي محلي مفهرس",
      year: "2025",
      page: lesson.pages[0],
      locationKind: "pdf" as const,
      verificationNote: "ملخص تعليمي مرتبط بالصفحات المطبوعة للمصدر؛ لا يمثل نقلًا حرفيًا.",
      snippet: `المادة الرقمية؛ الوحدة: ${lesson.unit}؛ الدرس: ${lesson.title}؛ الصفحات المطبوعة: ${lesson.pages[0]}–${lesson.pages[1]}.\n${lesson.evidence}`,
    }));
}
