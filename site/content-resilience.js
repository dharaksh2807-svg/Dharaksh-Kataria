/* A failed cinematic initializer must leave a readable static document. */
(() => {
  window.addEventListener('load', () => {
    if (!window.__riftDirector || !window.__portfolioOpening || !document.documentElement.classList.contains('content-enhanced')) {
      document.documentElement.classList.add('content-fallback');
      document.documentElement.classList.remove('name-hero-pending', 'name-intro-active');
      const work = document.querySelector('#work');
      work?.removeAttribute('inert');
      work?.style.removeProperty('pointer-events');
    }
  }, { once: true });
})();
