const CATEGORY_BY_YEAR = [
  { year: 2018, category: "prebenjamin" },
  { year: 2017, category: "benjamin_1" },
  { year: 2016, category: "benjamin_2" },
  { year: 2015, category: "alevin_1" },
  { year: 2014, category: "alevin_2" },
  { year: 2013, category: "infantil_1" },
  { year: 2012, category: "infantil_2" },
  { year: 2011, category: "junior_1" },
  { year: 2010, category: "junior_2" },
  { year: 2009, category: "junior_3" },
  { year: 2008, category: "abs" },
];

const REFERENCIA_TEMPORADA = 2026;

export const CATEGORY_LABELS = {
  prebenjamin: "Pre-benjamín",
  benjamin_1: "Benjamín 1",
  benjamin_2: "Benjamín 2",
  alevin_1: "Alevín 1",
  alevin_2: "Alevín 2",
  infantil_1: "Infantil 1",
  infantil_2: "Infantil 2",
  junior_1: "Junior 1",
  junior_2: "Junior 2",
  junior_3: "Junior 3",
  abs: "Absoluto",
};

export const CATEGORY_ORDER = CATEGORY_BY_YEAR.map((item) => item.category);

export function getCategoryForSwimmer(swimmer, now = new Date()) {
  const birthDate = swimmer?.birth_date;
  if (!birthDate) return null;

  const date = typeof birthDate === "string" ? new Date(birthDate) : birthDate;
  if (Number.isNaN(date.getTime())) return null;

  const seasonStart = new Date(now.getFullYear(), 8, 1);
  const seasonYear = now >= seasonStart ? now.getFullYear() : now.getFullYear() - 1;
  const categoryYear = date.getFullYear() - (seasonYear - REFERENCIA_TEMPORADA);

  const match = CATEGORY_BY_YEAR.find((item) => categoryYear >= item.year);
  return match ? match.category : "abs";
}

export function categoryLabel(category) {
  return CATEGORY_LABELS[category] || category;
}
