/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/engines/adaptive-engine.js
 * Purpose: Core adaptive learning decision engine.
 *          Evaluates each skill SEPARATELY (never relying on a single total score),
 *          detects weaknesses & recurring mistakes, recommends revisions & next modules,
 *          and adjusts difficulty dynamically.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  function findFatihahMatchesForMistakes(mistakeItems) {
    var demo = SQLC.Data.quranDemoFatihah1;
    if (!demo || !mistakeItems.length) return [];
    var matches = [];
    var seen = {};
    mistakeItems.forEach(function (m) {
      var letterIdMatch = /^L-\d{2}/.exec(m.key || '');
      (demo.words || []).forEach(function (w) {
        var found = letterIdMatch && (w.letters || []).some(function (l) { return l.letter_id === letterIdMatch[0]; });
        if (found && !seen[w.id]) {
          seen[w.id] = true;
          matches.push({
            word_id: w.id,
            text_ar: w.text_ar,
            reason_bn: 'ভুল হরফটি (' + (m.label || m.key) + ') সূরা ফাতিহা ১:১-এর এই শব্দে রয়েছে।',
            reason_en: 'Contains ' + (m.label || m.key) + ' in Surah Al-Fatihah 1:1.'
          });
        }
      });
    });
    return matches;
  }

  SQLC.AdaptiveEngine = {
    calculateLevel: function (skills) {
      var assessed = (skills || []).filter(function (s) { return s.attempts > 0; });
      if (!assessed.length) return SQLC.Config.LEVELS[0];

      var avg = assessed.reduce(function (acc, s) { return acc + s.score; }, 0) / assessed.length;
      var masteredCount = assessed.filter(function (s) { return s.score >= SQLC.Config.THRESHOLDS.MASTERY_MIN; }).length;
      var anyCriticalWeak = assessed.some(function (s) { return s.score < 40; });

      // Prevent jumping to Advanced if a foundational skill is critically weak
      var levels = SQLC.Config.LEVELS;
      var chosen = levels[0];
      for (var i = 0; i < levels.length; i++) {
        if (avg >= levels[i].min_avg) chosen = levels[i];
      }
      if (chosen.id === 'advanced' && (anyCriticalWeak || masteredCount < 4)) {
        chosen = levels[2]; // Intermediate
      }
      if (chosen.id === 'intermediate' && anyCriticalWeak) {
        chosen = levels[1]; // Elementary
      }
      return chosen;
    },

    getRecurringMistakes: function (skills) {
      var minCount = SQLC.Config.THRESHOLDS.RECURRING_MISTAKE_COUNT;
      var list = [];
      (skills || []).forEach(function (s) {
        var m = s.mistakes || {};
        Object.keys(m).forEach(function (k) {
          if (m[k] && m[k].count >= minCount) {
            list.push({
              skill_id: s.skill_id,
              skill_bn: s.meta ? s.meta.name_bn : s.skill_id,
              skill_en: s.meta ? s.meta.name_en : s.skill_id,
              key: m[k].key,
              label: m[k].label,
              count: m[k].count
            });
          }
        });
      });
      return list.sort(function (a, b) { return b.count - a.count; });
    },

    /**
     * Generates structured, explainable recommendations for Home & Progress views.
     */
    generateRecommendations: function (profile, skills) {
      var recs = [];
      var thresholds = SQLC.Config.THRESHOLDS;
      var recurring = this.getRecurringMistakes(skills);
      var ayahSuggestions = findFatihahMatchesForMistakes(recurring);

      // Priority 1: Placement assessment for new students
      if (!profile || !profile.placement_completed) {
        recs.push({
          priority: 1,
          type: 'placement',
          badge_bn: 'প্রথম ধাপ',
          badge_en: 'Start Here',
          title_bn: 'প্লেসমেন্ট মূল্যায়ন দিন',
          title_en: 'Take the Placement Assessment',
          reason_bn: 'আপনার প্রতিটি দক্ষতা আলাদাভাবে যাচাই করে ব্যক্তিগত শেখার পথ তৈরি হবে।',
          reason_en: 'Assesses each skill separately to build your personalized learning path.',
          action_route: 'assessment',
          action_param: 'placement',
          action_label_bn: 'মূল্যায়ন শুরু করুন',
          action_label_en: 'Start Assessment'
        });
      }

      // Priority 2: Skills needing revision (< 60%)
      skills
        .filter(function (s) { return s.attempts > 0 && s.score < thresholds.REVISION_BELOW; })
        .sort(function (a, b) { return a.score - b.score; })
        .forEach(function (s) {
          recs.push({
            priority: 2,
            type: 'revision',
            badge_bn: 'পুনরাবৃত্তি প্রয়োজন',
            badge_en: 'Revision Needed',
            title_bn: s.meta.name_bn + ' (' + s.score + '%)',
            title_en: s.meta.name_en + ' (' + s.score + '%)',
            reason_bn: 'এই দক্ষতায় স্কোর ৬০%-এর নিচে। পরবর্তী ধাপে যাওয়ার আগে সহজ স্তরে অনুশীলন করুন।',
            reason_en: 'Score is below 60%. Revise this skill at easy difficulty before advancing.',
            action_route: 'learn',
            action_param: s.meta.linked_module,
            action_label_bn: 'মডিউল রিভিশন করুন',
            action_label_en: 'Revise ' + s.meta.linked_module
          });
        });

      // Priority 3: Developing skills (60–79%)
      skills
        .filter(function (s) { return s.attempts > 0 && s.score >= thresholds.REVISION_BELOW && s.score < thresholds.MASTERY_MIN; })
        .forEach(function (s) {
          recs.push({
            priority: 3,
            type: 'practice',
            badge_bn: 'আরও অনুশীলন',
            badge_en: 'Keep Practicing',
            title_bn: s.meta.name_bn + ' (' + s.score + '%)',
            title_en: s.meta.name_en + ' (' + s.score + '%)',
            reason_bn: 'আপনি ভালো এগোচ্ছেন! ৮০%+ স্কোর অর্জন করলে পরবর্তী ধাপ স্বয়ংক্রিয়ভাবে আনলক হবে।',
            reason_en: 'Good progress! Reach 80%+ to achieve mastery and unlock dependent skills.',
            action_route: 'practice',
            action_param: s.meta.linked_module,
            action_label_bn: 'অনুশীলনে যান',
            action_label_en: 'Practice Now'
          });
        });

      // Priority 4: Active Phase 1 modules available to start next
      var activePhase1Modules = ['LM-01', 'LM-02', 'LM-03'];
      skills.forEach(function (s) {
        if (s.attempts === 0 && s.status !== 'locked' && activePhase1Modules.indexOf(s.meta.linked_module) !== -1) {
          recs.push({
            priority: 4,
            type: 'next_module',
            badge_bn: 'নতুন পাঠ',
            badge_en: 'Next Lesson',
            title_bn: s.meta.linked_module + ': ' + s.meta.name_bn,
            title_en: s.meta.linked_module + ': ' + s.meta.name_en,
            reason_bn: 'এই মডিউলটি আপনার জন্য উন্মুক্ত। এখনই শুরু করে মৌলিক দক্ষতা গড়ুন।',
            reason_en: 'Unlocked and ready for you to build foundational mastery.',
            action_route: 'learn',
            action_param: s.meta.linked_module,
            action_label_bn: 'পাঠ শুরু করুন',
            action_label_en: 'Open Module'
          });
        }
      });

      // Priority 5: Suggest Surah Al-Fatihah 1:1 Ayah demo for mastered basics or targeted word review
      if (ayahSuggestions.length || skills.some(function (s) { return s.skill_id === 'harakat_recognition' && s.score >= 60; })) {
        recs.push({
          priority: 5,
          type: 'ayah_link',
          badge_bn: 'আয়াত সংযোগ',
          badge_en: 'Ayah Connection',
          title_bn: 'সূরা আল-ফাতিহা (আয়াত ১) লার্নিং ম্যাপ',
          title_en: 'Apply to Surah Al-Fatihah (1:1)',
          reason_bn: ayahSuggestions.length
            ? ayahSuggestions[0].reason_bn
            : 'শেখা হরফ ও হরকত সরাসরি কুরআনের প্রথম আয়াতে প্রয়োগ করে দেখুন।',
          reason_en: ayahSuggestions.length
            ? ayahSuggestions[0].reason_en
            : 'See your learned letters and Harakat inside an actual Quranic Ayah.',
          action_route: 'read',
          action_param: 'A-001-001',
          action_label_bn: 'আয়াত ম্যাপ দেখুন',
          action_label_en: 'Explore Ayah 1:1'
        });
      }

      return {
        level: this.calculateLevel(skills),
        recommendations: recs.sort(function (a, b) { return a.priority - b.priority; }),
        recurringMistakes: recurring,
        ayahSuggestions: ayahSuggestions
      };
    },

    getStatusBadge: function (status) {
      var map = {
        mastered: { label_bn: 'দক্ষতা অর্জিত', label_en: 'Mastered', cls: 'badge-mastered' },
        developing: { label_bn: 'উন্নতিশীল', label_en: 'Developing', cls: 'badge-developing' },
        needs_revision: { label_bn: 'রিভিশন দরকার', label_en: 'Needs Revision', cls: 'badge-revision' },
        available: { label_bn: 'উন্মুক্ত', label_en: 'Available', cls: 'badge-available' },
        locked: { label_bn: 'লক করা', label_en: 'Locked', cls: 'badge-locked' }
      };
      return map[status] || map.available;
    }
  };
})(window);
