// NOTICE: This file was written by an LLM-based coding system (Claude), for a
// student contribution by Zoya. See the pull request for details.
//
// The trolley problem builder: a free canvas where students drag pieces
// (drawn in pieces.js) or draw with a pen, write out the choice, and then
// present it to the class for a vote, save a picture, print, or share a link.
//
// No server: work is kept in this browser (localStorage), and a share link
// carries the whole scene in the part of the URL after "#", which browsers
// never send to the server.
//
// Sections: state & undo · storage · drawing the canvas · adding pieces ·
// the tray · pointer input (move / snap / pen / eraser) · actions · keyboard ·
// the choice · reflection · famous versions · share links · picture · present
// & vote · dialogs · start-up.

(function () {
  'use strict';

  var Pieces = window.TrolleyPieces;
  var Variants = window.TrolleyVariants || [];
  var SVGNS = 'http://www.w3.org/2000/svg';
  var W = 1200, H = 750;
  var STORE_SCENE = 'trolley-builder:scene';
  var STORE_ANSWERS = 'trolley-builder:answers';
  var SNAP_DIST = 34;     // how close two track ends must be to snap (canvas units)
  var SNAP_TURN = 40;     // the most a track will be turned to line up (degrees)
  var MAX_OPTIONS = 4;
  var LETTERS = 'ABCD';

  // --- Elements ---------------------------------------------------------------

  var $ = function (id) { return document.getElementById(id); };
  var svg = $('canvas'), layer = $('layer'), overlay = $('overlay'), live = $('live');
  var tray = $('tray'), selbar = $('selbar'), selName = $('selName');
  var textEditWrap = $('textEditWrap'), textEdit = $('textEdit');
  var titleInput = $('titleInput'), descInput = $('descInput');
  var optionList = $('optionList');
  var undoBtn = $('undoBtn'), redoBtn = $('redoBtn');
  var emptyHint = $('emptyHint'), toastEl = $('toast'), statusEl = $('status');

  // --- State & undo -------------------------------------------------------------

  // A placed piece: {id, t (type), x, y, r (degrees), s (scale), f (flipped), text}
  // A pen stroke is a piece with t: 'stroke', pts: [[x, y], ...] (relative to x, y),
  // c (ink index) and w (width).
  var scene = { title: '', desc: '', options: ['', ''], pieces: [] };
  var selected = null;
  var nextId = 1;
  var undoStack = [], redoStack = [];
  var lastCoalesce = { key: null, time: 0 };
  var addCount = 0;
  var tool = 'move', ink = 0, penSize = 5;

  function find(id) {
    for (var i = 0; i < scene.pieces.length; i++) if (scene.pieces[i].id === id) return scene.pieces[i];
    return null;
  }

  function plain(p) {
    var o = { t: p.t, x: p.x, y: p.y, r: p.r, s: p.s, f: p.f, text: p.text };
    if (p.t === 'stroke') { o.pts = p.pts; o.c = p.c; o.w = p.w; }
    return o;
  }

  function hydrate(o) {
    var p = { id: nextId++, t: String(o.t), x: +o.x || 0, y: +o.y || 0, r: +o.r || 0, s: +o.s || 1, f: !!o.f, text: String(o.text || '') };
    if (p.t === 'stroke') {
      p.pts = (o.pts || []).map(function (q) { return [+q[0] || 0, +q[1] || 0]; });
      p.c = Math.max(0, Math.min(Pieces.inks.length - 1, o.c | 0));
      p.w = Math.max(1, Math.min(20, +o.w || 5));
      if (!p.pts.length) return null;
    } else if (!Pieces.byId[p.t]) {
      return null;
    }
    return p;
  }

  function snapshot() {
    return JSON.stringify({ title: scene.title, desc: scene.desc, options: scene.options, pieces: scene.pieces.map(plain) });
  }

  function restore(json) {
    var d = JSON.parse(json);
    scene.title = d.title || '';
    scene.desc = d.desc || '';
    scene.options = (d.options && d.options.length >= 2 ? d.options : ['', '']).slice(0, MAX_OPTIONS);
    scene.pieces = (d.pieces || []).map(hydrate).filter(Boolean);
    selected = null;
  }

  // Save the current scene to the undo stack before a change. Changes with the
  // same `coalesceKey` close together (arrow-key nudges, typing) share one step.
  function checkpoint(coalesceKey) {
    var now = Date.now();
    if (coalesceKey && lastCoalesce.key === coalesceKey && now - lastCoalesce.time < 1200) {
      lastCoalesce.time = now;
      return;
    }
    lastCoalesce = { key: coalesceKey || null, time: now };
    undoStack.push(snapshot());
    if (undoStack.length > 200) undoStack.shift();
    redoStack = [];
    updateButtons();
  }

  function changed() {
    renderLayer();
    renderOverlay();
    persist();
    updateButtons();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    restore(undoStack.pop());
    lastCoalesce = { key: null, time: 0 };
    syncFields();
    changed();
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    restore(redoStack.pop());
    lastCoalesce = { key: null, time: 0 };
    syncFields();
    changed();
  }

  function updateButtons() {
    undoBtn.disabled = !undoStack.length;
    redoBtn.disabled = !redoStack.length;
  }

  // --- Storage (this browser only) --------------------------------------------

  var persistTimer = null;
  function persist() {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(function () {
      try { localStorage.setItem(STORE_SCENE, snapshot()); }
      catch (e) { /* storage can be unavailable (private mode, embedded); the page still works */ }
    }, 250);
  }

  function loadStored() {
    try {
      var raw = localStorage.getItem(STORE_SCENE);
      if (!raw) return false;
      restore(raw);
      return true;
    } catch (e) { return false; }
  }

  // --- Drawing the canvas ------------------------------------------------------

  function transformOf(p) {
    return 'translate(' + r1(p.x) + ' ' + r1(p.y) + ') rotate(' + r1(p.r) + ') scale(' + p.s + ')';
  }

  function r1(v) { return Math.round(v * 10) / 10; }

  function defOf(p) { return Pieces.byId[p.t]; }

  function pieceArt(p) {
    var def = defOf(p);
    var flipArt = p.f && !def.text;
    return '<g class="art"' + (flipArt ? ' transform="scale(-1 1)"' : '') + '>' + Pieces.render(p) + '</g>';
  }

  function pieceMarkup(p) {
    var def = defOf(p);
    var label = def.name + (p.text ? ': ' + p.text : '');
    return '<g class="piece" data-id="' + p.id + '" tabindex="0" role="button" aria-label="' +
      escapeAttr(label) + '" transform="' + transformOf(p) + '">' +
      '<rect class="hit" fill="transparent"/>' + pieceArt(p) + '</g>';
  }

  // Markup for a scene with no interactivity (gallery previews, present mode).
  function staticScene(pieces) {
    return pieces.map(function (p) {
      return '<g transform="' + transformOf(p) + '">' + pieceArt(p) + '</g>';
    }).join('');
  }

  function escapeAttr(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function escapeHtml(s) { return escapeAttr(s).replace(/'/g, '&#39;'); }

  // Local box of a piece's drawing, in the piece's own (unscaled) units.
  function artBox(el, p) {
    var b = null;
    try { b = el.querySelector('.art').getBBox(); } catch (e) { b = null; }
    if (!b || (!b.width && !b.height)) {
      var def = defOf(p);
      b = { x: -def.w / 2, y: -def.h / 2, width: def.w, height: def.h };
    }
    var x = b.x;
    if (p.f && !defOf(p).text) x = -(b.x + b.width);
    return { x: x, y: b.y, w: b.width, h: b.height };
  }

  function fitHit(el, p) {
    var b = artBox(el, p), pad = p.t === 'stroke' ? 6 : 8;
    var hit = el.querySelector('.hit');
    hit.setAttribute('x', b.x - pad);
    hit.setAttribute('y', b.y - pad);
    hit.setAttribute('width', b.w + pad * 2);
    hit.setAttribute('height', b.h + pad * 2);
  }

  function elFor(id) { return layer.querySelector('.piece[data-id="' + id + '"]'); }

  function renderLayer() {
    var active = document.activeElement;
    var focusedId = active && active.classList && active.classList.contains('piece') ? +active.getAttribute('data-id') : null;
    layer.innerHTML = scene.pieces.map(pieceMarkup).join('');
    scene.pieces.forEach(function (p) { fitHit(elFor(p.id), p); });
    emptyHint.hidden = scene.pieces.length > 0;
    if (focusedId != null) {
      var again = elFor(focusedId);
      if (again) again.focus({ preventScroll: true });
    }
  }

  function renderOne(p) {
    var el = elFor(p.id);
    if (el) el.setAttribute('transform', transformOf(p));
  }

  function rerenderOne(p) {
    var el = elFor(p.id);
    if (!el) return;
    var wasFocused = document.activeElement === el;
    var tmp = document.createElementNS(SVGNS, 'g');
    tmp.innerHTML = pieceMarkup(p);
    var fresh = tmp.firstChild;
    layer.replaceChild(fresh, el);
    fitHit(fresh, p);
    if (wasFocused) fresh.focus({ preventScroll: true });
  }

  var snapMark = null; // where two tracks just joined, while dragging

  function renderOverlay() {
    overlay.innerHTML = '';
    var p = selected != null ? find(selected) : null;
    selbar.hidden = !p;
    if (snapMark) {
      overlay.innerHTML = '<circle class="snap-mark" cx="' + r1(snapMark.x) + '" cy="' + r1(snapMark.y) + '" r="16"/>';
    }
    if (!p) return;
    var el = elFor(p.id);
    if (!el) return;
    var b = artBox(el, p), s = p.s, pad = 8;
    var x = b.x * s - pad, y = b.y * s - pad, w = b.w * s + pad * 2, h = b.h * s + pad * 2;
    var cx = x + w / 2;
    var g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('transform', 'translate(' + r1(p.x) + ' ' + r1(p.y) + ') rotate(' + r1(p.r) + ')');
    g.innerHTML =
      '<rect class="sel-box" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6"/>' +
      '<line class="sel-stem" x1="' + cx + '" y1="' + y + '" x2="' + cx + '" y2="' + (y - 36) + '"/>' +
      handle('rotate', cx, y - 36) + handle('scale', x + w, y + h);
    overlay.appendChild(g);

    var def = defOf(p);
    selName.textContent = def.name;
    textEditWrap.hidden = !def.text;
    if (def.text && document.activeElement !== textEdit) textEdit.value = p.text || '';
  }

  function handle(kind, x, y) {
    var icon = kind === 'rotate'
      ? '<path class="sel-glyph" d="M' + (x - 4.5) + ' ' + (y + 2) + 'a5 5 0 1 0 2-5.5" />'
      : '<path class="sel-glyph" d="M' + (x - 4) + ' ' + (y - 4) + 'L' + (x + 4) + ' ' + (y + 4) + 'M' + (x + 4) + ' ' + y + 'V' + (y + 4) + 'H' + x + '" />';
    return '<g class="sel-' + kind + '" data-handle="' + kind + '">' +
      '<circle class="sel-handle-hit" cx="' + x + '" cy="' + y + '" r="24"/>' +
      '<circle class="sel-handle" cx="' + x + '" cy="' + y + '" r="12"/>' + icon + '</g>';
  }

  function select(id) {
    selected = id;
    renderOverlay();
  }

  // --- Track snapping ------------------------------------------------------------

  // A piece's joints in canvas coordinates: {x, y, a (outward direction)}.
  function worldJoints(p) {
    var def = defOf(p);
    if (!def || !def.joints) return [];
    var rad = p.r * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
    return def.joints.map(function (j) {
      var lx = p.f ? -j[0] : j[0], ly = j[1];
      var a = p.f ? 180 - j[2] : j[2];
      return { x: p.x + p.s * (lx * c - ly * s), y: p.y + p.s * (lx * s + ly * c), a: a + p.r };
    });
  }

  // If one of p's ends is near another track's end, turn and move p so they
  // meet. Returns the meeting point, or null.
  function snapTrack(p) {
    var mine = worldJoints(p);
    if (!mine.length) return null;
    var best = null;
    scene.pieces.forEach(function (q) {
      if (q === p) return;
      worldJoints(q).forEach(function (oj) {
        mine.forEach(function (mj, mi) {
          var d = Math.hypot(oj.x - mj.x, oj.y - mj.y);
          if (d > SNAP_DIST) return;
          var turn = norm(oj.a + 180 - mj.a);
          if (Math.abs(turn) > SNAP_TURN) return;
          if (!best || d < best.d) best = { d: d, turn: turn, mi: mi, oj: oj };
        });
      });
    });
    if (!best) return null;
    p.r = norm(p.r + best.turn);
    var moved = worldJoints(p)[best.mi];
    p.x += best.oj.x - moved.x;
    p.y += best.oj.y - moved.y;
    return { x: best.oj.x, y: best.oj.y };
  }

  // --- Adding pieces -------------------------------------------------------------

  var DEFAULT_TEXT = { label: 'Label', bubble: 'What do I do?', count: '×5' };

  function addPiece(type, x, y) {
    var def = Pieces.byId[type];
    if (!def) return null;
    checkpoint();
    var p = {
      id: nextId++, t: type,
      x: Math.max(20, Math.min(W - 20, x)),
      y: Math.max(20, Math.min(H - 20, y)),
      r: 0, s: 1, f: false, text: DEFAULT_TEXT[type] || ''
    };
    scene.pieces.push(p);
    if (snapTrack(p)) say(def.name + ' joined to the track.');
    setTool('move');
    selected = p.id;
    changed();
    if (def.text) {
      textEdit.focus();
      textEdit.select();
    }
    return p;
  }

  function addAtCenter(type) {
    var off = (addCount++ % 6) * 26;
    addPiece(type, W / 2 - 60 + off, H / 2 - 40 + off);
  }

  // --- The tray ------------------------------------------------------------------

  function buildTray() {
    var cats = [];
    Pieces.list.forEach(function (p) { if (p.cat && cats.indexOf(p.cat) < 0) cats.push(p.cat); });
    var html = '';
    cats.forEach(function (cat) {
      html += '<section class="tb-tray-cat"><h2>' + escapeHtml(cat) + '</h2><div class="tb-tray-grid">';
      Pieces.list.filter(function (p) { return p.cat === cat; }).forEach(function (p) {
        html += '<button type="button" class="tb-piece-btn" data-type="' + p.id + '" data-name="' +
          escapeAttr(p.name.toLowerCase() + ' ' + cat.toLowerCase()) + '" aria-label="Add ' +
          escapeAttr(p.name) + '">' + Pieces.thumbnail(p.id) + '<span>' + escapeHtml(p.name) + '</span></button>';
      });
      html += '</div></section>';
    });
    tray.innerHTML = html;
  }

  $('traySearch').addEventListener('input', function () {
    var q = this.value.trim().toLowerCase();
    var any = false;
    tray.querySelectorAll('.tb-tray-cat').forEach(function (sec) {
      var shown = 0;
      sec.querySelectorAll('.tb-piece-btn').forEach(function (b) {
        var hit = !q || b.getAttribute('data-name').indexOf(q) >= 0;
        b.hidden = !hit;
        if (hit) shown++;
      });
      sec.hidden = !shown;
      if (shown) any = true;
    });
    $('trayNone').hidden = any;
  });

  var trayDrag = null, suppressClick = false;

  tray.addEventListener('pointerdown', function (e) {
    var btn = e.target.closest('.tb-piece-btn');
    if (!btn || e.button > 0) return;
    trayDrag = { type: btn.getAttribute('data-type'), x0: e.clientX, y0: e.clientY, ghost: null, pid: e.pointerId };
    btn.setPointerCapture(e.pointerId);
  });

  tray.addEventListener('pointermove', function (e) {
    if (!trayDrag || e.pointerId !== trayDrag.pid) return;
    var dx = e.clientX - trayDrag.x0, dy = e.clientY - trayDrag.y0;
    if (!trayDrag.ghost && dx * dx + dy * dy > 36) {
      var gh = document.createElement('div');
      gh.className = 'tb-ghost';
      gh.innerHTML = Pieces.thumbnail(trayDrag.type);
      document.body.appendChild(gh);
      trayDrag.ghost = gh;
    }
    if (trayDrag.ghost) {
      trayDrag.ghost.style.left = e.clientX + 'px';
      trayDrag.ghost.style.top = e.clientY + 'px';
      $('canvasWrap').classList.toggle('drop-target', overCanvas(e));
    }
  });

  function endTrayDrag(e, cancelled) {
    if (!trayDrag || e.pointerId !== trayDrag.pid) return;
    if (trayDrag.ghost) {
      trayDrag.ghost.remove();
      $('canvasWrap').classList.remove('drop-target');
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
      if (!cancelled && overCanvas(e)) {
        var pt = toSvg(e);
        addPiece(trayDrag.type, pt.x, pt.y);
      }
    }
    trayDrag = null;
  }

  tray.addEventListener('pointerup', function (e) { endTrayDrag(e, false); });
  tray.addEventListener('pointercancel', function (e) { endTrayDrag(e, true); });

  tray.addEventListener('click', function (e) {
    var btn = e.target.closest('.tb-piece-btn');
    if (!btn) return;
    if (suppressClick) { suppressClick = false; return; }
    addAtCenter(btn.getAttribute('data-type'));
  });

  function overCanvas(e) {
    var r = svg.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }

  function toSvg(e) {
    var pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  // --- Tools ------------------------------------------------------------------------

  function setTool(name) {
    tool = name;
    document.querySelectorAll('.tb-tool').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-tool') === name));
    });
    $('penOpts').hidden = name !== 'pen';
    svg.setAttribute('data-tool', name);
    if (name !== 'move') select(null);
  }

  document.querySelectorAll('.tb-tool').forEach(function (b) {
    b.addEventListener('click', function () { setTool(b.getAttribute('data-tool')); });
  });
  document.querySelectorAll('.tb-swatch').forEach(function (b) {
    b.addEventListener('click', function () {
      ink = +b.getAttribute('data-ink');
      document.querySelectorAll('.tb-swatch').forEach(function (o) { o.setAttribute('aria-checked', String(o === b)); });
    });
  });
  document.querySelectorAll('.tb-size').forEach(function (b) {
    b.addEventListener('click', function () {
      penSize = +b.getAttribute('data-size');
      document.querySelectorAll('.tb-size').forEach(function (o) { o.setAttribute('aria-checked', String(o === b)); });
    });
  });

  // --- Pointer input on the canvas ---------------------------------------------------

  var drag = null;

  svg.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    var pt = toSvg(e);
    if (tool === 'pen') {
      drag = { mode: 'pen', pts: [[pt.x, pt.y]], pid: e.pointerId };
      live.innerHTML = '<path class="live-stroke" fill="none" stroke="' + Pieces.inks[ink] + '" stroke-width="' +
        penSize + '" stroke-linecap="round" stroke-linejoin="round"/>';
      drawLive();
    } else if (tool === 'erase') {
      drag = { mode: 'erase', erased: false, pid: e.pointerId };
      eraseAt(pt);
    } else {
      var handleEl = e.target.closest('[data-handle]');
      var pieceEl = e.target.closest('.piece');
      var p;
      if (handleEl && selected != null) {
        p = find(selected);
        drag = { mode: handleEl.getAttribute('data-handle'), p: p, before: snapshot(), moved: false,
          a0: Math.atan2(pt.y - p.y, pt.x - p.x) * 180 / Math.PI, r0: p.r,
          d0: Math.max(10, Math.hypot(pt.x - p.x, pt.y - p.y)), s0: p.s };
      } else if (pieceEl) {
        p = find(+pieceEl.getAttribute('data-id'));
        if (!p) return;
        select(p.id);
        pieceEl.focus({ preventScroll: true });
        drag = { mode: 'move', p: p, before: snapshot(), moved: false, sx: pt.x, sy: pt.y, x0: p.x, y0: p.y, r0: p.r };
      } else {
        select(null);
        var a = document.activeElement;
        if (a && a.classList && a.classList.contains('piece')) a.blur();
        return;
      }
      drag.pid = e.pointerId;
    }
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
  });

  svg.addEventListener('pointermove', function (e) {
    if (tool === 'erase') showEraser(toSvg(e));
    if (!drag || e.pointerId !== drag.pid) return;
    var events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    if (!events.length) events = [e];
    var pt = toSvg(e), p = drag.p;

    if (drag.mode === 'pen') {
      events.forEach(function (ev) {
        var q = toSvg(ev), last = drag.pts[drag.pts.length - 1];
        if (Math.hypot(q.x - last[0], q.y - last[1]) > 1.5) drag.pts.push([q.x, q.y]);
      });
      drawLive();
      return;
    }
    if (drag.mode === 'erase') {
      events.forEach(function (ev) { eraseAt(toSvg(ev)); });
      return;
    }
    if (drag.mode === 'move') {
      p.x = Math.max(0, Math.min(W, drag.x0 + pt.x - drag.sx));
      p.y = Math.max(0, Math.min(H, drag.y0 + pt.y - drag.sy));
      p.r = drag.r0;
      snapMark = e.altKey ? null : snapTrack(p);
    } else if (drag.mode === 'rotate') {
      var a = Math.atan2(pt.y - p.y, pt.x - p.x) * 180 / Math.PI;
      var r = drag.r0 + (a - drag.a0);
      if (e.shiftKey) r = Math.round(r / 15) * 15;
      else {
        var near = Math.round(r / 45) * 45;
        if (Math.abs(r - near) < 4) r = near;
      }
      p.r = Math.round(norm(r));
    } else if (drag.mode === 'scale') {
      var d = Math.hypot(pt.x - p.x, pt.y - p.y);
      p.s = Math.round(Math.max(0.25, Math.min(5, drag.s0 * d / drag.d0)) * 100) / 100;
    }
    drag.moved = true;
    renderOne(p);
    renderOverlay();
  });

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var d = drag;
    drag = null;
    if (d.mode === 'pen') {
      live.innerHTML = '';
      finishStroke(d.pts);
      return;
    }
    if (d.mode === 'erase') {
      if (d.erased) { persist(); updateButtons(); }
      return;
    }
    if (snapMark) {
      say(defOf(d.p).name + ' joined to the track.');
      snapMark = null;
    }
    if (d.moved && snapshot() !== d.before) {
      undoStack.push(d.before);
      redoStack = [];
      lastCoalesce = { key: null, time: 0 };
      persist();
      updateButtons();
    }
    renderOverlay();
  }
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('pointerleave', function () { if (tool === 'erase') live.innerHTML = ''; });

  // Tabbing onto a piece selects it.
  layer.addEventListener('focusin', function (e) {
    var el = e.target.closest('.piece');
    if (el && tool === 'move') select(+el.getAttribute('data-id'));
  });

  // --- The pen ------------------------------------------------------------------------

  function drawLive() {
    var path = live.querySelector('.live-stroke');
    if (path) path.setAttribute('d', Pieces.smooth(drag.pts.length > 1 ? drag.pts : [drag.pts[0], [drag.pts[0][0] + 0.1, drag.pts[0][1]]], false));
  }

  // Ramer–Douglas–Peucker: drop points that barely change the line, which keeps
  // share links short without changing how the drawing looks.
  function simplify(pts, tol) {
    if (pts.length < 3) return pts;
    var keep = new Array(pts.length);
    keep[0] = keep[pts.length - 1] = true;
    var stack = [[0, pts.length - 1]];
    while (stack.length) {
      var seg = stack.pop(), a = pts[seg[0]], b = pts[seg[1]], maxD = 0, idx = -1;
      for (var i = seg[0] + 1; i < seg[1]; i++) {
        var d = segDist(pts[i], a, b);
        if (d > maxD) { maxD = d; idx = i; }
      }
      if (maxD > tol) { keep[idx] = true; stack.push([seg[0], idx], [idx, seg[1]]); }
    }
    return pts.filter(function (_, i) { return keep[i]; });
  }

  function segDist(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy;
    var t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
  }

  function finishStroke(pts) {
    pts = simplify(pts, 0.9);
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(function (q) {
      minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]);
      minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]);
    });
    var cx = Math.round((minX + maxX) / 2), cy = Math.round((minY + maxY) / 2);
    checkpoint();
    scene.pieces.push({
      id: nextId++, t: 'stroke', x: cx, y: cy, r: 0, s: 1, f: false, text: '',
      pts: pts.map(function (q) { return [Math.round((q[0] - cx) * 10) / 10, Math.round((q[1] - cy) * 10) / 10]; }),
      c: ink, w: penSize
    });
    changed();
  }

  // --- The eraser (removes pen strokes only) ---------------------------------------

  function showEraser(pt) {
    live.innerHTML = '<circle class="eraser-ring" cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="12"/>';
  }

  function eraseAt(pt) {
    for (var i = scene.pieces.length - 1; i >= 0; i--) {
      var p = scene.pieces[i];
      if (p.t !== 'stroke') continue;
      // Into the stroke's own coordinates.
      var dx = pt.x - p.x, dy = pt.y - p.y, rad = -p.r * Math.PI / 180;
      var lx = (dx * Math.cos(rad) - dy * Math.sin(rad)) / p.s;
      var ly = (dx * Math.sin(rad) + dy * Math.cos(rad)) / p.s;
      if (p.f) lx = -lx;
      var reach = p.w / 2 + 12 / p.s, hit = false;
      for (var k = 0; k < p.pts.length && !hit; k++) {
        var a = p.pts[k], b = p.pts[Math.min(k + 1, p.pts.length - 1)];
        if (segDist([lx, ly], a, b) <= reach) hit = true;
      }
      if (hit) {
        if (!drag || !drag.erased) { checkpoint(); if (drag) drag.erased = true; }
        scene.pieces.splice(i, 1);
        if (selected === p.id) selected = null;
        renderLayer();
        renderOverlay();
        showEraser(pt);
      }
    }
  }

  // --- Actions on the selected piece --------------------------------------------

  function act(name) {
    var p = selected != null ? find(selected) : null;
    if (!p) return;
    var i = scene.pieces.indexOf(p);
    switch (name) {
      case 'rotl': checkpoint('rot' + p.id); p.r = norm(p.r - 15); break;
      case 'rotr': checkpoint('rot' + p.id); p.r = norm(p.r + 15); break;
      case 'flip': checkpoint(); p.f = !p.f; break;
      case 'smaller': checkpoint('size' + p.id); p.s = Math.max(0.25, Math.round(p.s / 1.15 * 100) / 100); break;
      case 'bigger': checkpoint('size' + p.id); p.s = Math.min(5, Math.round(p.s * 1.15 * 100) / 100); break;
      case 'front': checkpoint(); scene.pieces.splice(i, 1); scene.pieces.push(p); break;
      case 'back': checkpoint(); scene.pieces.splice(i, 1); scene.pieces.unshift(p); break;
      case 'dup':
        checkpoint();
        var c = hydrate(JSON.parse(JSON.stringify(plain(p))));
        c.x = Math.min(W, p.x + 26); c.y = Math.min(H, p.y + 26);
        scene.pieces.splice(i + 1, 0, c);
        selected = c.id;
        break;
      case 'del':
        checkpoint();
        scene.pieces.splice(i, 1);
        selected = null;
        say(defOf(p).name + ' removed. Undo brings it back.');
        break;
      default: return;
    }
    changed();
    if (name === 'dup') {
      var el = elFor(selected);
      var a = document.activeElement;
      if (el && a && a.classList && a.classList.contains('piece')) el.focus({ preventScroll: true });
    }
  }

  function norm(r) { return ((r % 360) + 540) % 360 - 180; }

  function nudge(dx, dy) {
    var p = selected != null ? find(selected) : null;
    if (!p) return;
    checkpoint('nudge' + p.id);
    p.x = Math.max(0, Math.min(W, p.x + dx));
    p.y = Math.max(0, Math.min(H, p.y + dy));
    renderOne(p);
    renderOverlay();
    persist();
  }

  selbar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (b) act(b.getAttribute('data-act'));
  });

  // Editing the words of a label, number tag, or speech bubble.
  textEdit.addEventListener('input', function () {
    var p = selected != null ? find(selected) : null;
    if (!p) return;
    checkpoint('text' + p.id);
    p.text = textEdit.value;
    rerenderOne(p);
    renderOverlay();
    persist();
  });
  textEdit.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      var el = selected != null ? elFor(selected) : null;
      if (el) el.focus({ preventScroll: true }); else textEdit.blur();
    }
  });

  // --- Keyboard -------------------------------------------------------------------

  document.addEventListener('keydown', function (e) {
    if (document.querySelector('dialog[open]')) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    var mod = e.ctrlKey || e.metaKey;
    var k = e.key;
    if (mod && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
    if (!mod && !e.altKey && selected == null) {
      if (k === 'v' || k === 'V') { setTool('move'); return; }
      if (k === 'p' || k === 'P') { setTool('pen'); return; }
      if (k === 'e' || k === 'E') { setTool('erase'); return; }
    }
    if (selected == null) return;
    if (mod && (k === 'd' || k === 'D')) { e.preventDefault(); act('dup'); return; }
    if (mod || e.altKey) return;
    var step = e.shiftKey ? 20 : 4;
    switch (k) {
      case 'ArrowLeft': e.preventDefault(); nudge(-step, 0); break;
      case 'ArrowRight': e.preventDefault(); nudge(step, 0); break;
      case 'ArrowUp': e.preventDefault(); nudge(0, -step); break;
      case 'ArrowDown': e.preventDefault(); nudge(0, step); break;
      case 'Delete': case 'Backspace': e.preventDefault(); act('del'); break;
      case 'r': act('rotr'); break;
      case 'R': act('rotl'); break;
      case 'f': case 'F': act('flip'); break;
      case '+': case '=': act('bigger'); break;
      case '-': case '_': act('smaller'); break;
      case ']': act('front'); break;
      case '[': act('back'); break;
      case 'v': case 'V': setTool('move'); break;
      case 'p': case 'P': setTool('pen'); break;
      case 'e': case 'E': setTool('erase'); break;
      case 'Enter':
        if (defOf(find(selected)).text) { e.preventDefault(); textEdit.focus(); textEdit.select(); }
        break;
      case 'Escape': select(null); if (e.target.blur) e.target.blur(); break;
    }
  });

  undoBtn.addEventListener('click', undo);
  redoBtn.addEventListener('click', redo);

  // --- Title, description, the choice -----------------------------------------------

  function mirror(input) {
    var div = input.parentNode.querySelector('.print-answer');
    if (!div) {
      div = document.createElement('div');
      div.className = 'print-answer';
      div.setAttribute('aria-hidden', 'true');
      input.parentNode.appendChild(div);
    }
    div.textContent = input.value;
  }

  titleInput.addEventListener('input', function () {
    checkpoint('title'); scene.title = titleInput.value; mirror(titleInput); persist();
  });
  descInput.addEventListener('input', function () {
    checkpoint('desc'); scene.desc = descInput.value; mirror(descInput); persist();
  });

  function renderOptions() {
    optionList.innerHTML = scene.options.map(function (o, i) {
      return '<li><span class="tb-opt-letter" aria-hidden="true">' + LETTERS[i] + '</span>' +
        '<input type="text" maxlength="140" data-opt="' + i + '" aria-label="Option ' + LETTERS[i] +
        '" placeholder="' + (i === 0 ? 'Do nothing: …' : 'Act: …') + '" value="' + escapeAttr(o) + '">' +
        (scene.options.length > 2 ? '<button type="button" class="tb-opt-del" data-del="' + i + '" aria-label="Remove option ' + LETTERS[i] + '">×</button>' : '') +
        '</li>';
    }).join('');
    optionList.querySelectorAll('input').forEach(mirror);
    $('addOption').hidden = scene.options.length >= MAX_OPTIONS;
    updateCheck();
  }

  function updateCheck() {
    var filled = scene.options.filter(function (o) { return o.trim(); }).length;
    var el = $('dilemmaCheck');
    if (filled >= 2) {
      el.className = 'tb-check ok';
      el.textContent = '✓ ' + filled + ' options. Now: is each one something a reasonable person might choose?';
    } else {
      el.className = 'tb-check';
      el.textContent = 'A dilemma needs at least two options to choose between.';
    }
  }

  optionList.addEventListener('input', function (e) {
    var i = e.target.getAttribute('data-opt');
    if (i == null) return;
    checkpoint('opt' + i);
    scene.options[+i] = e.target.value;
    mirror(e.target);
    updateCheck();
    persist();
  });
  optionList.addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]');
    if (!b) return;
    checkpoint();
    scene.options.splice(+b.getAttribute('data-del'), 1);
    renderOptions();
    persist();
  });
  $('addOption').addEventListener('click', function () {
    if (scene.options.length >= MAX_OPTIONS) return;
    checkpoint();
    scene.options.push('');
    renderOptions();
    persist();
    var inputs = optionList.querySelectorAll('input');
    inputs[inputs.length - 1].focus();
  });

  function syncFields() {
    titleInput.value = scene.title;
    descInput.value = scene.desc;
    mirror(titleInput);
    mirror(descInput);
    renderOptions();
  }

  // --- Reflection -------------------------------------------------------------------

  var answerBoxes = [];
  function buildReflection() {
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(STORE_ANSWERS) || '[]'); } catch (e) { saved = []; }
    document.querySelectorAll('#reflectList > li').forEach(function (li, i) {
      var q = document.createElement('span');
      q.className = 'tb-q';
      q.id = 'reflect-q' + (i + 1);
      while (li.firstChild) q.appendChild(li.firstChild);
      li.appendChild(q);
      var ta = document.createElement('textarea');
      ta.rows = 3;
      ta.setAttribute('aria-labelledby', q.id);
      ta.value = saved[i] || '';
      li.appendChild(ta);
      mirror(ta);
      ta.addEventListener('input', function () {
        mirror(ta);
        try { localStorage.setItem(STORE_ANSWERS, JSON.stringify(answerBoxes.map(function (t) { return t.value; }))); } catch (e) { /* see persist() */ }
      });
      answerBoxes.push(ta);
    });
  }

  // --- Famous versions ----------------------------------------------------------------

  function variantPieces(v) {
    return v.pieces.map(function (a) {
      return hydrate({ t: a[0], x: a[1], y: a[2], r: a[3] || 0, s: a[4] || 1, text: a[5] || '', f: !!a[6] });
    }).filter(Boolean);
  }

  function buildGallery() {
    $('galleryCards').innerHTML = Variants.map(function (v, i) {
      var src = v.sources.map(function (s) {
        return s.url ? '<a href="' + escapeAttr(s.url) + '" target="_blank" rel="noopener">' + escapeHtml(s.text) + '</a>' : escapeHtml(s.text);
      }).join('; ');
      return '<article class="tb-card">' +
        '<button type="button" class="tb-card-pick" data-variant="' + i + '" aria-label="Start from ' + escapeAttr(v.name) + '">' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><rect width="' + W + '" height="' + H + '" fill="#fff"/>' +
        staticScene(variantPieces(v)) + '</svg></button>' +
        '<div class="tb-card-body"><h3>' + escapeHtml(v.name) + '</h3><p>' + escapeHtml(v.blurb) + '</p>' +
        '<p class="tb-card-src">' + src + (v.page ? ' · <a href="' + escapeAttr(v.page) + '">In class</a>' : '') + '</p>' +
        '<button type="button" class="tb-btn tb-primary" data-variant="' + i + '">Start from this</button></div></article>';
    }).join('');
  }

  $('galleryCards').addEventListener('click', function (e) {
    var b = e.target.closest('[data-variant]');
    if (!b) return;
    loadVariant(Variants[+b.getAttribute('data-variant')]);
    $('gallery').close();
  });

  function loadVariant(v) {
    var hadWork = scene.pieces.length > 0;
    checkpoint();
    scene.pieces = variantPieces(v);
    scene.title = v.name + ', but…';
    scene.desc = v.blurb;
    scene.options = v.options.slice();
    selected = null;
    setTool('move');
    syncFields();
    changed();
    toast(hadWork ? 'Started from ' + v.name + '. Undo brings your drawing back.' : 'Started from ' + v.name + '. Now change something!');
  }

  function clearCanvas() {
    if (!scene.pieces.length) return;
    checkpoint();
    scene.pieces = [];
    selected = null;
    changed();
    toast('Canvas cleared. Undo brings it back.');
  }

  // --- Share links ------------------------------------------------------------------
  //
  // The scene goes in the URL after "#s=". Format: "z" + base64url(deflate(JSON))
  // where the browser supports compression, else "j" + base64url(JSON).
  // JSON: {v: 2, ti: title, d: description, o: [options],
  //        p: [[type, x, y, rotation, scale, flipped, text, stroke], ...]}
  // where stroke (pen drawings only) is [ink, width, x0, y0, dx1, dy1, ...] in tenths.

  function compact() {
    return JSON.stringify({
      v: 2, ti: scene.title, d: scene.desc, o: scene.options,
      p: scene.pieces.map(function (p) {
        var a = [p.t, Math.round(p.x), Math.round(p.y), Math.round(p.r), Math.round(p.s * 100) / 100, p.f ? 1 : 0, p.text || ''];
        if (p.t === 'stroke') {
          var flat = [p.c, p.w], px = 0, py = 0;
          p.pts.forEach(function (q) {
            var x = Math.round(q[0] * 10), y = Math.round(q[1] * 10);
            flat.push(x - px, y - py);
            px = x; py = y;
          });
          a.push(flat);
          return a;
        }
        var defaults = [null, null, null, 0, 1, 0, ''];
        while (a.length > 3 && a[a.length - 1] === defaults[a.length - 1]) a.pop();
        return a;
      })
    });
  }

  function expand(data) {
    return {
      title: String(data.ti || '').slice(0, 80),
      desc: String(data.d || '').slice(0, 600),
      options: (Array.isArray(data.o) && data.o.length >= 2 ? data.o : ['', '']).slice(0, MAX_OPTIONS).map(function (o) { return String(o).slice(0, 140); }),
      pieces: (data.p || []).slice(0, 400).map(function (a) {
        var o = { t: a[0], x: a[1], y: a[2], r: a[3], s: a[4] == null ? 1 : a[4], f: a[5], text: String(a[6] || '').slice(0, 120) };
        if (o.t === 'stroke' && Array.isArray(a[7])) {
          var s = a[7], pts = [], x = 0, y = 0;
          o.c = s[0]; o.w = s[1];
          for (var i = 2; i + 1 < s.length && pts.length < 3000; i += 2) {
            x += +s[i] || 0; y += +s[i + 1] || 0;
            pts.push([x / 10, y / 10]);
          }
          o.pts = pts;
        }
        return o;
      })
    };
  }

  function b64url(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function unb64url(str) {
    var s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  function pipe(bytes, stream) {
    return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()
      .then(function (buf) { return new Uint8Array(buf); });
  }

  function encodeScene() {
    var bytes = new TextEncoder().encode(compact());
    if (window.CompressionStream) {
      return pipe(bytes, new CompressionStream('deflate-raw'))
        .then(function (z) { return 'z' + b64url(z); })
        .catch(function () { return 'j' + b64url(bytes); });
    }
    return Promise.resolve('j' + b64url(bytes));
  }

  function decodeScene(code) {
    var kind = code.charAt(0), bytes = unb64url(code.slice(1));
    var p = kind === 'z' ? pipe(bytes, new DecompressionStream('deflate-raw')) : Promise.resolve(bytes);
    return p.then(function (b) { return expand(JSON.parse(new TextDecoder().decode(b))); });
  }

  function openShare() {
    encodeScene().then(function (code) {
      var url = location.origin + location.pathname + '#s=' + code;
      var input = $('shareUrl');
      input.value = url;
      openDialog($('sharePanel'));
      input.focus();
      input.select();
      copyShare(true);
    });
  }

  function copyShare(quiet) {
    var url = $('shareUrl').value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        $('shareCopy').textContent = 'Copied ✓';
        setTimeout(function () { $('shareCopy').textContent = 'Copy'; }, 2000);
      }, function () { if (!quiet) toast('Select the link and copy it by hand.'); });
    } else {
      $('shareUrl').select();
      if (!quiet) toast('Select the link and copy it by hand.');
    }
  }

  $('shareBtn').addEventListener('click', openShare);
  $('shareCopy').addEventListener('click', function () { copyShare(false); });

  function loadFromHash() {
    var m = /[#&]s=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (!m) return Promise.resolve(false);
    return decodeScene(m[1]).then(function (data) {
      var hadWork = scene.pieces.length > 0;
      if (hadWork) checkpoint();
      scene.title = data.title;
      scene.desc = data.desc;
      scene.options = data.options;
      scene.pieces = data.pieces.map(hydrate).filter(Boolean);
      selected = null;
      history.replaceState(null, '', location.pathname + location.search);
      toast(hadWork ? 'Opened a shared trolley problem. Undo brings yours back.' : 'Opened a shared trolley problem.');
      return true;
    }).catch(function () {
      toast('Sorry, that share link could not be opened.');
      return false;
    });
  }

  // --- Save picture (PNG) -----------------------------------------------------------

  function wrapText(ctx, text, maxW) {
    var out = [];
    String(text).split(/\n/).forEach(function (para) {
      var words = para.split(/\s+/), line = '';
      words.forEach(function (w) {
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; }
        else line = test;
      });
      out.push(line);
    });
    return out;
  }

  function slug(s) {
    return (String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)) || 'my-trolley-problem';
  }

  // The drawing alone, as a standalone SVG string (no grid, no selection).
  function sceneSvgString() {
    return '<svg xmlns="' + SVGNS + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<rect width="' + W + '" height="' + H + '" fill="#fff"/>' + staticScene(scene.pieces) + '</svg>';
  }

  function savePicture() {
    var img = new Image();
    var fontsReady = document.fonts && document.fonts.load
      ? Promise.all([document.fonts.load('800 44px "Libre Franklin"'), document.fonts.load('400 30px "Libre Franklin"')]).catch(function () {})
      : Promise.resolve();
    img.onload = function () {
      fontsReady.then(function () {
        var k = 2, pad = 56, cw = W * k, font = '"Libre Franklin", Arial, sans-serif';
        var c = document.createElement('canvas');
        var ctx = c.getContext('2d');
        ctx.font = '800 50px ' + font;
        var titleLines = scene.title.trim() ? wrapText(ctx, scene.title, cw - pad * 2) : [];
        ctx.font = '400 32px ' + font;
        var descLines = scene.desc.trim() ? wrapText(ctx, scene.desc, cw - pad * 2) : [];
        var opts = scene.options.filter(function (o) { return o.trim(); });
        var optLines = [];
        opts.forEach(function (o, i) {
          wrapText(ctx, o, cw - pad * 2 - 70).forEach(function (l, j) { optLines.push({ letter: j ? '' : LETTERS[i], text: l }); });
        });
        var capH = 40 + titleLines.length * 62 + descLines.length * 44 + (optLines.length ? 24 + optLines.length * 48 : 0) + 80;
        c.width = cw;
        c.height = 28 + H * k + capH;
        ctx.fillStyle = '#16161a'; ctx.fillRect(0, 0, cw, 28);
        ctx.fillStyle = '#00A1DE'; ctx.fillRect(0, 28 - 8, cw, 8);
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 28, cw, c.height - 28);
        ctx.drawImage(img, 0, 28, W * k, H * k);
        ctx.fillStyle = '#e3e6ea'; ctx.fillRect(0, 28 + H * k, cw, 3);
        var y = 28 + H * k + 40;
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#16161a';
        ctx.font = '800 50px ' + font;
        titleLines.forEach(function (l) { ctx.fillText(l, pad, y); y += 62; });
        ctx.font = '400 32px ' + font;
        ctx.fillStyle = '#33333a';
        descLines.forEach(function (l) { ctx.fillText(l, pad, y); y += 44; });
        if (optLines.length) {
          y += 24;
          optLines.forEach(function (ol) {
            if (ol.letter) {
              ctx.fillStyle = '#00A1DE';
              ctx.beginPath(); ctx.arc(pad + 20, y + 18, 20, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#fff'; ctx.font = '800 24px ' + font;
              ctx.textAlign = 'center'; ctx.fillText(ol.letter, pad + 20, y + 6); ctx.textAlign = 'left';
            }
            ctx.fillStyle = '#16161a'; ctx.font = '600 32px ' + font;
            ctx.fillText(ol.text, pad + 70, y + 1);
            y += 48;
          });
        }
        ctx.fillStyle = '#7a7a85';
        ctx.font = '400 24px ' + font;
        ctx.fillText('Create Your Own Trolley Problem · doethics.fun/trolley', pad, y + 26);
        c.toBlob(function (blob) {
          if (!blob) { toast('Sorry, the picture could not be made in this browser.'); return; }
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = slug(scene.title) + '.png';
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
          toast('Picture saved.');
        }, 'image/png');
      });
    };
    img.onerror = function () { toast('Sorry, the picture could not be made in this browser.'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sceneSvgString());
  }

  $('pngBtn').addEventListener('click', savePicture);
  $('printBtn').addEventListener('click', function () { select(null); window.print(); });

  // --- Present & vote ------------------------------------------------------------------

  var votes = [];

  function openPresent() {
    select(null);
    var opts = scene.options.map(function (o, i) { return { text: o.trim(), i: i }; }).filter(function (o) { return o.text; });
    if (opts.length < 2) opts = [{ text: 'Option A', i: 0 }, { text: 'Option B', i: 1 }];
    votes = opts.map(function () { return 0; });
    $('presentCanvas').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="The trolley problem drawing">' +
      '<rect width="' + W + '" height="' + H + '" fill="#fff"/>' + staticScene(scene.pieces) + '</svg>';
    $('presentTitle').textContent = scene.title.trim() || 'What would you do?';
    $('presentDesc').textContent = scene.desc.trim();
    $('presentDesc').hidden = !scene.desc.trim();
    $('voteList').innerHTML = opts.map(function (o, k) {
      return '<li><button type="button" class="tb-vote-btn" data-vote="' + k + '">' +
        '<span class="tb-vote-letter">' + LETTERS[k] + '</span>' +
        '<span class="tb-vote-text">' + escapeHtml(o.text) + '</span>' +
        '<span class="tb-vote-count" aria-live="polite">0</span>' +
        '<span class="tb-vote-bar"><i></i></span></button></li>';
    }).join('');
    var dlg = $('present');
    openDialog(dlg);
    if (dlg.requestFullscreen && !document.fullscreenElement && window.self === window.top) {
      dlg.requestFullscreen().catch(function () { /* windowed is fine */ });
    }
  }

  function renderVotes() {
    var total = votes.reduce(function (a, b) { return a + b; }, 0);
    $('voteList').querySelectorAll('.tb-vote-btn').forEach(function (b, k) {
      b.querySelector('.tb-vote-count').textContent = votes[k];
      b.querySelector('.tb-vote-bar i').style.width = (total ? votes[k] / total * 100 : 0) + '%';
      b.setAttribute('aria-label', 'Option ' + LETTERS[k] + ', ' + votes[k] + ' vote' + (votes[k] === 1 ? '' : 's') + '. Click to add one; right-click to take one away.');
    });
  }

  $('voteList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-vote]');
    if (!b) return;
    var k = +b.getAttribute('data-vote');
    votes[k] += e.shiftKey ? -1 : 1;
    if (votes[k] < 0) votes[k] = 0;
    renderVotes();
  });
  $('voteList').addEventListener('contextmenu', function (e) {
    var b = e.target.closest('[data-vote]');
    if (!b) return;
    e.preventDefault();
    var k = +b.getAttribute('data-vote');
    votes[k] = Math.max(0, votes[k] - 1);
    renderVotes();
  });
  $('present').addEventListener('keydown', function (e) {
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= votes.length) { votes[n - 1]++; renderVotes(); }
  });
  $('voteReset').addEventListener('click', function () { votes = votes.map(function () { return 0; }); renderVotes(); });
  $('presentExit').addEventListener('click', function () { $('present').close(); });
  $('present').addEventListener('close', function () {
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
  });
  $('presentBtn').addEventListener('click', openPresent);

  // --- Dialogs ----------------------------------------------------------------------

  var lastFocus = null;
  function openDialog(d) {
    lastFocus = document.activeElement;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }
  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); });
    // A click on the dimmed backdrop closes the dialog.
    d.addEventListener('click', function (e) { if (e.target === d && d.id !== 'present') d.close(); });
    d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
  });

  function showGallery() { openDialog($('gallery')); }
  $('galleryBtn').addEventListener('click', showGallery);
  $('emptyGallery').addEventListener('click', showGallery);
  $('footGallery').addEventListener('click', showGallery);
  $('clearBtn').addEventListener('click', clearCanvas);
  $('helpBtn').addEventListener('click', function () { openDialog($('help')); });

  // --- Messages ---------------------------------------------------------------------

  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3600);
  }

  // Quiet status line under the canvas (also read by screen readers).
  var sayTimer = null;
  function say(msg) {
    statusEl.textContent = msg;
    clearTimeout(sayTimer);
    sayTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }

  // --- Start ------------------------------------------------------------------------

  buildTray();
  buildGallery();
  buildReflection();
  setTool('move');
  var hadStored = loadStored();
  loadFromHash().then(function (fromLink) {
    if (!hadStored && !fromLink && Variants.length) {
      var v = Variants[0];
      scene.pieces = variantPieces(v);
      scene.options = v.options.slice();
      persist();
    }
    syncFields();
    renderLayer();
    renderOverlay();
    updateButtons();
  });
  window.addEventListener('hashchange', function () {
    loadFromHash().then(function (ok) { if (ok) { syncFields(); changed(); } });
  });

  // For testing from the browser console.
  window.TrolleyBuilder = { scene: scene, encode: encodeScene, decode: decodeScene, snap: snapTrack };
})();
