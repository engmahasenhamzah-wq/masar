import type {
  BookPracticeQuestion,
  LearningCategory,
  QuestionDifficulty,
  QuestionResponseType,
  SelfTestInput,
  SelfTestOptionsInput,
  SelfTestOptionsReply,
  SelfTestReply,
} from "../../shared/masar";
import { verifiedOpenQuestions } from "./verified-open-question-bank";
import { localTeacherQuestions } from "./local-teacher-question-bank";
import { generatedPisaPracticeBank } from "./pisa-practice-bank";

const SOURCE_DOCUMENT_ID = "g10-student-book-sem1-edition2-2026-1447";
const SOURCE_FILE = "كتابالطالبلمادةالرياضياتالصفالعاشرالفصلالأول.pdf";
const SOURCE_EDITION = "الطبعة الثانية 2026/1447";
const SOLUTIONS_DOCUMENT_ID = "g10-term1-solutions-units1-2-2026-2027";
const SOLUTIONS_SOURCE_FILE = "Math_Grade10_Term1_Solutions_Units1-2_Watermarked.pdf";
const SOLUTIONS_ACADEMIC_YEAR = "2026-2027" as const;
const SOLUTION_GUIDE_PAGES: Record<string, number> = {
  "g10-s1-u1-jordan-q1": 22,
  "g10-s1-u1-jordan-q2": 22,
  "g10-s1-u1-jordan-q3": 22,
  "g10-s1-u2-jordan-q1": 51,
  "g10-s1-u2-jordan-q2": 51,
  "g10-s1-u2-jordan-q3": 51,
  "g10-s1-u2-jordan-q4": 51,
  "g10-s1-u2-jordan-q5": 52,
  "g10-s1-u2-jordan-q6": 52,
  "g10-s1-u2-international-q15": 54,
};
const QUESTION_DIFFICULTY: Record<string, QuestionDifficulty> = {
  "g10-s1-u1-jordan-q1": "medium",
  "g10-s1-u1-jordan-q2": "advanced",
  "g10-s1-u1-jordan-q3": "advanced",
  "g10-s1-u2-jordan-q1": "medium",
  "g10-s1-u2-jordan-q2": "medium",
  "g10-s1-u2-jordan-q3": "advanced",
  "g10-s1-u2-jordan-q4": "medium",
  "g10-s1-u2-jordan-q5": "medium",
  "g10-s1-u2-jordan-q6": "medium",
  "g10-s1-u2-international-q15": "medium",
  "g10-s1-u3-jordan-q1": "medium",
  "g10-s1-u3-jordan-q2": "medium",
  "g10-s1-u3-jordan-q3": "medium",
  "g10-s1-u3-jordan-q4": "advanced",
  "g10-s1-u4-jordan-q1": "medium",
  "g10-s1-u4-jordan-q2": "advanced",
  "g10-s1-u4-jordan-q4": "medium",
  "g10-s1-u4-jordan-q5": "medium",
  "g10-s1-u4-international-q24": "advanced",
  "g10-s1-u4-international-q25": "advanced",
};

type SourceSection = "اختبار نهاية الوحدة" | "تدريب على الاختبارات الدولية" | "تدريب محلي غير رسمي";
type SolutionGuideEvidence = {
  documentId: string;
  fileName: string;
  pdfPage: number;
  academicYear: typeof SOLUTIONS_ACADEMIC_YEAR;
};
type InternalBookQuestion = BookPracticeQuestion & {
  grade: "10";
  /** Additional learning paths; each question keeps a single source record. */
  additionalCategories?: LearningCategory[];
  /** The book identifies an edition, but does not identify a school year. */
  academicYear: string | null;
  editionYear: "2026" | null;
  editionNumber: "second" | null;
  semester: "1";
  source?: {
    documentId: string;
    fileName: string;
    edition: string;
    printedPage: number;
    section: SourceSection;
    questionNumber: number | string;
  };
  solutionGuide?: SolutionGuideEvidence;
};

const sourceDefaults = {
  grade: "10",
  academicYear: null,
  editionYear: "2026",
  editionNumber: "second",
  semester: "1",
} as const;

function bookQuestion(
  question: Omit<BookPracticeQuestion, "difficulty">,
  printedPage: number,
  section: SourceSection,
  questionNumber: number
): InternalBookQuestion {
  const difficulty = QUESTION_DIFFICULTY[question.id];
  if (!difficulty) throw new Error(`Missing training level for ${question.id}`);
  const solutionPage = SOLUTION_GUIDE_PAGES[question.id];
  return {
    ...sourceDefaults,
    ...question,
    difficulty,
    source: {
      documentId: SOURCE_DOCUMENT_ID,
      fileName: SOURCE_FILE,
      edition: SOURCE_EDITION,
      printedPage,
      section,
      questionNumber,
    },
    ...(solutionPage
      ? {
          solutionGuide: {
            documentId: SOLUTIONS_DOCUMENT_ID,
            fileName: SOLUTIONS_SOURCE_FILE,
            pdfPage: solutionPage,
            academicYear: SOLUTIONS_ACADEMIC_YEAR,
          },
        }
      : {}),
  };
}

/**
 * Verbatim printed multiple-choice items reviewed against the user-provided
 * student book. Page, edition, file, and section evidence remains server-only.
 */
const bookQuestionBank: InternalBookQuestion[] = [
  bookQuestion(
    {
      id: "g10-s1-u1-jordan-q1",
      category: "jordan",
      unit: "المعادلات",
      skill: "حل أنظمة المعادلات",
      prompt:
        "أي الأزواج المرتبة الآتية تمثل حلًا لنظام المعادلات:\nx² + y² = 4\n3x + y = 6",
      choices: [
        { id: "a", label: "(1, 3)" },
        { id: "b", label: "(0, 2)" },
        { id: "c", label: "(2, 0)" },
        { id: "d", label: "(−2, −2)" },
      ],
      correctIds: ["c"],
      multiple: false,
      explanation:
        "بالتعويض عن x=2 وy=0: 2²+0²=4، و3×2+0=6؛ لذا يحقق الزوج المعادلتين.",
    },
    31,
    "اختبار نهاية الوحدة",
    1
  ),
  bookQuestion(
    {
      id: "g10-s1-u1-jordan-q2",
      category: "jordan",
      unit: "المعادلات",
      skill: "حل أنظمة المعادلات",
      prompt:
        "أي الأزواج المرتبة الآتية تمثل حلًا لنظام المعادلات:\ny = x² − 5x + 6\ny = −x² + 2x + 3",
      choices: [
        { id: "a", label: "(0, 3)" },
        { id: "b", label: "(1, 2)" },
        { id: "c", label: "(2, 0)" },
        { id: "d", label: "(3, 0)" },
      ],
      correctIds: ["d"],
      multiple: false,
      explanation:
        "نساوي بين المعادلتين: x² − 5x + 6 = −x² + 2x + 3، فتصبح 2x² − 7x + 3 = 0، أي (2x − 1)(x − 3) = 0، ومنها x = 3 أو x = 1/2.\nعند x = 3 يكون y = 9 − 15 + 6 = 0، وعند x = 1/2 يكون y = 15/4. إذن للنظام حلّان: (3, 0) و(1/2, 15/4)، والموجود بين الخيارات هو (3, 0).",
    },
    31,
    "اختبار نهاية الوحدة",
    2
  ),
  bookQuestion(
    {
      id: "g10-s1-u1-jordan-q3",
      category: "jordan",
      unit: "المعادلات",
      skill: "جذور كثيرات الحدود",
      prompt: "جذور المعادلة x³ + 2x² − x − 2 = 0 هي:",
      choices: [
        { id: "a", label: "−1، 1، 3" },
        { id: "b", label: "−1، 1، 2" },
        { id: "c", label: "−2، −1، 1" },
        { id: "d", label: "−3، −2، 3" },
      ],
      correctIds: ["c"],
      multiple: false,
      explanation:
        "نحلل كثيرة الحدود إلى (x+2)(x−1)(x+1)=0؛ فتكون الجذور −2 و−1 و1.",
    },
    31,
    "اختبار نهاية الوحدة",
    3
  ),
  bookQuestion(
    {
      id: "g10-s1-u2-jordan-q1",
      category: "jordan",
      unit: "الدائرة",
      skill: "العلاقة بين الوتر وبعده عن المركز",
      prompt:
        "إذا كان AS = 4 cm وOT = 3 cm في الشكل، فإن طول BC بالسنتيمترات هو:",
      figureUrl: "/assessment-figures/u2-chords.png",
      figureAlt:
        "دائرة مركزها O، والقطعتان العموديتان OS وOT إلى الوترين عليهما علامة تساوٍ، والنقطة B مشتركة بين الوترين.",
      choices: [
        { id: "a", label: "6" },
        { id: "b", label: "7" },
        { id: "c", label: "8" },
        { id: "d", label: "10" },
      ],
      correctIds: ["c"],
      multiple: false,
      explanation:
        "بما أن المسافتين من المركز إلى الوترين متساويتان، فالوتران متساويان. وAS نصف الوتر AB، لذا AB=2×4=8، ومن ثم BC=8.",
    },
    62,
    "اختبار نهاية الوحدة",
    1
  ),
  bookQuestion(
    {
      id: "g10-s1-u2-jordan-q2",
      category: "jordan",
      unit: "الدائرة",
      skill: "طول الوتر في الدائرة",
      prompt: "اعتمادًا على الشكل الآتي، فإن طول LM هو:",
      figureUrl: "/assessment-figures/u2-chord-length.png",
      figureAlt:
        "دائرة مركزها C، وعمود من المركز C على الوتر LM يلتقيه عند N؛ يوضح الشكل الجزأين 2 و3 على نصف القطر.",
      choices: [
        { id: "a", label: "5" },
        { id: "b", label: "8" },
        { id: "c", label: "10" },
        { id: "d", label: "13" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "نصف القطر 2+3=5، وبعد المركز عن الوتر 3؛ نصف الوتر √(5²−3²)=4، لذلك LM=2×4=8.",
    },
    62,
    "اختبار نهاية الوحدة",
    2
  ),
  bookQuestion(
    {
      id: "g10-s1-u2-jordan-q3",
      category: "jordan",
      unit: "الدائرة",
      skill: "نظرية المماس والقاطع",
      prompt: "اعتمادًا على الشكل الآتي، فإن نصف قطر الدائرة هو:",
      figureUrl: "/assessment-figures/u2-tangent-secant.png",
      figureAlt:
        "مماس TA طوله 16، وقاطع من A يمر بمركز الدائرة؛ الجزء الخارجي للقاطع طوله 8 ونصف القطر معلّم بالرمز x.",
      choices: [
        { id: "a", label: "5.75" },
        { id: "b", label: "12" },
        { id: "c", label: "4" },
        { id: "d", label: "8" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "من نظرية المماس والقاطع: 16²=8(8+2x). ينتج 256=64+16x، ومنه x=12.",
    },
    62,
    "اختبار نهاية الوحدة",
    3
  ),
  bookQuestion(
    {
      id: "g10-s1-u2-jordan-q4",
      category: "jordan",
      unit: "الدائرة",
      skill: "طول القوس",
      prompt: "طول القوس الأصغر AB بدلالة π في الشكل الآتي هو:",
      figureUrl: "/assessment-figures/u2-arc-length.png",
      figureAlt: "قطاع دائري نصف قطره 3 وزاويته المركزية 45 درجة، ويحده القوس AB.",
      choices: [
        { id: "a", label: "9π/8" },
        { id: "b", label: "3π/2" },
        { id: "c", label: "9π/2" },
        { id: "d", label: "3π/4" },
      ],
      correctIds: ["d"],
      multiple: false,
      explanation:
        "طول القوس = (45/360)×2π×3 = 3π/4.",
    },
    62,
    "اختبار نهاية الوحدة",
    4
  ),
  bookQuestion(
    {
      id: "g10-s1-u2-jordan-q5",
      category: "jordan",
      unit: "الدائرة",
      skill: "الزوايا في الدائرة",
      prompt: "قيمة x في الشكل الآتي هي:",
      figureUrl: "/assessment-figures/u2-inscribed-angles.png",
      figureAlt:
        "شكل دائري تظهر فيه الزاوية 95 درجة والزاوية الخارجية 61 درجة والمجهول x.",
      choices: [
        { id: "a", label: "61°" },
        { id: "b", label: "24°" },
        { id: "c", label: "34°" },
        { id: "d", label: "95°" },
      ],
      correctIds: ["c"],
      multiple: false,
      explanation:
        "من علاقة الزاوية الخارجية للمثلث في الشكل: x+61°=95°، ولذلك x=34°.",
    },
    62,
    "اختبار نهاية الوحدة",
    5
  ),
  bookQuestion(
    {
      id: "g10-s1-u2-jordan-q6",
      category: "jordan",
      unit: "الدائرة",
      skill: "معادلة الدائرة والتحقق من نقطة",
      prompt:
        "النقطة التي لا تقع على الدائرة التي معادلتها (x+2)² + (y−4)² = 25 هي:",
      choices: [
        { id: "a", label: "(−2, −1)" },
        { id: "b", label: "(1, 8)" },
        { id: "c", label: "(3, 4)" },
        { id: "d", label: "(0, 5)" },
      ],
      correctIds: ["d"],
      multiple: false,
      explanation:
        "مركز الدائرة (−2,4) ونصف قطرها 5. تبعد النقطة (0,5) عن المركز √5 لا 5، فلا تقع على الدائرة.",
    },
    62,
    "اختبار نهاية الوحدة",
    6
  ),
  bookQuestion(
    {
      id: "g10-s1-u2-international-q15",
      category: "international",
      unit: "الدائرة",
      skill: "نسبة مساحات القطاعات الدائرية",
      prompt:
        "إذا كانت مساحة المنطقة المظللة في الدائرة الكبرى 9 وحدات مربعة، فما مساحة المنطقة المظللة في الدائرة الصغرى بالوحدات المربعة؟",
      figureUrl: "/assessment-figures/u2-international-sectors.png",
      figureAlt:
        "قطاعان دائريان لهما الزاوية المركزية نفسها؛ نصف قطر القطاع الأكبر 3 والأصغر 2.",
      choices: [
        { id: "a", label: "3" },
        { id: "b", label: "4" },
        { id: "c", label: "5" },
        { id: "d", label: "7" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "نسبة المساحتين تساوي مربع نسبة نصفي القطرين: (2/3)². مساحة القطاع الأصغر = 9×4/9 = 4 وحدات مربعة.",
    },
    63,
    "تدريب على الاختبارات الدولية",
    15
  ),
  bookQuestion(
    {
      id: "g10-s1-u3-jordan-q1",
      category: "jordan",
      unit: "حساب المثلثات",
      skill: "تحديد أرباع الزاوية من النسبة المثلثية",
      prompt:
        "إذا كان cos θ = −0.5، فإن ضلع انتهاء الزاوية θ في الوضع القياسي يقع في:",
      choices: [
        { id: "a", label: "الربع الأول" },
        { id: "b", label: "الربعين: الثاني والثالث" },
        { id: "c", label: "الربع الثالث" },
        { id: "d", label: "الربعين: الثاني والرابع" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "جيب التمام سالب في الربعين الثاني والثالث؛ لذلك الخيار الذي يجمعهما هو الصحيح.",
    },
    96,
    "اختبار نهاية الوحدة",
    1
  ),
  bookQuestion(
    {
      id: "g10-s1-u3-jordan-q2",
      category: "jordan",
      unit: "حساب المثلثات",
      skill: "النسب المثلثية على دائرة الوحدة",
      prompt:
        "إذا قطع ضلع انتهاء الزاوية θ في الوضع القياسي دائرة الوحدة عند النقطة P(−40/41, 9/41)، فإن قيمة sin θ هي:",
      choices: [
        { id: "a", label: "−40/41" },
        { id: "b", label: "9/40" },
        { id: "c", label: "−9/41" },
        { id: "d", label: "9/41" },
      ],
      correctIds: ["d"],
      multiple: false,
      explanation:
        "على دائرة الوحدة، قيمة sin θ هي الإحداثي y للنقطة؛ لذلك sin θ = 9/41.",
    },
    96,
    "اختبار نهاية الوحدة",
    2
  ),
  bookQuestion(
    {
      id: "g10-s1-u3-jordan-q3",
      category: "jordan",
      unit: "حساب المثلثات",
      skill: "الزاوية المرجعية",
      prompt: "قياس الزاوية المرجعية للزاوية 230° هو:",
      choices: [
        { id: "a", label: "130°" },
        { id: "b", label: "40°" },
        { id: "c", label: "50°" },
        { id: "d", label: "140°" },
      ],
      correctIds: ["c"],
      multiple: false,
      explanation: "الزاوية 230° في الربع الثالث؛ زاويتها المرجعية 230°−180°=50°.",
    },
    96,
    "اختبار نهاية الوحدة",
    3
  ),
  bookQuestion(
    {
      id: "g10-s1-u3-jordan-q4",
      category: "jordan",
      unit: "حساب المثلثات",
      skill: "إيجاد النسب المثلثية في ربع محدد",
      prompt:
        "إذا كانت sin x = 8/17 و90° < x < 180°، فإن قيمة tan x هي:",
      choices: [
        { id: "a", label: "−8/15" },
        { id: "b", label: "8/15" },
        { id: "c", label: "15/17" },
        { id: "d", label: "−15/8" },
      ],
      correctIds: ["a"],
      multiple: false,
      explanation:
        "في الربع الثاني cos x سالب. من مثلث 8–15–17 يكون cos x=−15/17، لذا tan x=(8/17)/(−15/17)=−8/15.",
    },
    96,
    "اختبار نهاية الوحدة",
    4
  ),
  bookQuestion(
    {
      id: "g10-s1-u4-jordan-q1",
      category: "jordan",
      unit: "تطبيقات المثلثات",
      skill: "تحديد معطيات كافية لحل المثلث",
      prompt: "يمكن حل المثلث إذا علمت جميع زواياه باستعمال:",
      choices: [
        { id: "a", label: "قانون الجيوب فقط" },
        { id: "b", label: "قانون جيوب التمام فقط" },
        { id: "c", label: "قانوني الجيوب وجيوب التمام معًا" },
        { id: "d", label: "لا يمكن حل المثلث في هذه الحالة" },
      ],
      correctIds: ["d"],
      multiple: false,
      explanation:
        "معرفة الزوايا وحدها تحدد شكل المثلث لا أطوال أضلاعه؛ لذلك لا يمكن تحديد مثلث واحد من هذه المعطيات.",
    },
    130,
    "اختبار نهاية الوحدة",
    1
  ),
  bookQuestion(
    {
      id: "g10-s1-u4-jordan-q2",
      category: "jordan",
      unit: "تطبيقات المثلثات",
      skill: "حل مثلث معلوم الأضلاع",
      prompt: "يمكن حل المثلث إذا علمت جميع أضلاعه باستعمال:",
      choices: [
        { id: "a", label: "قانون الجيوب فقط" },
        { id: "b", label: "قانون جيوب التمام فقط" },
        { id: "c", label: "قانوني الجيوب وجيوب التمام معًا" },
        { id: "d", label: "لا يمكن حل المثلث في هذه الحالة" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "عند معرفة الأضلاع الثلاثة نستخدم قانون جيوب التمام لإيجاد الزوايا؛ لذا لا يلزم قانون الجيوب في هذه الحالة.",
    },
    130,
    "اختبار نهاية الوحدة",
    2
  ),
  bookQuestion(
    {
      id: "g10-s1-u4-jordan-q4",
      category: "jordan",
      unit: "تطبيقات المثلثات",
      skill: "مساحة المثلث بالجيب",
      prompt: "إحدى الصيغ الآتية تستعمل لإيجاد مساحة المثلث ABC:",
      choices: [
        { id: "a", label: "½ bc sin C" },
        { id: "b", label: "½ ab sin C" },
        { id: "c", label: "½ ab sin A" },
        { id: "d", label: "½ ab sin B" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "مساحة المثلث تساوي نصف حاصل ضرب ضلعين في جيب الزاوية المحصورة بينهما؛ هنا الصيغة المطابقة هي ½ab sin C.",
    },
    130,
    "اختبار نهاية الوحدة",
    4
  ),
  bookQuestion(
    {
      id: "g10-s1-u4-jordan-q5",
      category: "jordan",
      unit: "تطبيقات المثلثات",
      skill: "الاتجاهات والاتجاه المعاكس",
      prompt:
        "إذا كان اتجاه النقطة R من النقطة Z هو 070°، فإن اتجاه النقطة Z من النقطة R هو:",
      choices: [
        { id: "a", label: "070°" },
        { id: "b", label: "110°" },
        { id: "c", label: "250°" },
        { id: "d", label: "290°" },
      ],
      correctIds: ["c"],
      multiple: false,
      explanation:
        "الاتجاه المعاكس يختلف بمقدار 180°؛ 070°+180°=250°.",
    },
    130,
    "اختبار نهاية الوحدة",
    5
  ),
  bookQuestion(
    {
      id: "g10-s1-u4-international-q24",
      category: "international",
      unit: "تطبيقات المثلثات",
      skill: "المقارنة بين مسافات في موقف حياتي",
      stimulus:
        "ركب شخص طائرة عمودية ترتفع 700 m عن سطح البحر، فشاهد السفينتين A وB عند مرور الطائرة فوق نقطة بينهما. إذا كانت زاوية انخفاض السفينة A هي 45°، وزاوية انخفاض السفينة B هي 40°، أجيب عن الأسئلة 24–26.",
      prompt: "اعتمادًا على زوايا الانخفاض، أختار العبارة الصحيحة:",
      choices: [
        {
          id: "a",
          label: "موقع السفينة A أبعد بالنسبة إلى الطائرة من السفينة B",
        },
        {
          id: "b",
          label: "موقع السفينة B أبعد بالنسبة إلى الطائرة من السفينة A",
        },
        { id: "c", label: "بعد السفينتين عن الطائرة متساوٍ" },
        {
          id: "d",
          label: "لا يمكن معرفة أي السفينتين أبعد من زوايا الانخفاض",
        },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "المسافة المائلة إلى كل سفينة تساوي 700/sin(زاوية الانخفاض). وبما أن sin 40° أصغر من sin 45°، تكون المسافة إلى B أكبر.",
    },
    132,
    "تدريب على الاختبارات الدولية",
    24
  ),
  bookQuestion(
    {
      id: "g10-s1-u4-international-q25",
      category: "international",
      unit: "تطبيقات المثلثات",
      skill: "تطبيق الظل على المسافة الأفقية",
      stimulus:
        "ركب شخص طائرة عمودية ترتفع 700 m عن سطح البحر، فشاهد السفينتين A وB عند مرور الطائرة فوق نقطة بينهما. إذا كانت زاوية انخفاض السفينة A هي 45°، وزاوية انخفاض السفينة B هي 40°، أجيب عن الأسئلة 24–26.",
      prompt: "المسافة بين السفينتين A وB مقربة إلى أقرب متر هي:",
      choices: [
        { id: "a", label: "134" },
        { id: "b", label: "700" },
        { id: "c", label: "834" },
        { id: "d", label: "1534" },
      ],
      correctIds: ["d"],
      multiple: false,
      explanation:
        "المسافتان الأفقيتان من النقطة الواقعة أسفل الطائرة هما 700/tan45°=700 m و700/tan40°≈834.23 m. ولأن النقطة بين السفينتين نجمعهما؛ فيكون المجموع 1534.23 m، أي 1534 m لأقرب متر.",
    },
    132,
    "تدريب على الاختبارات الدولية",
    25
  ),
];

const ingestedOpenQuestionBank: InternalBookQuestion[] = verifiedOpenQuestions.map(
  question => ({
    ...sourceDefaults,
    academicYear: null,
    id: question.id,
    category: question.category,
    difficulty: question.difficulty,
    responseType: question.responseType as QuestionResponseType,
    prompt: question.prompt,
    ...(question.stimulus ? { stimulus: question.stimulus } : {}),
    choices: [],
    correctIds: [],
    multiple: false,
    explanation: question.explanation,
    modelAnswer: question.modelAnswer ?? undefined,
    numericAnswers: [...question.numericAnswers],
    acceptedAnswers: [...question.acceptedAnswers],
    skill: question.skill,
    unit: question.unit,
    source: {
      documentId: SOURCE_DOCUMENT_ID,
      fileName: SOURCE_FILE,
      edition: SOURCE_EDITION,
      printedPage: question.printedPage,
      section: question.sourceSection as SourceSection,
      questionNumber: Number(question.id.match(/q(\d+)$/)?.[1] ?? 0),
    },
  })
);
const completeQuestionBank: InternalBookQuestion[] = [
  ...bookQuestionBank,
  ...ingestedOpenQuestionBank,
  ...generatedPisaPracticeBank.map(({ sourceGuidePage: _sourceGuidePage, ...question }) => ({
    ...sourceDefaults,
    ...question,
    grade: "10" as const,
    academicYear: SOLUTIONS_ACADEMIC_YEAR,
    editionYear: null,
    editionNumber: null,
    semester: "1" as const,
    additionalCategories: [],
    source: { documentId: SOLUTIONS_DOCUMENT_ID, fileName: SOLUTIONS_SOURCE_FILE, edition: SOLUTIONS_ACADEMIC_YEAR, printedPage: _sourceGuidePage, section: "تدريب محلي غير رسمي" as const, questionNumber: question.id },
  })),
  ...localTeacherQuestions.map(question => ({
    ...sourceDefaults,
    ...question,
    grade: "10" as const,
    editionYear: null,
    editionNumber: null,
    semester: "1" as const,
    source: {
      ...question.source,
      section: question.source.section as SourceSection,
    },
  })),
];
if (
  new Set(completeQuestionBank.map(question => question.id)).size !==
  completeQuestionBank.length
) {
  throw new Error("Question bank contains duplicate question IDs");
}

function toStudentQuestion(
  question: InternalBookQuestion,
  category: LearningCategory = question.category
): BookPracticeQuestion {
  return {
    id: question.id,
    category,
    difficulty: question.difficulty,
    ...(question.responseType ? { responseType: question.responseType } : {}),
    ...(question.practiceStatus
      ? { practiceStatus: question.practiceStatus }
      : {}),
    prompt: question.prompt,
    ...(question.stimulus ? { stimulus: question.stimulus } : {}),
    choices: question.choices.map(choice => ({ ...choice })),
    correctIds: [...question.correctIds],
    multiple: question.multiple,
    explanation: question.explanation,
    ...(question.modelAnswer ? { modelAnswer: question.modelAnswer } : {}),
    ...(question.numericAnswers?.length
      ? { numericAnswers: [...question.numericAnswers] }
      : {}),
    ...(question.acceptedAnswers?.length
      ? { acceptedAnswers: [...question.acceptedAnswers] }
      : {}),
    skill: question.skill,
    unit: question.unit,
    ...(question.figureUrl ? { figureUrl: question.figureUrl } : {}),
    ...(question.figureAlt ? { figureAlt: question.figureAlt } : {}),
  };
}

const VERIFIED_GRADE10_UNITS = new Set([
  "المعادلات",
  "الدائرة",
  "حساب المثلثات",
  "تطبيقات المثلثات",
]);
function scopeMatches(input: SelfTestOptionsInput): boolean {
  return (
    input.grade === "10" &&
    VERIFIED_GRADE10_UNITS.has(input.unit) &&
    input.semester === "1" &&
    (!input.editionYear || input.editionYear === "2026") &&
    (input.editionNumber === "all" || input.editionNumber === "second")
  );
}

function questionsInScope(input: SelfTestOptionsInput): InternalBookQuestion[] {
  if (!scopeMatches(input)) return [];
  return completeQuestionBank.filter(
    question =>
      (input.category === "pisa"
        ? question.category === "pisa" || question.category === "international" || question.category === "jordan"
        : question.category === input.category || question.additionalCategories?.includes(input.category)) &&
      (!question.responseType || question.responseType === "single_choice") &&
      question.choices.length === 4 && question.correctIds.length === 1 &&
      question.unit === input.unit &&
      (!input.academicYear ||
        question.academicYear === input.academicYear ||
        question.solutionGuide?.academicYear === input.academicYear)
  );
}

function emptyDifficultyCounts(): Record<QuestionDifficulty, number> {
  return { medium: 0, advanced: 0 };
}

/** Student-safe options: no file, page, publisher, or source reference is returned. */
export function getBookQuestionOptions(
  input: SelfTestOptionsInput
): SelfTestOptionsReply {
  const candidates = questionsInScope(input);
  const overallCounts = emptyDifficultyCounts();
  const skillCounts = new Map<
    string,
    { availableCount: number; difficultyCounts: Record<QuestionDifficulty, number> }
  >();

  for (const question of candidates) {
    overallCounts[question.difficulty] += 1;
    const counts = skillCounts.get(question.skill) ?? {
      availableCount: 0,
      difficultyCounts: emptyDifficultyCounts(),
    };
    counts.availableCount += 1;
    counts.difficultyCounts[question.difficulty] += 1;
    skillCounts.set(question.skill, counts);
  }

  return {
    category: input.category,
    availableCount: candidates.length,
    difficultyCounts: overallCounts,
    skills: Array.from(skillCounts, ([name, counts]) => ({ name, ...counts })),
    notice: candidates.length
      ? input.category === "pisa"
        ? "تم تجهيز أسئلة التدريب السياقي المطابقة للوحدة والمهارات التي اخترتها."
        : "تم تجهيز الأسئلة المطابقة للوحدة والمهارات التي اخترتها."
      : emptyNotice(input, scopeMatches(input)),
  };
}

function emptyNotice(input: SelfTestOptionsInput, hasMatchingScope: boolean): string {
  const academicYearLabel = input.academicYear
    ? ` والعام الدراسي ${input.academicYear}`
    : "";
  if (!hasMatchingScope && input.grade === "10" && input.semester !== "1") {
    return "المحتوى الموثق المتاح للصف العاشر في هذه النسخة يخص الفصل الأول فقط؛ اختاري الفصل الأول.";
  }
  if (input.category === "pisa") {
    return "لا توجد أسئلة تدريب سياقي متاحة في الوحدة المختارة حاليًا.";
  }
  if (!hasMatchingScope) {
    return `لا توجد أسئلة مطبوعة تطابق الصف${academicYearLabel} والفصل وسنة الطبعة ورقمها والوحدة المحددة. لم نستخدم مادة من نطاق آخر.`;
  }
  if (input.category === "international") {
    return `لا توجد أسئلة متاحة لهذا المسار في الوحدة المختارة${academicYearLabel}.`;
  }
  return `لا توجد أسئلة متاحة تطابق النطاق المحدد${academicYearLabel}.`;
}

/** سؤال واحد، سؤالان، 3 أسئلة، 11 سؤالًا — بالأرقام الإنجليزية. */
export function arabicQuestionCount(value: number): string {
  const n = Math.abs(Math.trunc(value));
  if (n === 0) return "لا توجد أسئلة";
  if (n === 1) return "سؤال واحد";
  if (n === 2) return "سؤالان";
  const mod100 = n % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${n} أسئلة`;
  if (mod100 === 0 || mod100 === 1 || mod100 === 2) return `${n} سؤال`;
  return `${n} سؤالًا`;
}

function shuffleCopy<T>(items: readonly T[], random: () => number): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

/** Selects exact, scope-matched printed MCQs; samples without replacement and shuffles questions/choices. */
export function selectBookQuestions(
  input: SelfTestInput,
  random: () => number = Math.random
): SelfTestReply {
  if (
    !Number.isInteger(input.questionCount) ||
    input.questionCount < 1 ||
    input.questionCount > 20
  ) {
    const error = new Error("عدد الأسئلة يجب أن يكون بين 1 و20.") as Error & {
      statusCode: number;
    };
    error.statusCode = 400;
    throw error;
  }

  const hasMatchingScope = scopeMatches(input);
  const scopedQuestions = questionsInScope(input);
  const selectedSkills = input.skills?.length ? new Set(input.skills) : null;
  const selectedDifficultyLevels = new Set(
    input.difficultyLevels?.length
      ? input.difficultyLevels
      : ["medium", "advanced"]
  );
  const candidates = scopedQuestions.filter(
    question =>
      (!selectedSkills || selectedSkills.has(question.skill)) &&
      selectedDifficultyLevels.has(question.difficulty)
  );
  const questions = shuffleCopy(candidates, random)
    .slice(0, input.questionCount)
    .map(question => {
      const studentQuestion = toStudentQuestion(question, input.category);
      return {
        ...studentQuestion,
        choices: studentQuestion.choices.length
          ? shuffleCopy(studentQuestion.choices, random)
          : [],
      };
    });

  let notice: string;
  if (scopedQuestions.length === 0) {
    notice = emptyNotice(input, hasMatchingScope);
  } else if (candidates.length === 0) {
    notice = "لا توجد أسئلة تطابق المهارات ومستوى الصعوبة المحددين في هذه الوحدة.";
  } else if (questions.length < input.questionCount) {
    notice =
      `تم تجهيز ${arabicQuestionCount(questions.length)} فقط، لأن هذا هو المتاح في النطاق المحدد (المطلوب ${input.questionCount}). لم نكمل العدد من وحدة أو مسار آخر.`;
  } else {
    notice = `تم تجهيز ${arabicQuestionCount(questions.length)} من النطاق المحدد.`;
  }

  return {
    questions,
    category: input.category as LearningCategory,
    requestedCount: input.questionCount,
    availableCount: candidates.length,
    notice,
  };
}

/** Server-only evidence for the Feedback > Source review surface. */
export function getBookQuestionEvidence() {
  return completeQuestionBank.map(question => ({
    id: question.id,
    unit: question.unit,
    category: question.category,
    eligibleCategories: [
      question.category,
      ...(question.additionalCategories ?? []),
    ],
    provenance: question.practiceStatus ?? "printed-source",
    printedPage: question.source?.printedPage ?? null,
    sourceSection: question.source?.section ?? null,
    sourceQuestionNumber: question.source?.questionNumber ?? null,
    sourceDocumentId:
      question.source?.documentId ?? question.solutionGuide?.documentId ?? null,
    sourceFile:
      question.source?.fileName ?? question.solutionGuide?.fileName ?? null,
    edition: question.source?.edition ?? question.solutionGuide?.academicYear ?? null,
    supportingSolutionGuide: question.solutionGuide
      ? { ...question.solutionGuide }
      : null,
  }));
}
