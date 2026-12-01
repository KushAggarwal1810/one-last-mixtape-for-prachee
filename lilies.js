(() => {
  const ending = document.getElementById('lilyEnding');
  const button = document.getElementById('moreFlowers');
  const note = document.getElementById('flowerNote');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ending || !button || !note) return;
  const active = new Map();
  let bouquets = 0;

  function retire(veil) {
    clearTimeout(active.get(veil));
    active.delete(veil);
    veil.remove();
  }

  function shower(seed = 0) {
    if (reducedMotion.matches) return;
    if (active.size >= 2) retire(active.keys().next().value);
    const veil = document.createElement('div');
    veil.className = 'lily-shower';
    veil.setAttribute('aria-hidden', 'true');
    for (const side of ['left', 'right']) {
      const rail = document.createElement('div');
      rail.className = 'lily-rail ' + side;
      const offset = side === 'right' ? 1 : 0;
      for (let i = 0; i < 9; i++) {
        const floret = document.createElement('i');
        const n = i + offset + seed;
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
    active.set(veil, window.setTimeout(() => retire(veil), 5100));
  }

  button.addEventListener('click', () => {
    bouquets++;
    note.textContent = bouquets === 1 ? 'Ek aur bouquet, sirf tere liye.' : bouquets + ' bouquets, sab tere liye.';
    shower(bouquets);
  });
  button.hidden = false;

  if (!('IntersectionObserver' in window) || reducedMotion.matches) return;
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.intersectionRatio >= .5)) return;
    ending.classList.replace('awaiting-bloom', 'in-bloom');
    observer.disconnect();
    if (!bouquets) shower();
  }, { threshold: .5 });

  ending.classList.add('awaiting-bloom');
  observer.observe(ending.querySelector('.signature'));
})();
