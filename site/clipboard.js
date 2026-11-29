/* Shared clipboard path: async API, native copy fallback, then caller feedback. */
(() => {
  'use strict';
  async function copy(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    const focused = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;left:-10000px;top:0';
    document.body.append(field);
    field.focus({ preventScroll: true });
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    field.remove();
    focused?.focus({ preventScroll: true });
    return copied;
  }
  window.portfolioClipboard = { copy };
})();
