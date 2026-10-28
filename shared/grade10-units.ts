export type Grade10UnitOption = {
  id: string;
  number: number;
  name: string;
  semester: "1" | "2";
};

/** Public unit selectors only; source URLs and page evidence remain server-side. */
export const GRADE10_UNITS: Grade10UnitOption[] = [
  { id: "g10-s1-u1-equations", number: 1, name: "المعادلات", semester: "1" },
  { id: "g10-s1-u2-circle", number: 2, name: "الدائرة", semester: "1" },
  {
    id: "g10-s1-u3-trigonometry",
    number: 3,
    name: "حساب المثلثات",
    semester: "1",
  },
  {
    id: "g10-s1-u4-trig-applications",
    number: 4,
    name: "تطبيقات المثلثات",
    semester: "1",
  },
  { id: "g10-s2-u5-functions", number: 5, name: "الاقترانات", semester: "2" },
  { id: "g10-s2-u6-derivatives", number: 6, name: "المشتقات", semester: "2" },
  { id: "g10-s2-u7-vectors", number: 7, name: "المتجهات", semester: "2" },
  {
    id: "g10-s2-u8-statistics-probability",
    number: 8,
    name: "الإحصاء والاحتمالات",
    semester: "2",
  },
];

export const grade10UnitsForSemester = (semester: "1" | "2") =>
  GRADE10_UNITS.filter(unit => unit.semester === semester);

export const grade10UnitById = (id: string) =>
  GRADE10_UNITS.find(unit => unit.id === id);

export function grade10ScopeIsValid(
  unitName: string,
  semester: string = "all"
) {
  if (!unitName) return true;
  return GRADE10_UNITS.some(
    unit =>
      unit.name === unitName &&
      (!semester || semester === "all" || unit.semester === semester)
  );
}
