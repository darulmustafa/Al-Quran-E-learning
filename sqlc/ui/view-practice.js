/**
 * File: sqlc/ui/view-practice.js
 * Purpose: Interactive Practice Hub — Flashcards (Hijaiyah & Harakat),
 *          Letter Recognition Quiz, Letter Forms Quiz, and Harakat Quiz.
 */
(function (global) {
  'use strict';
  var SQLC = global.SQLC = global.SQLC || {};
  SQLC.Views = SQLC.Views || {};

  var state = {
    mode: 'hub', // 'hub' | 'flashcards_letters' | 'flashcards_harakat' | 'quiz'
    cardIdx: 0,
    cardFlipped: false,
    quizType: null,
    questions: [],
    qIdx: 0,
    answers: [],
    doneEval: null
  };

  function getFlashcards(kind) {
    if (kind === 'flashcards_harakat') {
      var list = [];
      (SQLC.Data.harakatItems || []).filter(function (h) { return h.status === 'active'; }).forEach(function (h) {
        (h.examples || []).forEach(function (ex) {
          list.push({
            front: ex.text,
            title: ex.sound_bn + ' (' + ex.sound_en + ')',
            sub: h.name_bn + ' — ' + h.sound_bn,
            tts: ex.text,
            audioRefId: 'AUD-' + ex.id
          });
        });
      });
      return list;
    }
    return (SQLC.Data.hijaiyahLetters || []).map(function (l) {
      return {
        front: l.glyph,
        title: l.name_bn + ' (' + l.name_en + ')',
        sub: l.makhraj_group + ': ' + l.makhraj_bn,
        tts: l.name_ar,
        audioRefId: l.audio_ref_id
      };
    });
  }

  SQLC.Views.practice = function (container, param) {
    var UI = SQLC.UI;
    var esc = UI.esc;

    if (param === 'LM-01') state.mode = 'hub';
    if (param === 'LM-02') state.mode = 'hub';
    if (param === 'LM-03') state.mode = 'hub';

    if (state.mode === 'flashcards_letters' || state.mode === 'flashcards_harakat') {
      var cards = getFlashcards(state.mode);
      var card = cards[state.cardIdx % cards.length];
      container.innerHTML =
        '<div class="flex-between mb-md">' +
          '<button type="button" class="btn btn-subtle btn-sm" id="btn-prac-back">← অনুশীলন হাব</button>' +
          '<span class="badge badge-primary">' + (state.cardIdx + 1) + ' / ' + cards.length + '</span>' +
        '</div>' +
        '<div class="flashcard" id="flashcard-box">' +
          '<div class="tiny muted mb-sm">' + (state.cardFlipped ? 'উত্তর ও ব্যাখ্যা' : 'উত্তর দেখতে কার্ডে ট্যাপ করুন') + '</div>' +
          '<div class="ar-display" style="font-size:calc(4rem * var(--arabic-scale));color:var(--color-primary-dark);line-height:1.3;">' + esc(card.front) + '</div>' +
          (state.cardFlipped
            ? '<div style="font-size:1.25rem;font-weight:700;margin-top:10px;color:var(--color-primary);">' + esc(card.title) + '</div>' +
              '<div class="small muted mt-sm">' + esc(card.sub) + '</div>'
            : '<div class="small muted mt-md">ট্যাপ করুন →</div>') +
        '</div>' +
        '<div class="flex-between mt-md">' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-fc-prev">← আগেরটি</button>' +
          '<button type="button" class="btn btn-gold btn-sm" id="btn-fc-tts">' + UI.icons.volume + ' শুনুন</button>' +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-fc-next">পরেরটি →</button>' +
        '</div>';

      document.getElementById('btn-prac-back').addEventListener('click', function () {
        state.mode = 'hub';
        SQLC.Views.practice(container);
      });
      document.getElementById('flashcard-box').addEventListener('click', function () {
        state.cardFlipped = !state.cardFlipped;
        SQLC.Views.practice(container);
      });
      document.getElementById('btn-fc-prev').addEventListener('click', function () {
        state.cardIdx = (state.cardIdx - 1 + cards.length) % cards.length;
        state.cardFlipped = false;
        SQLC.Views.practice(container);
      });
      document.getElementById('btn-fc-next').addEventListener('click', function () {
        state.cardIdx = (state.cardIdx + 1) % cards.length;
        state.cardFlipped = false;
        SQLC.Views.practice(container);
      });
      document.getElementById('btn-fc-tts').addEventListener('click', function () {
        UI.playWithFeedback(card.tts, card.audioRefId);
      });
      return Promise.resolve();
    }

    if (state.mode === 'quiz') {
      if (state.doneEval) {
        var ev = state.doneEval;
        var cls = ev.overallPct >= 80 ? 'notice-success' : ev.overallPct >= 60 ? 'notice-warning' : 'notice-danger';
        container.innerHTML =
          '<div class="card text-center">' +
            '<h2>অনুশীলন সম্পন্ন!</h2>' +
            '<div class="stat-value mt-md" style="font-size:2.4rem;">' + ev.overallPct + '%</div>' +
            '<p class="small muted">' + ev.totalCorrect + ' / ' + ev.totalQuestions + ' সঠিক</p>' +
            '<div class="notice ' + cls + ' mt-md">' +
              (ev.overallPct >= 80 ? 'অসাধারণ! আপনার দক্ষতা আপডেট হয়েছে।' : 'ভুল হওয়া প্রশ্নগুলো আবার দেখে অনুশীলন করুন।') +
            '</div>' +
            '<div class="flex-wrap mt-md" style="justify-content:center;">' +
              '<button type="button" class="btn btn-primary btn-sm" id="btn-quiz-hub">অনুশীলন হাবে ফিরুন</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-nav="progress">অগ্রগতি দেখুন</button>' +
            '</div>' +
          '</div>';
        document.getElementById('btn-quiz-hub').addEventListener('click', function () {
          state.mode = 'hub';
          state.doneEval = null;
          SQLC.Views.practice(container);
        });
        return Promise.resolve();
      }

      var q = state.questions[state.qIdx];
      var total = state.questions.length;
      container.innerHTML =
        '<div class="flex-between mb-sm">' +
          '<button type="button" class="btn btn-subtle btn-sm" id="btn-prac-back">← বাতিল</button>' +
          '<span class="badge badge-primary">প্রশ্ন ' + (state.qIdx + 1) + '/' + total + '</span>' +
        '</div>' +
        '<div class="card">' +
          '<div class="progress-track mb-md"><div class="progress-fill" style="width:' + Math.round((state.qIdx / total) * 100) + '%"></div></div>' +
          '<h3 style="font-size:1.05rem;">' + esc(q.prompt_bn) + '</h3>' +
          '<div class="en-sub">' + esc(q.prompt_en) + '</div>' +
          (q.display_ar ? '<div class="text-center mt-md mb-sm"><span class="ar-display" style="font-size:calc(3.2rem * var(--arabic-scale));color:var(--color-primary-dark);">' + esc(q.display_ar) + '</span></div>' : '') +
          '<div class="quiz-options ' + (q.options.every(function (o) { return o.is_arabic; }) ? 'two-col' : '') + '">' +
            q.options.map(function (opt) {
              return '<button type="button" class="quiz-option ' + (opt.is_arabic ? 'ar-opt' : '') + '" data-p-opt="' + esc(opt.id) + '">' + esc(opt.label) + '</button>';
            }).join('') +
          '</div>' +
          '<div id="prac-fb" class="mt-md"></div>' +
        '</div>';

      document.getElementById('btn-prac-back').addEventListener('click', function () {
        state.mode = 'hub';
        SQLC.Views.practice(container);
      });

      container.querySelectorAll('[data-p-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var oid = btn.getAttribute('data-p-opt');
          var correctOpt = q.options.find(function (o) { return o.is_correct; });
          var ok = correctOpt && correctOpt.id === oid;
          container.querySelectorAll('[data-p-opt]').forEach(function (b) {
            b.disabled = true;
            if (correctOpt && b.getAttribute('data-p-opt') === correctOpt.id) b.classList.add('correct');
            else if (b.getAttribute('data-p-opt') === oid && !ok) b.classList.add('wrong');
          });
          state.answers.push({ question: q, selectedOptionId: oid });
          document.getElementById('prac-fb').innerHTML =
            '<div class="notice ' + (ok ? 'notice-success' : 'notice-danger') + '">' +
              '<strong>' + (ok ? 'সঠিক!' : 'ভুল হয়েছে।') + '</strong> ' + esc(q.explanation_bn) +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-sm mt-sm" id="btn-p-next">' +
              (state.qIdx < total - 1 ? 'পরবর্তী প্রশ্ন →' : 'ফলাফল সংরক্ষণ করুন') +
            '</button>';
          document.getElementById('btn-p-next').addEventListener('click', function () {
            if (state.qIdx < total - 1) {
              state.qIdx += 1;
              SQLC.Views.practice(container);
            } else {
              var ev = SQLC.AssessmentEngine.evaluate(state.answers);
              state.doneEval = ev;
              SQLC.SkillTracker.recordAssessment('practice_' + state.quizType, ev.breakdown).then(function () {
                return SQLC.SkillTracker.logPractice({
                  module_id: state.quizType === 'letters' ? 'LM-01' : state.quizType === 'forms' ? 'LM-02' : 'LM-03',
                  skill_id: state.quizType === 'letters' ? 'letter_recognition' : state.quizType === 'forms' ? 'letter_forms' : 'harakat_recognition',
                  activity_type: 'quiz',
                  score_pct: ev.overallPct,
                  items_count: ev.totalQuestions
                });
              }).then(function () {
                SQLC.Views.practice(container);
              });
            }
          });
        });
      });
      return Promise.resolve();
    }

    // Practice Hub
    container.innerHTML =
      '<h1 style="font-size:1.35rem;color:var(--color-primary-dark);">' + UI.bi('অনুশীলন কেন্দ্র', 'Practice Hub', true) + '</h1>' +
      '<p class="small muted mb-md">' + UI.bi('প্রতিটি অনুশীলন আপনার স্কিল স্কোর ও ভুলের তালিকা স্বয়ংক্রিয়ভাবে হালনাগাদ করে।', 'Every drill updates your skill scores and recurring mistake tracker.', false) + '</p>' +

      '<div class="grid-2">' +
        '<div class="card">' +
          '<span class="badge badge-primary">LM-01</span>' +
          '<h3 style="margin-top:8px;">হরফ ফ্ল্যাশকার্ড</h3>' +
          '<p class="small muted mt-sm">২৯টি হিজাইয়া হরফ উল্টে নাম ও মাখরাজ মনে করার অনুশীলন।</p>' +
          '<button type="button" class="btn btn-primary btn-sm mt-md" data-start-prac="fc_letters">শুরু করুন</button>' +
        '</div>' +
        '<div class="card">' +
          '<span class="badge badge-primary">LM-03</span>' +
          '<h3 style="margin-top:8px;">হরকত ফ্ল্যাশকার্ড</h3>' +
          '<p class="small muted mt-sm">যবর (بَ), যের (بِ) এবং পেশ (بُ) চিহ্ন ও উচ্চারণ অনুশীলন।</p>' +
          '<button type="button" class="btn btn-primary btn-sm mt-md" data-start-prac="fc_harakat">শুরু করুন</button>' +
        '</div>' +
        '<div class="card card-gold">' +
          '<span class="badge badge-available">কুইজ • ৮ প্রশ্ন</span>' +
          '<h3 style="margin-top:8px;">হরফ চেনার কুইজ</h3>' +
          '<p class="small muted mt-sm">নাম থেকে হরফ এবং হরফ থেকে নাম চিহ্নিত করুন।</p>' +
          '<button type="button" class="btn btn-gold btn-sm mt-md" data-start-prac="quiz_letters">কুইজ শুরু</button>' +
        '</div>' +
        '<div class="card card-gold">' +
          '<span class="badge badge-available">কুইজ • ৮ প্রশ্ন</span>' +
          '<h3 style="margin-top:8px;">হরফের যুক্ত রূপ কুইজ</h3>' +
          '<p class="small muted mt-sm">শুরু, মধ্য ও শেষের রূপ সঠিকভাবে শনাক্ত করুন।</p>' +
          '<button type="button" class="btn btn-gold btn-sm mt-md" data-start-prac="quiz_forms">কুইজ শুরু</button>' +
        '</div>' +
        '<div class="card card-gold">' +
          '<span class="badge badge-available">কুইজ • ৮ প্রশ্ন</span>' +
          '<h3 style="margin-top:8px;">হরকত (যবর/যের/পেশ) কুইজ</h3>' +
          '<p class="small muted mt-sm">সংক্ষিপ্ত স্বরচিহ্নযুক্ত হরফের সঠিক উচ্চারণ নির্বাচন করুন।</p>' +
          '<button type="button" class="btn btn-gold btn-sm mt-md" data-start-prac="quiz_harakat">কুইজ শুরু</button>' +
        '</div>' +
      '</div>';

    container.querySelectorAll('[data-start-prac]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-start-prac');
        state.doneEval = null;
        if (act === 'fc_letters') { state.mode = 'flashcards_letters'; state.cardIdx = 0; state.cardFlipped = false; }
        else if (act === 'fc_harakat') { state.mode = 'flashcards_harakat'; state.cardIdx = 0; state.cardFlipped = false; }
        else if (act === 'quiz_letters') { state.mode = 'quiz'; state.quizType = 'letters'; state.questions = SQLC.AssessmentEngine.generateLetterQuiz(8); state.qIdx = 0; state.answers = []; }
        else if (act === 'quiz_forms') { state.mode = 'quiz'; state.quizType = 'forms'; state.questions = SQLC.AssessmentEngine.generateFormsQuiz(8); state.qIdx = 0; state.answers = []; }
        else if (act === 'quiz_harakat') { state.mode = 'quiz'; state.quizType = 'harakat'; state.questions = SQLC.AssessmentEngine.generateHarakatQuiz(8); state.qIdx = 0; state.answers = []; }
        SQLC.Views.practice(container);
      });
    });

    return Promise.resolve();
  };
})(window);
