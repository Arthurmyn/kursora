/* Injected into third-party test pages that run inside Kursora (sandboxed iframe).
   It only reads the visible score elements and posts them to the parent window.
   It never reads answers, cookies or storage. */
(function () {
  if (window.__kursoraReporter) return;
  window.__kursoraReporter = true;

  var SEL = {
    correct: ["#score-correct", "#resCorrect", "#userScore", "#mScore", "#score-display", "#score-big", ".score-big"],
    band: ["#score-band", "#resBand", "#bandScore", "#mBand", "#band-badge", ".band-badge"],
    total: ["#score-total", "#totalQuestions"],
  };

  function visible(el) {
    if (!el) return false;
    var cs = window.getComputedStyle(el);
    return (el.offsetWidth || el.offsetHeight || el.getClientRects().length) && cs.visibility !== "hidden";
  }

  function find(list) {
    for (var i = 0; i < list.length; i++) {
      var el = document.querySelector(list[i]);
      if (el && visible(el)) return el;
    }
    return null;
  }

  function parse(text) {
    text = text || "";
    var m = text.match(/(\d+(?:\.\d+)?)\s*(?:\/|of)\s*(\d+)/);
    if (m) return { n: parseFloat(m[1]), t: parseInt(m[2], 10) };
    m = text.match(/\d+(?:\.\d+)?/);
    return m ? { n: parseFloat(m[0]) } : null;
  }

  function part(correctSel, bandSel) {
    var c = document.querySelector(correctSel);
    var b = document.querySelector(bandSel);
    if (!c || !visible(c)) return null;
    var pc = parse(c.textContent);
    var pb = b && visible(b) ? parse(b.textContent) : null;
    if (!pc) return null;
    return { correct: pc.n, total: pc.t, band: pb ? pb.n : undefined };
  }

  var last = "";

  function tick() {
    var out = {};
    var c = find(SEL.correct);
    if (c) {
      var p = parse(c.textContent);
      if (p) {
        out.correct = p.n;
        if (p.t) out.total = p.t;
      }
    }
    var b = find(SEL.band);
    if (b) {
      var q = parse(b.textContent);
      if (q) out.band = q.n;
    }
    var t = find(SEL.total);
    if (t) {
      var r = parse(t.textContent);
      if (r) out.total = r.n;
    }
    var l = part("#l-score-correct", "#l-score-band");
    var rd = part("#r-score-correct", "#r-score-band");
    if (l) out.listening = l;
    if (rd) out.reading = rd;
    var key = JSON.stringify(out);
    if (key !== last && key !== "{}") {
      last = key;
      try {
        window.parent.postMessage({ source: "kursora-reporter", result: out }, "*");
      } catch {
        /* parent not listening */
      }
    }
  }

  setInterval(tick, 1000);
})();
