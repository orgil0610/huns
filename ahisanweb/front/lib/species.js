// The five traditional livestock (Tavan khoshuu mal). Each has a letter badge so it is recognisable without color.
// gen = Mongolian genitive form ("Үхрийн мах").
export const SPECIES = {
  horse: {
    l: "А",
    mn: "Адуу",
    gen: "Адууны",
    en: "Horse",
    tint: "#E9D8C4",
    note: "Үйлдвэр, гарал",
  },
  cattle: {
    l: "Ү",
    mn: "Үхэр",
    gen: "Үхрийн",
    en: "Cattle",
    tint: "#DCE6D6",
    note: "Өдрийн сааль сүүний хэмжээ (L)",
  },
  camel: {
    l: "Т",
    mn: "Тэмээ",
    gen: "Тэмээний",
    en: "Camel",
    tint: "#F1E2B8",
    note: "Өдрийн сааль сүүний хэмжээ (L) эсвэл ноолуур (kg)",
  },
  sheep: {
    l: "Х",
    mn: "Хонь",
    gen: "Хонины",
    en: "Sheep",
    tint: "#E8E5DB",
    note: "Жилд өгөх ноос (kg)",
  },
  goat: {
    l: "Я",
    mn: "Ямаа",
    gen: "Ямааны",
    en: "Goat",
    tint: "#D9E0E8",
    note: "Жилд өгөх ноолуур (g)",
  },
};
export const CODES = Object.keys(SPECIES);
