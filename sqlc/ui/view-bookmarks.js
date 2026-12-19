/**
 * File: sqlc/ui/view-bookmarks.js
 * Purpose: Persistent Bookmarks viewer (saved Hijaiyah letters, Ayah demos, etc.).
 */
(function (global) {
  'use strict';
  var SQLC = global.SQLC = global.SQLC || {};
  SQLC.Views = SQLC.Views || {};

  SQLC.Views.bookmarks = function (container) {
    var UI = SQLC.UI;
    var esc = UI.esc;

    return SQLC.SkillTracker.getBookmarks().then(function (rows) {
      var html =
        '<h1 style="font-size:1.35rem;color:var(--color-primary-dark);">' + UI.bi('বুকমার্কসমূহ', 'Bookmarks', true) + '</h1>' +
        '<p class="small muted mb-md">' + UI.bi('সংরক্ষিত হরফ ও আয়াতগুলো দ্রুত দেখার তালিকা।', 'Quick access to saved letters and Ayahs.', false) + '</p>';

      if (!rows.length) {
        html +=
          '<div class="card text-center">' +
            '<p class="small muted">এখনো কোনো বুকমার্ক সংরক্ষণ করা হয়নি।</p>' +
            '<div class="flex-wrap mt-md" style="justify-content:center;">' +
              '<button type="button" class="btn btn-primary btn-sm" data-nav="learn" data-param="LM-01">হরফ দেখুন (LM-01)</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-nav="read">সূরা আল-ফাতিহা ১:১</button>' +
            '</div>' +
          '</div>';
      } else {
        html += '<div class="card">' +
          rows.map(function (b) {
            var glyph = (b.extra && (b.extra.glyph || b.extra.text_ar)) || '';
            return '<div class="list-item">' +
              '<div style="display:flex;align-items:center;gap:12px;">' +
                (glyph ? '<span class="ar-text" style="font-size:1.7rem;color:var(--color-primary);">' + esc(glyph) + '</span>' : '') +
                '<div>' +
                  '<strong class="small">' + esc(b.label_bn) + '</strong>' +
                  '<div class="tiny muted">' + esc(b.entity_type) + ' • ' + esc(UI.formatDate(b.created_at)) + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="flex-wrap">' +
                '<button type="button" class="btn btn-outline btn-sm" data-nav="' + (b.entity_type === 'ayah' ? 'read' : 'learn') + '" data-param="' + (b.entity_type === 'ayah' ? 'A-001-001' : 'LM-01') + '">খুলুন</button>' +
                '<button type="button" class="btn btn-subtle btn-sm" data-del-bm="' + esc(b.id) + '">মুছুন</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>';
      }

      container.innerHTML = html;

      container.querySelectorAll('[data-del-bm]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          SQLC.DB.delete('bookmarks', btn.getAttribute('data-del-bm')).then(function () {
            UI.toast('বুকমার্ক মুছে ফেলা হয়েছে');
            SQLC.Views.bookmarks(container);
          });
        });
      });
    });
  };
})(window);
