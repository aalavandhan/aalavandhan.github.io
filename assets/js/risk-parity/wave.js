// Inputs -> output, twice (#rp-wave). Growth paths, so both return and volatility are visible.
//   Top row:    stocks + bonds as they come      -> 60/40 (finishes below stocks, still bumpy)
//   Bottom row: stocks + bonds being levered up  -> 60/40 at parity (finishes with stocks, narrower ride)
// The bottom row loops: bonds are levered from 1x to parity while the output climbs and tightens.
// Illustrative only: synthetic paths, and leverage is treated as free.
(function() {
  var RP = window.RP;
  if (!RP) return;
  var C = RP.C;

  // Shared series colours, matching the other charts in the post: stocks blue, bonds green, 60/40 teal
  var P = { stock: C.spy, bond: C.frontier, mix: C.mix, band: C.muted };

  var PARITY = 2.29;      // leverage that lifts IEF to SPY's volatility (from the post)
  var END = 100;          // where stocks finish (arbitrary units)
  var SWING = 32;         // size of stocks' wiggle around their trend (exaggerated for clarity)
  var W_STOCK = 0.6, W_BOND = 0.4;
  var N = 150;            // points per path

  // Jagged, random-walk-like wiggles (sum of sinusoids with 1/k amplitudes, seeded so it never changes).
  // Bonds are drawn as close to a mirror of stocks (exaggerated), with a little noise of their own.
  function rng(seed) {
    return function() {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function normalise(arr) { // scale so the typical peak (97th percentile) sits at 1
    var abs = arr.map(Math.abs).sort(function(p, q) { return p - q; });
    var ref = abs[Math.floor(abs.length * 0.97)] || 1;
    return arr.map(function(v) { return v / ref; });
  }
  var WIGGLE = (function() {
    var r = rng(7), K0 = 2, K = Math.floor(N / 2) - 1, k, i;
    var phS = [], phB = [];
    for (k = 0; k <= K; k++) { phS.push(r() * 2 * Math.PI); phB.push(r() * 2 * Math.PI); }
    var S = new Array(N), B = new Array(N);
    for (i = 0; i < N; i++) {
      var t = i / (N - 1), u = 2 * Math.PI * t * 0.82, s = 0, b = 0;
      for (k = K0; k <= K; k++) {
        var a = 1 / k;
        s += a * Math.sin(k * u + phS[k]);
        b += -1.0 * a * Math.sin(k * u + phS[k] + 0.05) + 0.12 * a * Math.sin(k * u + phB[k]);
      }
      var taper = Math.pow(Math.sin(Math.PI * t), 0.6); // paths start at 0 and finish on their trend
      S[i] = s * taper; B[i] = b * taper;
    }
    return { s: normalise(S), b: normalise(B) };
  })();

  // The 60/40 path at a given bond leverage (unlevered bonds have 1/2.29 of stocks' return and swing)
  function paths(lev) {
    var scale = lev / PARITY, S = new Array(N), B = new Array(N), Mx = new Array(N);
    for (var i = 0; i < N; i++) {
      var t = i / (N - 1);
      S[i] = END * t + SWING * WIGGLE.s[i];
      B[i] = (END * t + SWING * WIGGLE.b[i]) * scale;
      Mx[i] = W_STOCK * S[i] + W_BOND * B[i];
    }
    return { s: S, b: B, m: Mx, endM: W_STOCK * END + W_BOND * END * scale };
  }
  // Largest peak-to-trough drop of the unlevered 60/40; the same stretch is then measured in both rows
  var DD = (function() {
    var m = paths(1).m, peak = 0, best = { from: 0, to: 0, depth: 0 };
    for (var i = 1; i < N; i++) {
      if (m[i] > m[peak]) peak = i;
      if (m[peak] - m[i] > best.depth) best = { from: peak, to: i, depth: m[peak] - m[i] };
    }
    return best;
  })();
  var BASE_END = paths(1).endM;
  var ROWS = [
    { lev: 1, out: '60/40' },
    { lev: PARITY, out: '60/40 at parity', animate: true }
  ];

  // Bottom row's leverage loop: hold unlevered, ramp to parity, hold, ramp back
  var PHASES = [
    { dur: 1.6, from: 1, to: 1 },
    { dur: 3.0, from: 1, to: PARITY },
    { dur: 4.2, from: PARITY, to: PARITY },
    { dur: 1.2, from: PARITY, to: 1 }
  ];
  var CYCLE = PHASES.reduce(function(acc, p) { return acc + p.dur; }, 0);
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function autoLev(t) {
    t = t % CYCLE;
    for (var i = 0; i < PHASES.length; i++) {
      var p = PHASES[i];
      if (t <= p.dur) return p.from + (p.to - p.from) * ease(t / p.dur);
      t -= p.dur;
    }
    return 1;
  }
  function bondLabel(lev) { return (lev === 1 ? '' : lev.toFixed(2) + '× ') + 'Bonds'; }

  RP.mount('rp-wave', function(root) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var runId = (root.__rpWaveRun || 0) + 1;
    root.__rpWaveRun = runId; // a re-mount on resize retires the previous loop

    var TITLE = 28, PH = 148, ROWGAP = 26;
    var H = ROWS.length * (TITLE + PH) + (ROWS.length - 1) * ROWGAP + 14;
    var f = RP.frame(root, H, { top: 2, right: 2, bottom: 2, left: 2 });
    var gap = Math.max(30, Math.min(48, f.iw * 0.07));
    var pw = (f.iw - gap) / 2;
    var PADX = 16;
    var x = d3.scaleLinear().domain([0, N - 1]).range([PADX, pw - PADX]);
    var y = d3.scaleLinear().domain([-34, END + 40]).range([PH - 10, 10]);
    var defs = f.svg.append('defs');
    var clipN = 0;

    function panel(x0, y0) {
      var g = f.g.append('g').attr('transform', 'translate(' + x0 + ',' + y0 + ')');
      g.append('rect').attr('width', pw).attr('height', PH).attr('rx', 8)
        .style('fill', 'var(--ui-surface)');
      g.append('line').attr('x1', PADX).attr('x2', pw - PADX).attr('y1', y(0)).attr('y2', y(0))
        .style('stroke', C.axis).attr('stroke-width', 1);
      // where stocks finish, as a common reference in every panel
      g.append('line').attr('x1', PADX).attr('x2', pw - PADX).attr('y1', y(END)).attr('y2', y(END))
        .style('stroke', C.muted).attr('stroke-width', 1).attr('stroke-dasharray', '2,5').attr('opacity', 0.4);
      var id = 'rp-wave-clip-' + runId + '-' + (clipN++);
      defs.append('clipPath').attr('id', id).append('rect')
        .attr('x', 0).attr('y', 0).attr('width', pw).attr('height', PH).attr('rx', 8);
      return g.append('g').attr('clip-path', 'url(#' + id + ')');
    }
    function trace(g, color, width) {
      return g.append('path').attr('fill', 'none').style('stroke', color)
        .attr('stroke-width', width).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
    }
    function dot(g, color, r) {
      return g.append('circle').attr('cx', x(N - 1)).attr('r', r).style('fill', color);
    }

    var rows = ROWS.map(function(row, r) {
      var y0 = r * (TITLE + PH + ROWGAP) + TITLE;
      var xr = pw + gap;

      // titles double as the legend
      var t = f.g.append('text').attr('x', 2).attr('y', y0 - 11).attr('font-size', 12.5).attr('font-weight', 600);
      t.append('tspan').style('fill', P.stock).text('Stocks');
      t.append('tspan').style('fill', C.muted).attr('font-weight', 400).text(' + ');
      var bondT = t.append('tspan').style('fill', P.bond).text(bondLabel(row.lev));
      var outT = f.g.append('text').attr('x', xr + 2).attr('y', y0 - 11).attr('font-size', 12.5).attr('font-weight', 600)
        .style('fill', P.mix).text(row.out);

      // arrow from inputs to output
      var ay = y0 + PH / 2, ac = pw + gap / 2, ax0 = ac - 9, ax1 = ac + 9;
      f.g.append('path')
        .attr('d', 'M' + ax0 + ',' + ay + ' L' + ax1 + ',' + ay +
          ' M' + (ax1 - 5) + ',' + (ay - 4) + ' L' + ax1 + ',' + ay + ' L' + (ax1 - 5) + ',' + (ay + 4))
        .attr('fill', 'none').style('stroke', C.muted).attr('stroke-width', 1.4).attr('opacity', 0.8)
        .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');

      var gin = panel(0, y0);
      var gout = panel(xr, y0);
      // shaded channel = the output's trend, as wide as its ride; it steepens and narrows with leverage
      var band = gout.append('path').style('fill', P.band).attr('fill-opacity', 0.1);
      return {
        lev: row.animate && !reduced ? 1 : row.lev, animate: !!row.animate, bondT: bondT, outT: outT,
        pS: trace(gin, P.stock, 1.8), dS: dot(gin, P.stock, 3),
        pB: trace(gin, P.bond, 1.8), dB: dot(gin, P.bond, 3),
        band: band,
        // drawdown shading sits under the line: the area below the prior peak until the path recovers
        ddArea: gout.append('path').style('fill', C.muted).attr('fill-opacity', 0.28),
        pM: trace(gout, P.mix, 2.4), dM: dot(gout, P.mix, 3.5),
        // the peak-to-trough stretch of the line itself, redrawn in red
        ddSeg: trace(gout, 'var(--rp-drop)', 3),
        // drawdown label: its size, under the arrow
        ddT: (function() {
          var t = gout.append('text').attr('text-anchor', 'middle').attr('font-size', 12);
          return { el: t, num: t.append('tspan').attr('font-weight', 700).style('fill', C.text),
            word: t.append('tspan').attr('dx', 4).style('fill', C.muted).text('drawdown') };
        })(),
        // return lift indicator (bottom row): dashed unlevered baseline tick + green upward arrow
        retBase: row.animate
          ? gout.append('line').attr('x1', x(N - 1) - 10).attr('x2', x(N - 1) + 5)
              .attr('y1', y(BASE_END)).attr('y2', y(BASE_END))
              .style('stroke', C.muted).attr('stroke-width', 1).attr('stroke-dasharray', '2,2').attr('opacity', 0.55)
          : null,
        retArr: row.animate
          ? gout.append('path').attr('fill', 'none').style('stroke', P.bond).attr('stroke-width', 2)
              .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round')
          : null,
        // return label in top-right, mirroring drawdown's typography
        retT: (function() {
          var t = gout.append('text').attr('x', pw - PADX).attr('y', 22).attr('text-anchor', 'end').attr('font-size', 12);
          return { el: t, num: t.append('tspan').attr('font-weight', 700).style('fill', C.text),
            word: t.append('tspan').attr('dx', 4).style('fill', C.muted).text('return') };
        })()
      };
    });

    var lineGen = d3.line().x(function(_, i) { return x(i); }).y(function(d) { return y(d); });

    function draw() {
      rows.forEach(function(row) {
        if (row.animate) {
          row.bondT.text(row.lev.toFixed(2) + '× Bonds');
          // the output only earns its "at parity" name once bonds are fully levered
          row.outT.style('opacity', 0.3 + 0.7 * (row.lev - 1) / (PARITY - 1));
        }
        var pt = paths(row.lev), arrS = pt.s, arrB = pt.b, arrM = pt.m, endM = pt.endM, dev = 0;
        for (var i = 0; i < N; i++) dev = Math.max(dev, Math.abs(arrM[i] - endM * i / (N - 1)));
        row.pS.attr('d', lineGen(arrS)); row.dS.attr('cy', y(arrS[N - 1]));
        row.pB.attr('d', lineGen(arrB)); row.dB.attr('cy', y(arrB[N - 1]));
        row.pM.attr('d', lineGen(arrM)); row.dM.attr('cy', y(arrM[N - 1]));
        var h = dev + 2, xa = x(0), xb = x(N - 1), ta = 0, tb = 1; // channel spans the path, inside the card's padding
        row.band.attr('d',
          'M' + xa + ',' + y(endM * ta - h) + ' L' + xb + ',' + y(endM * tb - h) +
          ' L' + xb + ',' + y(endM * tb + h) + ' L' + xa + ',' + y(endM * ta + h) + ' Z');

        // The same stretch (peak and trough of the unlevered 60/40) is measured in both rows,
        // so the arrow and label stay put while the leverage changes.
        var peakV = arrM[DD.from], lowV = Math.min(arrM[DD.to], peakV), depth = peakV - lowV;
        var xt = x(DD.to), yTop = y(peakV), yBot = y(lowV);
        var rec = DD.to; // where the path climbs back to its prior peak
        while (rec < N - 1 && arrM[rec] < peakV) rec++;
        var area = 'M' + x(DD.from) + ',' + yTop;
        for (var j = DD.from; j <= rec; j++) area += ' L' + x(j) + ',' + y(Math.min(arrM[j], peakV));
        row.ddArea.attr('d', area + ' L' + x(rec) + ',' + yTop + ' Z');

        var seg = 'M' + x(DD.from) + ',' + y(arrM[DD.from]);
        for (var k = DD.from + 1; k <= DD.to; k++) seg += ' L' + x(k) + ',' + y(arrM[k]);
        row.ddSeg.attr('d', seg);

        // size of the drop as a percentage, reading the path as growth of 100 (so stocks finish at 200)
        var pct = depth / (100 + peakV) * 100;
        row.ddT.el.attr('x', xt).attr('y', yBot + 19);
        row.ddT.num.text('\u2212' + pct.toFixed(1) + '%');

        // ending total return (+77.5% unlevered -> +100.0% at parity) and green upward lift arrow
        row.retT.num.text('+' + endM.toFixed(1) + '%');
        if (row.animate) {
          var frac = Math.max(0, Math.min(1, (row.lev - 1) / (PARITY - 1)));
          row.retT.num.style('fill', frac > 0.15 ? P.bond : C.text);
          var y0r = y(BASE_END), y1r = y(endM) + 5;
          var lift = y0r - y1r;
          if (lift > 2) {
            var ax = x(N - 1), ah = Math.min(4, lift * 0.45);
            row.retArr
              .attr('d', 'M' + ax + ',' + y0r + ' L' + ax + ',' + y1r +
                ' M' + (ax - ah) + ',' + (y1r + ah) + ' L' + ax + ',' + y1r + ' L' + (ax + ah) + ',' + (y1r + ah))
              .attr('opacity', Math.min(1, lift / 6));
          } else {
            row.retArr.attr('d', '').attr('opacity', 0);
          }
        }
      });
    }

    var levT = 0, lastTs = null;
    function tick(ts) {
      if (root.__rpWaveRun !== runId || !document.body.contains(root)) return;
      if (lastTs == null) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      levT += dt;
      rows.forEach(function(row) { if (row.animate) row.lev = autoLev(levT); });
      draw();
      window.requestAnimationFrame(tick);
    }

    draw();
    if (!reduced) window.requestAnimationFrame(tick);
  });
})();
