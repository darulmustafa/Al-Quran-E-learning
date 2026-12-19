/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/engines/assessment-engine.js
 * Purpose: Deterministic quiz generator & evaluator for Placement,
 *          LM-01 (Hijaiyah), LM-02 (Letter Forms), and LM-03 (Harakat).
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function pickDistractors(pool, correctItem, count) {
    var others = shuffle(pool.filter(function (x) { return x.id !== correctItem.id; }));
    return others.slice(0, count);
  }

  SQLC.AssessmentEngine = {
    getPlacementQuestions: function () {
      return (SQLC.Data.placementQuestions || []).map(function (q) {
        return Object.assign({}, q, { options: q.options.slice() });
      });
    },

    generateLetterQuiz: function (count, difficulty) {
      count = count || 8;
      var all = SQLC.Data.hijaiyahLetters || [];
      var filtered = difficulty === 'easy'
        ? all.filter(function (l) { return l.difficulty === 'easy'; })
        : (difficulty === 'medium' ? all.filter(function (l) { return l.difficulty !== 'hard'; }) : all);
      if (filtered.length < 4) filtered = all;

      return shuffle(filtered).slice(0, Math.min(count, filtered.length)).map(function (letter, idx) {
        var distractors = pickDistractors(all, letter, 3);
        var mode = idx % 2 === 0 ? 'glyph_to_name' : 'name_to_glyph';

        if (mode === 'glyph_to_name') {
          return {
            id: 'LQ-' + letter.id + '-' + idx,
            skill_id: 'letter_recognition',
            mistake_key: letter.id,
            mistake_label: letter.name_bn + ' (' + letter.glyph + ')',
            prompt_bn: 'এই আরবি হরফটির সঠিক নাম কী?',
            prompt_en: 'What is the name of this letter?',
            display_ar: letter.glyph,
            options: shuffle([letter].concat(distractors)).map(function (opt) {
              return { id: opt.id, label: opt.name_bn + ' (' + opt.name_en + ')', is_correct: opt.id === letter.id };
            }),
            explanation_bn: letter.glyph + ' হলো ' + letter.name_bn + '। ' + letter.tip_bn,
            explanation_en: letter.glyph + ' is ' + letter.name_en + '. ' + letter.tip_en
          };
        }
        return {
          id: 'LQ-' + letter.id + '-' + idx,
          skill_id: 'letter_recognition',
          mistake_key: letter.id,
          mistake_label: letter.name_bn + ' (' + letter.glyph + ')',
          prompt_bn: 'নিচের কোন হরফটি "' + letter.name_bn + '" (' + letter.name_en + ')?',
          prompt_en: 'Which letter is "' + letter.name_en + '"?',
          display_ar: '',
          options: shuffle([letter].concat(distractors)).map(function (opt) {
            return { id: opt.id, label: opt.glyph, is_correct: opt.id === letter.id, is_arabic: true };
          }),
          explanation_bn: letter.name_bn + ' হরফটি হলো ' + letter.glyph + '।',
          explanation_en: letter.name_en + ' is written ' + letter.glyph + '.'
        };
      });
    },

    generateFormsQuiz: function (count) {
      count = count || 8;
      var connecting = (SQLC.Data.hijaiyahLetters || []).filter(function (l) { return l.connects_to_next; });
      var posMeta = [
        { key: 'initial', bn: 'শুরুর রূপ (Initial)', en: 'Initial form' },
        { key: 'medial', bn: 'মাঝের রূপ (Medial)', en: 'Medial form' },
        { key: 'final', bn: 'শেষের রূপ (Final)', en: 'Final form' }
      ];

      return shuffle(connecting).slice(0, Math.min(count, connecting.length)).map(function (letter, idx) {
        var pos = posMeta[idx % posMeta.length];
        var distractors = pickDistractors(connecting, letter, 3);
        return {
          id: 'FQ-' + letter.id + '-' + idx,
          skill_id: 'letter_forms',
          mistake_key: letter.id,
          mistake_label: letter.name_bn + ' (' + pos.en + ')',
          prompt_bn: '"' + letter.name_bn + '" (' + letter.glyph + ') হরফের ' + pos.bn + ' কোনটি?',
          prompt_en: 'Which is the ' + pos.en + ' of "' + letter.name_en + '" (' + letter.glyph + ')?',
          display_ar: '',
          options: shuffle([letter].concat(distractors)).map(function (opt) {
            return {
              id: opt.id,
              label: opt.forms[pos.key],
              is_correct: opt.id === letter.id,
              is_arabic: true
            };
          }),
          explanation_bn: letter.name_bn + '-এর রূপ: একক ' + letter.forms.isolated + ' | শুরু ' + letter.forms.initial + ' | মধ্য ' + letter.forms.medial + ' | শেষ ' + letter.forms.final,
          explanation_en: letter.name_en + ' forms: ' + letter.forms.isolated + ' / ' + letter.forms.initial + ' / ' + letter.forms.medial + ' / ' + letter.forms.final
        };
      });
    },

    generateHarakatQuiz: function (count) {
      count = count || 8;
      var active = (SQLC.Data.harakatItems || []).filter(function (h) { return h.status === 'active'; });
      var pool = [];
      active.forEach(function (h) {
        (h.examples || []).forEach(function (ex) {
          pool.push({
            id: ex.id,
            harakat_id: h.id,
            harakat_bn: h.name_bn,
            harakat_en: h.name_en,
            letter_id: ex.letter_id,
            text: ex.text,
            sound_bn: ex.sound_bn,
            sound_en: ex.sound_en
          });
        });
      });

      return shuffle(pool).slice(0, Math.min(count, pool.length)).map(function (item, idx) {
        var sameLetterAll = pool.filter(function (p) { return p.letter_id === item.letter_id && p.id !== item.id; });
        var distractors = sameLetterAll.length >= 2
          ? sameLetterAll.slice(0, 2)
          : pickDistractors(pool, item, 2);
        var extra = pickDistractors(pool.filter(function (p) {
          return distractors.every(function (d) { return d.id !== p.id; });
        }), item, 1);

        var opts = shuffle([item].concat(distractors).concat(extra)).slice(0, 4);
        return {
          id: 'HQ-' + item.id + '-' + idx,
          skill_id: 'harakat_recognition',
          mistake_key: item.harakat_id,
          mistake_label: item.harakat_bn,
          prompt_bn: 'এই হরকতযুক্ত হরফটির সঠিক উচ্চারণ কোনটি?',
          prompt_en: 'How is this vowelized letter pronounced?',
          display_ar: item.text,
          options: opts.map(function (opt) {
            return {
              id: opt.id,
              label: opt.sound_bn + ' (' + opt.sound_en + ')',
              is_correct: opt.id === item.id
            };
          }),
          explanation_bn: item.text + ' — ' + item.harakat_bn + ', উচ্চারণ "' + item.sound_bn + '"।',
          explanation_en: item.text + ' has ' + item.harakat_en + ': pronounced "' + item.sound_en + '".'
        };
      });
    },

    /**
     * Evaluates an array of { question, selectedOptionId }.
     * Produces per-skill breakdown without discarding granular error information.
     */
    evaluate: function (answers) {
      var breakdown = {};
      var details = [];
      var totalCorrect = 0;

      (answers || []).forEach(function (entry) {
        var q = entry.question;
        var chosen = (q.options || []).find(function (o) { return o.id === entry.selectedOptionId; });
        var isCorrect = !!(chosen && chosen.is_correct);
        if (isCorrect) totalCorrect += 1;

        var skillId = q.skill_id || 'letter_recognition';
        if (!breakdown[skillId]) {
          breakdown[skillId] = { correct: 0, total: 0, missedItems: [] };
        }
        breakdown[skillId].total += 1;
        if (isCorrect) {
          breakdown[skillId].correct += 1;
        } else {
          breakdown[skillId].missedItems.push({
            key: q.mistake_key || q.id,
            label: q.mistake_label || q.display_ar || q.prompt_en
          });
        }

        details.push({
          question: q,
          selectedOptionId: entry.selectedOptionId,
          isCorrect: isCorrect
        });
      });

      return {
        totalCorrect: totalCorrect,
        totalQuestions: (answers || []).length,
        overallPct: (answers && answers.length) ? Math.round((totalCorrect / answers.length) * 100) : 0,
        breakdown: breakdown,
        details: details
      };
    }
  };
})(window);
