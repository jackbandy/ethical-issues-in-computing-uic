// NOTICE: This file was written by an LLM-based coding system (Claude), for a
// student contribution by Zoya. See the pull request for details.
//
// The drawings for the trolley builder. Every piece is drawn in code with a
// small "pen" that wobbles each line a little, so the pieces look hand-drawn
// (like the handout) without shipping any image files. The wobble is seeded
// per piece, so a piece looks the same every time it is drawn. The one
// exception is the Blue Line train, which shows one car of the site's masthead train.
//
// A piece is drawn centered on (0, 0), inside a box `w` wide and `h` tall.
// To add a piece: add an entry to PIECES below with a unique `id` (it is
// stored in share links, so never rename an existing one).

(function () {
  'use strict';

  var INK = '#1f1f24';
  var BLUE = '#00A1DE';
  var RED = '#e0393e';
  var PAPER = '#ffffff';

  // The masthead train has two cars reading BLUE LINE ETHICS; the piece shows only
  // the ETHICS car, from a copy of the masthead file cropped to that car (1160 x 278).
  // The piece is as wide as the old drawn train.
  var TRAIN_IMAGE = '../assets/trains/blue-line-ethics-masthead-v4c-ethics-car.svg';
  var TRAIN_W = 250, TRAIN_H = TRAIN_W * 278 / 1160;

  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function n(v) { return Math.round(v * 10) / 10; }

  function escapeXml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Smooth path through points (quadratic curves through the midpoints).
  function smooth(pts, closed) {
    if (pts.length < 2) return '';
    if (pts.length === 2) {
      return 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]) + 'L' + n(pts[1][0]) + ' ' + n(pts[1][1]);
    }
    var d, i, mid;
    function m(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    if (closed) {
      var start = m(pts[pts.length - 1], pts[0]);
      d = 'M' + n(start[0]) + ' ' + n(start[1]);
      for (i = 0; i < pts.length; i++) {
        mid = m(pts[i], pts[(i + 1) % pts.length]);
        d += 'Q' + n(pts[i][0]) + ' ' + n(pts[i][1]) + ' ' + n(mid[0]) + ' ' + n(mid[1]);
      }
      return d + 'Z';
    }
    d = 'M' + n(pts[0][0]) + ' ' + n(pts[0][1]);
    for (i = 1; i < pts.length - 1; i++) {
      mid = m(pts[i], pts[i + 1]);
      d += 'Q' + n(pts[i][0]) + ' ' + n(pts[i][1]) + ' ' + n(mid[0]) + ' ' + n(mid[1]);
    }
    var last = pts[pts.length - 1];
    return d + 'L' + n(last[0]) + ' ' + n(last[1]);
  }

  function Pen(seed) {
    this.rand = makeRng(seed);
    this.out = [];
  }

  Pen.prototype.j = function (a) { return (this.rand() * 2 - 1) * a; };

  Pen.prototype.jitter = function (pts, a) {
    var self = this;
    return pts.map(function (p) { return [p[0] + self.j(a), p[1] + self.j(a)]; });
  };

  Pen.prototype.stroke = function (d, o) {
    o = o || {};
    var w = o.width || 2.6;
    var extra = o.dash ? ' stroke-dasharray="' + o.dash + '"' : '';
    this.out.push('<path d="' + d + '" fill="none" stroke="' + (o.color || INK) +
      '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + extra + '/>');
  };

  Pen.prototype.fillPath = function (d, color) {
    this.out.push('<path d="' + d + '" fill="' + color + '" stroke="none"/>');
  };

  // An open stroke through points, drawn twice for a sketchy double line.
  Pen.prototype.curve = function (pts, o) {
    o = o || {};
    var rough = o.rough == null ? 1.1 : o.rough;
    this.stroke(smooth(this.jitter(pts, rough), false), o);
    if (o.double !== false && !o.dash) {
      this.stroke(smooth(this.jitter(pts, rough * 1.6), false),
        { width: (o.width || 2.6) * 0.45, color: o.color });
    }
  };

  // A straight line with a slight bow and overshoot, like a quick pen stroke.
  Pen.prototype.line = function (x1, y1, x2, y2, o) {
    o = o || {};
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var bow = this.j(Math.min(len * 0.02, 3));
    var t = 0.5 + this.j(0.12);
    var over = Math.min(2, len * 0.04);
    var ux = dx / len, uy = dy / len;
    var pts = [
      [x1 - ux * over * this.rand(), y1 - uy * over * this.rand()],
      [x1 + dx * t + nx * bow, y1 + dy * t + ny * bow],
      [x2 + ux * over * this.rand(), y2 + uy * over * this.rand()]
    ];
    this.curve(pts, { width: o.width, color: o.color, rough: o.rough == null ? 0.6 : o.rough, dash: o.dash, double: o.double });
  };

  Pen.prototype.lines = function (pts, o) {
    for (var i = 0; i < pts.length - 1; i++) {
      this.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], o);
    }
  };

  // A closed, filled shape (filled once, then outlined with sketchy strokes).
  Pen.prototype.shape = function (pts, o) {
    o = o || {};
    this.fillPath(smooth(pts, true), o.fill || PAPER);
    if (o.corners) {
      var closedPts = pts.concat([pts[0]]);
      this.lines(closedPts, o);
    } else {
      var rough = o.rough == null ? 1 : o.rough;
      this.stroke(smooth(this.jitter(pts, rough), true), o);
      this.stroke(smooth(this.jitter(pts, rough * 1.6), true), { width: (o.width || 2.6) * 0.45, color: o.color });
    }
  };

  Pen.prototype.rect = function (x, y, w, h, o) {
    o = o || {};
    var pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    if (o.fill !== 'none') {
      this.out.push('<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) +
        '" rx="' + (o.rx || 1) + '" fill="' + (o.fill || PAPER) + '"/>');
    }
    this.lines(pts.concat([pts[0]]), o);
  };

  Pen.prototype.ellipse = function (cx, cy, rx, ry, o) {
    o = o || {};
    var k = 14, pts = [], a0 = this.rand() * Math.PI * 2, i, a;
    if (o.fill !== 'none') {
      this.out.push('<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rx) + '" ry="' + n(ry) +
        '" fill="' + (o.fill || PAPER) + '"/>');
    }
    // One loop and a little more, so the ends overlap like a hand-drawn circle.
    for (i = 0; i <= k + 1; i++) {
      a = a0 + (i / k) * Math.PI * 2;
      var wob = 1 + this.j(0.04);
      pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
    }
    this.stroke(smooth(pts, false), o);
  };

  Pen.prototype.dot = function (cx, cy, r, color) {
    this.out.push('<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + r + '" fill="' + (color || INK) + '"/>');
  };

  Pen.prototype.text = function (x, y, str, o) {
    o = o || {};
    this.out.push('<text x="' + n(x) + '" y="' + n(y) + '" text-anchor="' + (o.anchor || 'middle') +
      '" font-family="\'Libre Franklin\', Arial, sans-serif" font-size="' + (o.size || 28) +
      '" font-weight="' + (o.weight || 600) + '" fill="' + (o.color || INK) + '">' + escapeXml(str) + '</text>');
  };

  Pen.prototype.svg = function () { return this.out.join(''); };

  // --- Helpers shared by several pieces ----------------------------------

  // Rails and ties along a centerline (a list of points).
  function track(pen, center) {
    var gauge = 11, tieHalf = 18, i;
    var left = [], right = [], normals = [];
    for (i = 0; i < center.length; i++) {
      var a = center[Math.max(0, i - 1)], b = center[Math.min(center.length - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len, ny = dx / len;
      normals.push([nx, ny]);
      left.push([center[i][0] + nx * gauge, center[i][1] + ny * gauge]);
      right.push([center[i][0] - nx * gauge, center[i][1] - ny * gauge]);
    }
    // Ties every ~24 units of length.
    var acc = 12;
    for (i = 1; i < center.length; i++) {
      var sx = center[i][0] - center[i - 1][0], sy = center[i][1] - center[i - 1][1];
      acc += Math.sqrt(sx * sx + sy * sy);
      if (acc >= 24) {
        acc = 0;
        var c = center[i], nn = normals[i];
        pen.line(c[0] + nn[0] * tieHalf, c[1] + nn[1] * tieHalf, c[0] - nn[0] * tieHalf, c[1] - nn[1] * tieHalf,
          { width: 2, double: false, rough: 0.8 });
      }
    }
    pen.curve(left, { rough: 0.5 });
    pen.curve(right, { rough: 0.5 });
  }

  function cubic(p0, p1, p2, p3, steps) {
    var pts = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps, u = 1 - t;
      pts.push([
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
      ]);
    }
    return pts;
  }

  function straight(x1, x2, y, steps) {
    var pts = [];
    for (var i = 0; i <= steps; i++) pts.push([x1 + (x2 - x1) * i / steps, y]);
    return pts;
  }

  function standing(pen, s, dx, dy) {
    s = s || 1; dx = dx || 0; dy = dy || 0;
    function P(x, y) { return [dx + x * s, dy + y * s]; }
    var w = 3 * Math.max(s, 0.8);
    // legs and arms first, so the body covers their ends
    pen.lines([P(-3, 12), P(-13, 58)], { width: w });
    pen.lines([P(3, 12), P(12, 58)], { width: w });
    pen.lines([P(-6, -22), P(-19, 4)], { width: w });
    pen.lines([P(6, -22), P(19, 4)], { width: w });
    pen.shape([P(0, -32), P(10, -22), P(10, 8), P(0, 16), P(-10, 8), P(-10, -22)]);
    pen.ellipse(dx, dy - 45 * s, 11 * s, 11.5 * s);
  }

  function lying(pen, dx, dy, s) {
    s = s || 1;
    function P(x, y) { return [dx + x * s, dy + y * s]; }
    pen.lines([P(8, -4), P(56, -9)]);
    pen.lines([P(8, 4), P(56, 9)]);
    pen.shape([P(-38, -9), P(10, -9), P(16, 0), P(10, 9), P(-38, 9), P(-42, 0)]);
    pen.ellipse(dx - 54 * s, dy, 11 * s, 11 * s);
    // ropes
    pen.lines([P(-18, -12), P(-14, 12)], { width: 1.8 });
    pen.lines([P(-12, -12), P(-8, 12)], { width: 1.8 });
    pen.lines([P(38, -12), P(41, 12)], { width: 1.8 });
  }

  // --- The pieces -----------------------------------------------------------

  var PIECES = [
    // Tracks
    // `joints` are where a track can meet another one: [x, y, outward direction in degrees].
    // The builder snaps joints together when one track is dragged near another.
    { id: 'track', name: 'Straight track', cat: 'Tracks & roads', w: 300, h: 40,
      joints: [[-150, 0, 180], [150, 0, 0]],
      draw: function (pen) { track(pen, straight(-150, 150, 0, 24)); } },
    { id: 'track-curve', name: 'Curved track', cat: 'Tracks & roads', w: 240, h: 150,
      joints: [[-120, 60, 180], [120, -60, 0]],
      draw: function (pen) { track(pen, cubic([-120, 60], [0, 60], [40, -60], [120, -60], 24)); } },
    { id: 'track-fork', name: 'Fork in the track', cat: 'Tracks & roads', w: 340, h: 180,
      joints: [[-170, 0, 180], [170, -70, 0], [170, 70, 0]],
      draw: function (pen) {
        track(pen, cubic([-40, 0], [40, 0], [90, -70], [170, -70], 20));
        track(pen, cubic([-40, 0], [40, 0], [90, 70], [170, 70], 20));
        track(pen, straight(-170, -30, 0, 10));
      } },
    { id: 'track-loop', name: 'Loop track', cat: 'Tracks & roads', w: 300, h: 200,
      draw: function (pen) {
        var pts = [];
        for (var i = 0; i <= 40; i++) {
          var a = Math.PI + (i / 40) * Math.PI * 2;
          pts.push([Math.cos(a) * 130, Math.sin(a) * 80]);
        }
        track(pen, pts);
      } },
    { id: 'buffer', name: 'End of the line', cat: 'Tracks & roads', w: 50, h: 70,
      joints: [[-10, 0, 180]],
      draw: function (pen) {
        pen.rect(-10, -30, 20, 60);
        pen.line(-10, -20, -22, -26);
        pen.line(-10, 20, -22, 26);
        pen.ellipse(-24, -27, 5, 5);
        pen.ellipse(-24, 27, 5, 5);
      } },

    { id: 'road', name: 'Road', cat: 'Tracks & roads', w: 300, h: 100,
      joints: [[-150, 0, 180], [150, 0, 0]],
      draw: function (pen) {
        pen.out.push('<rect x="-150" y="-42" width="300" height="84" fill="#f1f1ee"/>');
        pen.line(-150, -42, 150, -42);
        pen.line(-150, 42, 150, 42);
        pen.line(-146, 0, 146, 0, { width: 2.4, dash: '18 14' });
      } },
    { id: 'crosswalk', name: 'Crosswalk', cat: 'Tracks & roads', w: 90, h: 90,
      draw: function (pen) {
        for (var i = 0; i < 5; i++) pen.rect(-34, -38 + i * 16, 68, 9, { fill: INK, width: 1.4 });
      } },
    { id: 'barrier', name: 'Barrier', cat: 'Tracks & roads', w: 60, h: 100,
      draw: function (pen) {
        pen.shape([[-14, -44], [14, -44], [22, 44], [-22, 44]], { corners: true, fill: '#eceae4' });
        pen.line(-15, -24, 14, -40, { color: RED, width: 4, double: false });
        pen.line(-18, 2, 18, -18, { color: RED, width: 4, double: false });
        pen.line(-20, 28, 20, 6, { color: RED, width: 4, double: false });
      } },

    // Vehicles
    { id: 'trolley', name: 'Trolley', cat: 'Vehicles', w: 210, h: 130,
      draw: function (pen) {
        pen.line(10, -50, -30, -66, { width: 2.2 });
        pen.ellipse(-32, -66, 3, 3);
        pen.shape([[-82, -36], [-70, -50], [70, -50], [82, -36]], { corners: true });
        pen.rect(-92, -36, 184, 66);
        for (var i = 0; i < 4; i++) pen.rect(-76 + i * 31, -27, 22, 22, { width: 2.2 });
        pen.rect(52, -27, 26, 41, { width: 2.2 });
        pen.dot(73, -4, 2);
        pen.line(-92, 14, 48, 14, { width: 2.2 });
        pen.text(0, 27, 'No. 377', { size: 11, weight: 700 });
        pen.rect(92, 0, 8, 18);
        pen.ellipse(-52, 38, 13, 13);
        pen.ellipse(52, 38, 13, 13);
        pen.dot(-52, 38, 3); pen.dot(52, 38, 3);
      } },
    { id: 'train', name: 'Blue Line train', cat: 'Vehicles', w: TRAIN_W, h: Math.round(TRAIN_H),
      draw: function (pen) {
        pen.out.push('<image href="' + TRAIN_IMAGE + '" x="' + n(-TRAIN_W / 2) + '" y="' + n(-TRAIN_H / 2) +
          '" width="' + TRAIN_W + '" height="' + n(TRAIN_H) + '"/>');
      } },
    { id: 'car', name: 'Self-driving car', cat: 'Vehicles', w: 180, h: 100,
      draw: function (pen) {
        pen.shape([[-48, -4], [-30, -34], [32, -34], [54, -4]], { corners: true });
        pen.line(0, -33, 2, -5, { width: 2 });
        pen.shape([[-86, -6], [82, -6], [88, 8], [86, 24], [-86, 24], [-90, 8]], { corners: true });
        pen.rect(-8, -46, 16, 12, { width: 2 });
        pen.curve([[-14, -54], [0, -62], [14, -54]], { width: 1.8 });
        pen.curve([[-22, -60], [0, -72], [22, -60]], { width: 1.8 });
        pen.ellipse(-50, 26, 15, 15);
        pen.ellipse(50, 26, 15, 15);
        pen.dot(-50, 26, 4); pen.dot(50, 26, 4);
        pen.ellipse(80, 4, 4, 4, { fill: '#ffe680' });
      } },
    { id: 'speed', name: 'Speed lines', cat: 'Vehicles', w: 110, h: 70,
      draw: function (pen) {
        pen.line(-50, -24, 40, -24);
        pen.line(-30, 0, 50, 0);
        pen.line(-46, 24, 30, 24);
      } },

    // People
    { id: 'person', name: 'Person', cat: 'People', w: 56, h: 130,
      draw: function (pen) { standing(pen, 1, 0, 0); } },
    { id: 'child', name: 'Child', cat: 'People', w: 40, h: 90,
      draw: function (pen) { standing(pen, 0.68, 0, 2); } },
    { id: 'tied', name: 'Person tied to track', cat: 'People', w: 140, h: 44,
      draw: function (pen) { lying(pen, 0, 0, 1); } },
    { id: 'five', name: 'Five people', cat: 'People', w: 210, h: 140,
      draw: function (pen) {
        for (var i = 0; i < 5; i++) lying(pen, -40 + i * 20, -52 + i * 26, 0.95);
      } },
    { id: 'crowd', name: 'Crowd', cat: 'People', w: 200, h: 140,
      draw: function (pen) {
        var spots = [[-70, -8], [-26, -12], [20, -8], [66, -12], [-48, 10], [0, 12], [46, 8]];
        spots.forEach(function (p) { standing(pen, 0.78, p[0], p[1]); });
      } },
    { id: 'robot', name: 'Robot / AI', cat: 'People', w: 80, h: 140,
      draw: function (pen) {
        pen.line(0, -62, 0, -72, { width: 2.2 });
        pen.ellipse(0, -75, 4, 4, { fill: RED });
        pen.line(-20, -10, -34, 18);
        pen.line(20, -10, 34, 18);
        pen.rect(-16, 30, 10, 32);
        pen.rect(6, 30, 10, 32);
        pen.rect(-24, -20, 48, 52);
        pen.rect(-20, -62, 40, 36);
        pen.dot(-8, -46, 4); pen.dot(8, -46, 4);
        pen.line(-8, -34, 8, -34, { width: 2 });
        pen.rect(-10, -8, 20, 14, { width: 2, fill: '#e6f6fc' });
      } },
    { id: 'dog', name: 'Dog', cat: 'People', w: 110, h: 80,
      draw: function (pen) {
        pen.lines([[-26, 8], [-30, 32]]); pen.lines([[-12, 10], [-14, 32]]);
        pen.lines([[16, 10], [18, 32]]); pen.lines([[28, 8], [32, 32]]);
        pen.curve([[-36, -4], [-48, -18], [-52, -30]]);
        pen.shape([[-38, -8], [30, -10], [36, 4], [30, 16], [-38, 14], [-42, 2]]);
        pen.ellipse(44, -14, 15, 13);
        pen.shape([[38, -24], [34, -6], [42, -10]], { corners: true });
        pen.dot(50, -16, 2.5);
        pen.dot(58, -10, 3.5);
      } },

    // Controls
    { id: 'lever', name: 'Lever', cat: 'Controls', w: 80, h: 110,
      draw: function (pen) {
        pen.line(0, 24, 26, -36, { width: 3.4 });
        pen.ellipse(28, -40, 9, 9);
        pen.shape([[-30, 26], [30, 26], [30, 46], [-30, 46]], { corners: true });
        pen.ellipse(0, 24, 6, 6);
      } },
    { id: 'button', name: 'Big red button', cat: 'Controls', w: 90, h: 80,
      draw: function (pen) {
        pen.shape([[-30, 0], [30, 0], [36, 30], [-36, 30]], { corners: true });
        var dome = [];
        for (var i = 0; i <= 12; i++) {
          var a = Math.PI + (i / 12) * Math.PI;
          dome.push([Math.cos(a) * 24, Math.sin(a) * 22]);
        }
        pen.shape(dome, { fill: RED });
        pen.curve([[-12, -12], [-4, -16]], { color: '#fff', width: 3, double: false });
      } },
    { id: 'laptop', name: 'Laptop', cat: 'Controls', w: 120, h: 90,
      draw: function (pen) {
        pen.rect(-42, -40, 84, 54);
        pen.line(-32, -28, -4, -28, { width: 2, double: false });
        pen.line(-24, -18, 16, -18, { width: 2, double: false, color: BLUE });
        pen.line(-24, -8, 6, -8, { width: 2, double: false });
        pen.line(-32, 2, 24, 2, { width: 2, double: false, color: RED });
        pen.shape([[-50, 14], [50, 14], [58, 26], [-58, 26]], { corners: true });
      } },
    { id: 'phone', name: 'Phone', cat: 'Controls', w: 50, h: 90,
      draw: function (pen) {
        pen.rect(-20, -38, 40, 76, { rx: 6 });
        pen.rect(-14, -28, 28, 50, { width: 1.8, fill: '#e6f6fc' });
        pen.ellipse(0, 30, 3, 3);
      } },

    // Scenery
    { id: 'footbridge', name: 'Footbridge', cat: 'Scenery', w: 300, h: 170,
      draw: function (pen) {
        [[-122, -104], [104, 122]].forEach(function (pair) {
          pen.line(pair[0], -38, pair[0] - 8, 80);
          pen.line(pair[1], -38, pair[1] + 8, 80);
          pen.line(pair[0] - 4, 20, pair[1] + 4, 20, { width: 2 });
        });
        pen.rect(-145, -50, 290, 14);
        pen.line(-140, -78, 140, -78, { width: 2.2 });
        for (var x = -140; x <= 140; x += 35) pen.line(x, -78, x, -50, { width: 2 });
      } },
    { id: 'trapdoor', name: 'Trapdoor', cat: 'Scenery', w: 130, h: 40,
      draw: function (pen) {
        pen.rect(-56, -12, 112, 24, { fill: '#f3efe6', dash: '8 6' });
        pen.line(0, -12, 0, 12, { width: 2, dash: '6 6' });
        pen.ellipse(-50, 0, 4, 4); pen.ellipse(50, 0, 4, 4);
      } },
    { id: 'tree', name: 'Tree', cat: 'Scenery', w: 110, h: 150,
      draw: function (pen) {
        pen.shape([[-8, 70], [-6, 10], [6, 10], [8, 70]], { corners: true });
        var pts = [];
        for (var i = 0; i < 16; i++) {
          var a = (i / 16) * Math.PI * 2;
          var r = i % 2 ? 40 : 50;
          pts.push([Math.cos(a) * r, -18 + Math.sin(a) * r * 0.85]);
        }
        pen.shape(pts);
      } },
    { id: 'hospital', name: 'Hospital', cat: 'Scenery', w: 150, h: 150,
      draw: function (pen) {
        pen.rect(-62, -44, 124, 112);
        pen.rect(-16, -66, 32, 26);
        pen.rect(-4, -62, 8, 18, { fill: RED, width: 1.4 });
        pen.rect(-9, -57, 18, 8, { fill: RED, width: 1.4 });
        for (var r = 0; r < 2; r++) {
          for (var c = 0; c < 3; c++) pen.rect(-48 + c * 38, -30 + r * 32, 20, 18, { width: 2 });
        }
        pen.rect(-12, 36, 24, 32, { width: 2 });
      } },
    { id: 'money', name: 'Money', cat: 'Scenery', w: 80, h: 90,
      draw: function (pen) {
        pen.shape([[-12, -28], [12, -28], [34, 4], [30, 34], [-30, 34], [-34, 4]]);
        pen.lines([[-14, -26], [14, -26]], { width: 3 });
        pen.shape([[-10, -28], [-18, -40], [0, -34], [18, -40], [10, -28]], { corners: true });
        pen.text(0, 20, '$', { size: 34, weight: 800 });
      } },
    { id: 'clock', name: 'Clock', cat: 'Scenery', w: 84, h: 84,
      draw: function (pen) {
        pen.ellipse(0, 0, 34, 34);
        for (var i = 0; i < 12; i++) {
          var a = i / 12 * Math.PI * 2;
          pen.line(Math.cos(a) * 26, Math.sin(a) * 26, Math.cos(a) * 30, Math.sin(a) * 30, { width: 1.8, double: false });
        }
        pen.line(0, 0, 0, -22, { width: 2.6 });
        pen.line(0, 0, 14, 6, { width: 2.6 });
        pen.dot(0, 0, 3);
      } },
    { id: 'question', name: 'Question mark', cat: 'Scenery', w: 60, h: 90,
      draw: function (pen) {
        pen.curve([[-16, -22], [-14, -36], [0, -42], [16, -35], [16, -20], [4, -8], [0, 4], [0, 14]], { width: 4.5 });
        pen.dot(0, 30, 4.5);
      } },
    { id: 'arrow', name: 'Arrow', cat: 'Scenery', w: 160, h: 50,
      draw: function (pen) {
        pen.line(-72, 0, 70, 0, { width: 3 });
        pen.line(72, 0, 50, -16, { width: 3 });
        pen.line(72, 0, 50, 16, { width: 3 });
      } },

    // Text (sized to their words; see measureText below)
    { id: 'label', name: 'Label', cat: 'Words', text: true, w: 160, h: 50 },
    { id: 'count', name: 'Number tag', cat: 'Words', text: true, w: 60, h: 60 },
    { id: 'bubble', name: 'Speech bubble', cat: 'Words', text: true, w: 200, h: 100 }
  ];

  var BY_ID = {};
  PIECES.forEach(function (p) { BY_ID[p.id] = p; });
  // Pen strokes are pieces too, but never appear in the tray.
  BY_ID.stroke = { id: 'stroke', name: 'Drawing', cat: null, w: 40, h: 40, stroke: true };

  // Break text into lines of roughly `max` characters.
  function wrap(str, max) {
    var words = String(str || '').split(/\s+/).filter(Boolean);
    var lines = [], cur = '';
    words.forEach(function (w) {
      if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; }
      else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) lines.push(cur);
    return lines.length ? lines.slice(0, 6) : [''];
  }

  function textLines(pen, lines, size) {
    var lh = size * 1.2, top = -((lines.length - 1) * lh) / 2 + size * 0.35;
    lines.forEach(function (ln, i) { pen.text(0, top + i * lh, ln, { size: size }); });
  }

  // Freehand strokes from the pen tool.
  var INKS = [INK, BLUE, RED, '#2e9e4f'];

  function renderStroke(item) {
    var pts = item.pts || [];
    if (pts.length === 1) pts = [pts[0], [pts[0][0] + 0.1, pts[0][1]]];
    return '<path d="' + smooth(pts, false) + '" fill="none" stroke="' + (INKS[item.c] || INK) +
      '" stroke-width="' + (item.w || 4) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  // Draw a piece's inner SVG. `item` is a placed piece: {t, text, f}.
  function render(item) {
    if (item.t === 'stroke') return renderStroke(item);
    var def = BY_ID[item.t];
    if (!def) return '';
    var pen = new Pen(hash(item.t + (def.text ? '' : '')));
    if (def.id === 'label') {
      var lines = wrap(item.text || 'Label', 22);
      textLines(pen, lines, 28);
    } else if (def.id === 'count') {
      var str = String(item.text || '5').slice(0, 6);
      var r = Math.max(24, str.length * 9 + 12);
      pen.ellipse(0, 0, r, 24, { fill: '#fff4c2' });
      pen.text(0, 9, str, { size: 26, weight: 800 });
    } else if (def.id === 'bubble') {
      var bl = wrap(item.text || '...', 18);
      var longest = bl.reduce(function (m, l) { return Math.max(m, l.length); }, 3);
      var hw = Math.max(50, longest * 7.6 + 22), hh = bl.length * 15 + 16;
      var f = item.f ? -1 : 1;
      var pts = [];
      for (var i = 0; i < 18; i++) {
        var a = (i / 18) * Math.PI * 2;
        pts.push([Math.cos(a) * hw, Math.sin(a) * hh]);
      }
      // the tail
      pen.shape([[-14 * f, hh - 6], [-30 * f, hh + 26], [4 * f, hh - 2]], { corners: true });
      pen.shape(pts);
      pen.out.push('<path d="M' + (-12 * f) + ' ' + (hh - 8) + 'L' + (2 * f) + ' ' + (hh - 5) + '" stroke="#fff" stroke-width="5"/>');
      textLines(pen, bl, 24);
    } else {
      def.draw(pen);
    }
    return pen.svg();
  }

  // A small standalone SVG of a piece, for the tray.
  function thumbnail(id) {
    var def = BY_ID[id];
    var inner = render({ t: id, text: { label: 'Aa', bubble: 'Hi!', count: '×5' }[def.id] || '' });
    var w = def.text ? ({ label: 80, count: 70 }[def.id] || 150) : def.w;
    var h = def.text ? ({ label: 50, count: 60 }[def.id] || 110) : def.h;
    var pad = 8;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (-w / 2 - pad) + ' ' + (-h / 2 - pad) + ' ' +
      (w + pad * 2) + ' ' + (h + pad * 2) + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  window.TrolleyPieces = {
    list: PIECES,
    byId: BY_ID,
    render: render,
    thumbnail: thumbnail,
    colors: { ink: INK, blue: BLUE, red: RED, paper: PAPER },
    inks: INKS,
    images: [TRAIN_IMAGE],
    smooth: smooth
  };
})();
