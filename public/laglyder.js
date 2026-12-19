// Navnene på laglydene. Rekkefølgen må stemme med LAGLYD i lyd.js.
const GRUNNLYDER = [
  'Våt promp', 'Stolt rap', 'Boing', 'Trist trombone', 'Luftsirene',
  'Gal geit', 'Sur gummiand', 'Fall fra taket', 'Full nisse', 'Laserpistol',
  'Mobil fra 2004', 'Bilalarm', 'Deppa ku', 'Panisk kubjelle', 'Dårlig vits',
];
export const LAGLYDER = [...GRUNNLYDER, ...GRUNNLYDER.map((n) => `${n} på helium`)];
