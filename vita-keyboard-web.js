/* Web-only keyboard tuning. Browser owns keyboard resizing; no measured offsets. */
(() => {
  const selector = 'input[data-testid="shell-vita-input"]';
  const apply = () => {
    const input = document.querySelector(selector);
    if (input && input.getAttribute('autocomplete') !== 'off') input.setAttribute('autocomplete','off');
  };
  // React Native Web creates the input asynchronously. Observe mounting and attribute updates.
  const root = document.getElementById('root');
  if (!root) return;
  const observer = new MutationObserver(apply);
  observer.observe(root, {childList:true,subtree:true,attributes:true,attributeFilter:['autocomplete']});
  root.addEventListener('focusin',apply);
  apply();
})();
