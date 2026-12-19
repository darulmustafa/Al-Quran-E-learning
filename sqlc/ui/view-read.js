/**
 * File: sqlc/ui/view-read.js
 * Purpose: Read Quran (Phase 2 preview) — Ayah-Based Learning Map for Surah Al-Fatihah, Ayah 1.
 *          Connects Surah -> Ayah -> Word -> Letter -> Harakat -> Tajweed Rule.
 */
(function (global) {
  'use strict';
  var SQLC = global.SQLC = global.SQLC || {};
  SQLC.Views = SQLC.Views || {};

  var selectedWordId = 'W-001-001-01';
  var checkedCriteria = {};

  SQLC.Views.read = function (container) {
    var UI = SQLC.UI;
    var esc = UI.esc;
    var map = SQLC.AyahMapEngine.getDemoAyahMap();
    if (!map) {
      container.innerHTML = '<div class="notice notice-danger">আয়াত ডেমো ডাটা পাওয়া যায়নি।</div>';
      return Promise.resolve();
    }

    var selectedWord = map.words.find(function (w) { return w.id === selectedWordId; }) || map.words[0];

    return SQLC.SkillTracker.getBookmarks().then(function (bms) {
      var ayahBookmarked = bms.some(function (b) { return b.id === 'BM__ayah__' + map.ayah.id; });

      var html =
        '<div class="flex-between mb-sm">' +
          '<div>' +
            '<h1 style="font-size:1.3rem;color:var(--color-primary-dark);">' + UI.bi('কুরআন পড়ুন — আয়াত লার্নিং ম্যাপ', 'Read Quran — Ayah Learning Map', true) + '</h1>' +
            '<p class="small muted">' + UI.bi('ফেজ ২ প্রিভিউ: সূরা আল-ফাতিহা, আয়াত ১', 'Phase 2 Preview: Surah Al-Fatihah, Ayah 1', false) + '</p>' +
          '</div>' +
          '<button type="button" class="btn btn-gold btn-sm" id="btn-bm-ayah">' + UI.icons.star + ' ' + (ayahBookmarked ? 'সংরক্ষিত' : 'বুকমার্ক') + '</button>' +
        '</div>' +

        '<div class="notice notice-warning mb-md">' +
          '<strong>যাচাই বিজ্ঞপ্তি (teacher_review_required):</strong> ' + esc(map.ayah.mushaf_note_bn) +
        '</div>' +

        '<div class="card card-gold text-center">' +
          '<div class="badge badge-primary mb-sm">' + esc(map.surah.name_bn) + ' • আয়াত ' + map.ayah.number + ' • <span class="ar-text">' + esc(map.surah.name_ar) + '</span></div>' +
          '<div class="ar-hero-ayah" style="color:var(--color-primary-dark);margin:8px 0;">' + esc(map.ayah.text_ar) + '</div>' +
          '<div class="en-sub">' + esc(map.ayah.transliteration) + '</div>' +
          '<p class="small mt-sm">' + esc(map.ayah.translation_bn) + '</p>' +
          '<p class="tiny muted mt-sm">' + esc(map.ayah.translation_en) + '</p>' +
          '<div class="mt-md">' +
            '<button type="button" class="btn btn-outline btn-sm" id="btn-play-ayah">' + UI.icons.volume + ' TTS প্রিভিউ (ক্বারী অডিও নয়)</button>' +
          '</div>' +
        '</div>' +

        '<div class="section-header"><h2 class="section-title">' + UI.bi('শব্দে ট্যাপ করে বিশ্লেষণ দেখুন', 'Tap Any Word to Inspect', false) + '</h2></div>' +
        '<div class="ayah-words-row">' +
          map.words.map(function (w) {
            return '<button type="button" class="ayah-word-chip ' + (w.id === selectedWord.id ? 'selected' : '') + '" data-word-id="' + esc(w.id) + '">' + esc(w.text_ar) + '</button>';
          }).join('') +
        '</div>' +

        '<div class="card">' +
          '<div class="flex-between">' +
            '<div>' +
              '<span class="badge badge-primary">শব্দ #' + selectedWord.position + ' • ' + esc(selectedWord.id) + '</span>' +
              '<h3 style="margin-top:6px;">' + esc(selectedWord.meaning_bn) + ' <span class="en-sub">(' + esc(selectedWord.meaning_en) + ')</span></h3>' +
            '</div>' +
            '<div class="ar-display" style="color:var(--color-primary);">' + esc(selectedWord.text_ar) + '</div>' +
          '</div>' +
          '<p class="small mt-sm"><strong>উচ্চারণ:</strong> ' + esc(selectedWord.pronunciation_bn) + '</p>' +
          '<div class="en-sub mt-sm">' + esc(selectedWord.pronunciation_en) + '</div>' +

          '<h4 class="small mt-md mb-sm" style="color:var(--color-primary-dark);">হরফ ও হরকত বিভাজন (Letter & Harakat Map):</h4>' +
          '<div class="grid-2">' +
            selectedWord.letters_enriched.map(function (al) {
              var info = al.letter_info;
              return '<div class="card card-muted" style="padding:10px 12px;display:flex;align-items:center;gap:12px;">' +
                '<div class="ar-display" style="min-width:44px;text-align:center;color:var(--color-primary-dark);">' + esc(al.form) + '</div>' +
                '<div>' +
                  '<div class="small"><strong>' + esc(info ? info.name_bn : al.letter_id) + '</strong> <span class="tiny muted">(' + esc(al.letter_id) + ')</span></div>' +
                  '<div class="tiny" style="color:var(--color-secondary);">' + esc(al.harakat_bn) + '</div>' +
                  '<div class="tiny muted">' + esc(al.note_bn) + '</div>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +

          '<h4 class="small mt-md mb-sm" style="color:var(--color-primary-dark);">প্রযোজ্য তাজবীদ নিয়ম (শিক্ষক যাচাইয়ের শর্তসহ):</h4>' +
          (selectedWord.tajweed_rules_enriched.length
            ? '<div class="grid-2">' + selectedWord.tajweed_rules_enriched.map(function (r) {
                return '<div class="card card-gold" style="padding:10px 12px;">' +
                  '<div class="flex-between"><strong class="small">' + esc(r.name_bn) + '</strong><span class="ar-text">' + esc(r.name_ar) + '</span></div>' +
                  '<p class="tiny muted mt-sm">' + esc(r.summary_bn) + '</p>' +
                  '<span class="badge badge-available mt-sm">শিক্ষক পর্যালোচনা প্রযোজ্য</span>' +
                '</div>';
              }).join('') + '</div>'
            : '<p class="small muted">এই শব্দে কেবল স্পষ্ট সুকূন ও মৌলিক হরকত প্রযোজ্য (অতিরিক্ত বিশেষ তাজবীদ নিয়ম নেই)।</p>') +
        '</div>' +

        '<div class="card mt-md">' +
          '<h3 style="font-size:1rem;color:var(--color-primary-dark);">নিজস্ব মূল্যায়ন চেকলিস্ট (Self-Check Criteria)</h3>' +
          '<p class="tiny muted mb-sm">এটি আপনার ব্যক্তিগত অনুশীলন তালিকা; চূড়ান্ত যাচাই অভিজ্ঞ শিক্ষকের সাথে করুন।</p>' +
          map.assessment_criteria.map(function (c) {
            var checked = !!checkedCriteria[c.id];
            return '<label class="list-item" style="cursor:pointer;justify-content:flex-start;">' +
              '<input type="checkbox" data-crit="' + esc(c.id) + '" ' + (checked ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:var(--color-primary);">' +
              '<span class="small">' + esc(c.text_bn) + '</span>' +
            '</label>';
          }).join('') +
        '</div>';

      container.innerHTML = html;

      container.querySelectorAll('[data-word-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedWordId = btn.getAttribute('data-word-id');
          SQLC.Views.read(container);
        });
      });

      document.getElementById('btn-play-ayah').addEventListener('click', function () {
        UI.playWithFeedback(map.ayah.text_ar, map.ayah.audio_ref_id);
      });

      document.getElementById('btn-bm-ayah').addEventListener('click', function () {
        SQLC.SkillTracker.toggleBookmark('ayah', map.ayah.id, 'সূরা আল-ফাতিহা (১:১)', 'Al-Fatihah 1:1', { text_ar: map.ayah.text_ar })
          .then(function (r) {
            UI.toast(r.saved ? 'আয়াত বুকমার্কে সংরক্ষিত হয়েছে' : 'বুকমার্ক থেকে সরানো হয়েছে');
            SQLC.Views.read(container);
          });
      });

      container.querySelectorAll('[data-crit]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          checkedCriteria[cb.getAttribute('data-crit')] = cb.checked;
        });
      });
    });
  };
})(window);
