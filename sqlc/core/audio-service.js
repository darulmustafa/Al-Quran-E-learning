/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/core/audio-service.js
 * Purpose: Honest reference audio service.
 *          Priority 1: Verified Qari audio file from reference_audio store (when available).
 *          Priority 2: Optional device Web Speech API TTS preview (explicitly labeled as non-Qari synthesis).
 *          Never fakes audio playback or claims certified Tajweed pronunciation.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};
  var currentAudioEl = null;

  function findArabicVoice() {
    if (!global.speechSynthesis || typeof global.speechSynthesis.getVoices !== 'function') {
      return null;
    }
    var voices = global.speechSynthesis.getVoices() || [];
    var ar = voices.find(function (v) { return /^ar(-|_)/i.test(v.lang); });
    return ar || voices.find(function (v) { return /^ar/i.test(v.lang); }) || null;
  }

  SQLC.AudioService = {
    getCapability: function () {
      var hasSpeech = !!(global.speechSynthesis && typeof global.SpeechSynthesisUtterance !== 'undefined');
      var arVoice = hasSpeech ? findArabicVoice() : null;
      var hasMediaDevices = !!(global.navigator && global.navigator.mediaDevices && global.navigator.mediaDevices.getUserMedia);
      var hasMediaRecorder = typeof global.MediaRecorder !== 'undefined';
      var hasAudioContext = !!(global.AudioContext || global.webkitAudioContext);
      return {
        hasSpeechSynthesis: hasSpeech,
        hasArabicTtsVoice: !!arVoice,
        arabicVoiceName: arVoice ? arVoice.name : null,
        hasVerifiedQariFiles: false, // Phase 1 ships without bundled Qari MP3s
        hasMicrophoneApi: hasMediaDevices,
        hasMediaRecorder: hasMediaRecorder,
        hasWebAudio: hasAudioContext
      };
    },

    stop: function () {
      if (currentAudioEl) {
        try { currentAudioEl.pause(); currentAudioEl.currentTime = 0; } catch (e) {}
        currentAudioEl = null;
      }
      if (global.speechSynthesis) {
        try { global.speechSynthesis.cancel(); } catch (e) {}
      }
    },

    /**
     * Play an audio reference honestly.
     * Returns { ok, mode: 'qari_file' | 'device_tts' | 'unavailable', message_bn, message_en }
     */
    playArabic: function (arabicText, opts) {
      opts = opts || {};
      var self = this;
      self.stop();

      // Priority 1: Check for verified URL if passed
      if (opts.url) {
        return new Promise(function (resolve) {
          try {
            var audio = new Audio(opts.url);
            currentAudioEl = audio;
            audio.play().then(function () {
              resolve({
                ok: true,
                mode: 'qari_file',
                message_bn: 'যাচাইকৃত অডিও ফাইল চালু হয়েছে।',
                message_en: 'Playing verified audio file.'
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
      }

      // Priority 2: Device TTS preview (ONLY if enabled and supported)
      var cap = self.getCapability();
      if (!opts.allowTts && opts.allowTts !== undefined) {
        return Promise.resolve({
          ok: false,
          mode: 'unavailable',
          message_bn: 'সেটিংসে ডিভাইস TTS বন্ধ করা আছে। যাচাইকৃত ক্বারী অডিও ফেজ ২-এ যুক্ত হবে।',
          message_en: 'Device TTS is disabled in Settings. Verified Qari audio will be added in Phase 2.'
        });
      }

      if (!cap.hasSpeechSynthesis) {
        return Promise.resolve({
          ok: false,
          mode: 'unavailable',
          message_bn: 'এই ডিভাইসের ব্রাউজার/WebView-এ আরবি অডিও সিন্থেসিস পাওয়া যায়নি।',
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
              message_bn: arVoice
                ? 'ডিভাইস TTS প্রিভিউ চলছে (এটি যাচাইকৃত ক্বারীর তিলাওয়াত নয়)।'
                : 'ডিভাইসে নির্দিষ্ট আরবি ভয়েস না থাকায় সাধারণ TTS চেষ্টা করা হচ্ছে।',
              message_en: arVoice
                ? 'Playing device TTS preview (NOT a certified Qari recording).'
                : 'No dedicated Arabic voice found; attempting default TTS.'
            });
          };
          utter.onerror = function () {
            resolve({
              ok: false,
              mode: 'unavailable',
              message_bn: 'ডিভাইসে আরবি TTS ভয়েস চালু হয়নি। Android Settings → Text-to-Speech থেকে আরবি ভয়েস ইনস্টল করা যেতে পারে।',
              message_en: 'Arabic TTS playback failed. Install an Arabic TTS voice on Android or wait for Phase 2 Qari audio.'
            });
          };

          global.speechSynthesis.speak(utter);

          // Safety timeout in WebViews that don't fire onstart
          setTimeout(function () {
            resolve({
              ok: true,
              mode: 'device_tts',
              hasArabicVoice: !!arVoice,
              message_bn: 'ডিভাইস TTS প্রিভিউ অনুরোধ পাঠানো হয়েছে (যাচাইকৃত ক্বারীর অডিও নয়)।',
              message_en: 'Requested device TTS preview (not a certified Qari recording).'
            });
          }, 450);
        } catch (err) {
          resolve({
            ok: false,
            mode: 'unavailable',
            message_bn: 'অডিও চালু করতে সমস্যা হয়েছে।',
            message_en: 'Unable to start audio playback.'
          });
        }
      });
    }
  };
})(window);
