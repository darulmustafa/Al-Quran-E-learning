/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/core/seed-service.js
 * Purpose: Seeds the 14 SQLC stores idempotently from window.SQLC.Data on startup.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  function buildLearningItems() {
    var items = [];
    (SQLC.Data.hijaiyahLetters || []).forEach(function (letter) {
      items.push({
        id: 'ITEM-' + letter.id,
        module_id: 'LM-01',
        item_type: 'letter',
        ref_id: letter.id,
        order: letter.order,
        title_bn: letter.name_bn,
        title_en: letter.name_en,
        glyph: letter.glyph,
        data: letter
      });
      items.push({
        id: 'ITEM-FORM-' + letter.id,
        module_id: 'LM-02',
        item_type: 'letter_form',
        ref_id: letter.id,
        order: letter.order,
        title_bn: letter.name_bn + ' (যুক্ত রূপ)',
        title_en: letter.name_en + ' (Forms)',
        glyph: letter.glyph,
        data: { forms: letter.forms, connects_to_next: letter.connects_to_next }
      });
    });

    (SQLC.Data.harakatItems || []).forEach(function (h, idx) {
      items.push({
        id: 'ITEM-' + h.id,
        module_id: h.module_id,
        item_type: h.type,
        ref_id: h.id,
        order: idx + 1,
        title_bn: h.name_bn,
        title_en: h.name_en,
        glyph: h.display_on_carrier,
        data: h
      });
    });
    return items;
  }

  function buildQuranDemoSeed() {
    var demo = SQLC.Data.quranDemoFatihah1;
    if (!demo) return { surahs: [], ayahs: [], words: [], letters: [], ruleMaps: [] };

    var words = [];
    var letters = [];
    var ruleMaps = [];

    demo.words.forEach(function (w) {
      words.push({
        id: w.id,
        ayah_id: w.ayah_id,
        position: w.position,
        text_ar: w.text_ar,
        transliteration: w.transliteration,
        meaning_bn: w.meaning_bn,
        meaning_en: w.meaning_en,
        pronunciation_bn: w.pronunciation_bn,
        pronunciation_en: w.pronunciation_en,
        tajweed_rule_ids: w.tajweed_rule_ids,
        verification_status: w.verification_status
      });

      (w.letters || []).forEach(function (l, idx) {
        letters.push({
          id: w.id + '-' + l.id,
          word_id: w.id,
          ayah_id: w.ayah_id,
          position: idx + 1,
          letter_id: l.letter_id,
          form: l.form,
          harakat_bn: l.harakat_bn,
          harakat_symbol: l.harakat_symbol,
          note_bn: l.note_bn
        });
      });

      (w.tajweed_rule_ids || []).forEach(function (ruleId) {
        ruleMaps.push({
          id: 'MAP-' + w.id + '-' + ruleId,
          ayah_id: w.ayah_id,
          word_id: w.id,
          rule_id: ruleId,
          verification_status: 'teacher_review_required'
        });
      });
    });

    return {
      surahs: [demo.surah],
      ayahs: [demo.ayah],
      words: words,
      letters: letters,
      ruleMaps: ruleMaps
    };
  }

  SQLC.SeedService = {
    seedAll: function () {
      var DB = SQLC.DB;
      var q = buildQuranDemoSeed();
      var audioItems = (SQLC.Data.referenceAudio && SQLC.Data.referenceAudio.items) || [];

      var tasks = [
        DB.putMany('learning_modules', SQLC.Data.learningModules || []),
        DB.putMany('learning_items', buildLearningItems()),
        DB.putMany('tajweed_rules', SQLC.Data.tajweedRules || []),
        DB.putMany('reference_audio', audioItems),
        DB.putMany('quran_surahs', q.surahs),
        DB.putMany('quran_ayahs', q.ayahs),
        DB.putMany('ayah_words', q.words),
        DB.putMany('ayah_letters', q.letters),
        DB.putMany('ayah_rule_map', q.ruleMaps)
      ];

      // Ensure default student profile & settings exist without overwriting user progress
      var studentId = SQLC.Config.DEFAULT_SETTINGS.activeStudentId;
      tasks.push(
        DB.get('student_profiles', studentId).then(function (existing) {
          if (existing) return existing;
          return DB.put('student_profiles', {
            id: studentId,
            name: 'শিক্ষার্থী (Learner)',
            current_level: 'beginner',
            placement_completed: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        })
      );

      tasks.push(
        DB.get('app_settings', 'global').then(function (existing) {
          if (existing) return existing;
          var s = Object.assign({ id: 'global' }, SQLC.Config.DEFAULT_SETTINGS);
          return DB.put('app_settings', s);
        })
      );

      // Initialize student_skills records for each tracked skill if missing
      tasks.push(
        Promise.all(
          SQLC.Config.SKILL_CATEGORIES.map(function (cat) {
            var skillRecordId = studentId + '__' + cat.id;
            return DB.get('student_skills', skillRecordId).then(function (existing) {
              if (existing) return existing;
              return DB.put('student_skills', {
                id: skillRecordId,
                student_id: studentId,
                skill_id: cat.id,
                score: 0,
                attempts: 0,
                correct_count: 0,
                total_questions: 0,
                status: cat.unlock_requires.length === 0 ? 'available' : 'locked',
                difficulty: 'easy',
                mistakes: {},
                last_assessed_at: null
              });
            });
          })
        )
      );

      return Promise.all(tasks);
    }
  };
})(window);
