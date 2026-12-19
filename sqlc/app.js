/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/app.js
 * Purpose: Bootstraps DB, seeds initial data, builds 8-item navigation,
 *          and coordinates view routing via hash and click delegation.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  SQLC.App = {
    state: {
      route: 'home',
      param: null,
      settings: Object.assign({}, SQLC.Config.DEFAULT_SETTINGS)
    },

    applySettings: function (settings) {
      this.state.settings = Object.assign({}, SQLC.Config.DEFAULT_SETTINGS, settings || {});
      document.body.setAttribute('data-lang', this.state.settings.language || 'both');
      document.documentElement.style.setProperty('--arabic-scale', this.state.settings.arabicScale || 1);
    },

    openDrawer: function (open) {
      var sb = document.getElementById('sidebar');
      var bd = document.getElementById('sidebar-backdrop');
      if (!sb || !bd) return;
      sb.classList.toggle('open', !!open);
      bd.classList.toggle('open', !!open);
    },

    renderNav: function () {
      var UI = SQLC.UI;
      var items = SQLC.Config.NAV_ITEMS;
      var sbNav = document.getElementById('sidebar-nav');
      if (sbNav) {
        sbNav.innerHTML = items.map(function (it) {
          var active = SQLC.App.state.route === it.id ? 'active' : '';
          return '<button type="button" class="nav-link ' + active + '" data-nav="' + it.id + '">' +
            (UI.icons[it.id] || '') +
            '<span class="nav-link-text">' +
              '<span>' + UI.esc(it.label_bn) + '</span>' +
              '<span class="sub">' + UI.esc(it.label_en) + '</span>' +
            '</span>' +
          '</button>';
        }).join('');
      }

      var bNav = document.getElementById('bottom-nav');
      if (bNav) {
        var primary = [
          { id: 'home', label: 'হোম', icon: 'home' },
          { id: 'learn', label: 'শিখুন', icon: 'learn' },
          { id: 'practice', label: 'অনুশীলন', icon: 'practice' },
          { id: 'progress', label: 'অগ্রগতি', icon: 'progress' }
        ];
        bNav.innerHTML = primary.map(function (it) {
          var active = SQLC.App.state.route === it.id ? 'active' : '';
          return '<button type="button" class="bottom-tab ' + active + '" data-nav="' + it.id + '">' +
            UI.icons[it.icon] +
            '<span>' + it.label + '</span>' +
          '</button>';
        }).join('') +
        '<button type="button" class="bottom-tab" id="btn-bottom-more">' +
          UI.icons.menu +
          '<span>আরও</span>' +
        '</button>';

        var moreBtn = document.getElementById('btn-bottom-more');
        if (moreBtn) {
          moreBtn.addEventListener('click', function () { SQLC.App.openDrawer(true); });
        }
      }
    },

    navigate: function (route, param) {
      if (!SQLC.Views[route]) route = 'home';
      this.state.route = route;
      this.state.param = (typeof param === 'undefined' || param === '') ? null : param;
      this.openDrawer(false);
      this.renderNav();
      SQLC.AudioService.stop();

      var main = document.getElementById('view-container');
      if (!main) return;
      main.innerHTML = '<div class="card text-center muted small">লোড হচ্ছে...</div>';
      window.scrollTo({ top: 0, behavior: 'instant' });

      try {
        var maybePromise = SQLC.Views[route](main, this.state.param);
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(function (err) {
            console.error('[SQLC.App] View error:', err);
            main.innerHTML = '<div class="notice notice-danger">ভিউ লোড করতে ত্রুটি হয়েছে: ' + SQLC.UI.esc(err.message) + '</div>';
          });
        }
      } catch (err) {
        console.error('[SQLC.App] Render error:', err);
        main.innerHTML = '<div class="notice notice-danger">ভিউ রেন্ডার ত্রুটি: ' + SQLC.UI.esc(err.message) + '</div>';
      }

      try {
        var nextHash = '#' + route + (this.state.param ? '/' + this.state.param : '');
        if (window.location.hash !== nextHash) {
          window.history.replaceState(null, '', nextHash);
        }
      } catch (e) {}

      SQLC.EventBus.emit('route:changed', { route: route, param: this.state.param });
    },

    bindGlobalEvents: function () {
      document.addEventListener('click', function (e) {
        var target = e.target.closest('[data-nav]');
        if (!target) return;
        e.preventDefault();
        var route = target.getAttribute('data-nav');
        var param = target.getAttribute('data-param');
        SQLC.App.navigate(route, param);
      });

      var menuBtn = document.getElementById('btn-open-sidebar');
      var closeBtn = document.getElementById('btn-close-sidebar');
      var backdrop = document.getElementById('sidebar-backdrop');
      if (menuBtn) menuBtn.addEventListener('click', function () { SQLC.App.openDrawer(true); });
      if (closeBtn) closeBtn.addEventListener('click', function () { SQLC.App.openDrawer(false); });
      if (backdrop) backdrop.addEventListener('click', function () { SQLC.App.openDrawer(false); });
    },

    start: function () {
      var self = this;
      self.bindGlobalEvents();
      self.renderNav();

      SQLC.AudioService.registerServiceWorker();

      SQLC.DB.init()
        .then(function () {
          return SQLC.SeedService.seedAll();
        })
        .then(function () {
          return SQLC.DB.get('app_settings', 'global');
        })
        .then(function (savedSettings) {
          self.applySettings(savedSettings);
          var rawHash = (window.location.hash || '').replace(/^#/, '');
          var parts = rawHash ? rawHash.split('/') : ['home'];
          self.navigate(parts[0] || 'home', parts[1] || null);
        })
        .catch(function (err) {
          console.error('[SQLC.App] Startup error:', err);
          var main = document.getElementById('view-container');
          if (main) {
            main.innerHTML = '<div class="notice notice-danger">সিস্টেম চালু করতে সমস্যা হয়েছে: ' + SQLC.UI.esc(err.message) + '</div>';
          }
        });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { SQLC.App.start(); });
  } else {
    SQLC.App.start();
  }
})(window);
