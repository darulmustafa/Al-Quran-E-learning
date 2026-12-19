/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/engines/ste-placeholder.js
 * Purpose: Salamot Tajweed Engine (STE) Phase 3/4 architectural specification.
 *          Strictly obeys project rules:
 *          - NEVER fakes AI pronunciation or Tajweed scoring.
 *          - Always returns explicit "Unable to assess reliably" when AI models are not integrated.
 *          - Offers a REAL, honest Android microphone permission + MediaRecorder local playback test.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};
  var mediaRecorder = null;
  var recordedChunks = [];
  var activeStream = null;

  SQLC.STE = {
    STATUS: 'planned_phase_3_4',

    PIPELINE_STEPS: [
      { step: 1, id: 'capture',     bn: 'অডিও ধারণ (Microphone Capture)', en: 'Audio Capture', status: 'device_test_available' },
      { step: 2, id: 'preprocess',  bn: 'অডিও প্রি-প্রসেসিং (নয়েজ/রিস্যাম্পল)', en: 'Audio Preprocessing', status: 'planned' },
      { step: 3, id: 'asr',         bn: 'কুরআন-ভিত্তিক স্পিচ রিকগনিশন', en: 'Speech Recognition (Quran-specific)', status: 'planned' },
      { step: 4, id: 'alignment',   bn: 'রেফারেন্স আয়াতের সাথে অ্যালাইনমেন্ট', en: 'Reference Alignment', status: 'planned' },
      { step: 5, id: 'pronounce',   bn: 'উচ্চারণ মূল্যায়ন (মাখরাজ ও হরফ)', en: 'Pronunciation Assessment', status: 'planned' },
      { step: 6, id: 'tajweed',     bn: 'তাজবীদ মূল্যায়ন (গুন্নাহ, মাদ, ইদগাম ইত্যাদি)', en: 'Tajweed Rule Assessment', status: 'planned' },
      { step: 7, id: 'errors',      bn: 'ভুলের শ্রেণিবিন্যাস (Error Classification)', en: 'Error Classification', status: 'planned' },
      { step: 8, id: 'confidence',  bn: 'কনফিডেন্স যাচাই ও অনিশ্চয়তা হ্যান্ডলিং', en: 'Confidence Evaluation', status: 'planned' },
      { step: 9, id: 'feedback',    bn: 'শিক্ষার্থী-বান্ধব ফিডব্যাক তৈরি', en: 'Feedback Generation', status: 'planned' }
    ],

    assessRecitation: function () {
      // Honesty rule: Never invent AI capabilities or fake confidence scores.
      return {
        assessed: false,
        verdict: 'Unable to assess reliably',
        verdict_bn: 'নির্ভরযোগ্যভাবে মূল্যায়ন করা সম্ভব নয়',
        reason_bn: 'ফেজ ১-এ কোনো কুরআন-ভিত্তিক AI/অ্যাকুস্টিক মডেল যুক্ত নেই। ভুল বা ভিত্তিহীন তাজবীদ ফলাফল দেওয়া নিষিদ্ধ। ফেজ ৩/৪-এ যাচাইকৃত মডেল যুক্ত হবে।',
        reason_en: 'No validated Quran-specific acoustic or Tajweed AI model is integrated in Phase 1. Returning unsupported scores is prohibited by design.',
        pronunciation_assessment: { status: 'not_available', message: 'Unable to assess reliably' },
        tajweed_assessment: { status: 'not_available', message: 'Unable to assess reliably' }
      };
    },

    canRecord: function () {
      return !!(global.navigator && global.navigator.mediaDevices && global.navigator.mediaDevices.getUserMedia && typeof global.MediaRecorder !== 'undefined');
    },

    startMicTest: function () {
      if (!this.canRecord()) {
        return Promise.resolve({
          ok: false,
          message_bn: 'এই Android WebView/ব্রাউজারে MediaRecorder বা মাইক্রোফোন API সমর্থিত নয়।',
          message_en: 'MediaRecorder or Microphone API is not supported in this browser/WebView.'
        });
      }
      recordedChunks = [];
      return global.navigator.mediaDevices.getUserMedia({ audio: true })
        .then(function (stream) {
          activeStream = stream;
          mediaRecorder = new global.MediaRecorder(stream);
          mediaRecorder.ondataavailable = function (e) {
            if (e.data && e.data.size > 0) recordedChunks.push(e.data);
          };
          mediaRecorder.start();
          return {
            ok: true,
            message_bn: 'মাইক্রোফোন চালু আছে — রেকর্ডিং চলছে... (কোনো সার্ভারে পাঠানো হচ্ছে না)',
            message_en: 'Recording locally for hardware test... (nothing is uploaded).'
          };
        })
        .catch(function (err) {
          return {
            ok: false,
            message_bn: 'মাইক্রোফোন অনুমতি পাওয়া যায়নি: ' + (err && err.message ? err.message : 'Permission denied'),
            message_en: 'Microphone permission error: ' + (err && err.message ? err.message : 'Permission denied')
          };
        });
    },

    stopMicTest: function () {
      return new Promise(function (resolve) {
        if (!mediaRecorder || mediaRecorder.state === 'inactive') {
          resolve({ ok: false, audioUrl: null, message_bn: 'কোনো চলমান রেকর্ডিং নেই।' });
          return;
        }
        mediaRecorder.onstop = function () {
          var mime = (recordedChunks[0] && recordedChunks[0].type) || 'audio/webm';
          var blob = new Blob(recordedChunks, { type: mime });
          var url = URL.createObjectURL(blob);
          if (activeStream) {
            activeStream.getTracks().forEach(function (t) { t.stop(); });
            activeStream = null;
          }
          resolve({
            ok: true,
            audioUrl: url,
            sizeBytes: blob.size,
            mimeType: mime,
            assessment: SQLC.STE.assessRecitation()
          });
        };
        mediaRecorder.stop();
      });
    }
  };
})(window);
