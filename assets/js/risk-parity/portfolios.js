// Two-panel Portfolio Comparison (#rp-portfolios)
// Compares two pairs: 60/40 vs Parity (1.5x) and S&P 500 vs Parity (2.0x)
// Top: Growth of $1 (linear scale, T-bill financing)
// Bottom: Synchronized Drawdown (0% to -60%)
(function() {
  var RP = window.RP;
  if (!RP) return;
  var D = RP.data;
  var C = RP.C;

  function calcDD(curve) {
    var pk = curve[0], out = [], minVal = 0, minIdx = 0;
    for (var i = 0; i < curve.length; i++) {
      if (curve[i] > pk) pk = curve[i];
      var dd = (curve[i] / pk - 1) * 100;
      out.push(dd);
      if (dd < minVal) { minVal = dd; minIdx = i; }
    }
    return { arr: out, min: minVal, minIdx: minIdx };
  }

  function separateLabels(items, minGap) {
    items.sort(function(a, b) { return a.y - b.y; });
    for (var pass = 0; pass < 4; pass++) {
      for (var i = 1; i < items.length; i++) {
        var diff = items[i].y - items[i - 1].y;
        if (diff < minGap) {
          var shift = (minGap - diff) / 2;
          items[i - 1].y -= shift;
          items[i].y += shift;
        }
      }
    }
  }

  RP.mount('rp-portfolios', function(root) {
    var dates = D.months.map(function(ym) {
      var parts = ym.split('-');
      return new Date(+parts[0], +parts[1] - 1, 1);
    });

    var chartWrap = document.createElement('div');
    root.appendChild(chartWrap);
    var legWrap = document.createElement('div');
    root.appendChild(legWrap);

    var series = [
      { key: 'quad_2x',  color: C.parity,   label: 'Parity (high return)' },
      { key: 'spy',      color: C.spy,      label: 'S&P 500',              dash: true },
      { key: 'quad_15x', color: C.frontier, label: 'Parity (low vol)' },
      { key: 'p6040',    color: C.mix,      label: '60/40',                dash: true }
    ];

    series.forEach(function(s) {
      s.curve = D.portfolios[s.key].curve;
      s.dd = calcDD(s.curve);
    });

    var topH = 212;
    var gapH = 34;
    var ddH = 104;
    var totalH = topH + gapH + ddH;
    var f = RP.frame(chartWrap, totalH + 46, { top: 14, right: 76, bottom: 32, left: 54 });

    var maxVal = d3.max(series, function(s) { return d3.max(s.curve); });
    var x = d3.scaleTime().domain([dates[0], dates[dates.length - 1]]).range([0, f.iw]);
    var yTop = d3.scaleLinear().domain([0, maxVal * 1.08]).range([topH, 0]);
    var yDD = d3.scaleLinear().domain([-60, 0]).range([topH + gapH + ddH, topH + gapH]);

    // --- Top panel grid & Y-axis ---
    var topTicks = yTop.ticks(5);
    f.g.append('g').selectAll('line').data(topTicks).join('line')
      .attr('x1', 0).attr('x2', f.iw)
      .attr('y1', function(d) { return yTop(d); }).attr('y2', function(d) { return yTop(d); })
      .style('stroke', C.grid).attr('stroke-width', 0.9);

    var yaTop = f.g.append('g').call(
      d3.axisLeft(yTop).ticks(5).tickFormat(function(d) { return '$' + d.toFixed(0); }).tickSizeOuter(0)
    );
    yaTop.select('.domain').remove();
    yaTop.selectAll('.tick line').style('stroke', C.axis);
    yaTop.selectAll('.tick text').style('fill', C.muted).attr('font-size', 12.5);

    var lineTop = d3.line()
      .x(function(d, i) { return x(dates[i]); })
      .y(function(d) { return yTop(d); });

    var endLabels = [];
    series.forEach(function(s) {
      f.g.append('path').datum(s.curve)
        .attr('fill', 'none')
        .style('stroke', s.color)
        .attr('stroke-width', s.dash ? 1.9 : 2.4)
        .attr('stroke-dasharray', s.dash ? '4,3' : null)
        .style('opacity', s.dash ? 0.85 : 1)
        .attr('d', lineTop);

      var last = s.curve[s.curve.length - 1];
      var ly = yTop(last);
      f.g.append('circle')
        .attr('cx', f.iw).attr('cy', ly).attr('r', 3)
        .style('fill', s.color);
      endLabels.push({ s: s, text: '$' + last.toFixed(2), y: ly });
    });

    separateLabels(endLabels, 15);
    endLabels.forEach(function(item) {
      f.g.append('text')
        .attr('x', f.iw + 8).attr('y', item.y + 4)
        .attr('font-size', 12.5).attr('font-weight', 600)
        .style('fill', item.s.color)
        .text(item.text);
    });

    // --- Bottom panel: Drawdown ---
    f.g.append('text')
      .attr('x', 0).attr('y', topH + gapH - 10)
      .attr('font-size', 10.5).attr('font-weight', 600)
      .attr('letter-spacing', '0.04em')
      .style('fill', C.muted)
      .text('DRAWDOWN');

    [0, -30, -60].forEach(function(pct) {
      var yy = yDD(pct);
      f.g.append('line')
        .attr('x1', 0).attr('x2', f.iw).attr('y1', yy).attr('y2', yy)
        .style('stroke', pct === 0 ? C.muted : C.grid)
        .attr('stroke-width', pct === 0 ? 1.0 : 0.9)
        .style('opacity', pct === 0 ? 0.55 : 1);
      f.g.append('text')
        .attr('x', -9).attr('y', yy + 4)
        .attr('text-anchor', 'end').attr('font-size', 12)
        .style('fill', C.muted)
        .text(pct === 0 ? '0%' : pct + '%');
    });

    var areaDD = d3.area()
      .x(function(d, i) { return x(dates[i]); })
      .y0(yDD(0))
      .y1(function(d) { return yDD(d); });

    var lineDD = d3.line()
      .x(function(d, i) { return x(dates[i]); })
      .y(function(d) { return yDD(d); });

    // Subtle fill under Parity (high return) and S&P 500
    [series[0], series[1]].forEach(function(s) {
      f.g.append('path').datum(s.dd.arr)
        .style('fill', s.color).style('opacity', 0.07)
        .attr('d', areaDD);
    });

    series.forEach(function(s) {
      f.g.append('path').datum(s.dd.arr)
        .attr('fill', 'none')
        .style('stroke', s.color)
        .attr('stroke-width', s.dash ? 1.5 : 1.9)
        .attr('stroke-dasharray', s.dash ? '4,3' : null)
        .style('opacity', s.dash ? 0.82 : 0.96)
        .attr('d', lineDD);
    });

    var ddLabels = [];
    series.forEach(function(s) {
      var tx = x(dates[s.dd.minIdx]);
      var ty = yDD(s.dd.min);
      f.g.append('line')
        .attr('x1', tx).attr('x2', f.iw + 4).attr('y1', ty).attr('y2', ty)
        .style('stroke', s.color).attr('stroke-width', 0.9)
        .attr('stroke-dasharray', '2,3').style('opacity', 0.55);
      f.g.append('circle')
        .attr('cx', tx).attr('cy', ty).attr('r', 3.2)
        .style('fill', s.color).style('stroke', C.surface).attr('stroke-width', 1.1);
      ddLabels.push({ s: s, text: '−' + Math.abs(s.dd.min).toFixed(1) + '%', y: ty });
    });

    separateLabels(ddLabels, 14);
    ddLabels.forEach(function(item) {
      f.g.append('text')
        .attr('x', f.iw + 8).attr('y', item.y + 4)
        .attr('font-size', 12).attr('font-weight', 600)
        .style('fill', item.s.color)
        .text(item.text);
    });

    // Shared X-axis
    var xa = f.g.append('g').attr('transform', 'translate(0,' + totalH + ')')
      .call(d3.axisBottom(x).ticks(6).tickFormat(d3.timeFormat('%Y')).tickSizeOuter(0));
    xa.select('.domain').style('stroke', C.axis);
    xa.selectAll('.tick line').style('stroke', C.axis);
    xa.selectAll('.tick text').style('fill', C.muted).attr('font-size', 12.5);

    // Crosshair spanning both panels
    var vline = f.g.append('line').attr('y1', 0).attr('y2', totalH)
      .style('stroke', C.muted).attr('stroke-dasharray', '3,3').style('opacity', 0);

    f.g.append('rect').attr('width', f.iw).attr('height', totalH)
      .attr('fill', 'transparent')
      .on('mousemove', function(e) {
        var mx = d3.pointer(e)[0];
        var dt = x.invert(mx);
        var idx = Math.max(0, Math.min(dates.length - 1, d3.bisector(function(d) { return d; }).left(dates, dt)));
        vline.attr('x1', x(dates[idx])).attr('x2', x(dates[idx])).style('opacity', 0.6);
        var rows = series.map(function(s) {
          var val = '$' + s.curve[idx].toFixed(2);
          var dd = s.dd.arr[idx];
          var ddStr = dd < -0.05 ? ' (' + dd.toFixed(1) + '%)' : ' (0%)';
          return [s.label, val + ddStr];
        });
        RP.showTip(e, D.months[idx], rows);
      })
      .on('mouseleave', function() {
        vline.style('opacity', 0);
        RP.hideTip();
      });

    RP.legend(legWrap, series);
  });
})();
