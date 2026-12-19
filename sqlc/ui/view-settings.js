/**
 * File: sqlc/ui/view-settings.js
 * Purpose: App settings (language, Arabic font scale, device TTS options),
 *          JSON backup/restore, storage diagnostics (all 14+ stores), and reset.
 */
(function (global) {
  'use strict';
  var SQLC = global.SQLC = global.SQLC || {};
  SQLC.Views = SQLC.Views || {};

  SQLC.Views.settings = function (container) {
    var UI = SQLC.UI;
    var esc = UI.esc;

    return Promise.all([
      SQLC.DB.get('app_settings', 'global'),
      SQLC.DB.getDiagnostics(),
      SQLC.AudioService.getCacheSummary()
    ]).then(function (res) {
      var s = Object.assign({}, SQLC.Config.DEFAULT_SETTINGS, res[0] || {});
      var diag = res[1];
      var cacheSum = res[2];
      var audioCap = SQLC.AudioService.getCapability();
      var swLabel = cacheSum.swState === 'registered' ? 'সক্রিয় (Registered)'
        : cacheSum.swState === 'file_protocol_skipped' ? 'file:// (HopWeb) — স্কিপড'
        : cacheSum.swState === 'unsupported' ? 'সমর্থিত নয়'
        : cacheSum.swState;

      var html =
        '<h1 style="font-size:1.35rem;color:var(--color-primary-dark);">' + UI.bi('সেটিংস ও ডাটা ব্যবস্থাপনা', 'Settings & Diagnostics', true) + '</h1>' +
        '<p class="small muted mb-md">ভাষা, আরবি ফন্ট আকার, অডিও প্রিভিউ এবং অফলাইন ব্যাকআপ নিয়ন্ত্রণ করুন।</p>' +

        '<div class="card">' +
          '<h2 class="section-title mb-sm">প্রদর্শন ও ভাষা</h2>' +
          '<div class="list-item">' +
            '<label class="small" for="set-lang"><strong>ভাষা মোড (Language)</strong></label>' +
            '<select id="set-lang" style="padding:7px 10px;border-radius:9px;border:1px solid var(--color-border);">' +
              '<option value="both" ' + (s.language === 'both' ? 'selected' : '') + '>বাংলা + English</option>' +
              '<option value="bn" ' + (s.language === 'bn' ? 'selected' : '') + '>শুধু বাংলা</option>' +
              '<option value="en" ' + (s.language === 'en' ? 'selected' : '') + '>English Only</option>' +
            '</select>' +
          '</div>' +
          '<div class="list-item">' +
            '<label class="small" for="set-scale"><strong>আরবি ফন্ট আকার: <span id="lbl-scale">' + Math.round(s.arabicScale * 100) + '%</span></strong></label>' +
            '<input id="set-scale" type="range" min="0.85" max="1.4" step="0.05" value="' + s.arabicScale + '" style="accent-color:var(--color-primary);">' +
          '</div>' +
          '<div class="list-item">' +
            '<label class="small" for="set-tts"><strong>ডিভাইস TTS অডিও প্রিভিউ</strong><div class="tiny muted">ক্বারী রেকর্ডিং নয় — কেবল ডিভাইস সিন্থেসিস</div></label>' +
            '<input id="set-tts" type="checkbox" ' + (s.enableDeviceTts !== false ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:var(--color-primary);">' +
          '</div>' +
          '<div class="list-item">' +
            '<label class="small" for="set-rate"><strong>TTS গতি: <span id="lbl-rate">' + s.ttsRate + 'x</span></strong></label>' +
            '<input id="set-rate" type="range" min="0.55" max="1.1" step="0.05" value="' + s.ttsRate + '" style="accent-color:var(--color-primary);">' +
          '</div>' +
        '</div>' +

        '<div class="card mt-md">' +
          '<h2 class="section-title mb-sm">অফলাইন অডিও ক্যাশ (Service Worker)</h2>' +
          '<p class="tiny muted mb-sm">যাচাইকৃত MP3 অডিও <code>assets/audio/</code>-এ যুক্ত থাকলে এক ক্লিকেই অফলাইনে সেভ করে নেওয়া যাবে।</p>' +
          '<div class="small">' +
            '<div class="list-item"><span>Service Worker</span><span class="badge ' + (cacheSum.swState === 'registered' ? 'badge-mastered' : 'badge-available') + '">' + esc(swLabel) + '</span></div>' +
            '<div class="list-item"><span>Cache API (<code>sqlc-audio-v1</code>)</span><span class="badge ' + (cacheSum.cacheApiSupported ? 'badge-mastered' : 'badge-locked') + '">' + (cacheSum.cacheApiSupported ? 'সমর্থিত' : 'সমর্থিত নয়') + '</span></div>' +
            '<div class="list-item"><span>আপলোডকৃত যাচাইকৃত অডিও</span><strong>' + cacheSum.configuredCount + ' / ' + cacheSum.totalSlots + '</strong></div>' +
            '<div class="list-item"><span>অফলাইনে ক্যাশকৃত ফাইল</span><strong>' + cacheSum.cachedCount + '</strong></div>' +
          '</div>' +
          '<div id="audio-cache-progress" class="tiny muted mt-sm"></div>' +
          '<div class="flex-wrap mt-md">' +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-cache-audio">অডিও অফলাইনে সেভ করুন</button>' +
            '<button type="button" class="btn btn-subtle btn-sm" id="btn-clear-audio-cache">অডিও ক্যাশ মুছুন</button>' +
            '<button type="button" class="btn btn-outline btn-sm" id="btn-tts-guide">Android আরবি TTS গাইড</button>' +
          '</div>' +
        '</div>' +

        '<div class="card mt-md">' +
          '<h2 class="section-title mb-sm">অডিও ও ব্রাউজার সক্ষমতা</h2>' +
          '<div class="small">' +
            '<div class="list-item"><span>Web Speech TTS</span><span class="badge ' + (audioCap.hasSpeechSynthesis ? 'badge-mastered' : 'badge-locked') + '">' + (audioCap.hasSpeechSynthesis ? 'পাওয়া গেছে' : 'নেই') + '</span></div>' +
            '<div class="list-item"><span>আরবি TTS ভয়েস</span><span class="badge ' + (audioCap.hasArabicTtsVoice ? 'badge-mastered' : 'badge-available') + '">' + (audioCap.hasArabicTtsVoice ? esc(audioCap.arabicVoiceName) : 'ইনস্টল করা নেই') + '</span></div>' +
            '<div class="list-item"><span>মাইক্রোফোন API</span><span class="badge ' + (audioCap.hasMicrophoneApi ? 'badge-mastered' : 'badge-locked') + '">' + (audioCap.hasMicrophoneApi ? 'সমর্থিত' : 'সমর্থিত নয়') + '</span></div>' +
            '<div class="list-item"><span>MediaRecorder</span><span class="badge ' + (audioCap.hasMediaRecorder ? 'badge-mastered' : 'badge-locked') + '">' + (audioCap.hasMediaRecorder ? 'সমর্থিত' : 'সমর্থিত নয়') + '</span></div>' +
          '</div>' +
        '</div>' +

        '<div class="card mt-md">' +
          '<h2 class="section-title mb-sm">অগ্রগতি ব্যাকআপ ও রিসেট</h2>' +
          '<div class="flex-wrap">' +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-export-json">JSON ব্যাকআপ ডাউনলোড</button>' +
            '<label class="btn btn-outline btn-sm" style="cursor:pointer;">JSON রিস্টোর<input type="file" id="input-import-json" accept=".json,application/json" style="display:none;"></label>' +
            '<button type="button" class="btn btn-danger btn-sm" id="btn-reset-progress">শিক্ষার্থীর ডাটা রিসেট</button>' +
          '</div>' +
        '</div>' +

        '<div class="card mt-md">' +
          '<h2 class="section-title mb-sm">ডাটাবেস ডায়াগনস্টিক্স (' + esc(diag.backend) + ')</h2>' +
          '<p class="tiny muted mb-sm">মোট স্টোর: ' + diag.storeCount + ' (মূল ১৪টি SQLC স্টোর + ২টি ইউটিলিটি স্টোর) • স্কিমা ভার্সন: v' + diag.schemaVersion + '</p>' +
          '<div class="grid-2">' +
            diag.stores.map(function (st) {
              return '<div class="flex-between" style="padding:6px 9px;background:var(--color-bg);border-radius:8px;font-size:0.78rem;">' +
                '<code>' + esc(st.store) + '</code><strong>' + st.count + '</strong>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';

      container.innerHTML = html;

      function persist(patch) {
        s = Object.assign({ id: 'global' }, s, patch);
        return SQLC.DB.put('app_settings', s).then(function () {
          SQLC.App.applySettings(s);
          UI.toast('সেটিংস সংরক্ষিত হয়েছে');
        });
      }

      document.getElementById('set-lang').addEventListener('change', function (e) { persist({ language: e.target.value }); });
      document.getElementById('set-scale').addEventListener('input', function (e) {
        var val = parseFloat(e.target.value);
        document.getElementById('lbl-scale').textContent = Math.round(val * 100) + '%';
        document.documentElement.style.setProperty('--arabic-scale', val);
      });
      document.getElementById('set-scale').addEventListener('change', function (e) { persist({ arabicScale: parseFloat(e.target.value) }); });
      document.getElementById('set-tts').addEventListener('change', function (e) { persist({ enableDeviceTts: e.target.checked }); });
      document.getElementById('set-rate').addEventListener('change', function (e) {
        var val = parseFloat(e.target.value);
        document.getElementById('lbl-rate').textContent = val + 'x';
        persist({ ttsRate: val });
      });

      document.getElementById('btn-cache-audio').addEventListener('click', function () {
        var statusEl = document.getElementById('audio-cache-progress');
        var btn = document.getElementById('btn-cache-audio');
        btn.disabled = true;
        if (statusEl) statusEl.textContent = 'যাচাইকৃত অডিও তালিকা পরীক্ষা করা হচ্ছে...';
        SQLC.AudioService.cacheAllAudio(function (p) {
          if (statusEl) statusEl.textContent = 'ডাউনলোড হচ্ছে: ' + p.done + '/' + p.total + ' (সফল: ' + p.downloaded + ')';
        }).then(function (res) {
          btn.disabled = false;
          UI.toast(res.message_bn);
          SQLC.Views.settings(container);
        });
      });

      document.getElementById('btn-clear-audio-cache').addEventListener('click', function () {
        SQLC.AudioService.clearAudioCache().then(function (res) {
          UI.toast(res.message_bn);
          SQLC.Views.settings(container);
        });
      });

      document.getElementById('btn-tts-guide').addEventListener('click', function () {
        UI.showModal('Android-এ আরবি TTS চালু করার নিয়ম', SQLC.AudioService.getTtsInstallGuideHtml());
      });

      document.getElementById('btn-export-json').addEventListener('click', function () {
        SQLC.DB.exportAll().then(function (dump) {
          var blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'sqlc-backup-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          UI.toast('ব্যাকআপ ফাইল তৈরি হয়েছে');
        });
      });

      document.getElementById('input-import-json').addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(reader.result);
            SQLC.DB.importStudentData(parsed).then(function () {
              UI.toast('ব্যাকআপ সফলভাবে রিস্টোর হয়েছে');
              SQLC.Views.settings(container);
            }).catch(function (err) {
              UI.toast('রিস্টোর ব্যর্থ: ' + err.message);
            });
          } catch (err) {
            UI.toast('অবৈধ JSON ফাইল');
          }
        };
        reader.readAsText(file);
      });

      document.getElementById('btn-reset-progress').addEventListener('click', function () {
        UI.showModal('নিশ্চিত করুন',
          '<p class="small">আপনি কি সকল শেখার অগ্রগতি, মূল্যায়ন স্কোর, অনুশীলন লগ ও বুকমার্ক মুছে নতুনভাবে শুরু করতে চান?</p>' +
          '<div class="flex-wrap mt-md">' +
            '<button type="button" class="btn btn-danger btn-sm" id="confirm-reset-yes">হ্যাঁ, রিসেট করুন</button>' +
            '<button type="button" class="btn btn-subtle btn-sm" id="confirm-reset-no">বাতিল</button>' +
          '</div>'
        );
        document.getElementById('confirm-reset-no').addEventListener('click', UI.closeModal);
        document.getElementById('confirm-reset-yes').addEventListener('click', function () {
          Promise.all([
            SQLC.DB.clearStore('student_profiles'),
            SQLC.DB.clearStore('student_skills'),
            SQLC.DB.clearStore('practice_records'),
            SQLC.DB.clearStore('assessment_results'),
            SQLC.DB.clearStore('learning_progress'),
            SQLC.DB.clearStore('bookmarks')
          ]).then(function () {
            return SQLC.SeedService.seedAll();
          }).then(function () {
            UI.closeModal();
            UI.toast('ডাটা রিসেট সম্পন্ন হয়েছে');
            SQLC.Views.settings(container);
          });
        });
      });
    });
  };
})(window);
