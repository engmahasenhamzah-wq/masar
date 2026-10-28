export type Grade10Unit = {
  id: string;
  number: number;
  name: string;
  semester: "1" | "2";
  studentBookPage?: number;
  workbookPage: number;
  editionStatus: "second-2026" | "file-2020-2025";
  editionLabel: string;
  sourceUrl: string;
  verificationNote: string;
};

/** Unit headings are transcribed only from the official PDFs reviewed by the source audit. */
export const GRADE10_UNITS: Grade10Unit[] = [
  {
    id: "g10-s1-u1-equations",
    number: 1,
    name: "المعادلات",
    semester: "1",
    workbookPage: 6,
    editionStatus: "second-2026",
    editionLabel: "ملف كتاب التمارين: الطبعة الثانية 2026",
    sourceUrl:
      "https://nccd.gov.jo/EBV4.0/Root_Storage/AR/2026-2027%20book/Math/G10/1/WB/2026_MT10_WB1.pdf",
    verificationNote:
      "عنوان الوحدة وموضع بدايتها مأخوذان من فهرس كتاب التمارين نفسه. تعذرت قراءة كتاب الطالب للفصل الأول؛ لا تُنسب هذه العناوين إلى نسخة لم تُفتح.",
  },
  {
    id: "g10-s1-u2-circle",
    number: 2,
    name: "الدائرة",
    semester: "1",
    workbookPage: 15,
    editionStatus: "second-2026",
    editionLabel: "ملف كتاب التمارين: الطبعة الثانية 2026",
    sourceUrl:
      "https://nccd.gov.jo/EBV4.0/Root_Storage/AR/2026-2027%20book/Math/G10/1/WB/2026_MT10_WB1.pdf",
    verificationNote:
      "عنوان الوحدة وموضع بدايتها مأخوذان من فهرس كتاب التمارين نفسه؛ لا يثبت ذلك فهرس كتاب الطالب الذي تعذر فتحه.",
  },
  {
    id: "g10-s1-u3-trigonometry",
    number: 3,
    name: "حساب المثلثات",
    semester: "1",
    workbookPage: 25,
    editionStatus: "second-2026",
    editionLabel: "ملف كتاب التمارين: الطبعة الثانية 2026",
    sourceUrl:
      "https://nccd.gov.jo/EBV4.0/Root_Storage/AR/2026-2027%20book/Math/G10/1/WB/2026_MT10_WB1.pdf",
    verificationNote:
      "عنوان الوحدة وموضع بدايتها مأخوذان من فهرس كتاب التمارين نفسه؛ تعارض السطر الببليوغرافي 2022 مع صفحة بيانات الطبعة الثانية 2026 محفوظ في سجل المراجعة.",
  },
  {
    id: "g10-s1-u4-trig-applications",
    number: 4,
    name: "تطبيقات المثلثات",
    semester: "1",
    workbookPage: 35,
    editionStatus: "second-2026",
    editionLabel: "ملف كتاب التمارين: الطبعة الثانية 2026",
    sourceUrl:
      "https://nccd.gov.jo/EBV4.0/Root_Storage/AR/2026-2027%20book/Math/G10/1/WB/2026_MT10_WB1.pdf",
    verificationNote:
      "عنوان الوحدة وموضع بدايتها مأخوذان من فهرس كتاب التمارين نفسه؛ لا يُستنتج منه اكتمال ملفات بقية الفصل.",
  },
  {
    id: "g10-s2-u5-functions",
    number: 5,
    name: "الاقترانات",
    semester: "2",
    studentBookPage: 6,
    workbookPage: 5,
    editionStatus: "file-2020-2025",
    editionLabel: "الملفات المفتوحة: طبعة أولى تجريبية 2020، وإعادات طباعة حتى 2025",
    sourceUrl:
      "https://nccd.gov.jo/EBV4.0/Root_Storage/AR/Math/2025/G10/2/MT10/SE/MT_10_SE2_web.pdf",
    verificationNote:
      "العنوان والصفحة من كتاب الطالب للفصل الثاني؛ ملف التمارين المفتوح يذكر الوحدة نفسها في ص5. سجل الوزارة للعام 2026–2027 يسجل طبعة ثانية 2026، لكن رابط PDF الحالي لا يثبت مطابقة تلك الطبعة.",
  },
  {
    id: "g10-s2-u6-derivatives",
    number: 6,
    name: "المشتقات",
    semester: "2",
    studentBookPage: 52,
    workbookPage: 23,
    editionStatus: "file-2020-2025",
    editionLabel: "الملفات المفتوحة: طبعة أولى تجريبية 2020، وإعادات طباعة حتى 2025",
    sourceUrl:
      "https://nccd.gov.jo/EBV4.0/Root_Storage/AR/Math/2025/G10/2/MT10/SE/MT_10_SE2_web.pdf",
    verificationNote:
      "عنوان الوحدة وصفحتها من فهرس كتاب الطالب نفسه، ويبدأ بندها في كتاب التمارين ص23. لا يُعامل رابط 2025 على أنه ملف طبعة 2026 الثانية.",
  },
  {
    id: "g10-s2-u7-vectors",
    number: 7,
    name: "المتجهات",
    semester: "2",
    studentBookPage: 78,
    workbookPage: 30,
    editionStatus: "file-2020-2025",
    editionLabel: "الملفات المفتوحة: طبعة أولى تجريبية 2020، وإعادات طباعة حتى 2025",
    sourceUrl:
      "https://nccd.gov.jo/EBV4.0/Root_Storage/AR/Math/2025/G10/2/MT10/SE/MT_10_SE2_web.pdf",
    verificationNote:
      "عنوان الوحدة وصفحتها من فهرس كتاب الطالب نفسه، ويبدأ بندها في كتاب التمارين ص30. لا يُعامل رابط 2025 على أنه ملف طبعة 2026 الثانية.",
  },
  {
    id: "g10-s2-u8-statistics-probability",
    number: 8,
    name: "الإحصاء والاحتمالات",
    semester: "2",
    studentBookPage: 104,
    workbookPage: 36,
    editionStatus: "file-2020-2025",
    editionLabel: "الملفات المفتوحة: طبعة أولى تجريبية 2020، وإعادات طباعة حتى 2025",
    sourceUrl:
      "https://nccd.gov.jo/EBV4.0/Root_Storage/AR/Math/2025/G10/2/MT10/SE/MT_10_SE2_web.pdf",
    verificationNote:
      "عنوان الوحدة وصفحتها من فهرس كتاب الطالب نفسه، ويبدأ بندها في كتاب التمارين ص36. لا يُعامل رابط 2025 على أنه ملف طبعة 2026 الثانية.",
  },
];

export const grade10UnitsForSemester = (semester: "1" | "2") =>
  GRADE10_UNITS.filter(unit => unit.semester === semester);

export const grade10UnitById = (id: string) =>
  GRADE10_UNITS.find(unit => unit.id === id);
