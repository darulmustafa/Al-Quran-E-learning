/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/core/event-bus.js
 * Purpose: Decoupled publish/subscribe bus so learning, assessment,
 *          progress, audio, and UI modules communicate without tight coupling.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};
  var listeners = {};

  SQLC.EventBus = {
    on: function (event, handler) {
      if (typeof handler !== 'function') return function () {};
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(handler);
      return function unsubscribe() {
        SQLC.EventBus.off(event, handler);
      };
    },

    off: function (event, handler) {
      if (!listeners[event]) return;
      listeners[event] = listeners[event].filter(function (fn) {
        return fn !== handler;
      });
    },

    emit: function (event, payload) {
      var list = listeners[event];
      if (!list || !list.length) return;
      list.slice().forEach(function (fn) {
        try {
          fn(payload);
        } catch (err) {
          console.error('[SQLC.EventBus] Error in listener for "' + event + '":', err);
        }
      });
    },

    listEvents: function () {
      return Object.keys(listeners);
    }
  };
})(window);
