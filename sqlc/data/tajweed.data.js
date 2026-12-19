/**
 * Auto-generated file://-safe loader mirroring sqlc/data/json/tajweed_rules.json
 * Do not edit directly; update the canonical JSON file and regenerate.
 */
(function (global) {
  "use strict";
  global.SQLC = global.SQLC || {};
  global.SQLC.Data = global.SQLC.Data || {};
  global.SQLC.Data.tajweedRules = [
  {
    "id": "TJ-01",
    "category": "noon_sakin_tanween",
    "name_ar": "إِظْهَار حَلْقِي",
    "name_en": "Izhar (Clear Pronunciation)",
    "name_bn": "ইযহার (স্পষ্ট উচ্চারণ)",
    "summary_bn": "নূন সাকিন বা তানবীনের পরে কণ্ঠনালীর ৬টি হরফ (ء ه ع ح غ خ) এলে গুন্নাহ ছাড়া স্পষ্ট করে পড়তে হয়।",
    "summary_en": "Pronounce Noon Sakin/Tanween clearly without extra nasal hold before throat letters (ء ه ع ح غ خ).",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-02",
    "category": "noon_sakin_tanween",
    "name_ar": "إِدْغَام",
    "name_en": "Idgham (Merging)",
    "name_bn": "ইদগাম (মিলিয়ে পড়া)",
    "summary_bn": "নূন সাকিন বা তানবীনের পরে ي ر م ل و ن (ইয়ারমালুন) হরফ এলে মিলিয়ে পড়তে হয় (বা-গুন্নাহ ও বিলা-গুন্নাহ)।",
    "summary_en": "Merge Noon Sakin/Tanween into the following letter from ي ر م ل و ن (with or without Ghunnah).",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-03",
    "category": "noon_sakin_tanween",
    "name_ar": "إِقْلَاب",
    "name_en": "Iqlab (Conversion)",
    "name_bn": "ইক্বলাব (পরিবর্তন)",
    "summary_bn": "নূন সাকিন বা তানবীনের পরে ب এলে নূনকে গুন্নাহসহ মীম ধ্বনিতে পরিবর্তন করে পড়তে হয়।",
    "summary_en": "Convert Noon Sakin/Tanween into a nasalized Mim sound when followed by ب.",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-04",
    "category": "noon_sakin_tanween",
    "name_ar": "إِخْفَاء",
    "name_en": "Ikhfa (Concealment)",
    "name_bn": "ইখফা (গোপন করে পড়া)",
    "summary_bn": "ইযহার, ইদগাম ও ইক্বলাবের হরফ বাদে বাকি ১৫টি হরফে নূন সাকিন/তানবীন গুন্নাহসহ গোপন করে পড়তে হয়।",
    "summary_en": "Partially conceal Noon Sakin/Tanween with nasalization before the remaining 15 letters.",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-05",
    "category": "ghunnah",
    "name_ar": "غُنَّة",
    "name_en": "Ghunnah (Nasalization)",
    "name_bn": "গুন্নাহ (নাসিকা ধ্বনি)",
    "summary_bn": "তাশদীদযুক্ত নূন (نّ) ও মীম (مّ) এবং নির্দিষ্ট তাজবীদ নিয়মে নাক থেকে প্রায় ২ হরকত সময় ধ্বনি ধরে রাখা।",
    "summary_en": "Resonant nasal sound (~2 counts) on Noon/Mim Mushaddadah and applicable Noon/Meem Sakin rules.",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-06",
    "category": "qalqalah",
    "name_ar": "قَلْقَلَة",
    "name_en": "Qalqalah (Echoing Bounce)",
    "name_bn": "ক্বলক্বলাহ (প্রতিধ্বনি)",
    "summary_bn": "ق ط ب ج د (কুতুবু জাদ) — এই ৫টি হরফে সুকূন থাকলে হালকা প্রতিধ্বনি সহ উচ্চারণ করতে হয়।",
    "summary_en": "Subtle echoing release when any of ق ط ب ج د carries a Sukoon.",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-07",
    "category": "lam_al_jalalah",
    "name_ar": "لَامُ الْجَلَالَة (تَرْقِيق)",
    "name_en": "Lam al-Jalalah (Light / Tarqeeq)",
    "name_bn": "লামে জালালাহ — পাতলা (তারকীক)",
    "summary_bn": "'اللَّه' শব্দের ঠিক আগে যের (ِ) থাকলে লামটি পাতলা করে পড়তে হয় (যেমন: بِسْمِ اللَّهِ)।",
    "summary_en": "The Lam in the word Allah is pronounced light (tarqeeq) when preceded by a Kasra (e.g. bi-smi-llāhi).",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-08",
    "category": "lam_shamsiyyah",
    "name_ar": "لَام شَمْسِيَّة",
    "name_en": "Lam Shamsiyyah (Sun Letter Assimilation)",
    "name_bn": "লাম শামসিয়্যাহ (লাম অস্পষ্ট হয়ে পরের হরফে মিশে যাওয়া)",
    "summary_bn": "শামসিয়্যাহ হরফের (যেমন: ر) আগে ال এলে লামটি পড়া হয় না এবং পরের হরফে তাশদীদ দিয়ে পড়া হয় (যেমন: الرَّحْمَٰنِ)।",
    "summary_en": "The definite article Lam merges silently into a sun letter such as Ra, doubling it.",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-09",
    "category": "ra_rules",
    "name_ar": "تَفْخِيمُ الرَّاء",
    "name_en": "Heavy Ra (Tafkhim)",
    "name_bn": "রা মোটা করে পড়া (তাফখীম)",
    "summary_bn": "র (ر) হরফে যবর বা পেশ থাকলে তা মোটা (ভারী) করে উচ্চারণ করতে হয় (যেমন: الرَّحْمَٰنِ, الرَّحِيمِ)।",
    "summary_en": "Ra is pronounced heavy (tafkhim) when it carries Fatha or Damma.",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-10",
    "category": "madd",
    "name_ar": "مَدّ طَبِيعِي",
    "name_en": "Madd Tabi'i (Natural Elongation)",
    "name_bn": "মাদ ত্ববি'ঈ (স্বাভাবিক মাদ — ২ হরকত)",
    "summary_bn": "খাড়া যবর (ٰ), বা হরকত অনুযায়ী আলিফ/ওয়াও/ইয়া মাদ থাকলে স্বাভাবিক ২ হরকত টেনে পড়তে হয় (যেমন: الرَّحْمَٰنِ)।",
    "summary_en": "Natural vowel elongation held for 2 counts (e.g. dagger Alif on مَٰ in Ar-Raḥmāni).",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-11",
    "category": "madd",
    "name_ar": "مَدّ عَارِض لِلسُّكُون",
    "name_en": "Madd Arid lis-Sukun (Stop Elongation)",
    "name_bn": "মাদ আরিদ লিস-সুকূন (ওয়াকফের ক্ষেত্রে ২/৪/৬ হরকত)",
    "summary_bn": "মাদের হরফের পরের হরফে ওয়াকফ (থামা) করলে ২, ৪ বা ৬ হরকত টেনে পড়া যায় (যেমন: الرَّحِيمِ শেষে থামলে)।",
    "summary_en": "When pausing at a letter following a Madd letter (like the end of Ar-Raḥīmi), elongate 2, 4, or 6 counts.",
    "verification_status": "teacher_review_required"
  },
  {
    "id": "TJ-12",
    "category": "meem_sakin",
    "name_ar": "أَحْكَامُ الْمِيمِ السَّاكِنَة",
    "name_en": "Meem Sakin Rules",
    "name_bn": "মীম সাকিনের নিয়ম (ইখফা, ইদগাম ও ইযহারে শাফাবী)",
    "summary_bn": "মীম সাকিনের পরে ب (ইখফায়ে শাফাবী), م (ইদগামে শাফাবী) বা অন্যান্য হরফ (ইযহারে শাফাবী) এলে নির্দিষ্ট নিয়মে পড়তে হয়।",
    "summary_en": "Ikhfa Shafawi before ب, Idgham Shafawi before م, and Izhar Shafawi before all other letters.",
    "verification_status": "teacher_review_required"
  }
];
})(window);
