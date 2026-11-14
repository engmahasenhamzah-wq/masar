import type { BookPracticeQuestion } from "../../shared/masar";

export type GeneratedPisaPracticeQuestion = BookPracticeQuestion & {
  /** Internal PDF page used only to audit the concepts behind this generated item. */
  sourceGuidePage: number;
};

type GeneratedQuestionFields = Omit<
  BookPracticeQuestion,
  "category" | "difficulty" | "practiceStatus"
>;

function generatedQuestion(
  question: GeneratedQuestionFields,
  sourceGuidePage: number
): GeneratedPisaPracticeQuestion {
  return {
    ...question,
    category: "pisa",
    difficulty: "advanced",
    practiceStatus: "generated-not-official",
    sourceGuidePage,
  };
}

/**
 * Original, high-challenge contextual practice questions. Their mathematical
 * ideas are grounded in the accompanying solutions for Units 1–2, but none is
 * an official PISA item, a verbatim book question, or a reported examination.
 */
export const generatedPisaPracticeBank: GeneratedPisaPracticeQuestion[] = [
  generatedQuestion(
    {
      id: "g10-s1-u1-pisa-generated-q1",
      unit: "المعادلات",
      skill: "نمذجة مساحة المستطيل ومحيطه بنظام معادلتين",
      prompt:
        "تخطط مدرسة لإنشاء دفيئة مستطيلة مساحتها 180 m² ومحيطها 54 m. ما بُعداها؟",
      choices: [
        { id: "a", label: "9 m و20 m" },
        { id: "b", label: "12 m و15 m" },
        { id: "c", label: "10 m و18 m" },
        { id: "d", label: "13 m و14 m" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "من المحيط يكون مجموع البعدين 27 m. إذا كان أحدهما x فالآخر 27−x، ومن المساحة x(27−x)=180، أي (x−12)(x−15)=0؛ إذن البعدان 12 m و15 m.",
    },
    24
  ),
  generatedQuestion(
    {
      id: "g10-s1-u1-pisa-generated-q2",
      unit: "المعادلات",
      skill: "حل نظام معادلتين خطيتين من بيانات موقف حياتي",
      prompt:
        "في فعالية مدرسية بيع 25 تذكرة؛ سعر تذكرة البالغ 15 دينارًا وسعر تذكرة الطالب 8 دنانير، وكان مجموع المقبوضات 284 دينارًا. كم تذكرة من كل نوع بيعت؟",
      choices: [
        { id: "a", label: "12 للبالغين و13 للطلبة" },
        { id: "b", label: "13 للبالغين و12 للطلبة" },
        { id: "c", label: "10 للبالغين و15 للطلبة" },
        { id: "d", label: "16 للبالغين و9 للطلبة" },
      ],
      correctIds: ["a"],
      multiple: false,
      explanation:
        "إذا كان عدد تذاكر البالغين a والطلبة s، فإن a+s=25 و15a+8s=284. بالتعويض s=25−a نحصل على 7a=84، أي a=12 وs=13.",
    },
    24
  ),
  generatedQuestion(
    {
      id: "g10-s1-u1-pisa-generated-q3",
      unit: "المعادلات",
      skill: "تحليل معادلة تربيعية وتفسير جذورها في سياق مالي",
      prompt:
        "يمثل P(n)=−n²+13n−36 فائض مشروع صغير بآلاف الدنانير بعد بيع n دفعات متساوية. عند أي عدد من الدفعات يتعادل المشروع (P=0)؟",
      choices: [
        { id: "a", label: "3 أو12 دفعة" },
        { id: "b", label: "4 أو9 دفعات" },
        { id: "c", label: "6 دفعات فقط" },
        { id: "d", label: "لا يتعادل عند أي عدد حقيقي" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "نحل −n²+13n−36=0؛ أي n²−13n+36=0=(n−4)(n−9)، فتكون نقطتا التعادل عند 4 و9 دفعات.",
    },
    17
  ),
  generatedQuestion(
    {
      id: "g10-s1-u1-pisa-generated-q4",
      unit: "المعادلات",
      skill: "تحليل نظام دالتين تربيعيتين وتفسير نقاط التقاطع",
      prompt:
        "تستخدم بلدية نموذجين لتقدير عدد زوار معرض بعد t أسابيع (بالوحدات نفسها): A(t)=t²+4t+30 وB(t)=−t²+20t+6. في أي أسبوعين يتساوى التقديران؟",
      choices: [
        { id: "a", label: "الأسبوعان 1 و7" },
        { id: "b", label: "الأسبوعان 2 و6" },
        { id: "c", label: "الأسبوعان 3 و5" },
        { id: "d", label: "الأسبوعان 4 و8" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "بمساواة النموذجين: t²+4t+30=−t²+20t+6، ومنه 2t²−16t+24=0، أي (t−2)(t−6)=0؛ يتساوى التقديران في الأسبوعين 2 و6.",
    },
    23
  ),
  generatedQuestion(
    {
      id: "g10-s1-u2-pisa-generated-q1",
      unit: "الدائرة",
      skill: "تطبيق فيثاغورس لإيجاد طول وتر من بعده عن المركز",
      prompt:
        "يمر ممر مستقيم عبر ساحة دائرية نصف قطرها 13 m، ويبعد أقرب موضع للممر عن مركز الساحة 5 m. ما طول الجزء الواقع داخل الساحة؟",
      choices: [
        { id: "a", label: "12 m" },
        { id: "b", label: "24 m" },
        { id: "c", label: "26 m" },
        { id: "d", label: "10 m" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "العمود من المركز إلى الوتر ينصفه. نصف الجزء الداخلي يساوي √(13²−5²)=√144=12 m، لذلك الطول الكامل 24 m.",
    },
    51
  ),
  generatedQuestion(
    {
      id: "g10-s1-u2-pisa-generated-q2",
      unit: "الدائرة",
      skill: "ربط مساحة القطاع بطول قوسه في تصميم ري",
      prompt:
        "يغطي مرشّ دائري قطاعًا مساحته 48π m² داخل حديقة دائرية نصف قطرها 12 m. ما الزوج الذي يصف زاوية القطاع وطول قوس حدّه؟",
      choices: [
        { id: "a", label: "90° و6π m" },
        { id: "b", label: "120° و8π m" },
        { id: "c", label: "120° و12π m" },
        { id: "d", label: "60° و4π m" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "نسبة المساحة إلى مساحة الدائرة الكاملة هي 48π/(π×12²)=1/3، لذا الزاوية 120°. طول القوس يساوي ثلث المحيط: (1/3)×2π×12=8π m.",
    },
    34
  ),
  generatedQuestion(
    {
      id: "g10-s1-u2-pisa-generated-q3",
      unit: "الدائرة",
      skill: "استخدام علاقة المماس والقاطع في قياس ميداني",
      prompt:
        "يقع جهاز رصد خارج خزان دائري. يمر خط قياس من الجهاز P إلى الخزان؛ الجزء الخارجي حتى B طوله 4 m، وطول القاطع كله حتى C هو 16 m. إذا مُدّ من P مماس إلى الخزان عند A، فما طول PA؟",
      choices: [
        { id: "a", label: "8 m" },
        { id: "b", label: "10 m" },
        { id: "c", label: "12 m" },
        { id: "d", label: "16 m" },
      ],
      correctIds: ["a"],
      multiple: false,
      explanation:
        "من علاقة المماس والقاطع: PA²=PB×PC=4×16=64، وبما أن الطول موجب فإن PA=8 m.",
    },
    49
  ),
  generatedQuestion(
    {
      id: "g10-s1-u2-pisa-generated-q4",
      unit: "الدائرة",
      skill: "تفسير معادلة الدائرة وتحديد نقطة على محيطها",
      prompt:
        "تحدد خريطة منطقة خدمة دائرية مركزها (3,−2) ونصف قطرها 5 وحدات. أي موقع يقع تمامًا على حد المنطقة؟",
      choices: [
        { id: "a", label: "(3,2)" },
        { id: "b", label: "(7,−2)" },
        { id: "c", label: "(6,2)" },
        { id: "d", label: "(3,4)" },
      ],
      correctIds: ["c"],
      multiple: false,
      explanation:
        "تُقارن كل نقطة بالمركز. للنقطة (6,2) مربع المسافة (6−3)²+(2+2)²=9+16=25=5²، لذا تقع على المحيط؛ أما النقاط الأخرى فمسافاتها لا تساوي 5.",
    },
    46
  ),
  generatedQuestion(
    {
      id: "g10-s1-u2-pisa-generated-q5",
      unit: "الدائرة",
      skill: "استنتاج زاوية محيطية من زاوية مركزية",
      prompt:
        "في قبة رصد دائرية، زاوية مركزية تقابل قوسًا بين علامتين مقدارها 148°. ما قياس زاوية محيطية ترتكز على القوس نفسه؟",
      choices: [
        { id: "a", label: "74°" },
        { id: "b", label: "148°" },
        { id: "c", label: "106°" },
        { id: "d", label: "32°" },
      ],
      correctIds: ["a"],
      multiple: false,
      explanation:
        "قياس الزاوية المحيطية التي ترتكز على القوس نفسه يساوي نصف الزاوية المركزية؛ 148°÷2=74°.",
    },
    36
  ),
  generatedQuestion(
    {
      id: "g10-s1-u2-pisa-generated-q6",
      unit: "الدائرة",
      skill: "نمذجة مساحة منطقة حلقية بالفرق بين مساحتي دائرتين",
      prompt:
        "تخطط بلدية ممرًا دائريًا حول حديقة دائرية متحدتي المركز. نصف قطر الحافة الخارجية 10 m ونصف قطر الحديقة 6 m. ما مساحة الممر؟",
      choices: [
        { id: "a", label: "40π m²" },
        { id: "b", label: "64π m²" },
        { id: "c", label: "100π m²" },
        { id: "d", label: "160π m²" },
      ],
      correctIds: ["b"],
      multiple: false,
      explanation:
        "مساحة الممر هي مساحة الدائرة الكبرى ناقص مساحة الحديقة: π(10²)−π(6²)=π(100−36)=64π m².",
    },
    33
  ),
];
