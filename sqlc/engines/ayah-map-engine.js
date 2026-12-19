/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/engines/ayah-map-engine.js
 * Purpose: Phase 2 Preview — Ayah-Based Learning Engine.
 *          Connects Surah -> Ayah -> Word -> Letter -> Harakat -> Tajweed Rule
 *          using verified Surah Al-Fatihah Ayah 1 demo structure.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  SQLC.AyahMapEngine = {
    getDemoAyahMap: function () {
      var demo = SQLC.Data.quranDemoFatihah1;
      if (!demo) return null;

      var rulesById = {};
      (SQLC.Data.tajweedRules || []).forEach(function (r) { rulesById[r.id] = r; });

      var lettersById = {};
      (SQLC.Data.hijaiyahLetters || []).forEach(function (l) { lettersById[l.id] = l; });

      var enrichedWords = (demo.words || []).map(function (w) {
        return Object.assign({}, w, {
          letters_enriched: (w.letters || []).map(function (al) {
            return Object.assign({}, al, { letter_info: lettersById[al.letter_id] || null });
          }),
          tajweed_rules_enriched: (w.tajweed_rule_ids || []).map(function (rid) {
            return rulesById[rid] || { id: rid, name_bn: rid, name_en: rid };
          })
        });
      });

      return {
        surah: demo.surah,
        ayah: demo.ayah,
        words: enrichedWords,
        practice_activities: demo.practice_activities || [],
        assessment_criteria: demo.assessment_criteria || []
      };
    }
  };
})(window);
