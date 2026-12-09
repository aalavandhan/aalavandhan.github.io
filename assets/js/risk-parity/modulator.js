// Leverage as a signal modulator (#rp-modulator)
// Retro 1980s boombox: chrome carrying handle, top-deck keys, folded antenna,
// compact Input oscilloscope box feeding a central Leverage control deck and
// a larger Output oscilloscope box with smooth glowing analog waves.
(function() {
  var RP = window.RP;
  if (!RP) return;

  var MIN_L = 0.5, MAX_L = 4;          // 3 equal octaves (0.5x, 1x, 2x, 4x) at 90° spacing
  var BASE_AMP = 15;                   // 1x amplitude scale (px) — identical in both boxes
  var STEP_PX = 2.6;                   // horizontal px per Brownian step
  var SCROLL_SPEED = 11;               // steps per second flowing Input -> Output
  var KNOB_DELAY = 12;                 // steps of travel across the center knob
  var IDLE = 4, RETURN = 1.2;

  var W = 556, H = 260;
  var BX = 12, BY = 46, BW = W - BX * 2, BH = 202;
  var MID = 154;

  // Compact Input box (left), Center Deck, Wider Output box (right) — matched height
  var IN_X = 28, IN_W = 134, IN_H = 162, IN_Y = MID - IN_H / 2;
  var DX = 182, DY = 69, DW = 158, DH = 170;
  var CX = DX + DW / 2;
  var OUT_X = 360, OUT_W = 168, OUT_H = 162, OUT_Y = MID - OUT_H / 2;

  var KY = 136, KR = 23, TRACK = KR + 7;

  if (!document.getElementById('rpm-style')) {
    var st = document.createElement('style');
    st.id = 'rpm-style';
    st.textContent = '.rpm-knob{cursor:grab;touch-action:none;outline:none}.rpm-knob.on{cursor:grabbing}' +
      '.rpm-focus{opacity:0}.rpm-knob:focus-visible .rpm-focus{opacity:1}';
    document.head.appendChild(st);
  }

  function levToNorm(L) { return Math.log(L / MIN_L) / Math.log(MAX_L / MIN_L); }
  function levToAngle(L) { return -135 + 270 * levToNorm(L); }
  function angleToLev(a) { return MIN_L * Math.pow(MAX_L / MIN_L, (a + 135) / 270); }
  function polar(r, deg) {
    var a = deg * Math.PI / 180;
    return [CX + r * Math.sin(a), KY - r * Math.cos(a)];
  }
  function fmtLev(L) { return L.toFixed(1) + '\u00d7'; }

  function mixHex(a, b, t) {
    t = Math.max(0, Math.min(1, t));
    var ar = parseInt(a.slice(1, 3), 16), ag = parseInt(a.slice(3, 5), 16), ab = parseInt(a.slice(5, 7), 16);
    var br = parseInt(b.slice(1, 3), 16), bg = parseInt(b.slice(3, 5), 16), bb = parseInt(b.slice(5, 7), 16);
    var r = Math.round(ar + (br - ar) * t), g = Math.round(ag + (bg - ag) * t), bl = Math.round(ab + (bb - ab) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function waveColor(L) {
    if (L <= 1.5) return '#2ef06d';
    if (L <= 2.6) return mixHex('#2ef06d', '#facc15', (L - 1.5) / 1.1);
    return mixHex('#facc15', '#ff4d4d', (L - 2.6) / 1.4);
  }

  // Deterministic periodic Ornstein-Uhlenbeck (mean-reverting Brownian) series
  var OU_N = 1600;
  var OU = (function() {
    var s = 20261208 >>> 0;
    function rand() { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; }
    function gauss() { return Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand()); }
    var z = new Array(OU_N);
    for (var i = 0; i < OU_N; i++) z[i] = gauss();
    var x = new Array(OU_N);
    var v = 0, phi = 0.89;
    for (var pass = 0; pass < 2; pass++) {
      for (var j = 0; j < OU_N; j++) { v = phi * v + z[j]; x[j] = v; }
    }
    var sum = 0;
    for (var k = 0; k < OU_N; k++) sum += x[k];
    var mean = sum / OU_N;
    var maxAbs = 0;
    for (var m = 0; m < OU_N; m++) {
      x[m] -= mean;
      var a = Math.abs(x[m]);
      if (a > maxAbs) maxAbs = a;
    }
    var norm = maxAbs / 1.2; // peaks reach ~1.2x; typical swings hug the 1x rails
    for (var n = 0; n < OU_N; n++) x[n] /= norm;
    return x;
  })();

  function ouAt(i) { return OU[((i % OU_N) + OU_N) % OU_N]; }

  // Renders the Brownian path anchored to exact integer sample indices so sharp
  // peaks glide smoothly left-to-right with zero vertical interpolation jitter.
  function brownianPath(x0, w, amp, head) {
    var k0 = Math.floor(head);
    var frac = head - k0;
    var count = Math.ceil(w / STEP_PX) + 2;
    var d = '';
    for (var i = -1; i <= count; i++) {
      var px = x0 + (i + frac) * STEP_PX;
      var val = ouAt(k0 - i);
      var py = MID - amp * val;
      d += (i === -1 ? 'M' : 'L') + px.toFixed(1) + ',' + py.toFixed(1);
    }
    return d;
  }

  RP.mount('rp-modulator', function(root) {
    var run = (root.__rpModRun = (root.__rpModRun || 0) + 1);
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var MONO = 'ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace';

    var svg = d3.select(root).append('svg')
      .attr('viewBox', '0 34 ' + W + ' ' + (H - 34)).attr('width', '100%').attr('role', 'img')
      .attr('aria-label', 'Retro boombox risk modulator: a wave in the smaller input display passes through a central leverage knob to a larger output display. Turning the knob below 1x shrinks the wave; above 1x amplifies it.')
      .style('display', 'block').style('max-width', Math.round(W * 0.78) + 'px').style('height', 'auto').style('margin', '0 auto')
      .style('user-select', 'none').style('-webkit-user-select', 'none');

    var defs = svg.append('defs');

    var bodyGrad = defs.append('linearGradient').attr('id', 'rpm-body').attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    bodyGrad.append('stop').attr('offset', '0%').attr('stop-color', '#434a59');
    bodyGrad.append('stop').attr('offset', '12%').attr('stop-color', '#323845');
    bodyGrad.append('stop').attr('offset', '88%').attr('stop-color', '#1f232c');
    bodyGrad.append('stop').attr('offset', '100%').attr('stop-color', '#161920');

    var chromeV = defs.append('linearGradient').attr('id', 'rpm-chrome-v').attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    chromeV.append('stop').attr('offset', '0%').attr('stop-color', '#e4e8f0');
    chromeV.append('stop').attr('offset', '35%').attr('stop-color', '#aeb6c6');
    chromeV.append('stop').attr('offset', '70%').attr('stop-color', '#666e7e');
    chromeV.append('stop').attr('offset', '100%').attr('stop-color', '#9aa2b2');

    var bezelGrad = defs.append('linearGradient').attr('id', 'rpm-bezel').attr('x1', '0%').attr('y1', '0%').attr('x2', '100%').attr('y2', '100%');
    bezelGrad.append('stop').attr('offset', '0%').attr('stop-color', '#cfd5e0');
    bezelGrad.append('stop').attr('offset', '40%').attr('stop-color', '#788192');
    bezelGrad.append('stop').attr('offset', '75%').attr('stop-color', '#3e4552');
    bezelGrad.append('stop').attr('offset', '100%').attr('stop-color', '#9aa3b4');

    var screenGrad = defs.append('linearGradient').attr('id', 'rpm-screen').attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    screenGrad.append('stop').attr('offset', '0%').attr('stop-color', '#0a140f');
    screenGrad.append('stop').attr('offset', '50%').attr('stop-color', '#08100c');
    screenGrad.append('stop').attr('offset', '100%').attr('stop-color', '#060c09');

    var deckGrad = defs.append('linearGradient').attr('id', 'rpm-deck').attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    deckGrad.append('stop').attr('offset', '0%').attr('stop-color', '#292f3b');
    deckGrad.append('stop').attr('offset', '100%').attr('stop-color', '#1a1e26');

    var capGrad = defs.append('linearGradient').attr('id', 'rpm-cap-grad').attr('x1', '20%').attr('y1', '0%').attr('x2', '80%').attr('y2', '100%');
    capGrad.append('stop').attr('offset', '0%').attr('stop-color', '#c6cdd9');
    capGrad.append('stop').attr('offset', '45%').attr('stop-color', '#6e7686');
    capGrad.append('stop').attr('offset', '100%').attr('stop-color', '#333944');

    var rimGrad = defs.append('linearGradient').attr('id', 'rpm-rim-grad').attr('x1', '0%').attr('y1', '0%').attr('x2', '0%').attr('y2', '100%');
    rimGrad.append('stop').attr('offset', '0%').attr('stop-color', '#dce1eb');
    rimGrad.append('stop').attr('offset', '100%').attr('stop-color', '#2b303a');

    defs.append('filter').attr('id', 'rpm-lift').attr('x', '-40%').attr('y', '-40%').attr('width', '180%').attr('height', '190%')
      .append('feDropShadow').attr('dx', 0).attr('dy', 1.8).attr('stdDeviation', 2.2).attr('flood-color', '#000').attr('flood-opacity', 0.45);

    var ledGlow = defs.append('filter').attr('id', 'rpm-led-glow').attr('x', '-60%').attr('y', '-60%').attr('width', '220%').attr('height', '220%');
    ledGlow.append('feGaussianBlur').attr('stdDeviation', '1.3').attr('result', 'b');
    var lm = ledGlow.append('feMerge');
    lm.append('feMergeNode').attr('in', 'b');
    lm.append('feMergeNode').attr('in', 'SourceGraphic');

    var waveGlow = defs.append('filter').attr('id', 'rpm-wave-glow').attr('x', '-15%').attr('y', '-40%').attr('width', '130%').attr('height', '180%');
    waveGlow.append('feGaussianBlur').attr('stdDeviation', '2.6').attr('result', 'b');
    var wm = waveGlow.append('feMerge');
    wm.append('feMergeNode').attr('in', 'b');
    wm.append('feMergeNode').attr('in', 'SourceGraphic');

    // ===== TOP-DECK MECHANICAL TAPE KEYS (ALIGNED OVER CENTER DECK) =====
    for (var tk = 0; tk < 5; tk++) {
      var kx = CX - 68 + tk * 28;
      svg.append('rect').attr('x', kx).attr('y', BY - 7).attr('width', 22).attr('height', 9).attr('rx', 1.5)
        .attr('fill', tk === 0 ? '#b83c3c' : 'url(#rpm-chrome-v)')
        .attr('stroke', '#14181f').attr('stroke-width', 0.9);
    }

    // ===== RUBBER FEET =====
    [42, W - 84].forEach(function(fx) {
      svg.append('rect').attr('x', fx).attr('y', BY + BH - 2).attr('width', 42).attr('height', 8).attr('rx', 3)
        .attr('fill', '#13161d').attr('stroke', '#2a303c').attr('stroke-width', 0.8);
    });

    // ===== MAIN BOOMBOX CHASSIS =====
    svg.append('rect').attr('x', BX).attr('y', BY).attr('width', BW).attr('height', BH).attr('rx', 10)
      .attr('fill', 'url(#rpm-body)').attr('stroke', '#101319').attr('stroke-width', 1.5);
    svg.append('path')
      .attr('d', 'M ' + (BX + 10) + ',' + (BY + 1.4) + ' H ' + (BX + BW - 10))
      .attr('stroke', '#ffffff').attr('stroke-opacity', 0.28).attr('stroke-width', 1.2).attr('fill', 'none');
    svg.append('rect').attr('x', BX + 4).attr('y', BY + 4).attr('width', BW - 8).attr('height', 3.5).attr('rx', 1.5)
      .attr('fill', 'url(#rpm-chrome-v)').attr('opacity', 0.85);
    svg.append('rect').attr('x', BX + 14).attr('y', BY + BH - 5).attr('width', BW - 28).attr('height', 2).attr('rx', 1)
      .attr('fill', '#70788a').attr('opacity', 0.45);

    // Corner chassis rivets
    [[BX + 10, BY + 16], [BX + BW - 10, BY + 16], [BX + 10, BY + BH - 12], [BX + BW - 10, BY + BH - 12]].forEach(function(pt) {
      svg.append('circle').attr('cx', pt[0]).attr('cy', pt[1]).attr('r', 2)
        .attr('fill', '#757e90').attr('stroke', '#11141a').attr('stroke-width', 0.7);
    });

    // Top silkscreen labels
    svg.append('text').attr('x', CX).attr('y', BY + 19).attr('text-anchor', 'middle')
      .attr('font-size', 10).attr('font-weight', 700).attr('letter-spacing', '0.16em')
      .attr('font-family', MONO).attr('fill', '#e3e8f0').text('RISK MODULATOR');

    svg.append('text').attr('x', OUT_X + OUT_W / 2).attr('y', BY + 19).attr('text-anchor', 'middle')
      .attr('font-size', 9).attr('font-weight', 700).attr('letter-spacing', '0.12em')
      .attr('font-family', MONO).attr('fill', '#a2abbc').text('OUTPUT');

    svg.append('text').attr('x', IN_X + IN_W / 2).attr('y', BY + 19).attr('text-anchor', 'middle')
      .attr('font-size', 9).attr('font-weight', 700).attr('letter-spacing', '0.12em')
      .attr('font-family', MONO).attr('fill', '#a2abbc').text('INPUT');

    // ===== SIGNAL OSCILLOSCOPE BOXES (COMPACT INPUT, LARGE OUTPUT) =====
    var clipIdx = 0;
    function waveBox(x, y, w, h, showRefLabel) {
      var cid = 'rpm-clip-' + (++clipIdx);
      defs.append('clipPath').attr('id', cid)
        .append('rect').attr('x', x + 2).attr('y', y + 2).attr('width', w - 4).attr('height', h - 4).attr('rx', 4);

      // Brushed-chrome outer bezel
      svg.append('rect').attr('x', x - 4).attr('y', y - 4).attr('width', w + 8).attr('height', h + 8).attr('rx', 8)
        .attr('fill', 'url(#rpm-bezel)').attr('stroke', '#101319').attr('stroke-width', 1.2);
      // Recessed dark CRT screen
      svg.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', 5)
        .attr('fill', 'url(#rpm-screen)').attr('stroke', '#080b0f').attr('stroke-width', 1.2);

      // Subtle oscilloscope graticule grid
      var gGrid = svg.append('g').attr('clip-path', 'url(#' + cid + ')');
      var stepX = 28;
      for (var gx = x + stepX; gx < x + w; gx += stepX) {
        gGrid.append('line').attr('x1', gx).attr('x2', gx).attr('y1', y).attr('y2', y + h)
          .attr('stroke', '#22e060').attr('stroke-opacity', 0.07).attr('stroke-width', 0.8);
      }
      for (var dy = BASE_AMP; dy < h / 2; dy += BASE_AMP) {
        var isOne = dy === BASE_AMP;
        [-dy, dy].forEach(function(off) {
          gGrid.append('line').attr('x1', x + 4).attr('x2', x + w - 4).attr('y1', MID + off).attr('y2', MID + off)
            .attr('stroke', '#22e060')
            .attr('stroke-opacity', isOne ? 0.24 : 0.08)
            .attr('stroke-width', isOne ? 0.9 : 0.7)
            .attr('stroke-dasharray', isOne ? '3 4' : null);
        });
      }
      // Center zero line
      gGrid.append('line').attr('x1', x + 4).attr('x2', x + w - 4).attr('y1', MID).attr('y2', MID)
        .attr('stroke', '#ffffff').attr('stroke-opacity', 0.14).attr('stroke-width', 0.8);

      if (showRefLabel) {
        gGrid.append('text').attr('x', x + w - 6).attr('y', MID - BASE_AMP - 3).attr('text-anchor', 'end')
          .attr('font-size', 8).attr('font-family', MONO).attr('fill', '#22e060').attr('opacity', 0.45)
          .text('1\u00d7');
      }

      // Glowing wave paths (soft phosphor halo + crisp bright core)
      var gWave = svg.append('g').attr('clip-path', 'url(#' + cid + ')');
      var halo = gWave.append('path').attr('fill', 'none').attr('stroke-width', 3.8)
        .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('opacity', 0.22);
      var core = gWave.append('path').attr('fill', 'none').attr('stroke-width', 1.85)
        .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round')
        .attr('filter', 'url(#rpm-wave-glow)');

      // Subtle curved CRT glass reflection sheen along top
      svg.append('rect').attr('x', x + 3).attr('y', y + 2).attr('width', w - 6).attr('height', Math.min(18, h * 0.2)).attr('rx', 3)
        .attr('fill', '#ffffff').attr('opacity', 0.04).attr('pointer-events', 'none');

      return function(scale, head, color) {
        var d = brownianPath(x + 2, w - 4, BASE_AMP * scale, head);
        halo.attr('d', d).attr('stroke', color);
        core.attr('d', d).attr('stroke', color);
      };
    }

    var drawIn = waveBox(IN_X, IN_Y, IN_W, IN_H, false);
    var drawOut = waveBox(OUT_X, OUT_Y, OUT_W, OUT_H, true);

    // ===== CENTER BOOMBOX DECK =====
    svg.append('rect').attr('x', DX).attr('y', DY).attr('width', DW).attr('height', DH).attr('rx', 7)
      .attr('fill', 'url(#rpm-deck)').attr('stroke', '#101319').attr('stroke-width', 1.3);
    svg.append('path')
      .attr('d', 'M ' + (DX + 6) + ',' + (DY + 1.2) + ' H ' + (DX + DW - 6))
      .attr('stroke', '#ffffff').attr('stroke-opacity', 0.14).attr('stroke-width', 0.9).attr('fill', 'none');

    // Silkscreen signal-flow arrows bridging Input -> Deck -> Output
    [(IN_X + IN_W + 4 + DX) / 2, (DX + DW + OUT_X - 4) / 2].forEach(function(ac) {
      svg.append('path')
        .attr('d', 'M' + (ac - 4) + ',' + MID + ' H' + (ac + 4) + ' M' + (ac + 1) + ',' + (MID - 3) + ' L' + (ac + 4) + ',' + MID + ' L' + (ac + 1) + ',' + (MID + 3))
        .attr('fill', 'none').attr('stroke', '#8c96ab').attr('stroke-width', 1.3)
        .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    });

    // ---- Rotary Leverage Knob & 17-LED VU Ring ----
    var LED_N = 17;
    var leds = [];
    for (var li = 0; li < LED_N; li++) {
      var deg = -135 + (270 * li) / (LED_N - 1);
      var lp = polar(TRACK, deg);
      var litColor = li <= 10 ? '#24e562' : (li <= 13 ? '#facc15' : '#ef4444');
      var led = svg.append('rect')
        .attr('x', lp[0] - 2.1).attr('y', lp[1] - 1.25)
        .attr('width', 4.2).attr('height', 2.5).attr('rx', 0.7)
        .attr('transform', 'rotate(' + (deg + 90) + ' ' + lp[0] + ' ' + lp[1] + ')')
        .attr('fill', '#14181e').attr('stroke', '#0c0f14').attr('stroke-width', 0.5);
      leds.push({ el: led, deg: deg, color: litColor });
    }

    [['0.5', -135], ['1', -45], ['2', 45], ['4', 135]].forEach(function(t) {
      var isOne = t[0] === '1';
      var l = polar(TRACK + 9, t[1]);
      svg.append('text').attr('x', l[0]).attr('y', l[1] + 3).attr('text-anchor', t[1] < 0 ? 'end' : 'start')
        .attr('font-size', 8.5).attr('font-weight', isOne ? 700 : 500).attr('font-family', MONO)
        .attr('fill', isOne ? '#dfe5f0' : '#858e9f').text(t[0] + '\u00d7');
    });

    svg.append('circle').attr('cx', CX).attr('cy', KY).attr('r', KR + 2.4)
      .attr('fill', '#0f1218').attr('stroke', '#4b5366').attr('stroke-width', 0.8);

    var knob = svg.append('g').attr('class', 'rpm-knob').attr('role', 'slider').attr('tabindex', 0)
      .attr('aria-label', 'Leverage').attr('aria-valuemin', MIN_L).attr('aria-valuemax', MAX_L);
    knob.append('circle').attr('cx', CX).attr('cy', KY).attr('r', TRACK + 9).attr('fill', 'transparent');
    knob.append('circle').attr('class', 'rpm-focus').attr('cx', CX).attr('cy', KY).attr('r', KR + 3.5)
      .attr('fill', 'none').attr('stroke', '#24e562').attr('stroke-width', 1).attr('stroke-dasharray', '2 3');

    knob.append('circle').attr('cx', CX).attr('cy', KY).attr('r', KR)
      .attr('fill', 'url(#rpm-rim-grad)').attr('stroke', '#11141a').attr('stroke-width', 1)
      .attr('filter', 'url(#rpm-lift)');

    var pointer = knob.append('g');
    for (var ki = 0; ki < 24; ki++) {
      var ka = ki * 15;
      var kp1 = polar(KR - 2.5, ka), kp2 = polar(KR - 0.8, ka);
      pointer.append('line').attr('x1', kp1[0]).attr('y1', kp1[1]).attr('x2', kp2[0]).attr('y2', kp2[1])
        .attr('stroke', '#14181f').attr('stroke-width', 0.9).attr('opacity', 0.55);
    }
    pointer.append('circle').attr('cx', CX).attr('cy', KY).attr('r', KR - 3.5)
      .attr('fill', 'url(#rpm-cap-grad)').attr('stroke', '#222731').attr('stroke-width', 0.8);
    pointer.append('line')
      .attr('x1', CX).attr('y1', KY - 7)
      .attr('x2', CX).attr('y2', KY - KR + 5)
      .attr('stroke', '#24e562').attr('stroke-width', 2.5).attr('stroke-linecap', 'round')
      .attr('filter', 'url(#rpm-led-glow)');

    // ---- Bottom Deck: LEVERAGE label, Recessed VFD Counter & Retro Deck Grooves ----
    svg.append('text').attr('x', CX).attr('y', 196).attr('text-anchor', 'middle')
      .attr('font-size', 8.5).attr('font-weight', 700).attr('letter-spacing', '0.14em')
      .attr('font-family', MONO).attr('fill', '#98a2b4').text('LEVERAGE');

    var lcdW = 68, lcdH = 23, lcdX = CX - lcdW / 2, lcdY = 204;
    svg.append('rect').attr('x', lcdX).attr('y', lcdY).attr('width', lcdW).attr('height', lcdH).attr('rx', 3)
      .attr('fill', '#08120d').attr('stroke', '#0e1117').attr('stroke-width', 1.2);
    svg.append('line').attr('x1', lcdX + 2).attr('x2', lcdX + lcdW - 2).attr('y1', lcdY + lcdH + 0.6).attr('y2', lcdY + lcdH + 0.6)
      .attr('stroke', '#ffffff').attr('stroke-opacity', 0.14).attr('stroke-width', 0.8);

    [[DX + 10, lcdX - 8], [lcdX + lcdW + 8, DX + DW - 10]].forEach(function(seg) {
      [208, 213, 218, 223].forEach(function(vy) {
        svg.append('line').attr('x1', seg[0]).attr('x2', seg[1]).attr('y1', vy).attr('y2', vy)
          .attr('stroke', '#0f1218').attr('stroke-width', 1.8).attr('stroke-linecap', 'round');
        svg.append('line').attr('x1', seg[0]).attr('x2', seg[1]).attr('y1', vy + 1.2).attr('y2', vy + 1.2)
          .attr('stroke', '#ffffff').attr('stroke-opacity', 0.08).attr('stroke-width', 0.7);
      });
    });

    var readout = svg.append('text').attr('x', CX).attr('y', lcdY + 16).attr('text-anchor', 'middle')
      .attr('font-size', 13).attr('font-weight', 700).attr('font-family', MONO)
      .attr('fill', '#2ef06d').style('font-variant-numeric', 'tabular-nums');

    var curL = 1, head = 200;
    var IN_SPAN = (IN_W - 4) / STEP_PX;
    function outHead() { return head - IN_SPAN - KNOB_DELAY; }
    function setLev(L) {
      curL = Math.max(MIN_L, Math.min(MAX_L, L));
      var a = levToAngle(curL);
      pointer.attr('transform', 'rotate(' + a + ' ' + CX + ' ' + KY + ')');
      for (var i = 0; i < leds.length; i++) {
        var on = leds[i].deg <= a + 2;
        leds[i].el
          .attr('fill', on ? leds[i].color : '#14181e')
          .attr('filter', on ? 'url(#rpm-led-glow)' : null);
      }
      knob.attr('aria-valuenow', curL.toFixed(2)).attr('aria-valuetext', fmtLev(curL) + ' leverage');
      drawOut(curL, outHead(), waveColor(curL));
      readout.text(fmtLev(curL));
    }

    var auto = !reduced, dragging = false, idle = 0, back = null;
    function touched() { auto = false; back = null; idle = 0; }
    function fromPointer(e) {
      var p = d3.pointer(e, svg.node());
      var deg = Math.atan2(p[0] - CX, KY - p[1]) * 180 / Math.PI;
      setLev(angleToLev(Math.max(-135, Math.min(135, deg))));
    }
    knob.on('pointerdown', function(e) {
      dragging = true; touched();
      knob.classed('on', true);
      try { this.setPointerCapture(e.pointerId); } catch (err) {}
      fromPointer(e);
      e.preventDefault();
    }).on('pointermove', function(e) {
      if (dragging) { fromPointer(e); idle = 0; }
    }).on('pointerup pointercancel', function() {
      dragging = false; idle = 0; knob.classed('on', false);
    }).on('keydown', function(e) {
      var step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!step) return;
      touched();
      setLev(angleToLev(levToAngle(curL) + step * 270 / 32));
      e.preventDefault();
    });

    var STOPS = [[1, 1.0, 0], [MIN_L, 1.0, 1.9], [MAX_L, 2.8, 3.2], [1, 0, 1.9]];
    var TOTAL = STOPS.reduce(function(a, s) { return a + s[1] + s[2]; }, 0);
    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function autoLev(t) {
      t = t % TOTAL;
      var prev = STOPS[STOPS.length - 1][0];
      for (var i = 0; i < STOPS.length; i++) {
        var s = STOPS[i];
        if (t < s[2]) return prev * Math.pow(s[0] / prev, ease(t / s[2]));
        t -= s[2];
        if (t < s[1]) return s[0];
        t -= s[1]; prev = s[0];
      }
      return 1;
    }

    var clock = 0, last = null;
    function tick(ts) {
      if (root.__rpModRun !== run || !document.body.contains(root)) return;
      if (last == null) last = ts;
      var dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (auto) {
        clock += dt; setLev(autoLev(clock));
      } else if (back) {
        back.t += dt / RETURN;
        setLev(back.from * Math.pow(1 / back.from, ease(Math.min(1, back.t))));
        if (back.t >= 1) { back = null; auto = true; clock = 0; }
      } else if (!dragging && (idle += dt) >= IDLE) {
        back = { from: curL, t: 0 };
      }
      head += dt * SCROLL_SPEED;
      drawIn(1, head, '#2ef06d');
      drawOut(curL, outHead(), waveColor(curL));
      window.requestAnimationFrame(tick);
    }

    drawIn(1, head, '#2ef06d');
    setLev(reduced ? MAX_L : 1);
    if (!reduced) window.requestAnimationFrame(tick);
  });
})();
