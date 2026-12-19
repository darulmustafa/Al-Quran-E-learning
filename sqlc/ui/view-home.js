/**
 * File: sqlc/ui/view-home.js
 * Purpose: Home Dashboard — personalized level, Bismillah banner, quick stats,
 *          and adaptive learning recommendations.
 */
(function (global) {
  'use strict';
  var SQLC = global.SQLC = global.SQLC || {};

  SQLC.Views = SQLC.Views || {};

  SQLC.Views.home = function (container) {
    var UI = SQLC.UI;
    var esc = UI.esc;

    return Promise.all([
      SQLC.SkillTracker.getProfile(),
      SQLC.SkillTracker.getAllSkills(),
      SQLC.LearningEngine.getAllModuleProgress(),
      SQLC.SkillTracker.getBookmarks()
    ]).then(function (res) {
      var profile = res[0];
      var skills = res[1];
      var modProgress = res[2];
      var bookmarks = res[3];

      var report = SQLC.AdaptiveEngine.generateRecommendations(profile, skills);
      var masteredCount = skills.filter(function (s) { return s.status === 'mastered'; }).length;
      var assessedCount = skills.filter(function (s) { return s.attempts > 0; }).length;
      var activeModulesDone = ['LM-01', 'LM-02', 'LM-03'].filter(function (id) {
        return modProgress[id] && modProgress[id].status === 'completed';
      }).length;

      var html = '';

      // Hero Banner
      html +=
        '<div class="hero-card">' +
          '<div class="hero-eyebrow">SQLC • Phase 1 Foundation</div>' +
          '<div class="ar-text" style="font-size:calc(1.55rem * var(--arabic-scale));color:#f8e7be;margin-bottom:4px;">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>' +
          '<h1 class="hero-title">' + UI.bi('আল কুরআন কারীম শিক্ষা কেন্দ্রে স্বাগতম', 'Welcome to Al Quran Kareem (SQLC)', true) + '</h1>' +
          '<p class="hero-sub">' + UI.bi('শুরু থেকে ধাপে ধাপে, আপনার নিজের দক্ষতা অনুযায়ী আরবি হরফ, হরকত ও কুরআন পড়া শিখুন।', 'Learn Arabic letters, vowels, and Quran reading at your own adaptive pace.', false) + '</p>' +
          '<div class="hero-actions">' +
            '<button type="button" class="btn btn-gold" data-nav="assessment" data-param="placement">' +
              UI.bi(profile && profile.placement_completed ? 'পুনরায় প্লেসমেন্ট দিন' : 'প্লেসমেন্ট মূল্যায়ন শুরু করুন', profile && profile.placement_completed ? 'Retake Placement' : 'Start Placement', false) +
            '</button>' +
            '<button type="button" class="btn btn-outline-light" data-nav="learn" data-param="LM-01">' +
              UI.bi('হরফ শেখা শুরু করুন', 'Start Hijaiyah', false) +
            '</button>' +
          '</div>' +
        '</div>';

      // Stats Strip
      html +=
        '<div class="stats-row mt-md">' +
          '<div class="stat-card">' +
            '<div class="stat-value" style="font-size:1.1rem;padding-top:4px;">' + esc(report.level.label_bn) + '</div>' +
            '<div class="stat-label">' + UI.bi('বর্তমান স্তর', report.level.label_en, false) + '</div>' +
          '</div>' +
          '<div class="stat-card">' +
            '<div class="stat-value">' + masteredCount + '/' + skills.length + '</div>' +
            '<div class="stat-label">' + UI.bi('দক্ষতা অর্জন', 'Skills Mastered', false) + '</div>' +
          '</div>' +
          '<div class="stat-card">' +
            '<div class="stat-value">' + activeModulesDone + '/3</div>' +
            '<div class="stat-label">' + UI.bi('ফেজ-১ মডিউল', 'Phase 1 Modules', false) + '</div>' +
          '</div>' +
          '<div class="stat-card">' +
            '<div class="stat-value">' + bookmarks.length + '</div>' +
            '<div class="stat-label">' + UI.bi('বুকমার্ক', 'Bookmarks', false) + '</div>' +
          '</div>' +
        '</div>';

      // Adaptive Recommendations
      html += '<div class="section-header"><h2 class="section-title">' + UI.bi('আপনার জন্য ব্যক্তিগত পরামর্শ', 'Adaptive Next Steps', false) + '</h2></div>';
      html += '<div class="grid-2">';
      report.recommendations.slice(0, 4).forEach(function (rec) {
        var badgeCls = rec.type === 'revision' ? 'badge-revision'
          : rec.type === 'placement' ? 'badge-available'
          : rec.type === 'ayah_link' ? 'badge-mastered'
          : 'badge-primary';
        html +=
          '<div class="card ' + (rec.type === 'placement' ? 'card-gold' : '') + '">' +
            '<span class="badge ' + badgeCls + '">' + esc(rec.badge_bn) + '</span>' +
            '<h3 style="font-size:1rem;margin-top:8px;color:var(--color-primary-dark);">' + esc(rec.title_bn) + '</h3>' +
            '<p class="small muted mt-sm">' + UI.bi(rec.reason_bn, rec.reason_en, true) + '</p>' +
            '<div class="mt-md">' +
              '<button type="button" class="btn btn-primary btn-sm" data-nav="' + esc(rec.action_route) + '" data-param="' + esc(rec.action_param || '') + '">' +
                esc(rec.action_label_bn) +
              '</button>' +
            '</div>' +
          '</div>';
      });
      html += '</div>';

      // Quick Phase 1 Modules Entry
      html += '<div class="section-header"><h2 class="section-title">' + UI.bi('ফেজ-১ সক্রিয় মডিউলসমূহ', 'Active Phase 1 Modules', false) + '</h2>' +
        '<button type="button" class="btn btn-subtle btn-sm" data-nav="learn">' + UI.bi('সব ১২টি মডিউল', 'All 12', false) + '</button></div>';

      html += '<div class="grid-3">';
      ['LM-01', 'LM-02', 'LM-03'].forEach(function (mid) {
        var m = SQLC.LearningEngine.getModuleById(mid);
        if (!m) return;
        var prog = modProgress[mid];
        var pct = prog ? Math.round(((prog.completed_steps || []).length / 7) * 100) : 0;
        html +=
          '<div class="card" style="display:flex;flex-direction:column;justify-content:space-between;">' +
            '<div>' +
              '<span class="badge badge-primary">' + esc(m.id) + '</span>' +
              '<h3 style="font-size:0.98rem;margin-top:8px;">' + esc(m.title_bn) + '</h3>' +
              '<div class="en-sub">' + esc(m.title_en) + '</div>' +
              '<p class="tiny muted mt-sm">' + esc(m.subtitle_bn) + '</p>' +
            '</div>' +
            '<div class="mt-md">' +
              '<div class="flex-between tiny muted mb-sm"><span>' + UI.bi('অগ্রগতি', 'Progress', false) + '</span><span>' + pct + '%</span></div>' +
              '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
              '<button type="button" class="btn btn-outline btn-sm btn-block mt-sm" data-nav="learn" data-param="' + esc(m.id) + '">' +
                UI.bi(pct > 0 ? 'চালিয়ে যান' : 'শুরু করুন', pct > 0 ? 'Continue' : 'Open', false) +
              '</button>' +
            '</div>' +
          '</div>';
      });
      html += '</div>';

      // Honesty / System Status Note
      html +=
        '<div class="notice notice-info mt-lg">' +
          '<strong>' + UI.bi('সিস্টেম তথ্য:', 'System Status:', false) + '</strong> ' +
          'অফলাইন স্টোরেজ সক্রিয় (<code>' + esc(SQLC.DB.getBackend()) + '</code>)। মূল্যায়িত দক্ষতা: ' + assessedCount + '/' + skills.length + '। ' +
          '২৯টি হিজাইয়া হরফের MP3 অডিও যুক্ত হয়েছে; ৮৪টি হরকত, ১টি আয়াত অডিও ও AI তাজবীদ মূল্যায়ন (STE) পরবর্তী ধাপে যুক্ত হবে।' +
        '</div>';

      container.innerHTML = html;
    });
  };
})(window);
