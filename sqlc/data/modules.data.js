/**
 * Auto-generated file://-safe loader mirroring sqlc/data/json/learning_modules.json
 * Do not edit directly; update the canonical JSON file and regenerate.
 */
(function (global) {
  "use strict";
  global.SQLC = global.SQLC || {};
  global.SQLC.Data = global.SQLC.Data || {};
  global.SQLC.Data.learningModules = [
  {
    "id": "LM-01",
    "order": 1,
    "phase": 1,
    "status": "active",
    "skill_id": "letter_recognition",
    "title_en": "Hijaiyah Letters",
    "title_bn": "হিজাইয়া (আরবি) হরফসমূহ",
    "subtitle_bn": "২৯টি হরফ চেনা, নাম ও মৌলিক মাখরাজ",
    "subtitle_en": "Recognize all 29 letters, names & articulation points",
    "prerequisites": [],
    "difficulty": "easy",
    "estimated_minutes": 20,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "কুরআন শেখার একেবারে প্রথম ধাপ। এককভাবে প্রতিটি আরবি হরফ চেনা, নুক্তা পার্থক্য করা এবং সঠিক নাম জানা।"
  },
  {
    "id": "LM-02",
    "order": 2,
    "phase": 1,
    "status": "active",
    "skill_id": "letter_forms",
    "title_en": "Arabic Letter Forms",
    "title_bn": "আরবি হরফের যুক্ত রূপ",
    "subtitle_bn": "একক, শুরু, মধ্য ও শেষের আকার চেনা",
    "subtitle_en": "Isolated, initial, medial & final connected forms",
    "prerequisites": [
      "LM-01"
    ],
    "difficulty": "easy",
    "estimated_minutes": 18,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "কুরআনের শব্দে হরফগুলো পরস্পরের সাথে যুক্ত হলে যে রূপ ধারণ করে তা সহজে চেনা।"
  },
  {
    "id": "LM-03",
    "order": 3,
    "phase": 1,
    "status": "active",
    "skill_id": "harakat_recognition",
    "title_en": "Harakat (Fatha, Kasra, Damma)",
    "title_bn": "হরকত (যবর, যের, পেশ)",
    "subtitle_bn": "সংক্ষিপ্ত স্বরচিহ্ন দিয়ে হরফ পড়া",
    "subtitle_en": "Short vowels pronunciation & word reading basics",
    "prerequisites": [
      "LM-01"
    ],
    "difficulty": "easy",
    "estimated_minutes": 15,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "যবর (আ), যের (ই), এবং পেশ (উ) দিয়ে সঠিকভাবে সংক্ষিপ্ত ধ্বনি পড়া ও ছোট শব্দ গঠনের সূচনা।"
  },
  {
    "id": "LM-04",
    "order": 4,
    "phase": 2,
    "status": "preview",
    "skill_id": "harakat_recognition",
    "title_en": "Tanween",
    "title_bn": "তানবীন (দুই যবর, দুই যের, দুই পেশ)",
    "subtitle_bn": "ফাতহাতাইন, কাসরাতাইন ও যাম্মাতাইন",
    "subtitle_en": "Fathatain, Kasratain & Dammatain",
    "prerequisites": [
      "LM-03"
    ],
    "difficulty": "medium",
    "estimated_minutes": 12,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "প্রাথমিক ধারণা যুক্ত আছে; পূর্ণ অনুশীলন ও মূল্যায়ন ফেজ ২-এ চালু হবে।"
  },
  {
    "id": "LM-05",
    "order": 5,
    "phase": 2,
    "status": "preview",
    "skill_id": "word_reading",
    "title_en": "Sukoon",
    "title_bn": "সুকূন (জযম)",
    "subtitle_bn": "হরকতবিহীন হরফ যুক্ত করে পড়া",
    "subtitle_en": "Reading consonant-closing syllables with Sukoon",
    "prerequisites": [
      "LM-03"
    ],
    "difficulty": "medium",
    "estimated_minutes": 12,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "প্রাথমিক ধারণা যুক্ত আছে; পূর্ণ অনুশীলন ও মূল্যায়ন ফেজ ২-এ চালু হবে।"
  },
  {
    "id": "LM-06",
    "order": 6,
    "phase": 2,
    "status": "preview",
    "skill_id": "word_reading",
    "title_en": "Tashdeed (Shaddah)",
    "title_bn": "তাশদীদ (শাদ্দাহ)",
    "subtitle_bn": "দ্বিত্ব উচ্চারণ ও শাদ্দাহ অনুশীলন",
    "subtitle_en": "Doubled consonant articulation & emphasis",
    "prerequisites": [
      "LM-05"
    ],
    "difficulty": "medium",
    "estimated_minutes": 14,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "প্রাথমিক ধারণা যুক্ত আছে; পূর্ণ অনুশীলন ও মূল্যায়ন ফেজ ২-এ চালু হবে।"
  },
  {
    "id": "LM-07",
    "order": 7,
    "phase": 2,
    "status": "planned",
    "skill_id": "tajweed_basic",
    "title_en": "Madd (Elongation)",
    "title_bn": "মাদ (টেনে পড়া)",
    "subtitle_bn": "মাদ ত্ববি'ঈ ও অতিরিক্ত মাদসমূহ",
    "subtitle_en": "Natural and secondary vowel elongations",
    "prerequisites": [
      "LM-03",
      "LM-05"
    ],
    "difficulty": "medium",
    "estimated_minutes": 18,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "ফেজ ২-এ পূর্ণ যাচাইকৃত উদাহরণ ও অডিওসহ যুক্ত হবে।"
  },
  {
    "id": "LM-08",
    "order": 8,
    "phase": 2,
    "status": "preview",
    "skill_id": "pronunciation",
    "title_en": "Makhraj (Articulation Points)",
    "title_bn": "মাখরাজ (হরফের উচ্চারণস্থল)",
    "subtitle_bn": "৫টি প্রধান মাখরাজ অঞ্চল পরিচিতি",
    "subtitle_en": "5 main articulation zones for Quranic letters",
    "prerequisites": [
      "LM-01"
    ],
    "difficulty": "medium",
    "estimated_minutes": 20,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "প্রতিটি হরফের মাখরাজের প্রাথমিক ব্যাখ্যা LM-01-এ পাওয়া যাবে; বিস্তারিত মানচিত্র ফেজ ২-এ।"
  },
  {
    "id": "LM-09",
    "order": 9,
    "phase": 2,
    "status": "planned",
    "skill_id": "pronunciation",
    "title_en": "Sifat al-Huruf",
    "title_bn": "সিফাতুল হুরুফ (হরফের বৈশিষ্ট্য)",
    "subtitle_bn": "তাফখীম, তারকীক, ক্বলক্বলাহ ও অন্যান্য গুণ",
    "subtitle_en": "Heavy/light qualities, Qalqalah & letter traits",
    "prerequisites": [
      "LM-08"
    ],
    "difficulty": "hard",
    "estimated_minutes": 25,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "শিক্ষক-যাচাইকৃত বিবরণসহ ফেজ ২/৪-এ যুক্ত হবে।"
  },
  {
    "id": "LM-10",
    "order": 10,
    "phase": 2,
    "status": "preview",
    "skill_id": "tajweed_basic",
    "title_en": "Tajweed Rules",
    "title_bn": "তাজবীদের নিয়মাবলি",
    "subtitle_bn": "ইযহার, ইদগাম, ইক্বলাব, ইখফা, গুন্নাহ ও ক্বলক্বলাহ",
    "subtitle_en": "Noon/Meem Sakin, Ghunnah, Madd & Qalqalah",
    "prerequisites": [
      "LM-04",
      "LM-05",
      "LM-07"
    ],
    "difficulty": "hard",
    "estimated_minutes": 30,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "মৌলিক নিয়মের তালিকা JSON ডাটাবেসে প্রস্তুত আছে (শিক্ষক যাচাইয়ের শর্তসহ)।"
  },
  {
    "id": "LM-11",
    "order": 11,
    "phase": 2,
    "status": "preview",
    "skill_id": "word_reading",
    "title_en": "Word Formation & Reading",
    "title_bn": "শব্দ গঠন ও পড়া",
    "subtitle_bn": "যুক্ত হরফ ও হরকত মিলিয়ে কুরআনিক শব্দ পড়া",
    "subtitle_en": "Joining letters and vowels into Quranic words",
    "prerequisites": [
      "LM-02",
      "LM-03"
    ],
    "difficulty": "medium",
    "estimated_minutes": 20,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "LM-03 অনুশীলনে ছোট শব্দ রয়েছে; পূর্ণ কুরআনিক শব্দ ব্যাংক ফেজ ২-এ।"
  },
  {
    "id": "LM-12",
    "order": 12,
    "phase": 2,
    "status": "preview",
    "skill_id": "ayah_reading",
    "title_en": "Ayah-Based Quran Learning",
    "title_bn": "আয়াত-ভিত্তিক কুরআন শিক্ষা",
    "subtitle_bn": "সূরা আল-ফাতিহা (আয়াত ১) লার্নিং ম্যাপ প্রিভিউ",
    "subtitle_en": "Structured Ayah map: Surah Al-Fatihah, Ayah 1 demo",
    "prerequisites": [
      "LM-11"
    ],
    "difficulty": "medium",
    "estimated_minutes": 15,
    "steps": [
      "explanation",
      "visual",
      "audio",
      "practice",
      "assessment",
      "feedback",
      "progress"
    ],
    "summary_bn": "Read Quran সেকশনে সূরা আল-ফাতিহা ১:১-এর পূর্ণ শব্দ→হরফ→হরকত→তাজবীদ ডেমো ম্যাপ দেওয়া হয়েছে।"
  }
];
})(window);
