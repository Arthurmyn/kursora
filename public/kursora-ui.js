/* Loaded into third-party test pages that run inside Kursora (sandboxed iframe), after the reporter.
   1) Replaces pictograph emoji with plain line icons.
   2) Adds one selection toolbar to every test: Highlight, Remove highlight, Notes, Copy.
   The pages' own highlight pop-ups are hidden so only this one shows. */
(function () {
  if (window.__kursoraUi) return;
  window.__kursoraUi = true;

  var SVG_ATTR = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var P = {
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    note: '<path d="M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v10"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10.4 12.6a2 2 0 1 1 3 3L8 21l-4 1 1-4z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    mute: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
    signal: '<path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/><path d="M22 4v16"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    down: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    timer: '<path d="M10 2h4"/><path d="m12 14 3-3"/><circle cx="12" cy="14" r="8"/>',
    thumbs: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88z"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    contrast: '<circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5v0A5.5 5.5 0 0 0 9.5 20H13"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    bookadd: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M12 6v6"/><path d="M9 9h6"/>',
    marker: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  };
  var icon = function (name, size) {
    return '<svg class="kx-i" ' + SVG_ATTR + (size ? ' width="' + size + '" height="' + size + '"' : '') + ' aria-hidden="true">' + P[name] + '</svg>';
  };

  var MAP = {
    "\u{1F4DD}": "note", "✏": "pencil", "✎": "pencil", "\u{1F58A}": "pencil", "\u{1F58B}": "pencil",
    "\u{1F50D}": "search", "\u{1F50E}": "search", "\u{1F50A}": "volume", "\u{1F509}": "volume", "\u{1F508}": "volume", "\u{1F507}": "mute",
    "\u{1F4F6}": "signal", "\u{1F514}": "bell", "☰": "menu", "\u{1F3A7}": "headphones", "\u{1F680}": "rocket",
    "\u{1F4CB}": "clipboard", "\u{1F5D1}": "trash", "\u{1F4E2}": "megaphone", "⬇": "down", "⇩": "down",
    "\u{1F504}": "refresh", "\u{1F3C6}": "trophy", "\u{1F4D6}": "book", "\u{1F319}": "moon", "☀": "sun",
    "\u{1F4C4}": "file", "\u{1F4E4}": "upload", "⏱": "timer", "\u{1F44D}": "thumbs", "✈": "plane",
    "⛶": "expand", "◐": "contrast", "◑": "contrast", "↶": "undo", "↷": "redo", "↺": "rotate", "↻": "rotate",
  };
  var EMOJI = new RegExp("[" + Object.keys(MAP).join("") + "]\\uFE0F?", "gu");
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|TITLE|NOSCRIPT|INPUT|SVG)$/;

  function swap(node) {
    var text = node.nodeValue;
    EMOJI.lastIndex = 0;
    if (!EMOJI.test(text)) return;
    EMOJI.lastIndex = 0;
    var frag = document.createDocumentFragment();
    var last = 0, m;
    while ((m = EMOJI.exec(text))) {
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      var span = document.createElement("span");
      span.className = "kx-ico";
      span.innerHTML = icon(MAP[m[0].replace(/️/g, "")] || "pencil");
      frag.appendChild(span);
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }

  function sweep(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || SKIP.test(p.nodeName) || (p.closest && p.closest(".kx-ui"))) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    var list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(swap);
  }

  var css = document.createElement("style");
  css.textContent = [
    ".kx-ico{display:inline-flex;align-items:center;vertical-align:-0.14em;line-height:1}",
    ".kx-i{width:1.1em;height:1.1em;flex:none}",
    /* The pages' own highlight pop-ups and promo bars give way to the single toolbar below. */
    ".highlight-toolbar,.ctx-menu,.hl-floating-toolbar,.hl-popup,.selection-menu,.mobile-selection-menu,.promo-banner,.auth-banner{display:none!important}",
    "mark.kx-hl{background:#ffe066;color:#111;border-radius:2px;padding:0;cursor:pointer}",
    "mark.kx-hl.kx-note-end::after{content:'';display:inline-block;width:.95em;height:.95em;margin-left:2px;vertical-align:-0.12em;background:no-repeat center/contain url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23111' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v10'/><path d='M14 2v4a2 2 0 0 0 2 2h4'/><path d='M10.4 12.6a2 2 0 1 1 3 3L8 21l-4 1 1-4z'/></svg>\")}",
    ".kx-ui{font:12px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#111;box-sizing:border-box}",
    ".kx-ui *{box-sizing:border-box}",
    ".kx-bar{position:fixed;z-index:2147483000;display:none;gap:4px;padding:5px;background:#fff;border:1px solid #c9ccd2;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18)}",
    ".kx-bar.on{display:flex}",
    ".kx-btn{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:62px;padding:7px 8px 5px;background:#fff;border:1px solid #d4d7dc;border-radius:8px;color:#111;cursor:pointer;font:inherit;font-size:11px}",
    ".kx-btn:hover:not(:disabled){background:#f2f3f6;border-color:#9aa0aa}",
    ".kx-btn:disabled{opacity:.4;cursor:default}",
    ".kx-btn svg{width:20px;height:20px}",
    ".kx-note{position:fixed;z-index:2147483001;display:none;width:260px;padding:10px;background:#fff;border:1px solid #c9ccd2;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.2)}",
    ".kx-note.on{display:block}",
    ".kx-note textarea{width:100%;height:84px;padding:8px;border:1px solid #c9ccd2;border-radius:8px;font:13px/1.4 system-ui,sans-serif;resize:vertical}",
    ".kx-note .row{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}",
    ".kx-note button{padding:6px 12px;border-radius:8px;border:1px solid #c9ccd2;background:#fff;font:inherit;font-size:12px;cursor:pointer;color:#111}",
    ".kx-note button.pri{background:#3745ff;border-color:#3745ff;color:#fff}",
    ".kx-toast{position:fixed;z-index:2147483002;left:50%;bottom:24px;transform:translateX(-50%);padding:8px 14px;background:#111;color:#fff;border-radius:999px;display:none}",
    ".kx-toast.on{display:block}",
  ].join("\n");
  document.head.appendChild(css);

  /* ---------- selection toolbar ---------- */
  var gid = 0;
  var bar = document.createElement("div");
  bar.className = "kx-ui kx-bar";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Text tools");
  bar.innerHTML = [
    ["hl", "marker", "Highlight"],
    ["rm", "eraser", "Remove"],
    ["nt", "note", "Notes"],
    ["cp", "copy", "Copy"],
    ["sw", "bookadd", "Save word"],
  ].map(function (b) {
    return '<button type="button" class="kx-btn" data-a="' + b[0] + '" title="' + b[2] + (b[0] === "rm" ? " highlight" : "") + '" aria-label="' + b[2] + (b[0] === "rm" ? " highlight" : "") + '">' + icon(b[1]) + "<span>" + b[2] + "</span></button>";
  }).join("");
  var noteBox = document.createElement("div");
  noteBox.className = "kx-ui kx-note";
  noteBox.innerHTML = '<textarea placeholder="Write a note"></textarea><div class="row"><button type="button" data-n="del">Delete</button><button type="button" data-n="cancel">Cancel</button><button type="button" class="pri" data-n="save">Save</button></div>';
  var toast = document.createElement("div");
  toast.className = "kx-ui kx-toast";
  document.body.appendChild(bar);
  document.body.appendChild(noteBox);
  document.body.appendChild(toast);

  var btn = function (a) { return bar.querySelector('[data-a="' + a + '"]'); };
  var current = null; // { range: Range|null, group: string|null }
  var noteTarget = null;

  var inUi = function (n) { return n && (n.nodeType === 1 ? n : n.parentElement) && (n.nodeType === 1 ? n : n.parentElement).closest(".kx-ui"); };
  var editable = function (n) { var e = n && (n.nodeType === 1 ? n : n.parentElement); return e && e.closest("input,textarea,select,[contenteditable='true']"); };

  function marksOf(group) { return Array.prototype.slice.call(document.querySelectorAll('mark.kx-hl[data-g="' + group + '"]')); }

  function unwrap(group) {
    marksOf(group).forEach(function (m) {
      var p = m.parentNode;
      while (m.firstChild) p.insertBefore(m.firstChild, m);
      p.removeChild(m);
      p.normalize();
    });
  }

  function groupsIn(range) {
    var set = {};
    document.querySelectorAll("mark.kx-hl").forEach(function (m) {
      if (range.intersectsNode(m)) set[m.getAttribute("data-g")] = 1;
    });
    return Object.keys(set);
  }

  function highlight(range) {
    var g = "g" + ++gid;
    var w = document.createTreeWalker(range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentNode : range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (w.nextNode()) {
      var n = w.currentNode;
      if (!range.intersectsNode(n) || !n.nodeValue || SKIP.test(n.parentNode.nodeName) || inUi(n) || editable(n)) continue;
      nodes.push(n);
    }
    nodes.forEach(function (n) {
      var s = n === range.startContainer ? range.startOffset : 0;
      var e = n === range.endContainer ? range.endOffset : n.nodeValue.length;
      if (e <= s) return;
      var mid = n;
      if (e < n.nodeValue.length) n.splitText(e);
      if (s > 0) mid = n.splitText(s);
      if (!mid.nodeValue.trim() && mid.nodeValue.length < 1) return;
      var mk = document.createElement("mark");
      mk.className = "kx-hl";
      mk.setAttribute("data-g", g);
      mid.parentNode.insertBefore(mk, mid);
      mk.appendChild(mid);
    });
    return marksOf(g).length ? g : null;
  }

  function flagNote(group, text) {
    var ms = marksOf(group);
    ms.forEach(function (m) { m.classList.remove("kx-note-end"); m.removeAttribute("title"); m.removeAttribute("data-note"); });
    if (text && ms.length) {
      var last = ms[ms.length - 1];
      last.classList.add("kx-note-end");
      ms.forEach(function (m) { m.setAttribute("data-note", text); m.title = text; });
    }
  }

  function say(text) {
    toast.textContent = text;
    toast.classList.add("on");
    clearTimeout(say.t);
    say.t = setTimeout(function () { toast.classList.remove("on"); }, 1400);
  }

  function copyText(text) {
    var done = function () { say("Copied"); };
    var legacy = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { say("Could not copy"); }
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, legacy);
    else legacy();
  }

  function hide() { bar.classList.remove("on"); }

  function show(rect, state) {
    current = state;
    btn("rm").disabled = !state.group && !state.hasMarks;
    var w = bar.offsetWidth || 270;
    bar.classList.add("on");
    w = bar.offsetWidth;
    var x = Math.min(Math.max(8, rect.left + rect.width / 2 - w / 2), window.innerWidth - w - 8);
    var y = rect.top - bar.offsetHeight - 10;
    if (y < 8) y = rect.bottom + 10;
    bar.style.left = x + "px";
    bar.style.top = y + "px";
  }

  function fromSelection() {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return false;
    var r = sel.getRangeAt(0);
    if (inUi(r.commonAncestorContainer) || editable(r.commonAncestorContainer) || !String(sel).trim()) return false;
    var rect = r.getBoundingClientRect();
    if (!rect.width && !rect.height) return false;
    show(rect, { range: r.cloneRange(), group: null, hasMarks: groupsIn(r).length > 0, text: String(sel) });
    return true;
  }

  var timer;
  function soon() {
    clearTimeout(timer);
    timer = setTimeout(function () { if (!fromSelection() && !noteBox.classList.contains("on")) hide(); }, 120);
  }
  document.addEventListener("mouseup", function (e) {
    if (inUi(e.target)) return;
    var mk = e.target.closest && e.target.closest("mark.kx-hl");
    if (mk && window.getSelection().isCollapsed) {
      var g = mk.getAttribute("data-g");
      show(mk.getBoundingClientRect(), { range: null, group: g, hasMarks: true, text: marksOf(g).map(function (m) { return m.textContent; }).join("") });
      return;
    }
    soon();
  });
  document.addEventListener("keyup", function (e) { if (e.key === "Shift" || e.key.indexOf("Arrow") === 0) soon(); });
  document.addEventListener("scroll", function () { hide(); noteBox.classList.remove("on"); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { hide(); noteBox.classList.remove("on"); } });
  bar.addEventListener("mousedown", function (e) { e.preventDefault(); });

  function openNote(group, anchorRect) {
    noteTarget = group;
    var ms = marksOf(group);
    noteBox.querySelector("textarea").value = ms.length ? ms[0].getAttribute("data-note") || "" : "";
    noteBox.classList.add("on");
    var x = Math.min(Math.max(8, anchorRect.left), window.innerWidth - 276);
    var y = anchorRect.bottom + 10;
    if (y + noteBox.offsetHeight > window.innerHeight - 8) y = Math.max(8, anchorRect.top - noteBox.offsetHeight - 10);
    noteBox.style.left = x + "px";
    noteBox.style.top = y + "px";
    noteBox.querySelector("textarea").focus();
  }

  bar.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]");
    if (!b || !current) return;
    var a = b.getAttribute("data-a");
    var st = current;
    var sel = window.getSelection();
    var rect = bar.getBoundingClientRect();
    if (a === "cp") {
      copyText(st.text);
      hide();
    } else if (a === "sw") {
      // The page cannot touch Kursora's data; the parent app saves the word and shows the confirmation.
      var node = st.range ? st.range.commonAncestorContainer : (marksOf(st.group)[0] || document.body);
      var el = node.nodeType === 3 ? node.parentElement : node;
      var block = (el && el.closest("p,li,td,.question,[class*=para],[class*=passage]")) || el || document.body;
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ source: "kursora-ui", type: "save-word", text: st.text, context: block.textContent || "" }, "*");
      } else say("Open this test inside Kursora to save words");
      sel.removeAllRanges();
      hide();
    } else if (a === "hl") {
      if (st.range) {
        groupsIn(st.range).forEach(unwrap);
        highlight(st.range);
        sel.removeAllRanges();
      }
      hide();
    } else if (a === "rm") {
      if (st.group) unwrap(st.group);
      else if (st.range) groupsIn(st.range).forEach(unwrap);
      sel.removeAllRanges();
      hide();
    } else if (a === "nt") {
      var g = st.group;
      if (!g && st.range) {
        var found = groupsIn(st.range);
        g = found.length === 1 ? found[0] : (found.forEach(unwrap), highlight(st.range));
        sel.removeAllRanges();
      }
      hide();
      if (g) openNote(g, rect);
    }
  });

  noteBox.addEventListener("click", function (e) {
    var b = e.target.closest("[data-n]");
    if (!b) return;
    var n = b.getAttribute("data-n");
    if (n === "save" && noteTarget) flagNote(noteTarget, noteBox.querySelector("textarea").value.trim());
    if (n === "del" && noteTarget) flagNote(noteTarget, "");
    noteBox.classList.remove("on");
    noteTarget = null;
  });

  /* ---------- one look for every test ---------- */
  var ACCENT = "#3745ff";
  var skinCss = document.createElement("style");
  skinCss.textContent = [
    "html,body{background:#f7f7f5!important}",
    "body,button,input,select,textarea,h1,h2,h3,h4,h5,h6,p,li,td,th,label,a,span,div,b,strong,em{font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif!important}",
    "code,pre,kbd,samp{font-family:ui-monospace,Menlo,Consolas,monospace!important}",
    "button,input,select,textarea{font-synthesis:none}",
    "input:focus-visible,textarea:focus-visible,select:focus-visible,button:focus-visible{outline:2px solid " + ACCENT + "!important;outline-offset:2px}",
    ".kx-primary{background:" + ACCENT + "!important;color:#fff!important;border:1px solid " + ACCENT + "!important;border-radius:10px!important;box-shadow:none!important;text-shadow:none!important}",
    ".kx-primary:hover:not(:disabled){background:#2a36e6!important;border-color:#2a36e6!important}",
    ".kx-primary *{color:inherit!important}",
    ".kx-light{background:#fff!important;color:#111!important;border-color:#e5e5e0!important;box-shadow:none!important;background-image:none!important}",
    ".kx-light *{text-shadow:none!important}",
    ".kx-light :is(a,span,div,h1,h2,h3,p,b,strong,small,label){color:#111!important}",
    ".kx-light button:not(.kx-primary),.kx-light [role=button]{color:#111!important}",
    ".kx-light svg{color:#111}",
  ].join("\n");
  document.head.appendChild(skinCss);

  var lum = function (rgb) { return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255; };
  var parseRgb = function (c) {
    var m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    var p = m[1].split(",").map(function (x) { return parseFloat(x); });
    return p.length >= 3 && (p[3] === undefined || p[3] > 0.6) ? p : null;
  };
  var isGreen = function (c) { return c[1] > c[0] + 25 && c[1] > c[2] + 25; };

  /* Dark or coloured bars at the very top and bottom of the page become white with the same border. */
  function lightenBars() {
    [20, window.innerHeight - 20].forEach(function (y) {
      var stack = document.elementsFromPoint(window.innerWidth / 2, y);
      stack.forEach(function (el) {
        if (el === document.documentElement || el === document.body || inUi(el) || el.classList.contains("kx-light")) return;
        var r = el.getBoundingClientRect();
        if (r.width < window.innerWidth * 0.9 || r.height > 130 || r.height < 24) return;
        var bg = parseRgb(getComputedStyle(el).backgroundColor);
        if (!bg || lum(bg) > 0.82) return;
        el.classList.add("kx-light");
      });
    });
  }

  /* The big action buttons (Continue, Start, Check answers ...) share one colour. Small controls keep their states. */
  function recolourButtons() {
    document.querySelectorAll("button, a.btn, [role=button], input[type=submit], input[type=button]").forEach(function (b) {
      if (b.dataset.kx || inUi(b)) return;
      b.dataset.kx = "1";
      if (b.offsetWidth < 90 || b.offsetHeight < 32 || b.offsetHeight > 80) return;
      var cs = getComputedStyle(b);
      var bg = parseRgb(cs.backgroundColor);
      var fg = parseRgb(cs.color);
      if (!bg || !fg || lum(bg) > 0.72 || isGreen(bg)) return;
      b.classList.add("kx-primary");
    });
  }

  function skin() {
    try { lightenBars(); recolourButtons(); } catch (e) { /* cosmetic only */ }
  }

  /* The author's promo links and bars are not part of the test. */
  var promoBudget = 40; // some pages put the link back; do not fight them forever
  function dropPromos() {
    if (promoBudget <= 0) return;
    document.querySelectorAll('a[href*="t.me"], a[href*="telegram.me"]').forEach(function (a) {
      var p = a.parentElement;
      promoBudget--;
      // A full-width bar at the very top holds the page's layout: keep its space, show Kursora in it.
      var bar = null;
      for (var up2 = a, depth = 0; up2 && up2 !== document.body && depth < 5; up2 = up2.parentElement, depth++) {
        var r = up2.getBoundingClientRect();
        var rest = up2.textContent.replace(a.textContent, "").trim();
        if (r.top < 4 && r.width >= window.innerWidth * 0.9 && r.height >= 24 && r.height <= 64 && !rest && !up2.querySelector("button,input,audio,select,img:not([src^=data])")) { bar = up2; break; }
      }
      if (bar) {
        bar.removeAttribute("href");
        bar.textContent = "Kursora";
        bar.classList.add("kx-light");
        bar.style.cssText += ";text-align:center;font-weight:600;font-size:13px;display:flex;align-items:center;justify-content:center;pointer-events:none";
        return;
      }
      a.remove();
      for (var i = 0; i < 3 && p && p !== document.body && !p.textContent.trim() && !p.querySelector("input,audio,video,canvas,img,svg"); i++) {
        var up = p.parentElement;
        p.remove();
        p = up;
      }
      if (p && p.firstChild && p.lastChild && p.lastChild.nodeType === 3) p.lastChild.nodeValue = p.lastChild.nodeValue.replace(/\s*[\u2014\u2013|-]\s*$/, "");
    });
  }

  /* ---------- icons: now and whenever the page re-renders ---------- */
  sweep(document.body);
  dropPromos();
  skin();
  var queued = false;
  new MutationObserver(function (records) {
    if (!queued) {
      queued = true;
      requestAnimationFrame(function () { queued = false; sweep(document.body); dropPromos(); });
    }
    // Restyle only when elements were added; a ticking timer changes text only.
    var added = records.some(function (r) {
      for (var i = 0; i < r.addedNodes.length; i++) if (r.addedNodes[i].nodeType === 1 && !inUi(r.addedNodes[i])) return true;
      return false;
    });
    if (added) {
      clearTimeout(skin.t);
      skin.t = setTimeout(skin, 400);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
