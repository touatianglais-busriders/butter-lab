// Home screen install: one button on Android, browser-specific steps on iPhone.
let prompt = null, vu = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; vu?.(); });
const U = navigator.userAgent, ios = /iP(hone|ad|od)/.test(U) || (/Macintosh/.test(U) && navigator.maxTouchPoints > 1), android = /Android/.test(U);
export const installee = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
export const mobile = ios || android; export const pret = () => !!prompt; export const surPret = f => vu = f;
export async function lancer() { const p = prompt; if (!p) return false; prompt = null; p.prompt(); return (await p.userChoice).outcome === 'accepted'; }
export function navigateur() {
  if (android) return /FxiOS|Firefox/.test(U) ? 'firefox' : /SamsungBrowser/.test(U) ? 'samsung' : 'android';
  if (!ios) return 'ordi'; if (navigator.brave || /Brave/.test(U)) return 'autre'; if (/CriOS/.test(U)) return 'chrome'; if (/EdgiOS/.test(U)) return 'edge'; if (/FxiOS|OPiOS|OPT\/|DuckDuckGo|Ddg\/|GSA\/|FBAN|FBAV|Instagram|Line\//.test(U) || !/Safari\//.test(U)) return 'autre'; return 'safari';
}
export const garderAdresse = () => { if (ios) document.querySelector('link[rel=manifest]')?.remove(); };
export const ouvrirSafari = u => { location.href = u.replace(/^https:/, 'x-safari-https:'); };
export async function copier(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const r = document.execCommand('copy'); a.remove(); return r; } }
export const ETAPES = {
  safari: ['Tap the three dots at the bottom right, then Share. On older iPhones, tap the square with an arrow.', 'Scroll down, or tap View More, then choose Add to Home Screen.', 'Leave Open as Web App switched on if you see it, then tap Add.', 'Open Butter Lab from its new icon.'],
  chrome: ['Tap the Share button in the address bar.', 'Scroll down, choose Add to Home Screen, then Add.', 'Open Butter Lab from its new icon.'],
  android: ['Tap the three-dot menu in your browser.', 'Choose Install app or Add to Home screen.', 'Open Butter Lab from its new icon.'],
  firefox: ['Tap the three-dot menu.', 'Choose Install or Add to Home screen.', 'Open Butter Lab from its new icon.'],
  samsung: ['Tap the menu at the bottom right.', 'Choose Add page to, then Home screen.', 'Open Butter Lab from its new icon.']
}; ETAPES.edge = ETAPES.chrome;
