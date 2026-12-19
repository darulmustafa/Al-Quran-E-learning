/**
 * Al Quran Kareem — Salamot Quran Learning Core (SQLC)
 * File: sqlc/core/db-service.js
 * Purpose: Promise-based IndexedDB service with automatic LocalStorage fallback
 *          for Android WebView / HopWeb environments where IndexedDB may be restricted.
 */
(function (global) {
  'use strict';

  var SQLC = global.SQLC = global.SQLC || {};

  var dbInstance = null;
  var backend = 'uninitialized'; // 'indexeddb' | 'localstorage' | 'memory'
  var memoryFallback = {};
  var initPromise = null;

  function lsKey(storeName) {
    return SQLC.Config.LS_PREFIX + 'store_' + storeName;
  }

  function readLsStore(storeName) {
    if (backend !== 'localstorage') {
      return memoryFallback[storeName] || {};
    }
    try {
      var raw = global.localStorage.getItem(lsKey(storeName));
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return memoryFallback[storeName] || {};
    }
  }

  function writeLsStore(storeName, map) {
    memoryFallback[storeName] = map;
    if (backend !== 'localstorage') return;
    try {
      global.localStorage.setItem(lsKey(storeName), JSON.stringify(map));
    } catch (e) {
      // Fallback remains in memory if storage quota exceeded or blocked
      console.warn('[SQLC.DB] LocalStorage write warning:', e);
    }
  }

  function canUseLocalStorage() {
    try {
      var k = SQLC.Config.LS_PREFIX + '__probe__';
      global.localStorage.setItem(k, '1');
      global.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function openIndexedDB() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        return reject(new Error('IndexedDB unavailable'));
      }
      try {
        var req = global.indexedDB.open(SQLC.Config.DB_NAME, SQLC.DBSchema.version);
        var settled = false;

        var timer = setTimeout(function () {
          if (!settled) {
            settled = true;
            reject(new Error('IndexedDB open timeout'));
          }
        }, 3000);

        req.onupgradeneeded = function (event) {
          var db = event.target.result;
          SQLC.DBSchema.stores.forEach(function (spec) {
            if (!db.objectStoreNames.contains(spec.name)) {
              var store = db.createObjectStore(spec.name, { keyPath: spec.keyPath });
              (spec.indexes || []).forEach(function (idx) {
                store.createIndex(idx.name, idx.keyPath, { unique: !!idx.unique });
              });
            }
          });
        };

        req.onsuccess = function (event) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(event.target.result);
        };

        req.onerror = function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(req.error || new Error('IndexedDB open error'));
        };

        req.onblocked = function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(new Error('IndexedDB open blocked'));
        };
      } catch (err) {
        reject(err);
      }
    });
  }

  SQLC.DB = {
    init: function () {
      if (initPromise) return initPromise;
      initPromise = openIndexedDB()
        .then(function (db) {
          dbInstance = db;
          backend = 'indexeddb';
          return backend;
        })
        .catch(function (err) {
          console.warn('[SQLC.DB] Falling back from IndexedDB:', err.message);
          backend = canUseLocalStorage() ? 'localstorage' : 'memory';
          return backend;
        });
      return initPromise;
    },

    getBackend: function () {
      return backend;
    },

    put: function (storeName, record) {
      return this.init().then(function () {
        if (!record || typeof record.id === 'undefined') {
          return Promise.reject(new Error('Record must have an id for store ' + storeName));
        }
        if (backend === 'indexeddb') {
          return new Promise(function (resolve, reject) {
            var tx = dbInstance.transaction(storeName, 'readwrite');
            var store = tx.objectStore(storeName);
            var req = store.put(record);
            req.onsuccess = function () { resolve(record); };
            req.onerror = function () { reject(req.error); };
          });
        }
        var map = readLsStore(storeName);
        map[record.id] = record;
        writeLsStore(storeName, map);
        return record;
      });
    },

    putMany: function (storeName, records) {
      if (!records || !records.length) return Promise.resolve([]);
      return this.init().then(function () {
        if (backend === 'indexeddb') {
          return new Promise(function (resolve, reject) {
            var tx = dbInstance.transaction(storeName, 'readwrite');
            var store = tx.objectStore(storeName);
            records.forEach(function (rec) {
              store.put(rec);
            });
            tx.oncomplete = function () { resolve(records); };
            tx.onerror = function () { reject(tx.error); };
          });
        }
        var map = readLsStore(storeName);
        records.forEach(function (rec) {
          map[rec.id] = rec;
        });
        writeLsStore(storeName, map);
        return records;
      });
    },

    get: function (storeName, id) {
      return this.init().then(function () {
        if (backend === 'indexeddb') {
          return new Promise(function (resolve, reject) {
            var tx = dbInstance.transaction(storeName, 'readonly');
            var req = tx.objectStore(storeName).get(id);
            req.onsuccess = function () { resolve(req.result || null); };
            req.onerror = function () { reject(req.error); };
          });
        }
        var map = readLsStore(storeName);
        return map[id] || null;
      });
    },

    getAll: function (storeName) {
      return this.init().then(function () {
        if (backend === 'indexeddb') {
          return new Promise(function (resolve, reject) {
            var tx = dbInstance.transaction(storeName, 'readonly');
            var req = tx.objectStore(storeName).getAll();
            req.onsuccess = function () { resolve(req.result || []); };
            req.onerror = function () { reject(req.error); };
          });
        }
        var map = readLsStore(storeName);
        return Object.keys(map).map(function (k) { return map[k]; });
      });
    },

    delete: function (storeName, id) {
      return this.init().then(function () {
        if (backend === 'indexeddb') {
          return new Promise(function (resolve, reject) {
            var tx = dbInstance.transaction(storeName, 'readwrite');
            var req = tx.objectStore(storeName).delete(id);
            req.onsuccess = function () { resolve(true); };
            req.onerror = function () { reject(req.error); };
          });
        }
        var map = readLsStore(storeName);
        delete map[id];
        writeLsStore(storeName, map);
        return true;
      });
    },

    clearStore: function (storeName) {
      return this.init().then(function () {
        if (backend === 'indexeddb') {
          return new Promise(function (resolve, reject) {
            var tx = dbInstance.transaction(storeName, 'readwrite');
            var req = tx.objectStore(storeName).clear();
            req.onsuccess = function () { resolve(true); };
            req.onerror = function () { reject(req.error); };
          });
        }
        writeLsStore(storeName, {});
        return true;
      });
    },

    exportAll: function () {
      var names = SQLC.DBSchema.getStoreNames();
      var dump = {
        meta: {
          app: SQLC.Config.APP_NAME,
          version: SQLC.Config.VERSION,
          schema_version: SQLC.DBSchema.version,
          backend: backend,
          exported_at: new Date().toISOString()
        },
        stores: {}
      };
      return Promise.all(
        names.map(function (name) {
          return SQLC.DB.getAll(name).then(function (rows) {
            dump.stores[name] = rows;
          });
        })
      ).then(function () {
        return dump;
      });
    },

    importStudentData: function (dump) {
      if (!dump || !dump.stores) {
        return Promise.reject(new Error('Invalid backup JSON format'));
      }
      var studentStores = [
        'student_profiles',
        'student_skills',
        'practice_records',
        'assessment_results',
        'learning_progress',
        'bookmarks',
        'app_settings'
      ];
      return Promise.all(
        studentStores.map(function (name) {
          var rows = dump.stores[name];
          if (!Array.isArray(rows)) return Promise.resolve();
          return SQLC.DB.clearStore(name).then(function () {
            return SQLC.DB.putMany(name, rows);
          });
        })
      );
    },

    getDiagnostics: function () {
      var names = SQLC.DBSchema.getStoreNames();
      return Promise.all(
        names.map(function (n) {
          return SQLC.DB.getAll(n).then(function (rows) {
            return { store: n, count: rows.length };
          });
        })
      ).then(function (counts) {
        return {
          backend: backend,
          dbName: SQLC.Config.DB_NAME,
          schemaVersion: SQLC.DBSchema.version,
          storeCount: names.length,
          stores: counts
        };
      });
    }
  };
})(window);
