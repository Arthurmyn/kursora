/* Loaded first in third-party test pages run inside Lexis. The pages are sandboxed away from the
   app's origin, so real storage is blocked; give them throwaway in-memory storage instead. */
(function () {
  function make() {
    var s = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(s, k) ? s[k] : null; },
      setItem: function (k, v) { s[k] = String(v); },
      removeItem: function (k) { delete s[k]; },
      clear: function () { s = {}; },
      key: function (i) { return Object.keys(s)[i] || null; },
      get length() { return Object.keys(s).length; },
    };
  }
  ["localStorage", "sessionStorage"].forEach(function (name) {
    try {
      void window[name];
    } catch {
      try {
        Object.defineProperty(window, name, { value: make(), configurable: true });
      } catch {
        /* leave as is */
      }
    }
  });
})();
