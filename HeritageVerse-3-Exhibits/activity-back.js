(() => {
  const inMuseum = window.parent !== window && new URLSearchParams(location.search).has('embedded');
  if (inMuseum) return;

  const back = document.createElement('button');
  back.type = 'button';
  const style = document.createElement('style');
  style.textContent = '.heritageverse-activity-back{position:fixed;z-index:10000;top:max(14px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));padding:8px 14px;min-height:42px;color:#fff1d7;background:#19241f;border:1px solid #a48460;border-radius:5px;font:600 14px system-ui,sans-serif;cursor:pointer}.heritageverse-activity-back:hover{background:#3b3226}.heritageverse-activity-back:focus-visible{outline:2px solid #ffd192;outline-offset:3px}';
  document.head.append(style);
  back.className = 'heritageverse-activity-back';

  function updateLabel() {
    const language = document.documentElement.lang.split('-')[0];
    back.textContent = { en: 'Back', ms: 'Kembali', zh: '返回' }[language] ?? 'Back';
  }
  updateLabel();
  new MutationObserver(updateLabel).observe(document.documentElement, { attributeFilter: ['lang'] });

  back.addEventListener('click', () => {
    const from = document.referrer && new URL(document.referrer);
    if (from && from.origin === location.origin && history.length > 1) history.back();
    else location.assign(new URL('../', location.href));
  });
  document.body.append(back);
})();
