(function () {
  const canvas = document.getElementById('vol-split-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 680;
  const H = 250;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function themeColors() {
    const cs = getComputedStyle(document.documentElement);
    return {
      bg: cs.getPropertyValue('--ui-surface').trim() || '#fafafa',
      nodeFill: cs.getPropertyValue('--page-bg').trim() || '#ffffff',
      ink: cs.getPropertyValue('--page-text').trim() || '#292929',
      muted: cs.getPropertyValue('--page-muted').trim() || '#757575',
      border: cs.getPropertyValue('--ui-border').trim() || '#e0e0e0',
    };
  }

  let colors = themeColors();
  const mo = new MutationObserver(() => {
    colors = themeColors();
    render(elapsed);
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  function setupDpr() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupDpr();

  // Standing wave packet matching 2factor.finance/primer explainerCanvas grammar:
  // Pinched smoothly at both ends (triangular/Hann-like envelope), breathing in sync.
  function drawWavePacket(x0, y0, width, amp, freq) {
    ctx.beginPath();
    const half = width / 2;
    for (let i = 0; i <= width; i++) {
      const env = i <= half ? i : (width - i);
      const y = y0 + Math.sin(i * freq) * env * amp;
      if (i === 0) ctx.moveTo(x0 + i, y);
      else ctx.lineTo(x0 + i, y);
    }
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function drawNode(x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = colors.nodeFill;
    ctx.fill();
    ctx.lineWidth = 1.75;
    ctx.strokeStyle = colors.ink;
    ctx.stroke();
  }

  // Geometry: clean generous proportions across 680x230
  const inX = 56;
  const waveW = 210;
  const midY = 114;
  const forkX = inX + waveW;        // 266
  const outX = 398;                 // right waves start at 398, end at 608
  const topY = 62;
  const botY = 166;

  function render(t) {
    ctx.clearRect(0, 0, W, H);

    // Phase: smooth breathing oscillation (matching primer's timeScalar = 0.001)
    const phase = reducedMotion ? 0.85 : Math.sin(t * 1.15);
    const inAmp  = phase * 0.18;
    const srAmp  = phase * 0.014;   // subtle barely-there breath on stable side
    const jrAmp  = phase * 0.38;    // magnified volatility (>2x)

    // Fork connector lines (Y-split)
    ctx.beginPath();
    ctx.moveTo(forkX, midY);
    ctx.lineTo(outX, topY);
    ctx.moveTo(forkX, midY);
    ctx.lineTo(outX, botY);
    ctx.strokeStyle = colors.muted;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Input wave (Bitcoin / Gold)
    drawWavePacket(inX, midY, waveW, inAmp, 0.24);

    // Top output wave (No volatility — subtle live shimmer)
    drawWavePacket(outX, topY, waveW, srAmp, 0.24);

    // Bottom output wave (Magnified volatility — exact in-phase lockstep)
    drawWavePacket(outX, botY, waveW, jrAmp, 0.24);

    // Three hollow junction nodes (exact primer grammar)
    drawNode(forkX, midY);
    drawNode(outX, topY);
    drawNode(outX, botY);

    // Minimalist monospace labels
    ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    ctx.fillStyle = colors.muted;
    ctx.textAlign = 'center';
    ctx.fillText('BITCOIN', inX + waveW / 2, midY + 38);
    ctx.fillText('NO VOLATILITY', outX + waveW / 2, topY - 22);
    ctx.fillText('MAGNIFIED VOLATILITY', outX + waveW / 2, botY + 58);
  }

  let visible = true;
  let elapsed = 0.8;
  let lastTs = 0;

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      lastTs = performance.now();
    },
    { threshold: 0.05 }
  );
  io.observe(canvas);

  function tick(ts) {
    requestAnimationFrame(tick);
    if (!visible) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.1);
    lastTs = ts;
    if (!reducedMotion) elapsed += dt;
    render(elapsed);
  }

  render(elapsed);
  requestAnimationFrame(tick);
})();
