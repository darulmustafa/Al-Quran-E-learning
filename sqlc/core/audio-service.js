/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/core/audio-service.js
 * Purpose: Honest reference audio & offline audio cache service.
 *          Priority 1: Verified audio file from reference_audio catalog (Cache API / network).
 *          Priority 2: Optional device Web Speech API TTS preview (explicitly labeled non-Qari).
 *          Never fakes audio files or claims system TTS auto-installation.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};
  var AUDIO_CACHE_NAME = 'sqlc-audio-v1';
  var currentAudioEl = null;
  var currentObjectUrl = null;
  var swState = 'not_checked'; // 'registered' | 'unsupported' | 'file_protocol_skipped' | 'error'

  function findArabicVoice() {
    if (!global.speechSynthesis || typeof global.speechSynthesis.getVoices !== 'function') {
      return null;
    }
    var voices = global.speechSynthesis.getVoices() || [];
    var ar = voices.find(function (v) { return /^ar(-|_)/i.test(v.lang); });
    return ar || voices.find(function (v) { return /^ar/i.test(v.lang); }) || null;
  }

  function revokeObjectUrl() {
    if (currentObjectUrl) {
      try { URL.revokeObjectURL(currentObjectUrl); } catch (e) {}
      currentObjectUrl = null;
    }
  }

  function lookupAudioItem(audioRefId) {
    if (!audioRefId) return null;
    var items = (SQLC.Data && SQLC.Data.referenceAudio && SQLC.Data.referenceAudio.items) || [];
    return items.find(function (it) { return it.id === audioRefId; }) || null;
  }

  function isSwAllowedOrigin() {
    if (!global.location) return false;
    var proto = global.location.protocol;
    var host = global.location.hostname;
    return proto === 'https:' || (proto === 'http:' && (host === 'localhost' || host === '127.0.0.1'));
  }

  SQLC.AudioService = {
    AUDIO_CACHE_NAME: AUDIO_CACHE_NAME,

    registerServiceWorker: function () {
      if (!global.navigator || !('serviceWorker' in global.navigator)) {
        swState = 'unsupported';
        return Promise.resolve({ ok: false, state: swState });
      }
      if (!isSwAllowedOrigin()) {
        swState = 'file_protocol_skipped';
        return Promise.resolve({ ok: false, state: swState });
      }
      return global.navigator.serviceWorker.register('./sw.js')
        .then(function () {
          swState = 'registered';
          return { ok: true, state: swState };
        })
        .catch(function (err) {
          swState = 'error';
          console.warn('[SQLC.Audio] SW registration skipped:', err.message);
          return { ok: false, state: swState, error: err.message };
        });
    },

    getCapability: function () {
      var hasSpeech = !!(global.speechSynthesis && typeof global.SpeechSynthesisUtterance !== 'undefined');
      var arVoice = hasSpeech ? findArabicVoice() : null;
      var hasMediaDevices = !!(global.navigator && global.navigator.mediaDevices && global.navigator.mediaDevices.getUserMedia);
      var hasMediaRecorder = typeof global.MediaRecorder !== 'undefined';
      var hasAudioContext = !!(global.AudioContext || global.webkitAudioContext);
      var hasCacheApi = typeof global.caches !== 'undefined';
      var hasSw = !!(global.navigator && 'serviceWorker' in global.navigator);
      var configuredCount = this.getConfiguredAudioItems().length;

      return {
        hasSpeechSynthesis: hasSpeech,
        hasArabicTtsVoice: !!arVoice,
        arabicVoiceName: arVoice ? arVoice.name : null,
        hasVerifiedQariFiles: configuredCount > 0,
        configuredAudioCount: configuredCount,
        hasCacheApi: hasCacheApi,
        hasServiceWorker: hasSw,
        swState: swState,
        hasMicrophoneApi: hasMediaDevices,
        hasMediaRecorder: hasMediaRecorder,
        hasWebAudio: hasAudioContext
      };
    },

    getAllAudioSlots: function () {
      return (SQLC.Data && SQLC.Data.referenceAudio && SQLC.Data.referenceAudio.items) || [];
    },

    getConfiguredAudioItems: function () {
      return this.getAllAudioSlots().filter(function (it) {
        return typeof it.url === 'string' && it.url.trim().length > 0;
      });
    },

    getCacheSummary: function () {
      var totalSlots = this.getAllAudioSlots().length;
      var configured = this.getConfiguredAudioItems();
      var summary = {
        totalSlots: totalSlots,
        configuredCount: configured.length,
        cachedCount: 0,
        cacheApiSupported: typeof global.caches !== 'undefined',
        swState: swState
      };
      if (!summary.cacheApiSupported) {
        return Promise.resolve(summary);
      }
      return global.caches.open(AUDIO_CACHE_NAME)
        .then(function (cache) {
          return cache.keys();
        })
        .then(function (keys) {
          summary.cachedCount = keys.length;
          return summary;
        })
        .catch(function () {
          return summary;
        });
    },

    /**
     * Downloads all configured (non-null url) audio files into Cache API for offline use.
     * Honestly reports when 0 verified audio files have been added yet.
     */
    cacheAllAudio: function (onProgress) {
      var configured = this.getConfiguredAudioItems();
      if (!configured.length) {
        return Promise.resolve({
          ok: false,
          downloaded: 0,
          failed: 0,
          total: 0,
          message_bn: 'এখনো কোনো যাচাইকৃত MP3 অডিও ফাইল যুক্ত করা হয়নি (0/' + this.getAllAudioSlots().length + ')। assets/audio/ ফোল্ডারে MP3 রেখে reference_audio.json-এ url যুক্ত করুন।',
          message_en: 'No verified MP3 files are configured yet. Place files in assets/audio/ and set their urls.'
        });
      }
      if (typeof global.caches === 'undefined') {
        return Promise.resolve({
          ok: false,
          downloaded: 0,
          failed: configured.length,
          total: configured.length,
          message_bn: 'এই ব্রাউজার/WebView-এ Cache API সমর্থিত নয় (file:// প্রোটোকলে Cache API কাজ করে না)।',
          message_en: 'Cache API is unavailable in this environment.'
        });
      }

      var downloaded = 0;
      var failed = 0;

      return global.caches.open(AUDIO_CACHE_NAME).then(function (cache) {
        var chain = Promise.resolve();
        configured.forEach(function (item, idx) {
          chain = chain.then(function () {
            return fetch(item.url)
              .then(function (resp) {
                if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : 'error'));
                return cache.put(item.url, resp.clone()).then(function () {
                  downloaded += 1;
                });
              })
              .catch(function () {
                failed += 1;
              })
              .then(function () {
                if (typeof onProgress === 'function') {
                  onProgress({ done: idx + 1, total: configured.length, downloaded: downloaded, failed: failed });
                }
              });
          });
        });
        return chain;
      }).then(function () {
        return {
          ok: downloaded > 0,
          downloaded: downloaded,
          failed: failed,
          total: configured.length,
          message_bn: downloaded + '/' + configured.length + 'টি অডিও ফাইল অফলাইনে ক্যাশ করা হয়েছে' + (failed ? ' (' + failed + 'টি ব্যর্থ)।' : '।'),
          message_en: 'Cached ' + downloaded + '/' + configured.length + ' audio files offline.'
        };
      });
    },

    clearAudioCache: function () {
      if (typeof global.caches === 'undefined') {
        return Promise.resolve({ ok: false, message_bn: 'Cache API সমর্থিত নয়।' });
      }
      return global.caches.delete(AUDIO_CACHE_NAME).then(function (removed) {
        return {
          ok: true,
          removed: !!removed,
          message_bn: removed ? 'অফলাইন অডিও ক্যাশ মুছে ফেলা হয়েছে।' : 'ক্যাশে কোনো অডিও ছিল না।'
        };
      });
    },

    getTtsInstallGuideHtml: function () {
      return '' +
        '<p class="small mb-sm">নিরাপত্তা নিয়মের কারণে কোনো ওয়েবসাইট সরাসরি Android ফোনের সিস্টেমে আরবি TTS অটো-ইনস্টল করতে পারে না। তবে আপনি ৩০ সেকেন্ডেই নিজে চালু করতে পারেন:</p>' +
        '<ol class="small" style="padding-left:20px;line-height:1.75;">' +
          '<li>Android ফোনের <strong>Settings</strong> খুলুন।</li>' +
          '<li><strong>System / General Management → Text-to-speech output</strong> এ যান।</li>' +
          '<li><strong>Speech Services by Google</strong>-এর পাশে সেটিংস (⚙️) আইকনে ট্যাপ করুন।</li>' +
          '<li><strong>Install voice data → Arabic (العربية)</strong> ডাউনলোড করুন।</li>' +
          '<li>অ্যাপটি বন্ধ করে আবার খুলুন।</li>' +
        '</ol>' +
        '<div class="notice notice-info mt-md"><strong>আরও ভালো সমাধান:</strong> কুরআনের সঠিক মাখরাজ ও তাজবীদের জন্য আসল রেকর্ডেড MP3 ফাইল <code>assets/audio/</code> ফোল্ডারে যুক্ত করে অফলাইন ক্যাশ ব্যবহার করা উত্তম—তাহলে কোনো TTS ছাড়াই সব ফোনে চলবে।</div>';
    },

    stop: function () {
      if (currentAudioEl) {
        try { currentAudioEl.pause(); currentAudioEl.currentTime = 0; } catch (e) {}
        currentAudioEl = null;
      }
      revokeObjectUrl();
      if (global.speechSynthesis) {
        try { global.speechSynthesis.cancel(); } catch (e) {}
      }
    },

    /**
     * Play an audio reference honestly.
     * Supports opts.url or opts.audioRefId (looked up in reference_audio catalog).
     */
    playArabic: function (arabicText, opts) {
      opts = opts || {};
      var self = this;
      self.stop();

      var resolvedUrl = opts.url || null;
      if (!resolvedUrl && opts.audioRefId) {
        var found = lookupAudioItem(opts.audioRefId);
        if (found && found.url) resolvedUrl = found.url;
      }

      // Priority 1: Real verified audio file (preferring Cache API copy for offline speed)
      if (resolvedUrl) {
        var loadSrc = (typeof global.caches !== 'undefined')
          ? global.caches.open(AUDIO_CACHE_NAME).then(function (cache) {
              return cache.match(resolvedUrl);
            }).then(function (cached) {
              if (cached) {
                return cached.blob().then(function (blob) {
                  currentObjectUrl = URL.createObjectURL(blob);
                  return { src: currentObjectUrl, fromCache: true };
                });
              }
              return { src: resolvedUrl, fromCache: false };
            }).catch(function () {
              return { src: resolvedUrl, fromCache: false };
            })
          : Promise.resolve({ src: resolvedUrl, fromCache: false });

        return loadSrc.then(function (info) {
          return new Promise(function (resolve) {
            try {
              var audio = new Audio(info.src);
              currentAudioEl = audio;
              audio.play().then(function () {
                resolve({
                  ok: true,
                  mode: 'verified_audio',
                  fromCache: info.fromCache,
                  message_bn: info.fromCache ? 'অফলাইন ক্যাশ থেকে যাচাইকৃত অডিও চলছে।' : 'যাচাইকৃত অডিও ফাইল চলছে।',
                  message_en: info.fromCache ? 'Playing verified audio from offline cache.' : 'Playing verified audio file.'
                });
              }).catch(function () {
                resolve({
                  ok: false,
                  mode: 'unavailable',
                  message_bn: 'অডিও ফাইল চালু করা যায়নি।',
                  message_en: 'Could not play audio file.'
                });
              });
            } catch (e) {
              resolve({
                ok: false,
                mode: 'unavailable',
                message_bn: 'অডিও প্লেব্যাক এই ডিভাইসে সমর্থিত নয়।',
                message_en: 'Audio playback is not supported on this device.'
              });
            }
          });
        });
      }

      // Priority 2: Device TTS preview (only if enabled and supported)
      var cap = self.getCapability();
      if (!opts.allowTts && opts.allowTts !== undefined) {
        return Promise.resolve({
          ok: false,
          mode: 'unavailable',
          needsTtsGuide: true,
          message_bn: 'সেটিংসে ডিভাইস TTS বন্ধ আছে। যাচাইকৃত MP3 অডিও যুক্ত হলে তা সরাসরি চলবে।',
          message_en: 'Device TTS is disabled in Settings.'
        });
      }

      if (!cap.hasSpeechSynthesis) {
        return Promise.resolve({
          ok: false,
          mode: 'unavailable',
          needsTtsGuide: true,
          message_bn: 'এই ব্রাউজার/WebView-এ আরবি TTS সমর্থিত নয়। সেটিংস থেকে গাইড দেখুন।',
          message_en: 'Speech synthesis is unavailable in this browser/WebView.'
        });
      }

      return new Promise(function (resolve) {
        try {
          var utter = new global.SpeechSynthesisUtterance(arabicText);
          utter.lang = 'ar-SA';
          var arVoice = findArabicVoice();
          if (arVoice) {
            utter.voice = arVoice;
            utter.lang = arVoice.lang;
          }
          utter.rate = opts.rate || 0.78;
          utter.pitch = 1.0;

          utter.onstart = function () {
            resolve({
              ok: true,
              mode: 'device_tts',
              hasArabicVoice: !!arVoice,
              needsTtsGuide: !arVoice,
              message_bn: arVoice
                ? 'ডিভাইস TTS প্রিভিউ চলছে (এটি যাচাইকৃত ক্বারীর তিলাওয়াত নয়)।'
                : 'নির্দিষ্ট আরবি ভয়েস পাওয়া যায়নি—সাধারণ TTS চেষ্টা করা হচ্ছে।',
              message_en: arVoice
                ? 'Playing device TTS preview (NOT a certified Qari recording).'
                : 'No dedicated Arabic voice found; attempting default TTS.'
            });
          };
          utter.onerror = function () {
            resolve({
              ok: false,
              mode: 'unavailable',
              needsTtsGuide: true,
              message_bn: 'ডিভাইসে আরবি TTS ভয়েস চালু হয়নি। সেটিংস থেকে ডাউনলোড গাইড দেখুন।',
              message_en: 'Arabic TTS playback failed. Check Settings for install guide.'
            });
          };

          global.speechSynthesis.speak(utter);

          setTimeout(function () {
            resolve({
              ok: true,
              mode: 'device_tts',
              hasArabicVoice: !!arVoice,
              needsTtsGuide: !arVoice,
              message_bn: 'ডিভাইস TTS প্রিভিউ অনুরোধ পাঠানো হয়েছে (যাচাইকৃত ক্বারীর অডিও নয়)।',
              message_en: 'Requested device TTS preview (not a certified Qari recording).'
            });
          }, 450);
        } catch (err) {
          resolve({
            ok: false,
            mode: 'unavailable',
            needsTtsGuide: true,
            message_bn: 'অডিও চালু করতে সমস্যা হয়েছে।',
            message_en: 'Unable to start audio playback.'
          });
        }
      });
    }
  };
})(window);
