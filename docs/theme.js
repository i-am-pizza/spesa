// Light/dark theme: "auto" follows the phone, or the user picks one.
// Loaded in <head> before the page draws, so there is no flash.
(function () {
  const KEY = 'spesa.theme';
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const get = () => { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } };
  function apply() {
    const choice = get();
    const dark = choice === 'dark' || (choice === 'auto' && media.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = dark ? '#11140E' : '#F8FAF0';
  }
  function set(choice) {
    try { localStorage.setItem(KEY, choice); } catch (e) { /* ignore */ }
    apply();
  }
  media.addEventListener('change', apply);
  apply();
  window.SpesaTheme = { get, set };
})();
