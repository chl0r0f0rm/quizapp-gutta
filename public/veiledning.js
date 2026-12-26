// Veiledningen har samme tema som siden den ble åpnet fra.
import { holdPlass } from '/tema.js';
import { valgtTema } from '/valgttema.js';

document.documentElement.dataset.tema = valgtTema;
const hold = () => holdPlass('nav a, .tilbake a', 'main :is(h1, h2, h3, p, li, td, .skjerm *)');
hold();
addEventListener('resize', hold);
