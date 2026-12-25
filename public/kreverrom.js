// Importeres først på sidene som ikke gir mening uten et rom. Da starter ikke resten av siden før koden er på plass.
import { rom } from '/rom.js';

if (!rom) {
  location.replace(/^\/tv/.test(location.pathname) ? '/?til=tv' : '/');
  await new Promise(() => {});
}
