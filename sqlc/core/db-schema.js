/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/core/db-schema.js
 * Purpose: Defines all 14 core SQLC stores (plus bookmarks & app_settings)
 *          designed for IndexedDB now and straightforward migration to SQLite/Cloud later.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  /**
   * Each store specifies:
   *  - name: store / table name
   *  - keyPath: unique primary key field
   *  - indexes: secondary indexes for fast queries (and SQLite CREATE INDEX parity)
   *  - group: 'quran' | 'curriculum' | 'student' | 'system'
   */
  SQLC.DBSchema = {
    version: 1,
    stores: [
      // --- Quran Knowledge Layer (Phase 2 ready, seeded with 1:1 demo) ---
      { name: 'quran_surahs',      keyPath: 'id', group: 'quran', indexes: [{ name: 'by_number', keyPath: 'number', unique: true }] },
      { name: 'quran_ayahs',       keyPath: 'id', group: 'quran', indexes: [{ name: 'by_surah', keyPath: 'surah_id' }] },
      { name: 'ayah_words',        keyPath: 'id', group: 'quran', indexes: [{ name: 'by_ayah', keyPath: 'ayah_id' }] },
      { name: 'ayah_letters',      keyPath: 'id', group: 'quran', indexes: [{ name: 'by_word', keyPath: 'word_id' }, { name: 'by_letter', keyPath: 'letter_id' }] },
      { name: 'tajweed_rules',     keyPath: 'id', group: 'quran', indexes: [{ name: 'by_category', keyPath: 'category' }] },
      { name: 'ayah_rule_map',     keyPath: 'id', group: 'quran', indexes: [{ name: 'by_ayah', keyPath: 'ayah_id' }, { name: 'by_rule', keyPath: 'rule_id' }] },

      // --- Curriculum & Audio Layer ---
      { name: 'learning_modules',  keyPath: 'id', group: 'curriculum', indexes: [{ name: 'by_order', keyPath: 'order' }, { name: 'by_skill', keyPath: 'skill_id' }] },
      { name: 'learning_items',    keyPath: 'id', group: 'curriculum', indexes: [{ name: 'by_module', keyPath: 'module_id' }, { name: 'by_type', keyPath: 'item_type' }] },
      { name: 'reference_audio',   keyPath: 'id', group: 'curriculum', indexes: [{ name: 'by_entity', keyPath: 'entity_id' }] },

      // --- Student Progress & Adaptive Layer ---
      { name: 'student_profiles',  keyPath: 'id', group: 'student', indexes: [] },
      { name: 'student_skills',    keyPath: 'id', group: 'student', indexes: [{ name: 'by_student', keyPath: 'student_id' }, { name: 'by_skill', keyPath: 'skill_id' }] },
      { name: 'practice_records',  keyPath: 'id', group: 'student', indexes: [{ name: 'by_student', keyPath: 'student_id' }, { name: 'by_module', keyPath: 'module_id' }] },
      { name: 'assessment_results',keyPath: 'id', group: 'student', indexes: [{ name: 'by_student', keyPath: 'student_id' }, { name: 'by_type', keyPath: 'assessment_type' }] },
      { name: 'learning_progress', keyPath: 'id', group: 'student', indexes: [{ name: 'by_student', keyPath: 'student_id' }, { name: 'by_module', keyPath: 'module_id' }] },

      // --- Utility Stores ---
      { name: 'bookmarks',         keyPath: 'id', group: 'system', indexes: [{ name: 'by_type', keyPath: 'entity_type' }] },
      { name: 'app_settings',      keyPath: 'id', group: 'system', indexes: [] }
    ],

    getStoreNames: function () {
      return this.stores.map(function (s) { return s.name; });
    }
  };
})(window);
