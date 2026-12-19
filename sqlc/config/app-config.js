/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/config/app-config.js
 * Purpose: Central application configuration, theme tokens, skill definitions,
 *          adaptive thresholds, and phase availability flags.
 * Android/HopWeb safe: classic script attached to window.SQLC.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  SQLC.Config = {
    APP_NAME: 'Al Quran Kareem',
    SYSTEM_NAME: 'Salamot Quran Learning Core (SQLC)',
    TAJWEED_ENGINE_NAME: 'Salamot Tajweed Engine (STE)',
    VERSION: '1.0.0-phase1',
    CURRENT_PHASE: 1,
    DB_NAME: 'sqlc_al_quran_db',
    DB_VERSION: 1,
    LS_PREFIX: 'sqlc_v1_',

    THEME: {
      primaryGreen: '#075b42',
      secondaryGreen: '#087b55',
      gold: '#c49a42'
    },

    DEFAULT_SETTINGS: {
      language: 'both',       // 'bn' | 'en' | 'both'
      arabicScale: 1.0,       // 0.85 to 1.4
      showTransliteration: true,
      enableDeviceTts: true,
      ttsRate: 0.78,
      activeStudentId: 'student_default'
    },

    /**
     * Skill categories tracked independently (never rely only on a single total score).
     */
    SKILL_CATEGORIES: [
      {
        id: 'letter_recognition',
        name_en: 'Letter Recognition',
        name_bn: 'হরফ চেনা',
        linked_module: 'LM-01',
        unlock_requires: []
      },
      {
        id: 'letter_forms',
        name_en: 'Letter Forms',
        name_bn: 'হরফের রূপ (যুক্তাক্ষর)',
        linked_module: 'LM-02',
        unlock_requires: ['letter_recognition']
      },
      {
        id: 'harakat_recognition',
        name_en: 'Harakat Recognition',
        name_bn: 'হরকত চেনা (যবর, যের, পেশ)',
        linked_module: 'LM-03',
        unlock_requires: ['letter_recognition']
      },
      {
        id: 'word_reading',
        name_en: 'Word Reading',
        name_bn: 'শব্দ পড়া',
        linked_module: 'LM-11',
        unlock_requires: ['letter_forms', 'harakat_recognition']
      },
      {
        id: 'ayah_reading',
        name_en: 'Ayah Reading',
        name_bn: 'আয়াত পড়া',
        linked_module: 'LM-12',
        unlock_requires: ['word_reading']
      },
      {
        id: 'pronunciation',
        name_en: 'Pronunciation & Makhraj',
        name_bn: 'উচ্চারণ ও মাখরাজ',
        linked_module: 'LM-08',
        unlock_requires: ['letter_recognition']
      },
      {
        id: 'tajweed_basic',
        name_en: 'Basic Tajweed Knowledge',
        name_bn: 'মৌলিক তাজবীদ জ্ঞান',
        linked_module: 'LM-10',
        unlock_requires: ['harakat_recognition']
      }
    ],

    /**
     * Adaptive learning thresholds (0–100 scale per individual skill).
     */
    THRESHOLDS: {
      REVISION_BELOW: 60,     // Below 60% -> Needs revision (do not advance)
      DEVELOPING_BELOW: 80,   // 60–79% -> Developing / Practice more
      MASTERY_MIN: 80,        // >= 80% -> Mastered (unlock dependent skills)
      MIN_ATTEMPTS_FOR_MASTERY: 1,
      RECURRING_MISTAKE_COUNT: 2
    },

    LEVELS: [
      { id: 'beginner', label_en: 'Beginner', label_bn: 'প্রাথমিক (শুরু থেকে)', min_avg: 0 },
      { id: 'elementary', label_en: 'Elementary', label_bn: 'বুনিয়াদি স্তর', min_avg: 45 },
      { id: 'intermediate', label_en: 'Intermediate', label_bn: 'মধ্যম স্তর', min_avg: 70 },
      { id: 'advanced', label_en: 'Advanced', label_bn: 'উন্নত স্তর', min_avg: 85 }
    ],

    DIFFICULTY_LEVELS: ['easy', 'medium', 'hard'],

    PHASE_STATUS: {
      1: { status: 'active', label_bn: 'ফেজ ১: ফাউন্ডেশন আর্কিটেকচার (সক্রিয়)', label_en: 'Phase 1: Foundation Architecture (Active)' },
      2: { status: 'preview', label_bn: 'ফেজ ২: কুরআন ইন্টিগ্রেশন (প্রাথমিক প্রিভিউ)', label_en: 'Phase 2: Quran Integration (Demo Preview)' },
      3: { status: 'planned', label_bn: 'ফেজ ৩: অডিও প্রসেসিং (পরিকল্পনাধীন)', label_en: 'Phase 3: Audio Processing (Planned)' },
      4: { status: 'planned', label_bn: 'ফেজ ৪: STE তাজবীদ অ্যাসেসমেন্ট (পরিকল্পনাধীন)', label_en: 'Phase 4: STE Tajweed Assessment (Planned)' },
      5: { status: 'planned', label_bn: 'ফেজ ৫: অ্যাডাপ্টিভ ইন্টেলিজেন্স (পরিকল্পনাধীন)', label_en: 'Phase 5: Adaptive Intelligence (Planned)' },
      6: { status: 'planned', label_bn: 'ফেজ ৬: চূড়ান্ত ইন্টিগ্রেশন (পরিকল্পনাধীন)', label_en: 'Phase 6: Final Integration (Planned)' }
    },

    NAV_ITEMS: [
      { id: 'home', label_en: 'Home', label_bn: 'হোম', primary: true },
      { id: 'learn', label_en: 'Learn Quran', label_bn: 'কুরআন শিখুন', primary: true },
      { id: 'read', label_en: 'Read Quran', label_bn: 'কুরআন পড়ুন', primary: false },
      { id: 'practice', label_en: 'Practice', label_bn: 'অনুশীলন', primary: true },
      { id: 'assessment', label_en: 'AI Assessment', label_bn: 'মূল্যায়ন ও AI', primary: false },
      { id: 'progress', label_en: 'My Progress', label_bn: 'আমার অগ্রগতি', primary: true },
      { id: 'bookmarks', label_en: 'Bookmarks', label_bn: 'বুকমার্ক', primary: false },
      { id: 'settings', label_en: 'Settings', label_bn: 'সেটিংস', primary: false }
    ]
  };
})(window);
