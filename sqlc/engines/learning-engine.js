/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/engines/learning-engine.js
 * Purpose: Manages curriculum modules (LM-01..LM-12) and the 7-step learning workflow:
 *          1. Explanation, 2. Visual, 3. Audio, 4. Practice, 5. Assessment, 6. Feedback, 7. Progress
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  var STEP_META = [
    { id: 'explanation', num: 1, label_bn: 'ব্যাখ্যা', label_en: 'Explanation' },
    { id: 'visual',      num: 2, label_bn: 'উদাহরণ', label_en: 'Visuals' },
    { id: 'audio',       num: 3, label_bn: 'অডিও', label_en: 'Audio' },
    { id: 'practice',    num: 4, label_bn: 'অনুশীলন', label_en: 'Practice' },
    { id: 'assessment',  num: 5, label_bn: 'মূল্যায়ন', label_en: 'Assessment' },
    { id: 'feedback',    num: 6, label_bn: 'মতামত', label_en: 'Feedback' },
    { id: 'progress',    num: 7, label_bn: 'অগ্রগতি', label_en: 'Progress' }
  ];

  SQLC.LearningEngine = {
    getStepMeta: function () {
      return STEP_META.slice();
    },

    getModules: function () {
      return (SQLC.Data.learningModules || []).slice().sort(function (a, b) {
        return a.order - b.order;
      });
    },

    getModuleById: function (moduleId) {
      return this.getModules().find(function (m) { return m.id === moduleId; }) || null;
    },

    getModuleProgress: function (moduleId, studentId) {
      studentId = studentId || SQLC.SkillTracker.getStudentId();
      var docId = studentId + '__' + moduleId;
      return SQLC.DB.get('learning_progress', docId).then(function (rec) {
        return rec || {
          id: docId,
          student_id: studentId,
          module_id: moduleId,
          completed_steps: [],
          last_score: null,
          status: 'not_started',
          updated_at: null
        };
      });
    },

    getAllModuleProgress: function (studentId) {
      studentId = studentId || SQLC.SkillTracker.getStudentId();
      return SQLC.DB.getAll('learning_progress').then(function (rows) {
        var map = {};
        rows.forEach(function (r) {
          if (r.student_id === studentId) map[r.module_id] = r;
        });
        return map;
      });
    },

    markStepComplete: function (moduleId, stepId, extraScore, studentId) {
      studentId = studentId || SQLC.SkillTracker.getStudentId();
      return this.getModuleProgress(moduleId, studentId).then(function (rec) {
        var steps = (rec.completed_steps || []).slice();
        if (steps.indexOf(stepId) === -1) steps.push(stepId);

        rec.completed_steps = steps;
        if (typeof extraScore === 'number') rec.last_score = extraScore;
        rec.status = steps.length >= 7 ? 'completed' : 'in_progress';
        rec.updated_at = new Date().toISOString();

        return SQLC.DB.put('learning_progress', rec).then(function (saved) {
          SQLC.EventBus.emit('module:progress', saved);
          return saved;
        });
      });
    }
  };
})(window);
