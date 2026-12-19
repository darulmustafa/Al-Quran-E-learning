/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sw.js
 * Purpose: Service Worker for offline app-shell caching and
 *          dedicated Cache API storage for verified audio files.
 * Note: Only registers on http(s):// origins (skipped safely on file:// / HopWeb).
 */
'use strict';

var APP_CACHE = 'sqlc-app-v1';
var AUDIO_CACHE = 'sqlc-audio-v1';

var APP_SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './assets/icons/icon.svg',
  './sqlc/css/variables.css',
  './sqlc/css/base.css',
  './sqlc/css/layout.css',
  './sqlc/css/components.css',
  './sqlc/config/app-config.js',
  './sqlc/data/hijaiyah.data.js',
  './sqlc/data/harakat.data.js',
  './sqlc/data/modules.data.js',
  './sqlc/data/placement.data.js',
  './sqlc/data/tajweed.data.js',
  './sqlc/data/quran-demo.data.js',
  './sqlc/data/audio.data.js',
  './sqlc/core/event-bus.js',
  './sqlc/core/db-schema.js',
  './sqlc/core/db-service.js',
  './sqlc/core/seed-service.js',
  './sqlc/core/audio-service.js',
  './sqlc/engines/skill-tracker.js',
  './sqlc/engines/adaptive-engine.js',
  './sqlc/engines/assessment-engine.js',
  './sqlc/engines/learning-engine.js',
  './sqlc/engines/ayah-map-engine.js',
  './sqlc/engines/ste-placeholder.js',
  './sqlc/ui/ui-helpers.js',
  './sqlc/ui/view-home.js',
  './sqlc/ui/view-learn.js',
  './sqlc/ui/view-read.js',
  './sqlc/ui/view-practice.js',
  './sqlc/ui/view-assessment.js',
  './sqlc/ui/view-progress.js',
  './sqlc/ui/view-bookmarks.js',
  './sqlc/ui/view-settings.js',
  './sqlc/app.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(APP_CACHE).then(function (cache) {
      return cache.addAll(APP_SHELL_FILES);
    }).catch(function () {
      // Do not fail install if one optional asset is unreachable
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== APP_CACHE && key !== AUDIO_CACHE) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isAudioRequest(requestUrl) {
  return /\.(mp3|m4a|ogg|opus|wav)(\?.*)?$/i.test(requestUrl.pathname) ||
    requestUrl.pathname.indexOf('/assets/audio/') !== -1;
}

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var reqUrl;
  try {
    reqUrl = new URL(event.request.url);
  } catch (e) {
    return;
  }

  // Audio files: Cache-First in dedicated AUDIO_CACHE
  if (isAudioRequest(reqUrl)) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(function (cache) {
        return cache.match(event.request).then(function (cached) {
          if (cached) return cached;
          return fetch(event.request).then(function (resp) {
            if (resp && resp.ok) {
              cache.put(event.request, resp.clone());
            }
            return resp;
          });
        });
      })
    );
    return;
  }

  // App shell (same-origin): Cache-First, fallback to network
  if (reqUrl.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request).then(function (cached) {
        return cached || fetch(event.request).then(function (resp) {
          if (resp && resp.ok) {
            var copy = resp.clone();
            caches.open(APP_CACHE).then(function (cache) { cache.put(event.request, copy); });
          }
          return resp;
        });
      })
    );
  }
});
