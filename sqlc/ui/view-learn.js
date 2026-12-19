/**
 * File: sqlc/ui/view-learn.js
 * Purpose: Learn Quran view — LM-01..LM-12 curriculum overview plus full interactive
 *          7-step workflow for active Phase 1 modules (LM-01, LM-02, LM-03).
 */
(function (global) {
  'use strict';
  var SQLC = global.SQLC = global.SQLC || {};
  SQLC.Views = SQLC.Views || {};

  var state = {
    activeModuleId: null,
    activeStep: 'explanation',
    quizQuestions: null,
    quizIndex: 0,
    quizAnswers: [],
    lastEval: null,
    lastResult: null,
    bookmarkSet: {}
  };

  function openLetterModal(letter, isBookmarked, onRefresh) {
    var UI = SQLC.UI;
    var esc = UI.esc;
    var body =
      '<div class="text-center mb-md">' +
        '<div class="ar-display" style="font-size:calc(3.6rem * var(--arabic-scale));color:var(--color-primary-dark);line-height:1.3;">' + esc(letter.glyph) + '</div>' +
        '<div style="font-size:1.15rem;font-weight:700;">' + esc(letter.name_bn) + ' • ' + esc(letter.name_en) + '</div>' +
        '<div class="ar-text muted" style="font-size:1.25rem;">' + esc(letter.name_ar) + '</div>' +
      '</div>' +
      '<div class="forms-grid mb-md">' +
        '<div class="form-box"><div class="glyph">' + esc(letter.forms.isolated) + '</div><div class="lbl">একক</div></div>' +
        '<div class="form-box"><div class="glyph">' + esc(letter.forms.initial) + '</div><div class="lbl">শুরু</div></div>' +
        '<div class="form-box"><div class="glyph">' + esc(letter.forms.medial) + '</div><div class="lbl">মাঝে</div></div>' +
        '<div class="form-box"><div class="glyph">' + esc(letter.forms.final) + '</div><div class="lbl">শেষে</div></div>' +
      '</div>' +
      '<div class="card card-muted mb-sm">' +
        '<div class="small"><strong>মাখরাজ (' + esc(letter.makhraj_group) + '):</strong> ' + esc(letter.makhraj_bn) + '</div>' +
        '<div class="en-sub mt-sm">' + esc(letter.makhraj_en) + '</div>' +
      '</div>' +
      '<div class="card mb-sm">' +
        '<div class="small"><strong>উচ্চারণ নির্দেশনা:</strong> ' + esc(letter.tip_bn) + '</div>' +
        '<div class="small mt-sm"><strong>হরকত উদাহরণ:</strong> <span class="ar-text" style="font-size:1.35rem;">' + esc(letter.harakat_note_bn) + '</span></div>' +
        '<div class="small mt-sm"><strong>কুরআনিক শব্দ:</strong> <span class="ar-text" style="font-size:1.55rem;color:var(--color-primary);">' + esc(letter.example_word) + '</span> — ' + esc(letter.example_word_meaning_bn) + '</div>' +
      '</div>' +
      '<div class="flex-wrap mt-md">' +
        '<button type="button" class="btn btn-primary btn-sm" id="modal-play-letter">' + UI.icons.volume + ' <span>' + (SQLC.AudioService.getAllAudioSlots().some(function (a) { return a.id === letter.audio_ref_id && a.url; }) ? 'অডিও শুনুন (MP3)' : 'TTS প্রিভিউ শুনুন') + '</span></button>' +
        '<button type="button" class="btn btn-gold btn-sm" id="modal-bookmark-letter">' + UI.icons.star + ' <span>' + (isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন') + '</span></button>' +
      '</div>' +
      '<div class="tiny muted mt-sm">* দ্রষ্টব্য: সঠিক মাখরাজ ও তাজবীদের জন্য অভিজ্ঞ কুরআন শিক্ষকের কাছ থেকে সরাসরি উচ্চারণ যাচাই করুন।</div>';

    UI.showModal(letter.id + ' — ' + letter.name_bn, body);

    document.getElementById('modal-play-letter').addEventListener('click', function () {
      UI.playWithFeedback(letter.name_ar, letter.audio_ref_id);
    });
    document.getElementById('modal-bookmark-letter').addEventListener('click', function () {
      SQLC.SkillTracker.toggleBookmark('letter', letter.id, letter.name_bn + ' (' + letter.glyph + ')', letter.name_en, { glyph: letter.glyph })
        .then(function (r) {
          UI.toast(r.saved ? 'বুকমার্কে সংরক্ষিত হয়েছে' : 'বুকমার্ক থেকে সরানো হয়েছে');
          UI.closeModal();
          if (onRefresh) onRefresh();
        });
    });
  }

  function renderModuleList(container, modProgress, skills) {
    var UI = SQLC.UI;
    var esc = UI.esc;
    var modules = SQLC.LearningEngine.getModules();
    var skillMap = {};
    skills.forEach(function (s) { skillMap[s.skill_id] = s; });

    var html =
      '<div class="flex-between mb-md">' +
        '<div>' +
          '<h1 style="font-size:1.35rem;color:var(--color-primary-dark);">' + UI.bi('কুরআন শেখার মডিউলসমূহ', 'Learn Quran Curriculum', true) + '</h1>' +
          '<p class="small muted">' + UI.bi('LM-01 থেকে LM-12 পর্যন্ত ধারাবাহিক ও অ্যাডাপ্টিভ পাঠ্যক্রম।', 'Sequential 12-module curriculum with 7 learning steps each.', false) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="notice notice-info mb-md">' +
        'ফেজ ১-এ <strong>LM-01 (হরফ)</strong>, <strong>LM-02 (যুক্ত রূপ)</strong> ও <strong>LM-03 (হরকত: যবর, যের, পেশ)</strong> সম্পূর্ণ সক্রিয়। বাকি মডিউলগুলো প্রিভিউ/পরিকল্পিত হিসেবে যুক্ত রয়েছে।' +
      '</div>' +
      '<div class="grid-2">';

    modules.forEach(function (m) {
      var prog = modProgress[m.id];
      var doneCount = prog ? (prog.completed_steps || []).length : 0;
      var pct = Math.round((doneCount / 7) * 100);
      var statusBadge = m.status === 'active'
        ? '<span class="badge badge-mastered">ফেজ ১ সক্রিয়</span>'
        : m.status === 'preview'
          ? '<span class="badge badge-available">প্রিভিউ</span>'
          : '<span class="badge badge-locked">পরিকল্পিত (ফেজ ২)</span>';

      html +=
        '<div class="card">' +
          '<div class="flex-between">' +
            '<span class="badge badge-primary">' + esc(m.id) + '</span>' +
            statusBadge +
          '</div>' +
          '<h3 style="font-size:1.03rem;margin-top:9px;color:var(--color-primary-dark);">' + esc(m.title_bn) + '</h3>' +
          '<div class="en-sub">' + esc(m.title_en) + '</div>' +
          '<p class="small muted mt-sm">' + esc(m.subtitle_bn) + '</p>' +
          (m.status === 'active'
            ? '<div class="mt-md">' +
                '<div class="flex-between tiny muted mb-sm"><span>' + doneCount + '/7 ধাপ সম্পন্ন</span><span>' + pct + '%</span></div>' +
                '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
              '</div>'
            : '') +
          '<div class="mt-md">' +
            '<button type="button" class="btn ' + (m.status === 'active' ? 'btn-primary' : 'btn-outline') + ' btn-sm btn-block" data-open-module="' + esc(m.id) + '">' +
              (m.status === 'active' ? (pct > 0 ? 'মডিউল চালিয়ে যান' : 'পাঠ শুরু করুন') : 'বিবরণ ও প্রিভিউ দেখুন') +
            '</button>' +
          '</div>' +
        '</div>';
    });

    html += '</div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-open-module]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeModuleId = btn.getAttribute('data-open-module');
        state.activeStep = 'explanation';
        state.quizQuestions = null;
        state.lastEval = null;
        SQLC.Views.learn(container, state.activeModuleId);
      });
    });
  }

  function renderStepContent(mod, stepId, prog) {
    var UI = SQLC.UI;
    var esc = UI.esc;
    var letters = SQLC.Data.hijaiyahLetters || [];
    var harakat = (SQLC.Data.harakatItems || []).filter(function (h) { return h.status === 'active'; });

    if (stepId === 'explanation') {
      if (mod.id === 'LM-01') {
        return '<div class="card">' +
          '<h3 style="color:var(--color-primary-dark);">১. ব্যাখ্যা: হিজাইয়া হরফ পরিচিতি</h3>' +
          '<p class="small mt-sm">আরবি ভাষায় মৌলিক হরফ ২৮টি; হামযাকে (ء) আলাদা ধরলে মোট ২৯টি হরফ শেখানো হয়। কুরআন ডান দিক থেকে বাম দিকে পড়তে হয়। প্রতিটি হরফের নিজস্ব নাম, আকৃতি (নুক্তাসহ/ছাড়া) এবং উচ্চারণস্থল (মাখরাজ) রয়েছে।</p>' +
          '<div class="grid-2 mt-md">' +
            '<div class="card card-muted"><strong class="small">প্রধান ৫টি মাখরাজ অঞ্চল:</strong><ul class="small" style="padding-left:18px;margin:6px 0 0;"><li>আল-জাওফ (মুখগহ্বর)</li><li>আল-হালক্ব (কণ্ঠনালী: ء ه ع ح غ خ)</li><li>আল-লিসান (জিহ্বা)</li><li>আশ-শাফাতান (দুই ঠোঁট: ف ب م و)</li><li>আল-খাইশূম (নাসিকা — গুন্নাহ)</li></ul></div>' +
            '<div class="card card-muted"><strong class="small">শিক্ষণ টিপস:</strong><ul class="small" style="padding-left:18px;margin:6px 0 0;"><li>সদৃশ হরফগুলোর নুক্তার সংখ্যা ও অবস্থান লক্ষ্য করুন (ب ت ث / ج ح خ / س ش)।</li><li>মোটা ও পাতলা হরফ (যেমন: ص বনাম س, ق বনাম ك) আলাদাভাবে চর্চা করুন।</li></ul></div>' +
          '</div>' +
          '<div class="mt-md"><button type="button" class="btn btn-primary btn-sm" data-complete-step="explanation">এই ধাপ সম্পন্ন করে উদাহরণে যান →</button></div>' +
        '</div>';
      }
      if (mod.id === 'LM-02') {
        return '<div class="card">' +
          '<h3 style="color:var(--color-primary-dark);">১. ব্যাখ্যা: হরফের যুক্ত রূপ</h3>' +
          '<p class="small mt-sm">কুরআনের শব্দে আরবি হরফগুলো সাধারণত পরস্পরের সাথে যুক্ত হয়ে থাকে। অবস্থানের কারণে প্রতিটি হরফের ৪টি রূপ থাকতে পারে: <strong>একক (Isolated)</strong>, <strong>শুরু (Initial)</strong>, <strong>মাঝে (Medial)</strong> এবং <strong>শেষে (Final)</strong>।</p>' +
          '<div class="notice notice-warning mt-md"><strong>মনে রাখবেন — ৬টি হরফ পরের হরফের সাথে যুক্ত হয় না:</strong> ' +
            '<span class="ar-text" style="font-size:1.55rem;margin-left:8px;">ا د ذ ر ز و</span> (এগুলো কেবল আগের হরফের সাথে যুক্ত হতে পারে)।</div>' +
          '<div class="mt-md"><button type="button" class="btn btn-primary btn-sm" data-complete-step="explanation">উদাহরণ দেখুন →</button></div>' +
        '</div>';
      }
      // LM-03
      return '<div class="card">' +
        '<h3 style="color:var(--color-primary-dark);">১. ব্যাখ্যা: হরকত (যবর, যের, পেশ)</h3>' +
        '<p class="small mt-sm">হরফকে ধ্বনি বা উচ্চারণ দেওয়ার জন্য হরকত ব্যবহার করা হয়। মৌলিক হরকত ৩টি — প্রতিটি সংক্ষিপ্ত (১ হরকত মাত্রা), টেনে পড়া যাবে না:</p>' +
        '<div class="grid-3 mt-md">' +
          harakat.map(function (h) {
            return '<div class="card card-muted text-center">' +
              '<div class="ar-display" style="color:var(--color-primary-dark);">' + esc(h.display_on_carrier) + '</div>' +
              '<strong>' + esc(h.name_bn) + '</strong>' +
              '<div class="tiny muted mt-sm">' + esc(h.position_bn) + '</div>' +
              '<div class="tiny mt-sm" style="color:var(--color-primary);">' + esc(h.sound_bn) + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="notice notice-info mt-md"><strong>নোট (কেন ৮৭-এর বদলে ৮৪টি পূর্ণ হরকত?):</strong> আলিফ (ا) নিজে হরকত নেয় না; আলিফে যবর/যের/পেশ দিলে সেটি হামযা (<span class="ar-text">أَ / إِ / أُ</span>) হিসেবে উচ্চারিত হয়। তাই পুনরাবৃত্তি ছাড়াই ২৮টি হরকতযোগ্য হরফ × ৩ = <strong>৮৪টি পূর্ণ হরকত উদাহরণ ও অডিও স্লট</strong> যুক্ত করা হয়েছে!</div>' +
        '<div class="mt-md"><button type="button" class="btn btn-primary btn-sm" data-complete-step="explanation">ভিজ্যুয়াল উদাহরণে যান →</button></div>' +
      '</div>';
    }

    if (stepId === 'visual') {
      if (mod.id === 'LM-01') {
        return '<div class="card">' +
          '<div class="flex-between mb-sm"><h3>২. ভিজ্যুয়াল উদাহরণ: ২৯টি হরফ</h3><span class="tiny muted">যে কোনো হরফে ট্যাপ করুন</span></div>' +
          '<div class="letters-grid">' +
            letters.map(function (l) {
              var bm = !!state.bookmarkSet['BM__letter__' + l.id];
              return '<button type="button" class="letter-tile ' + (bm ? 'bookmarked' : '') + '" data-letter-id="' + esc(l.id) + '">' +
                '<span class="letter-glyph">' + esc(l.glyph) + '</span>' +
                '<span class="letter-name">' + esc(l.name_bn) + '</span>' +
                '<span class="tiny muted">' + esc(l.name_en) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
          '<div class="mt-md"><button type="button" class="btn btn-primary btn-sm" data-complete-step="visual">অডিও ধাপে যান →</button></div>' +
        '</div>';
      }
      if (mod.id === 'LM-02') {
        return '<div class="card">' +
          '<h3>২. ভিজ্যুয়াল উদাহরণ: একক → শুরু → মধ্য → শেষ</h3>' +
          '<p class="tiny muted mb-md">ডান থেকে বামে পড়ুন।</p>' +
          '<div class="grid-2">' +
            letters.slice(0, 28).map(function (l) {
              return '<div class="card card-muted" style="padding:12px;">' +
                '<div class="flex-between mb-sm">' +
                  '<strong>' + esc(l.name_bn) + ' <span class="en-sub">(' + esc(l.name_en) + ')</span></strong>' +
                  '<span class="badge ' + (l.connects_to_next ? 'badge-primary' : 'badge-available') + '">' + (l.connects_to_next ? 'যুক্ত হয়' : 'পরেরটিতে যুক্ত হয় না') + '</span>' +
                '</div>' +
                '<div class="forms-grid">' +
                  '<div class="form-box"><div class="glyph">' + esc(l.forms.isolated) + '</div><div class="lbl">একক</div></div>' +
                  '<div class="form-box"><div class="glyph">' + esc(l.forms.initial) + '</div><div class="lbl">শুরু</div></div>' +
                  '<div class="form-box"><div class="glyph">' + esc(l.forms.medial) + '</div><div class="lbl">মাঝে</div></div>' +
                  '<div class="form-box"><div class="glyph">' + esc(l.forms.final) + '</div><div class="lbl">শেষে</div></div>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<div class="mt-md"><button type="button" class="btn btn-primary btn-sm" data-complete-step="visual">অডিও ধাপে যান →</button></div>' +
        '</div>';
      }
      // LM-03
      return '<div class="card">' +
        '<h3>২. ভিজ্যুয়াল উদাহরণ: হরকতসহ পঠন</h3>' +
        harakat.map(function (h) {
          return '<div class="card card-muted mt-md">' +
            '<div class="flex-between"><strong>' + esc(h.name_bn) + ' (' + esc(h.name_en) + ')</strong><span class="ar-text" style="font-size:1.5rem;">' + esc(h.display_on_carrier) + '</span></div>' +
            '<p class="small muted mt-sm">' + esc(h.explanation_bn) + '</p>' +
            '<div class="letters-grid mt-sm">' +
              h.examples.map(function (ex) {
                return '<button type="button" class="letter-tile" data-tts="' + esc(ex.text) + '" data-audio-id="AUD-' + esc(ex.id) + '">' +
                  '<span class="letter-glyph">' + esc(ex.text) + '</span>' +
                  '<span class="letter-name">' + esc(ex.sound_bn) + '</span>' +
                  '<span class="tiny muted">' + esc(ex.sound_en) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
            '<div class="mt-md"><strong class="small">ছোট শব্দ অনুশীলন:</strong>' +
              '<div class="grid-3 mt-sm">' +
                h.practice_words.map(function (pw) {
                  return '<div class="card text-center" style="padding:10px;">' +
                    '<div class="ar-display" style="font-size:calc(1.75rem * var(--arabic-scale));color:var(--color-primary);">' + esc(pw.word) + '</div>' +
                    '<div class="tiny muted">' + esc(pw.breakdown) + '</div>' +
                    '<div class="small"><strong>' + esc(pw.sound_bn) + '</strong></div>' +
                    '<div class="tiny muted">' + esc(pw.meaning_bn) + '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
        '<div class="mt-md"><button type="button" class="btn btn-primary btn-sm" data-complete-step="visual">অডিও ধাপে যান →</button></div>' +
      '</div>';
    }

    if (stepId === 'audio') {
      var cap = SQLC.AudioService.getCapability();
      if (mod.id === 'LM-01' || mod.id === 'LM-02') {
        return '<div class="card">' +
          '<h3>৩. রেফারেন্স অডিও (২৯টি হরফের MP3)</h3>' +
          '<div class="notice notice-success mt-sm">' +
            '<strong>সক্রিয়:</strong> ২৯টি হিজাইয়া হরফের আসল MP3 অডিও যুক্ত হয়েছে। যে কোনো হরফে ট্যাপ করে শুনুন (Settings থেকে একবারে অফলাইনে ক্যাশও করতে পারবেন)।' +
          '</div>' +
          '<div class="letters-grid mt-md">' +
            letters.map(function (l) {
              return '<button type="button" class="letter-tile" data-tts="' + esc(l.name_ar) + '" data-audio-id="' + esc(l.audio_ref_id) + '">' +
                '<span class="letter-glyph">' + esc(l.glyph) + '</span>' +
                '<span class="letter-name">' + esc(l.name_bn) + '</span>' +
                '<span class="tiny" style="color:var(--color-primary);">' + UI.icons.volume + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
          '<div class="mt-md"><button type="button" class="btn btn-primary btn-sm" data-complete-step="audio">অনুশীলন ধাপে যান →</button></div>' +
        '</div>';
      }

      var samples = [
        { label: 'Fatha (যবর): بَ تَ جَ', text: 'بَ تَ جَ' },
        { label: 'Kasra (যের): بِ تِ حِ', text: 'بِ تِ حِ' },
        { label: 'Damma (পেশ): بُ تُ جُ', text: 'بُ تُ جُ' }
      ];

      return '<div class="card">' +
        '<h3>৩. রেফারেন্স অডিও (হরকত)</h3>' +
        '<div class="notice notice-warning mt-sm">' +
          '<strong>স্বচ্ছতা বিজ্ঞপ্তি:</strong> হরকতের ৮৪টি MP3 স্লট প্রস্তুত আছে তবে এখনো আপলোড হয়নি। আপাতত ডিভাইস <strong>Web Speech TTS</strong> প্রিভিউ চেষ্টা করবে। ' +
          'ডিভাইস অবস্থা: ' + (cap.hasArabicTtsVoice ? 'আরবি TTS ভয়েস পাওয়া গেছে (' + esc(cap.arabicVoiceName) + ')' : 'নির্দিষ্ট আরবি TTS ভয়েস পাওয়া যায়নি।') +
        '</div>' +
        '<div class="mt-md">' +
          samples.map(function (s) {
            return '<div class="list-item">' +
              '<div><strong class="ar-text" style="font-size:1.3rem;">' + esc(s.label) + '</strong></div>' +
              '<button type="button" class="btn btn-outline btn-sm" data-tts="' + esc(s.text) + '">' + UI.icons.volume + ' শুনুন</button>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="mt-md"><button type="button" class="btn btn-primary btn-sm" data-complete-step="audio">অনুশীলন ধাপে যান →</button></div>' +
      '</div>';
    }

    if (stepId === 'practice') {
      return '<div class="card">' +
        '<h3>৪. অনুশীলন (Practice)</h3>' +
        '<p class="small muted mt-sm">মূল্যায়নের আগে ফ্ল্যাশকার্ড বা ড্রিল করে নিজেকে ঝালিয়ে নিন।</p>' +
        '<div class="flex-wrap mt-md">' +
          '<button type="button" class="btn btn-gold btn-sm" data-nav="practice" data-param="' + esc(mod.id) + '">ইন্টারেক্টিভ ফ্ল্যাশকার্ড ও কুইজে যান</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-complete-step="practice">মূল্যায়ন (Assessment) শুরু করুন →</button>' +
        '</div>' +
      '</div>';
    }

    if (stepId === 'assessment') {
      if (!state.quizQuestions) {
        return '<div class="card text-center">' +
          '<h3>৫. মডিউল মূল্যায়ন (' + esc(mod.id) + ')</h3>' +
          '<p class="small muted mt-sm">৮টি প্রশ্নের একটি সংক্ষিপ্ত মূল্যায়ন। ৮০%+ স্কোর হলে দক্ষতা অর্জিত (Mastered) হিসেবে গণ্য হবে এবং পরবর্তী দক্ষতা আনলক হবে।</p>' +
          '<button type="button" class="btn btn-primary mt-md" id="btn-start-mod-quiz">মূল্যায়ন শুরু করুন</button>' +
        '</div>';
      }
      var q = state.quizQuestions[state.quizIndex];
      var total = state.quizQuestions.length;
      return '<div class="card">' +
        '<div class="flex-between mb-sm"><span class="badge badge-primary">প্রশ্ন ' + (state.quizIndex + 1) + '/' + total + '</span><span class="tiny muted">' + esc(mod.id) + '</span></div>' +
        '<div class="progress-track mb-md"><div class="progress-fill" style="width:' + Math.round(((state.quizIndex) / total) * 100) + '%"></div></div>' +
        '<h3 style="font-size:1.05rem;">' + esc(q.prompt_bn) + '</h3>' +
        '<div class="en-sub">' + esc(q.prompt_en) + '</div>' +
        (q.display_ar ? '<div class="text-center mt-md mb-sm"><span class="ar-display" style="font-size:calc(3.1rem * var(--arabic-scale));color:var(--color-primary-dark);">' + esc(q.display_ar) + '</span></div>' : '') +
        '<div class="quiz-options ' + (q.options.every(function (o) { return o.is_arabic; }) ? 'two-col' : '') + '">' +
          q.options.map(function (opt) {
            return '<button type="button" class="quiz-option ' + (opt.is_arabic ? 'ar-opt' : '') + '" data-quiz-opt="' + esc(opt.id) + '">' + esc(opt.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="mod-quiz-feedback" class="mt-md"></div>' +
      '</div>';
    }

    if (stepId === 'feedback') {
      if (!state.lastEval) {
        return '<div class="card">' +
          '<h3>৬. ফিডব্যাক (Feedback)</h3>' +
          '<p class="small muted mt-sm">মূল্যায়ন (Step 5) সম্পন্ন করলে এখানে প্রতিটি ভুল ও সংশোধনের পরামর্শ দেখা যাবে।</p>' +
          '<button type="button" class="btn btn-outline btn-sm mt-md" data-goto-step="assessment">মূল্যায়নে যান</button>' +
        '</div>';
      }
      var ev = state.lastEval;
      var msgCls = ev.overallPct >= 80 ? 'notice-success' : ev.overallPct >= 60 ? 'notice-warning' : 'notice-danger';
      var msgText = ev.overallPct >= 80
        ? 'মাশাআল্লাহ! আপনি এই মডিউলে দক্ষতা অর্জন করেছেন (' + ev.overallPct + '%)।'
        : ev.overallPct >= 60
          ? 'ভালো চেষ্টা (' + ev.overallPct + '%)! ৮০%+ পেতে ভুল প্রশ্নগুলো আরেকবার অনুশীলন করুন।'
          : 'রিভিশন প্রয়োজন (' + ev.overallPct + '%)। উদাহরণ ধাপে ফিরে গিয়ে সহজভাবে আবার অনুশীলন করুন।';

      return '<div class="card">' +
        '<h3>৬. বিস্তারিত ফিডব্যাক</h3>' +
        '<div class="notice ' + msgCls + ' mt-sm">' + esc(msgText) + ' (' + ev.totalCorrect + '/' + ev.totalQuestions + ')</div>' +
        '<div class="mt-md">' +
          ev.details.map(function (d, i) {
            return '<div class="list-item" style="align-items:flex-start;">' +
              '<div>' +
                '<div class="small"><strong>' + (i + 1) + '. ' + esc(d.question.prompt_bn) + '</strong> ' + (d.question.display_ar ? '<span class="ar-text" style="font-size:1.25rem;">' + esc(d.question.display_ar) + '</span>' : '') + '</div>' +
                '<div class="tiny muted mt-sm">' + esc(d.question.explanation_bn) + '</div>' +
              '</div>' +
              '<span class="badge ' + (d.isCorrect ? 'badge-mastered' : 'badge-revision') + '">' + (d.isCorrect ? 'সঠিক' : 'ভুল') + '</span>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="flex-wrap mt-md">' +
          '<button type="button" class="btn btn-primary btn-sm" data-complete-step="feedback">অগ্রগতি দেখুন →</button>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-retry-mod-quiz">আবার পরীক্ষা দিন</button>' +
        '</div>' +
      '</div>';
    }

    // progress step
    var completedSteps = (prog && prog.completed_steps) || [];
    var pct = Math.round((completedSteps.length / 7) * 100);
    return '<div class="card">' +
      '<h3>৭. মডিউল অগ্রগতি (' + esc(mod.id) + ')</h3>' +
      '<div class="mt-md">' +
        '<div class="flex-between small mb-sm"><span>সম্পন্ন ধাপ: ' + completedSteps.length + '/7</span><strong>' + pct + '%</strong></div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
      '</div>' +
      (prog && typeof prog.last_score === 'number'
        ? '<p class="small mt-md">সর্বশেষ মূল্যায়ন স্কোর: <strong>' + prog.last_score + '%</strong></p>'
        : '') +
      '<div class="flex-wrap mt-md">' +
        '<button type="button" class="btn btn-primary btn-sm" data-complete-step="progress">অগ্রগতি সংরক্ষণ করুন</button>' +
        '<button type="button" class="btn btn-outline btn-sm" data-nav="progress">আমার সম্পূর্ণ অগ্রগতি দেখুন</button>' +
      '</div>' +
    '</div>';
  }

  SQLC.Views.learn = function (container, param) {
    var UI = SQLC.UI;
    var esc = UI.esc;

    if (param) {
      if (state.activeModuleId !== param) {
        state.activeModuleId = param;
        state.activeStep = 'explanation';
        state.quizQuestions = null;
        state.lastEval = null;
      }
    } else if (param === null) {
      state.activeModuleId = null;
    }

    return Promise.all([
      SQLC.LearningEngine.getAllModuleProgress(),
      SQLC.SkillTracker.getAllSkills(),
      SQLC.SkillTracker.getBookmarks()
    ]).then(function (res) {
      var modProgress = res[0];
      var skills = res[1];
      var bookmarks = res[2];
      state.bookmarkSet = {};
      bookmarks.forEach(function (b) { state.bookmarkSet[b.id] = true; });

      if (!state.activeModuleId) {
        return renderModuleList(container, modProgress, skills);
      }

      var mod = SQLC.LearningEngine.getModuleById(state.activeModuleId);
      if (!mod) {
        state.activeModuleId = null;
        return renderModuleList(container, modProgress, skills);
      }

      // Preview / planned modules view
      if (mod.status !== 'active') {
        var previewItems = (SQLC.Data.harakatItems || []).filter(function (h) { return h.module_id === mod.id; });
        var tajweedSample = mod.id === 'LM-10' ? (SQLC.Data.tajweedRules || []) : [];

        var pHtml =
          '<button type="button" class="btn btn-subtle btn-sm mb-md" id="btn-back-modules">← সব মডিউল</button>' +
          '<div class="card card-gold">' +
            '<div class="flex-between"><span class="badge badge-primary">' + esc(mod.id) + '</span><span class="badge badge-available">' + (mod.status === 'preview' ? 'প্রিভিউ' : 'পরিকল্পিত (ফেজ ২)') + '</span></div>' +
            '<h2 style="font-size:1.25rem;margin-top:8px;color:var(--color-primary-dark);">' + esc(mod.title_bn) + '</h2>' +
            '<div class="en-sub">' + esc(mod.title_en) + '</div>' +
            '<p class="small mt-sm">' + esc(mod.summary_bn) + '</p>' +
          '</div>';

        if (previewItems.length) {
          pHtml += '<div class="mt-md">' + previewItems.map(function (it) {
            return '<div class="card mt-sm">' +
              '<div class="flex-between"><strong>' + esc(it.name_bn) + '</strong><span class="ar-display" style="font-size:1.9rem;">' + esc(it.display_on_carrier) + '</span></div>' +
              '<p class="small muted mt-sm">' + esc(it.explanation_bn) + '</p>' +
            '</div>';
          }).join('') + '</div>';
        }

        if (tajweedSample.length) {
          pHtml += '<div class="notice notice-warning mt-md">প্রতিটি তাজবীদ নিয়ম <strong>teacher_review_required</strong> হিসেবে চিহ্নিত—অভিজ্ঞ শিক্ষকের পর্যালোচনা প্রয়োজন।</div>' +
            '<div class="grid-2 mt-md">' + tajweedSample.map(function (r) {
              return '<div class="card">' +
                '<div class="flex-between"><strong class="small">' + esc(r.name_bn) + '</strong><span class="ar-text" style="color:var(--color-primary);">' + esc(r.name_ar) + '</span></div>' +
                '<p class="tiny muted mt-sm">' + esc(r.summary_bn) + '</p>' +
              '</div>';
            }).join('') + '</div>';
        }

        if (mod.id === 'LM-12') {
          pHtml += '<div class="mt-md"><button type="button" class="btn btn-primary" data-nav="read">সূরা আল-ফাতিহা (আয়াত ১) লার্নিং ম্যাপ খুলুন →</button></div>';
        }

        container.innerHTML = pHtml;
        document.getElementById('btn-back-modules').addEventListener('click', function () {
          state.activeModuleId = null;
          SQLC.Views.learn(container);
        });
        return;
      }

      // Active 7-step module view
      var prog = modProgress[mod.id] || { completed_steps: [] };
      var steps = SQLC.LearningEngine.getStepMeta();
      var completedSteps = prog.completed_steps || [];

      var html =
        '<div class="flex-between mb-sm">' +
          '<button type="button" class="btn btn-subtle btn-sm" id="btn-back-modules">← সব মডিউল</button>' +
          '<span class="badge badge-primary">' + esc(mod.id) + ' • ' + completedSteps.length + '/7</span>' +
        '</div>' +
        '<h2 style="font-size:1.25rem;color:var(--color-primary-dark);">' + esc(mod.title_bn) + '</h2>' +
        '<div class="en-sub mb-md">' + esc(mod.title_en) + '</div>' +
        '<div class="stepper mb-md">' +
          steps.map(function (st) {
            var cls = st.id === state.activeStep ? 'active' : (completedSteps.indexOf(st.id) !== -1 ? 'done' : '');
            return '<button type="button" class="step-pill ' + cls + '" data-step="' + st.id + '">' + st.num + '. ' + esc(st.label_bn) + '</button>';
          }).join('') +
        '</div>' +
        renderStepContent(mod, state.activeStep, prog);

      container.innerHTML = html;

      // Wire events
      document.getElementById('btn-back-modules').addEventListener('click', function () {
        state.activeModuleId = null;
        SQLC.Views.learn(container);
      });

      container.querySelectorAll('[data-step]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.activeStep = btn.getAttribute('data-step');
          SQLC.Views.learn(container, mod.id);
        });
      });

      container.querySelectorAll('[data-goto-step]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.activeStep = btn.getAttribute('data-goto-step');
          SQLC.Views.learn(container, mod.id);
        });
      });

      container.querySelectorAll('[data-complete-step]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var stId = btn.getAttribute('data-complete-step');
          var idx = steps.findIndex(function (s) { return s.id === stId; });
          SQLC.LearningEngine.markStepComplete(mod.id, stId).then(function () {
            UI.toast('ধাপ সম্পন্ন ও সংরক্ষিত হয়েছে');
            if (idx >= 0 && idx < steps.length - 1) {
              state.activeStep = steps[idx + 1].id;
            }
            SQLC.Views.learn(container, mod.id);
          });
        });
      });

      container.querySelectorAll('[data-letter-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var lid = btn.getAttribute('data-letter-id');
          var letter = (SQLC.Data.hijaiyahLetters || []).find(function (x) { return x.id === lid; });
          if (letter) {
            openLetterModal(letter, !!state.bookmarkSet['BM__letter__' + letter.id], function () {
              SQLC.Views.learn(container, mod.id);
            });
          }
        });
      });

      container.querySelectorAll('[data-tts]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          UI.playWithFeedback(btn.getAttribute('data-tts'), btn.getAttribute('data-audio-id'));
        });
      });

      var startQuizBtn = document.getElementById('btn-start-mod-quiz');
      if (startQuizBtn) {
        startQuizBtn.addEventListener('click', function () {
          state.quizQuestions = mod.id === 'LM-01'
            ? SQLC.AssessmentEngine.generateLetterQuiz(8, 'all')
            : mod.id === 'LM-02'
              ? SQLC.AssessmentEngine.generateFormsQuiz(8)
              : SQLC.AssessmentEngine.generateHarakatQuiz(8);
          state.quizIndex = 0;
          state.quizAnswers = [];
          SQLC.Views.learn(container, mod.id);
        });
      }

      var retryQuizBtn = document.getElementById('btn-retry-mod-quiz');
      if (retryQuizBtn) {
        retryQuizBtn.addEventListener('click', function () {
          state.quizQuestions = null;
          state.lastEval = null;
          state.activeStep = 'assessment';
          SQLC.Views.learn(container, mod.id);
        });
      }

      // Wire quiz options
      container.querySelectorAll('[data-quiz-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var optId = btn.getAttribute('data-quiz-opt');
          var q = state.quizQuestions[state.quizIndex];
          var correctOpt = q.options.find(function (o) { return o.is_correct; });
          var isRight = correctOpt && correctOpt.id === optId;

          container.querySelectorAll('[data-quiz-opt]').forEach(function (b) {
            b.disabled = true;
            var bid = b.getAttribute('data-quiz-opt');
            if (correctOpt && bid === correctOpt.id) b.classList.add('correct');
            else if (bid === optId && !isRight) b.classList.add('wrong');
          });

          state.quizAnswers.push({ question: q, selectedOptionId: optId });

          var fb = document.getElementById('mod-quiz-feedback');
          if (fb) {
            fb.innerHTML = '<div class="notice ' + (isRight ? 'notice-success' : 'notice-danger') + '">' +
              '<strong>' + (isRight ? 'সঠিক!' : 'সঠিক হয়নি।') + '</strong> ' + esc(q.explanation_bn) + '</div>' +
              '<button type="button" class="btn btn-primary btn-sm mt-sm" id="btn-next-mod-q">' +
              (state.quizIndex < state.quizQuestions.length - 1 ? 'পরবর্তী প্রশ্ন →' : 'ফলাফল দেখুন') + '</button>';

            document.getElementById('btn-next-mod-q').addEventListener('click', function () {
              if (state.quizIndex < state.quizQuestions.length - 1) {
                state.quizIndex += 1;
                SQLC.Views.learn(container, mod.id);
              } else {
                var ev = SQLC.AssessmentEngine.evaluate(state.quizAnswers);
                state.lastEval = ev;
                SQLC.SkillTracker.recordAssessment(mod.id, ev.breakdown).then(function () {
                  return SQLC.LearningEngine.markStepComplete(mod.id, 'assessment', ev.overallPct);
                }).then(function () {
                  state.activeStep = 'feedback';
                  SQLC.Views.learn(container, mod.id);
                });
              }
            });
          }
        });
      });
    });
  };
})(window);
