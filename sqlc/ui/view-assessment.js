/**
 * File: sqlc/ui/view-assessment.js
 * Purpose: Dual-tab Assessment Hub:
 *          1) Placement Assessment (active Phase 1, multi-skill scoring)
 *          2) Salamot Tajweed Engine (STE) AI Assessment (Phase 3/4 roadmap + honest mic hardware test)
 */
(function (global) {
  'use strict';
  var SQLC = global.SQLC = global.SQLC || {};
  SQLC.Views = SQLC.Views || {};

  var state = {
    tab: 'placement', // 'placement' | 'ste'
    inProgress: false,
    questions: [],
    idx: 0,
    answers: [],
    resultSummary: null,
    isRecording: false,
    micStatusMsg: '',
    recordedUrl: null
  };

  function renderPlacementTab(wrap, container) {
    var UI = SQLC.UI;
    var esc = UI.esc;

    if (state.resultSummary) {
      var sum = state.resultSummary;
      var scores = sum.result.per_skill_scores || {};
      var report = SQLC.AdaptiveEngine.generateRecommendations({ placement_completed: true }, sum.skills);

      wrap.innerHTML =
        '<div class="card card-gold">' +
          '<span class="badge badge-mastered">প্লেসমেন্ট সম্পন্ন</span>' +
          '<h2 style="margin-top:8px;color:var(--color-primary-dark);">আপনার প্রাথমিক স্তর: ' + esc(sum.level.label_bn) + '</h2>' +
          '<div class="en-sub">Assigned Level: ' + esc(sum.level.label_en) + '</div>' +
          '<p class="small mt-sm">আমরা কেবল একটি মোট স্কোরের ওপর নির্ভর করিনি—নিচে প্রতিটি দক্ষতার আলাদা স্কোর দেখুন:</p>' +
        '</div>' +
        '<div class="card mt-md">' +
          '<h3 class="mb-sm">দক্ষতা-ভিত্তিক ফলাফল (Skill-by-Skill Breakdown)</h3>' +
          SQLC.Config.SKILL_CATEGORIES.map(function (cat) {
            var val = scores[cat.id];
            if (typeof val !== 'number') {
              return '<div class="list-item"><span class="small">' + esc(cat.name_bn) + '</span><span class="badge badge-locked">পরীক্ষিত নয়</span></div>';
            }
            var barCls = val >= 80 ? '' : val >= 60 ? 'warn' : 'danger';
            var badgeCls = val >= 80 ? 'badge-mastered' : val >= 60 ? 'badge-developing' : 'badge-revision';
            return '<div style="padding:10px 0;border-bottom:1px solid var(--color-border);">' +
              '<div class="flex-between mb-sm"><strong class="small">' + esc(cat.name_bn) + '</strong><span class="badge ' + badgeCls + '">' + val + '%</span></div>' +
              '<div class="progress-track"><div class="progress-fill ' + barCls + '" style="width:' + val + '%"></div></div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="card mt-md">' +
          '<h3 class="mb-sm">ব্যক্তিগত সুপারিশ</h3>' +
          report.recommendations.slice(0, 3).map(function (r) {
            return '<div class="list-item">' +
              '<div><strong class="small">' + esc(r.title_bn) + '</strong><div class="tiny muted">' + esc(r.reason_bn) + '</div></div>' +
              '<button type="button" class="btn btn-primary btn-sm" data-nav="' + esc(r.action_route) + '" data-param="' + esc(r.action_param || '') + '">' + esc(r.action_label_bn) + '</button>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="flex-wrap mt-md">' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-retake-place">পুনরায় প্লেসমেন্ট দিন</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-nav="progress">আমার সম্পূর্ণ অগ্রগতি</button>' +
        '</div>';

      document.getElementById('btn-retake-place').addEventListener('click', function () {
        state.resultSummary = null;
        state.inProgress = false;
        SQLC.Views.assessment(container);
      });
      return;
    }

    if (!state.inProgress) {
      wrap.innerHTML =
        '<div class="card card-gold">' +
          '<span class="badge badge-available">ফেজ ১ সক্রিয়</span>' +
          '<h2 style="margin-top:8px;color:var(--color-primary-dark);">অ্যাডাপ্টিভ প্লেসমেন্ট মূল্যায়ন</h2>' +
          '<p class="small mt-sm">এই ১৪টি প্রশ্ন আলাদা আলাদাভাবে যাচাই করে:</p>' +
          '<ul class="small mt-sm" style="padding-left:20px;">' +
            '<li>হরফ চেনা (Letter Recognition)</li>' +
            '<li>হরকত চেনা (Harakat Recognition)</li>' +
            '<li>শব্দ পড়া (Word Reading)</li>' +
            '<li>আয়াত পড়া (Ayah Reading)</li>' +
            '<li>উচ্চারণ ও মাখরাজ (Pronunciation & Makhraj)</li>' +
            '<li>মৌলিক তাজবীদ জ্ঞান (Basic Tajweed)</li>' +
          '</ul>' +
          '<p class="tiny muted mt-sm">প্রতিটি দক্ষতার জন্য আলাদা স্কোর সংরক্ষণ করা হবে এবং সেই অনুযায়ী আপনার শেখার পথ সাজানো হবে।</p>' +
          '<button type="button" class="btn btn-primary mt-md" id="btn-begin-placement">মূল্যায়ন শুরু করুন (১৪ প্রশ্ন)</button>' +
        '</div>';

      document.getElementById('btn-begin-placement').addEventListener('click', function () {
        state.questions = SQLC.AssessmentEngine.getPlacementQuestions();
        state.idx = 0;
        state.answers = [];
        state.inProgress = true;
        SQLC.Views.assessment(container);
      });
      return;
    }

    var q = state.questions[state.idx];
    var total = state.questions.length;
    var catMeta = SQLC.Config.SKILL_CATEGORIES.find(function (c) { return c.id === q.skill_id; });

    wrap.innerHTML =
      '<div class="card">' +
        '<div class="flex-between mb-sm">' +
          '<span class="badge badge-primary">প্রশ্ন ' + (state.idx + 1) + '/' + total + '</span>' +
          '<span class="badge badge-available">' + esc(catMeta ? catMeta.name_bn : q.skill_id) + '</span>' +
        '</div>' +
        '<div class="progress-track mb-md"><div class="progress-fill" style="width:' + Math.round((state.idx / total) * 100) + '%"></div></div>' +
        '<h3 style="font-size:1.05rem;">' + esc(q.prompt_bn) + '</h3>' +
        '<div class="en-sub">' + esc(q.prompt_en) + '</div>' +
        (q.display_ar ? '<div class="text-center mt-md mb-sm"><span class="ar-display" style="font-size:calc(2.6rem * var(--arabic-scale));color:var(--color-primary-dark);">' + esc(q.display_ar) + '</span></div>' : '') +
        '<div class="quiz-options">' +
          q.options.map(function (opt) {
            return '<button type="button" class="quiz-option" data-pl-opt="' + esc(opt.id) + '">' + esc(opt.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div id="pl-fb" class="mt-md"></div>' +
      '</div>';

    wrap.querySelectorAll('[data-pl-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var oid = btn.getAttribute('data-pl-opt');
        var correctOpt = q.options.find(function (o) { return o.is_correct; });
        var ok = correctOpt && correctOpt.id === oid;

        wrap.querySelectorAll('[data-pl-opt]').forEach(function (b) {
          b.disabled = true;
          if (correctOpt && b.getAttribute('data-pl-opt') === correctOpt.id) b.classList.add('correct');
          else if (b.getAttribute('data-pl-opt') === oid && !ok) b.classList.add('wrong');
        });

        state.answers.push({ question: q, selectedOptionId: oid });

        document.getElementById('pl-fb').innerHTML =
          '<div class="notice ' + (ok ? 'notice-success' : 'notice-danger') + '">' +
            '<strong>' + (ok ? 'সঠিক!' : 'ভুল হয়েছে।') + '</strong> ' + esc(q.explanation_bn) +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm mt-sm" id="btn-pl-next">' +
            (state.idx < total - 1 ? 'পরবর্তী প্রশ্ন →' : 'ফলাফল বিশ্লেষণ করুন') +
          '</button>';

        document.getElementById('btn-pl-next').addEventListener('click', function () {
          if (state.idx < total - 1) {
            state.idx += 1;
            SQLC.Views.assessment(container);
          } else {
            var ev = SQLC.AssessmentEngine.evaluate(state.answers);
            SQLC.SkillTracker.recordAssessment('placement', ev.breakdown).then(function (saved) {
              state.inProgress = false;
              state.resultSummary = saved;
              UI.toast('প্লেসমেন্ট ফলাফল সংরক্ষিত হয়েছে');
              SQLC.Views.assessment(container);
            });
          }
        });
      });
    });
  }

  function renderSteTab(wrap, container) {
    var UI = SQLC.UI;
    var esc = UI.esc;
    var assessmentHonest = SQLC.STE.assessRecitation();

    wrap.innerHTML =
      '<div class="notice notice-warning mb-md">' +
        '<strong>গুরুত্বপূর্ণ সততা নীতি — ' + esc(assessmentHonest.verdict) + ':</strong><br>' +
        esc(assessmentHonest.reason_bn) +
      '</div>' +

      '<div class="card">' +
        '<div class="flex-between">' +
          '<h2 style="font-size:1.1rem;color:var(--color-primary-dark);">মাইক্রোফোন ও রেকর্ডিং হার্ডওয়্যার টেস্ট (অফলাইন)</h2>' +
          '<span class="badge badge-available">ধাপ ১ পরীক্ষা</span>' +
        '</div>' +
        '<p class="small muted mt-sm">এই পরীক্ষাটি কেবল আপনার Android ডিভাইসে মাইক্রোফোন অনুমতি এবং MediaRecorder কাজ করে কি না তা যাচাই করে। কোনো অডিও সার্ভারে পাঠানো হয় না এবং কোনো AI তাজবীদ স্কোর দেওয়া হয় না।</p>' +
        '<div class="flex-wrap mt-md">' +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-mic-start" ' + (state.isRecording ? 'disabled' : '') + '>রেকর্ডিং শুরু (টেস্ট)</button>' +
          '<button type="button" class="btn btn-danger btn-sm" id="btn-mic-stop" ' + (!state.isRecording ? 'disabled' : '') + '>থামান ও শুনুন</button>' +
        '</div>' +
        (state.micStatusMsg ? '<p class="small mt-sm" style="color:var(--color-primary);">' + esc(state.micStatusMsg) + '</p>' : '') +
        (state.recordedUrl
          ? '<div class="card card-muted mt-md">' +
              '<div class="small mb-sm"><strong>রেকর্ডকৃত অডিও প্রিভিউ (কেবল আপনার ডিভাইসে):</strong></div>' +
              '<audio controls src="' + esc(state.recordedUrl) + '" style="width:100%;"></audio>' +
              '<div class="notice notice-info mt-sm"><strong>STE AI ফলাফল:</strong> ' + esc(assessmentHonest.verdict_bn) + ' (<code>' + esc(assessmentHonest.verdict) + '</code>)</div>' +
            '</div>'
          : '') +
      '</div>' +

      '<div class="card mt-md">' +
        '<h3 class="mb-sm">Salamot Tajweed Engine (STE) — ৯ ধাপের আর্কিটেকচার</h3>' +
        SQLC.STE.PIPELINE_STEPS.map(function (st) {
          return '<div class="pipeline-step">' +
            '<span class="pipeline-num">' + st.step + '</span>' +
            '<div style="flex:1;">' +
              '<div class="flex-between"><strong class="small">' + esc(st.bn) + '</strong>' +
              '<span class="badge ' + (st.status === 'device_test_available' ? 'badge-available' : 'badge-locked') + '">' +
                (st.status === 'device_test_available' ? 'টেস্টযোগ্য' : 'পরিকল্পিত (ফেজ ৩/৪)') +
              '</span></div>' +
              '<div class="en-sub">' + esc(st.en) + '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';

    var startBtn = document.getElementById('btn-mic-start');
    var stopBtn = document.getElementById('btn-mic-stop');

    if (startBtn) {
      startBtn.addEventListener('click', function () {
        SQLC.STE.startMicTest().then(function (res) {
          state.isRecording = res.ok;
          state.micStatusMsg = res.message_bn;
          SQLC.Views.assessment(container);
        });
      });
    }
    if (stopBtn) {
      stopBtn.addEventListener('click', function () {
        SQLC.STE.stopMicTest().then(function (res) {
          state.isRecording = false;
          if (res.ok) {
            state.recordedUrl = res.audioUrl;
            state.micStatusMsg = 'রেকর্ডিং সম্পন্ন (' + Math.round((res.sizeBytes || 0) / 1024) + ' KB)।';
          } else {
            state.micStatusMsg = res.message_bn || 'রেকর্ডিং থামানো যায়নি।';
          }
          SQLC.Views.assessment(container);
        });
      });
    }
  }

  SQLC.Views.assessment = function (container, param) {
    if (param === 'placement') state.tab = 'placement';
    if (param === 'ste') state.tab = 'ste';

    container.innerHTML =
      '<h1 style="font-size:1.35rem;color:var(--color-primary-dark);">' + SQLC.UI.bi('মূল্যায়ন ও AI (STE)', 'Assessment & AI (STE)', true) + '</h1>' +
      '<div class="pill-tabs mt-sm mb-md">' +
        '<button type="button" class="pill-tab ' + (state.tab === 'placement' ? 'active' : '') + '" data-tab="placement">প্লেসমেন্ট মূল্যায়ন (ফেজ ১)</button>' +
        '<button type="button" class="pill-tab ' + (state.tab === 'ste' ? 'active' : '') + '" data-tab="ste">STE AI আর্কিটেকচার (ফেজ ৩/৪)</button>' +
      '</div>' +
      '<div id="assessment-tab-body"></div>';

    container.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tab = btn.getAttribute('data-tab');
        SQLC.Views.assessment(container);
      });
    });

    var wrap = document.getElementById('assessment-tab-body');
    if (state.tab === 'ste') renderSteTab(wrap, container);
    else renderPlacementTab(wrap, container);

    return Promise.resolve();
  };
})(window);
