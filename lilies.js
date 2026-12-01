(() => {
  const ending = document.getElementById('lilyEnding');
  if (!ending || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    ending.classList.replace('awaiting-bloom', 'in-bloom');
    observer.disconnect();
  }, { threshold: .22 });

  ending.classList.add('awaiting-bloom');
  observer.observe(ending);
})();
