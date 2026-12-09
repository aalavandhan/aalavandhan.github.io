// Shared helpers for the risk-parity draft post charts.
// Matches the blog's light/dark theme tokens from _sass/_variables.scss.
window.RP = (function() {
  var FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

  var css = [
    // One colour per thing across the post:
    //   --rp-spy stocks / S&P 500 · --rp-frontier bonds · --rp-gold gold (the asset) · --rp-accent real estate
    //   --rp-drop the drawdown stretch of the 60/40 line 
    //   --rp-other cash · --rp-mix 60/40 · --rp-basket simple basket · --rp-parity parity basket
    ':root{--rp-mix:#0f8f9c;--rp-drop:#bf3f2a;--rp-basket:#8a5a44;--rp-parity:#c2408c;--rp-frontier:#14946a;--rp-spy:#2a78d6;--rp-accent:#d4581f;--rp-gold:#c48b1a;--rp-purple:#7c5cbf;--rp-other:#8a8a8a;--rp-bad:#c93b3b;',
    '--rp-grid:#eeede7;--rp-axis:#dddddd;}',
    ':root[data-theme=dark]{--rp-mix:#3cc4cf;--rp-drop:#ef6a4f;--rp-basket:#c49a84;--rp-parity:#e56bb0;--rp-frontier:#22c58b;--rp-spy:#4c97f0;--rp-accent:#e6743c;--rp-gold:#eab338;--rp-purple:#a488e8;--rp-other:#9a9a9a;--rp-bad:#e55a5a;',
    '--rp-grid:#26272b;--rp-axis:#3a3b40;}',
    '.rp-viz{position:relative;width:100%;margin:28px 0 36px;font-family:' + FONT + ';color:var(--page-text);}',
    ':root[data-theme=dark] .post-content > div.rp-viz[id]:has(svg){background:transparent;}',
    '.rp-viz svg{display:block;overflow:visible;}',
    '.rp-viz text{font-family:' + FONT + ';}',
    '.rp-controls{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;margin:0 0 12px;font-size:13px;color:var(--page-muted);}',
    '.rp-controls label{display:inline-flex;align-items:center;gap:8px;}',
    '.rp-controls input[type=range]{accent-color:var(--rp-frontier);cursor:pointer;}',
    '.rp-seg{display:inline-flex;border:1px solid var(--ui-border);border-radius:6px;overflow:hidden;}',
    '.rp-seg button{font:inherit;font-size:12px;padding:4px 10px;border:0;background:var(--ui-surface);color:var(--page-muted);cursor:pointer;}',
    '.rp-seg button+button{border-left:1px solid var(--ui-border);}',
    '.rp-seg button.on{background:var(--ui-surface-active);color:var(--page-text);font-weight:500;}',
    '.rp-legend{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:14.5px;color:var(--page-muted);margin:10px 0 0;}',
    '.rp-legend span{display:inline-flex;align-items:center;gap:6px;}',
    '.rp-legend i{display:inline-block;width:14px;height:3px;border-radius:2px;}',
    '.rp-readout{display:flex;flex-wrap:wrap;gap:8px 20px;margin:8px 0 0;padding:8px 12px;border:1px solid var(--ui-border);border-radius:6px;background:var(--ui-surface);font-size:12px;color:var(--page-muted);}',
    '.rp-readout strong{color:var(--page-text);font-weight:600;}',
    '#rp-tip{position:fixed;pointer-events:none;z-index:1000;opacity:0;background:var(--page-bg);',
    'border:1px solid var(--ui-border);border-radius:4px;padding:8px 12px;font-size:12px;line-height:1.5;',
    'font-family:' + FONT + ';color:var(--page-text);max-width:290px;box-shadow:0 2px 8px rgba(0,0,0,.12);',
    'transition:opacity .15s ease;}',
    '#rp-tip .k{color:var(--page-muted);}',
    '#rp-tip .row{display:flex;justify-content:space-between;gap:16px;}',
    'dialog.modal.rp-fullscreen{width:min(1340px,94vw);max-width:94vw;max-height:92dvh;padding:0;overflow:hidden;}',
    'dialog.modal.rp-fullscreen .modal-close{position:absolute;top:10px;right:14px;z-index:10;}',
    'dialog.modal.rp-fullscreen .rp-modal-scroll{width:100%;max-height:92dvh;overflow-y:auto;padding:28px clamp(22px,3vw,40px) 28px;box-sizing:border-box;}',
    'dialog.modal.rp-fullscreen .rp-modal-inner{max-width:1260px;margin:0 auto;}',
    'dialog.modal.rp-fullscreen .rp-modal-inner h3{margin:0 0 18px;font-size:26px;}',
    'dialog.modal.rp-fullscreen .rp-modal-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1.12fr);gap:26px 34px;align-items:start;}',
    'dialog.modal.rp-fullscreen .rp-modal-copy,dialog.modal.rp-fullscreen .rp-modal-left p{font-size:18.5px;line-height:1.6;margin:0 0 20px;color:var(--page-text);}',
    'dialog.modal.rp-fullscreen .rp-modal-left table + p{margin:20px 0 0;}',
    'dialog.modal.rp-fullscreen .rp-modal-copy code,dialog.modal.rp-fullscreen .rp-modal-left p code{font-size:16px;}',
    'dialog.modal.rp-fullscreen .rp-modal-inner .rp-viz{margin:0 0 8px !important;}',
    'dialog.modal.rp-fullscreen .rp-modal-caption,dialog.modal.rp-fullscreen .rp-modal-right > p{font-size:15px;line-height:1.45;color:var(--page-muted);margin:0;font-style:italic;}',
    'dialog.modal.rp-fullscreen table{width:100%;margin:0;font-size:16px;border-collapse:collapse;}',
    'dialog.modal.rp-fullscreen table th,dialog.modal.rp-fullscreen table td{padding:9px 7px;line-height:1.4;}',
    'dialog.modal.rp-fullscreen table code{font-size:14px;}',
    'dialog.modal.rp-fullscreen th.num,dialog.modal.rp-fullscreen td.num{text-align:right;}',
    'dialog.modal.rp-fullscreen th:not(:first-child),dialog.modal.rp-fullscreen td:not(:first-child){font-variant-numeric:tabular-nums;white-space:nowrap;}',
    '@media(max-width:900px){dialog.modal.rp-fullscreen .rp-modal-grid{grid-template-columns:1fr;}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var C = {
    frontier: 'var(--rp-frontier)',
    spy: 'var(--rp-spy)',
    accent: 'var(--rp-accent)',
    gold: 'var(--rp-gold)',
    purple: 'var(--rp-purple)',
    mix: 'var(--rp-mix)',
    basket: 'var(--rp-basket)',
    parity: 'var(--rp-parity)',
    other: 'var(--rp-other)',
    bad: 'var(--rp-bad)',
    text: 'var(--page-text)',
    muted: 'var(--page-muted)',
    grid: 'var(--rp-grid)',
    axis: 'var(--rp-axis)',
    surface: 'var(--page-bg)'
  };

  function pct(v, d) { return v == null || isNaN(v) ? '—' : v.toFixed(d == null ? 1 : d) + '%'; }

  var tip;
  function showTip(e, title, rows) {
    if (!tip) { tip = document.createElement('div'); tip.id = 'rp-tip'; }
    var host = (e.target && e.target.closest && e.target.closest('dialog[open]')) || document.body;
    if (tip.parentNode !== host) host.appendChild(tip);
    tip.innerHTML = (title ? '<div style="font-weight:600;margin-bottom:3px">' + title + '</div>' : '') +
      (rows || []).map(function(r) {
        return '<div class="row"><span class="k">' + r[0] + '</span><span>' + r[1] + '</span></div>';
      }).join('');
    tip.style.opacity = '1';
    var b = tip.getBoundingClientRect();
    var x = e.clientX + 14, y = e.clientY + 14;
    if (x + b.width > window.innerWidth - 8) x = e.clientX - b.width - 14;
    if (y + b.height > window.innerHeight - 8) y = e.clientY - b.height - 14;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  function hideTip() { if (tip) tip.style.opacity = '0'; }

  function frame(root, height, m) {
    m = m || { top: 20, right: 24, bottom: 42, left: 52 };
    var w = Math.max(300, root.clientWidth);
    var svg = d3.select(root).append('svg').attr('width', w).attr('height', height)
      .attr('viewBox', '0 0 ' + w + ' ' + height);
    var g = svg.append('g').attr('transform', 'translate(' + m.left + ',' + m.top + ')');
    return { root: root, svg: svg, g: g, w: w, h: height, m: m, iw: w - m.left - m.right, ih: height - m.top - m.bottom };
  }

  function styleAxis(sel) {
    sel.select('.domain').style('stroke', C.axis);
    sel.selectAll('.tick line').style('stroke', C.axis);
    sel.selectAll('.tick text').style('fill', C.muted).attr('font-size', 12.5);
  }
  function xAxis(f, scale, ticks, fmt) {
    var a = f.g.append('g').attr('transform', 'translate(0,' + f.ih + ')')
      .call(d3.axisBottom(scale).ticks(ticks).tickFormat(fmt).tickSizeOuter(0));
    styleAxis(a);
    return a;
  }
  function yAxis(f, scale, ticks, fmt) {
    var a = f.g.append('g').call(d3.axisLeft(scale).ticks(ticks).tickFormat(fmt).tickSizeOuter(0));
    styleAxis(a);
    a.select('.domain').remove();
    return a;
  }
  function gridY(f, scale, ticks) {
    f.g.insert('g', ':first-child').selectAll('line').data(scale.ticks(ticks)).join('line')
      .attr('x1', 0).attr('x2', f.iw).attr('y1', scale).attr('y2', scale)
      .style('stroke', C.grid).attr('stroke-width', 0.8);
  }
  function gridX(f, scale, ticks) {
    f.g.insert('g', ':first-child').selectAll('line').data(scale.ticks(ticks)).join('line')
      .attr('x1', scale).attr('x2', scale).attr('y1', 0).attr('y2', f.ih)
      .style('stroke', C.grid).attr('stroke-width', 0.8);
  }
  function controls(root) {
    var row = document.createElement('div');
    row.className = 'rp-controls';
    root.appendChild(row);
    return row;
  }
  function segmented(row, options, value, onChange) {
    var seg = document.createElement('div');
    seg.className = 'rp-seg';
    options.forEach(function(opt) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = opt[1];
      if (opt[0] === value) b.className = 'on';
      b.addEventListener('click', function() {
        seg.querySelectorAll('button').forEach(function(x) { x.className = ''; });
        b.className = 'on';
        onChange(opt[0]);
      });
      seg.appendChild(b);
    });
    row.appendChild(seg);
    return seg;
  }
  function legend(root, items) {
    var el = document.createElement('div');
    el.className = 'rp-legend';
    el.innerHTML = items.map(function(it) {
      var mark = it.dash
        ? '<i style="background:repeating-linear-gradient(90deg,' + it.color + ' 0 5px,transparent 5px 8px)"></i>'
        : '<i style="background:' + it.color + (it.dot ? ';height:9px;width:9px;border-radius:50%' : '') + '"></i>';
      return '<span>' + mark + it.label + '</span>';
    }).join('');
    root.appendChild(el);
    return el;
  }
  function mount(id, draw) {
    function go() {
      var root = document.getElementById(id);
      if (!root || !window.d3 || !window.RP_DATA) return;
      var last = 0, timer;
      function render() {
        var w = root.clientWidth;
        if (!w || w === last) return;
        last = w;
        root.innerHTML = '';
        draw(root);
      }
      render();
      var dlg = root.closest && root.closest('dialog');
      if (dlg) dlg.addEventListener('modal:open', render);
      window.addEventListener('resize', function() { clearTimeout(timer); timer = setTimeout(render, 150); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }

  return {
    C: C, pct: pct, showTip: showTip, hideTip: hideTip,
    frame: frame, xAxis: xAxis, yAxis: yAxis, gridX: gridX, gridY: gridY,
    controls: controls, segmented: segmented, legend: legend, mount: mount,
    data: window.RP_DATA
  };
})();
