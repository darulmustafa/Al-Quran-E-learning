/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/engines/skill-tracker.js
 * Purpose: Manages individual student skill records, recurring mistake tracking,
 *          practice history, assessment logs, and bookmark persistence.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  function getStudentId() {
    return SQLC.Config.DEFAULT_SETTINGS.activeStudentId;
  }

  function makeId(prefix) {
    return prefix + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  }

  function skillDocId(studentId, skillId) {
    return studentId + '__' + skillId;
  }

  SQLC.SkillTracker = {
    getStudentId: getStudentId,

    getProfile: function (studentId) {
      studentId = studentId || getStudentId();
      return SQLC.DB.get('student_profiles', studentId);
    },

    updateProfile: function (patch, studentId) {
      studentId = studentId || getStudentId();
      return this.getProfile(studentId).then(function (profile) {
        var next = Object.assign({}, profile || { id: studentId }, patch, {
          updated_at: new Date().toISOString()
        });
        return SQLC.DB.put('student_profiles', next).then(function (saved) {
          SQLC.EventBus.emit('profile:updated', saved);
          return saved;
        });
      });
    },

    getAllSkills: function (studentId) {
      studentId = studentId || getStudentId();
      return SQLC.DB.getAll('student_skills').then(function (rows) {
        var byId = {};
        rows.forEach(function (r) {
          if (r.student_id === studentId) byId[r.skill_id] = r;
        });
        return SQLC.Config.SKILL_CATEGORIES.map(function (cat) {
          var rec = byId[cat.id] || {
            id: skillDocId(studentId, cat.id),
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
          };
          return Object.assign({}, rec, { meta: cat });
        });
      });
    },

    /**
     * Record assessment results across one or more skills.
     * skillBreakdown: { [skillId]: { correct, total, missedItems: [{key, label}] } }
     */
    recordAssessment: function (assessmentType, skillBreakdown, studentId) {
      studentId = studentId || getStudentId();
      var self = this;
      var thresholds = SQLC.Config.THRESHOLDS;

      return self.getAllSkills(studentId).then(function (currentSkills) {
        var skillMap = {};
        currentSkills.forEach(function (s) { skillMap[s.skill_id] = Object.assign({}, s); delete skillMap[s.skill_id].meta; });

        var updates = [];
        var perSkillScores = {};
        var totalCorrect = 0;
        var totalQuestions = 0;

        Object.keys(skillBreakdown || {}).forEach(function (skillId) {
          var b = skillBreakdown[skillId];
          if (!b || !b.total) return;

          var rec = skillMap[skillId] || {
            id: skillDocId(studentId, skillId),
            student_id: studentId,
            skill_id: skillId,
            score: 0,
            attempts: 0,
            correct_count: 0,
            total_questions: 0,
            status: 'available',
            difficulty: 'easy',
            mistakes: {},
            last_assessed_at: null
          };

          var sessionPct = Math.round((b.correct / b.total) * 100);
          perSkillScores[skillId] = sessionPct;
          totalCorrect += b.correct;
          totalQuestions += b.total;

          // Weighted smoothing so improvement matters while retaining prior context
          rec.score = rec.attempts === 0
            ? sessionPct
            : Math.round((rec.score * 0.35) + (sessionPct * 0.65));

          rec.attempts += 1;
          rec.correct_count += b.correct;
          rec.total_questions += b.total;
          rec.last_assessed_at = new Date().toISOString();

          // Track recurring mistakes
          rec.mistakes = rec.mistakes || {};
          (b.missedItems || []).forEach(function (m) {
            var key = m.key || m.label;
            if (!key) return;
            if (!rec.mistakes[key]) {
              rec.mistakes[key] = { key: key, label: m.label || key, count: 0, last_at: null };
            }
            rec.mistakes[key].count += 1;
            rec.mistakes[key].last_at = new Date().toISOString();
          });

          // Determine status & adaptive difficulty
          if (rec.score < thresholds.REVISION_BELOW) {
            rec.status = 'needs_revision';
            rec.difficulty = 'easy';
          } else if (rec.score < thresholds.MASTERY_MIN) {
            rec.status = 'developing';
            rec.difficulty = 'medium';
          } else {
            rec.status = 'mastered';
            rec.difficulty = 'hard';
          }

          skillMap[skillId] = rec;
          updates.push(rec);
        });

        // Unlock dependent skills when all prerequisites are mastered
        SQLC.Config.SKILL_CATEGORIES.forEach(function (cat) {
          var rec = skillMap[cat.id];
          if (!rec || rec.status !== 'locked') return;
          var reqsMet = (cat.unlock_requires || []).every(function (reqId) {
            return skillMap[reqId] && skillMap[reqId].score >= thresholds.MASTERY_MIN && skillMap[reqId].attempts > 0;
          });
          if (reqsMet) {
            rec.status = 'available';
            updates.push(rec);
          }
        });

        var resultDoc = {
          id: makeId('ASM'),
          student_id: studentId,
          assessment_type: assessmentType,
          per_skill_scores: perSkillScores,
          total_correct: totalCorrect,
          total_questions: totalQuestions,
          created_at: new Date().toISOString()
        };

        // Deduplicate updates by id
        var uniqueUpdates = {};
        updates.forEach(function (u) { uniqueUpdates[u.id] = u; });
        var finalUpdates = Object.keys(uniqueUpdates).map(function (k) { return uniqueUpdates[k]; });

        return Promise.all([
          SQLC.DB.putMany('student_skills', finalUpdates),
          SQLC.DB.put('assessment_results', resultDoc)
        ]).then(function () {
          return self.getAllSkills(studentId).then(function (refreshedSkills) {
            var level = SQLC.AdaptiveEngine.calculateLevel(refreshedSkills);
            var profilePatch = { current_level: level.id };
            if (assessmentType === 'placement') profilePatch.placement_completed = true;
            return self.updateProfile(profilePatch, studentId).then(function () {
              SQLC.EventBus.emit('skills:updated', { skills: refreshedSkills, result: resultDoc });
              return { skills: refreshedSkills, result: resultDoc, level: level };
            });
          });
        });
      });
    },

    logPractice: function (payload, studentId) {
      studentId = studentId || getStudentId();
      var rec = {
        id: makeId('PRC'),
        student_id: studentId,
        module_id: payload.module_id || 'practice',
        skill_id: payload.skill_id || 'letter_recognition',
        activity_type: payload.activity_type || 'drill',
        score_pct: typeof payload.score_pct === 'number' ? payload.score_pct : null,
        items_count: payload.items_count || 0,
        created_at: new Date().toISOString()
      };
      return SQLC.DB.put('practice_records', rec).then(function (saved) {
        SQLC.EventBus.emit('practice:logged', saved);
        return saved;
      });
    },

    getPracticeHistory: function (studentId) {
      studentId = studentId || getStudentId();
      return SQLC.DB.getAll('practice_records').then(function (rows) {
        return rows
          .filter(function (r) { return r.student_id === studentId; })
          .sort(function (a, b) { return (b.created_at || '').localeCompare(a.created_at || ''); });
      });
    },

    getAssessmentHistory: function (studentId) {
      studentId = studentId || getStudentId();
      return SQLC.DB.getAll('assessment_results').then(function (rows) {
        return rows
          .filter(function (r) { return r.student_id === studentId; })
          .sort(function (a, b) { return (b.created_at || '').localeCompare(a.created_at || ''); });
      });
    },

    toggleBookmark: function (entityType, entityId, labelBn, labelEn, extra) {
      var id = 'BM__' + entityType + '__' + entityId;
      return SQLC.DB.get('bookmarks', id).then(function (existing) {
        if (existing) {
          return SQLC.DB.delete('bookmarks', id).then(function () {
            SQLC.EventBus.emit('bookmarks:updated', { action: 'removed', id: id });
            return { saved: false, id: id };
          });
        }
        var doc = {
          id: id,
          entity_type: entityType,
          entity_id: entityId,
          label_bn: labelBn,
          label_en: labelEn,
          extra: extra || {},
          created_at: new Date().toISOString()
        };
        return SQLC.DB.put('bookmarks', doc).then(function () {
          SQLC.EventBus.emit('bookmarks:updated', { action: 'added', doc: doc });
          return { saved: true, id: id, doc: doc };
        });
      });
    },

    getBookmarks: function () {
      return SQLC.DB.getAll('bookmarks').then(function (rows) {
        return rows.sort(function (a, b) { return (b.created_at || '').localeCompare(a.created_at || ''); });
      });
    }
  };
})(window);
