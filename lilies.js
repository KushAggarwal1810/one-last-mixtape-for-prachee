(() => {
  const ending = document.getElementById('lilyEnding');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ending || !('IntersectionObserver' in window) || reducedMotion.matches) return;

  function shower() {
    const veil = document.createElement('div');
    veil.className = 'lily-shower';
    veil.setAttribute('aria-hidden', 'true');
    for (const side of ['left', 'right']) {
      const rail = document.createElement('div');
      rail.className = 'lily-rail ' + side;
      const offset = side === 'right' ? 1 : 0;
      for (let i = 0; i < 9; i++) {
        const floret = document.createElement('i');
        const n = i + offset;
        floret.className = n % 3 === 0 ? 'falling-bloom' : 'falling-petal';
        floret.style.setProperty('--lane', (8 + (n * 29) % 80) + '%');
        floret.style.setProperty('--size', (.72 + (n % 4) * .12).toFixed(2));
        floret.style.setProperty('--angle', (n * 47) + 'deg');
        floret.style.setProperty('--delay', ((i * 3 % 9) * .15 + offset * .14) + 's');
        floret.style.setProperty('--fall', (3.15 + (n % 3) * .32) + 's');
        rail.append(floret);
      }
      veil.append(rail);
    }
    document.body.append(veil);
    window.setTimeout(() => veil.remove(), 5100);
  }

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.intersectionRatio >= .5)) return;
    ending.classList.replace('awaiting-bloom', 'in-bloom');
    observer.disconnect();
    if (!reducedMotion.matches) shower();
  }, { threshold: .5 });

  ending.classList.add('awaiting-bloom');
  observer.observe(ending.querySelector('.signature'));
})();
