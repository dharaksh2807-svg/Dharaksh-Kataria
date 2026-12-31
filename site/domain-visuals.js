/* Progressive inspection of documented workflows. No requests or operational writes. */
(() => {
  document.querySelectorAll('[data-domain]').forEach(visual => {
    const controls = visual.querySelector('.domain-controls');
    if (!controls) return;
    const buttons = [...controls.querySelectorAll('button')];
    const panels = [...visual.querySelectorAll('[data-domain-panel]')];
    function select(index) {
      visual.dataset.step = String(index);
      buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i === index)));
      panels.forEach((panel,i) => panel.hidden = i !== index);
    }
    buttons.forEach((button,index) => button.addEventListener('click', () => select(index)));
    select(0);
    controls.hidden = false;
  });
})();
