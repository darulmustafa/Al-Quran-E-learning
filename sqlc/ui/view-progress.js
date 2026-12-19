/**
 * File: sqlc/ui/view-progress.js
 * Purpose: My Progress — individual skill scores, recurring mistakes,
 *          adaptive recommendations, Ayah word links, and assessment/practice logs.
 */
(function (global) {
  'use strict';
  var SQLC = global.SQLC = global.SQLC || {};
  SQLC.Views = SQLC.Views || {};

  SQLC.Views.progress = function (container) {
    var UI = SQLC.UI;
    var esc = UI.esc;

    return Promise.all([
      SQLC.SkillTracker.getProfile(),
      SQLC.SkillTracker.getAllSkills(),
      SQLC.SkillTracker.getAssessmentHistory(),
      SQLC.SkillTracker.getPracticeHistory()
    ]).then(function (res) {
      var profile = res[0];
      var skills = res[1];
      var assessments = res[2];
      var practices = res[3];
      var report = SQLC.AdaptiveEngine.generateRecommendations(profile, skills);

      var html =
        '<div class="flex-between mb-md">' +
          '<div>' +
            '<h1 style="font-size:1.35rem;color:var(--color-primary-dark);">' + UI.bi('আমার অগ্রগতি', 'My Progress', true) + '</h1>' +
            '<p class="small muted">' + UI.bi('প্রতিটি দক্ষতার আলাদা মূল্যায়ন, দুর্বলতা ও পুনরাবৃত্তি পরামর্শ।', 'Individual skill scores, recurring mistakes & adaptive recommendations.', false) + '</p>' +
          '</div>' +
          '<span class="badge badge-available" style="font-size:0.82rem;padding:5px 12px;">' + esc(report.level.label_bn) + '</span>' +
        '</div>' +

        '<div class="card">' +
          '<h2 class="section-title mb-sm">' + UI.bi('দক্ষতা-ভিত্তিক অবস্থান (Skill Matrix)', 'Individual Skill Matrix', false) + '</h2>' +
          skills.map(function (s) {
            var badge = SQLC.AdaptiveEngine.getStatusBadge(s.status);
            var barCls = s.score >= 80 ? '' : s.score >= 60 ? 'warn' : 'danger';
            return '<div style="padding:12px 0;border-bottom:1px solid var(--color-border);">' +
              '<div class="flex-between">' +
                '<div><strong class="small">' + esc(s.meta.name_bn) + '</strong> <span class="tiny muted">(' + esc(s.meta.linked_module) + ')</span></div>' +
                '<span class="badge ' + badge.cls + '">' + esc(badge.label_bn) + '</span>' +
              '</div>' +
              '<div class="progress-track mt-sm"><div class="progress-fill ' + barCls + '" style="width:' + (s.attempts > 0 ? s.score : 0) + '%"></div></div>' +
              '<div class="flex-between tiny muted mt-sm">' +
                '<span>স্কোর: <strong>' + (s.attempts > 0 ? s.score + '%' : 'মূল্যায়িত নয়') + '</strong> • চেষ্টা: ' + s.attempts + ' • স্তর: ' + esc(s.difficulty) + '</span>' +
                (s.last_assessed_at ? '<span>' + esc(UI.formatDate(s.last_assessed_at)) + '</span>' : '') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>';

      // Recurring mistakes
      html += '<div class="card mt-md"><h2 class="section-title mb-sm">পুনরাবৃত্ত ভুলসমূহ (Recurring Mistakes)</h2>';
      if (!report.recurringMistakes.length) {
        html += '<p class="small muted">এখনো কোনো পুনরাবৃত্ত ভুল চিহ্নিত হয়নি। কুইজ বা মূল্যায়ন দিলে ২+ বার ভুল হওয়া বিষয়গুলো এখানে দেখা যাবে।</p>';
      } else {
        html += report.recurringMistakes.map(function (m) {
          return '<div class="list-item">' +
            '<div><strong class="small">' + esc(m.label) + '</strong><div class="tiny muted">' + esc(m.skill_bn) + '</div></div>' +
            '<span class="badge badge-revision">' + m.count + ' বার ভুল</span>' +
          '</div>';
        }).join('');
      }
      if (report.ayahSuggestions.length) {
        html += '<div class="notice notice-info mt-md"><strong>কুরআনের আয়াত সংযোগ:</strong> ' +
          report.ayahSuggestions.map(function (a) { return '<span class="ar-text" style="font-size:1.3rem;">' + esc(a.text_ar) + '</span>'; }).join(' ') +
          ' — <button type="button" class="btn btn-primary btn-sm" style="margin-left:6px;" data-nav="read">আয়াত ম্যাপ খুলুন</button></div>';
      }
      html += '</div>';

      // History
      html += '<div class="card mt-md"><h2 class="section-title mb-sm">সর্বশেষ মূল্যায়ন ইতিহাস (' + assessments.length + ')</h2>';
      if (!assessments.length) {
        html += '<p class="small muted">এখনো কোনো মূল্যায়ন সম্পন্ন হয়নি।</p>';
      } else {
        html += assessments.slice(0, 8).map(function (a) {
          var pct = a.total_questions ? Math.round((a.total_correct / a.total_questions) * 100) : 0;
          return '<div class="list-item">' +
            '<div><strong class="small">' + esc(a.assessment_type) + '</strong><div class="tiny muted">' + esc(UI.formatDate(a.created_at)) + '</div></div>' +
            '<span class="badge ' + (pct >= 80 ? 'badge-mastered' : pct >= 60 ? 'badge-developing' : 'badge-revision') + '">' + a.total_correct + '/' + a.total_questions + ' (' + pct + '%)</span>' +
          '</div>';
        }).join('');
      }
      html += '</div>';

      html += '<div class="card mt-md"><h2 class="section-title mb-sm">অনুশীলন লগ (' + practices.length + ')</h2>';
      if (!practices.length) {
        html += '<p class="small muted">অনুশীলন হাব থেকে কুইজ সম্পন্ন করলে এখানে রেকর্ড দেখা যাবে।</p>';
      } else {
        html += practices.slice(0, 6).map(function (p) {
          return '<div class="list-item">' +
            '<div><strong class="small">' + esc(p.module_id) + ' • ' + esc(p.activity_type) + '</strong><div class="tiny muted">' + esc(UI.formatDate(p.created_at)) + '</div></div>' +
            '<span class="badge badge-primary">' + (typeof p.score_pct === 'number' ? p.score_pct + '%' : 'সম্পন্ন') + '</span>' +
          '</div>';
        }).join('');
      }
      html += '</div>';

      container.innerHTML = html;
    });
  };
})(window);
