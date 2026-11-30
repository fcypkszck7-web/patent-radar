/* Erzeugt data/karte.json: Punkteraster der Landflächen und Lage der Länder und Ämter
   für die Länderbögen (Welt und Europa). Läuft nur bei Bedarf, nicht bei jeder Aktualisierung.
   Aufruf in einem Ordner mit:  npm i d3-geo@3.1.1 topojson-client@3.1.0 world-atlas@2.0.2 world-countries@5.1.0
   dann:  node tools/karte.js <Ausgabedatei>
   Quellen: Natural Earth 1:110m über world-atlas (gemeinfrei), Ländermittelpunkte aus world-countries (ODbL). */
const fs = require("fs");
const geo = require("d3-geo");
const topo = require("topojson-client");
const welt = require("world-atlas/countries-110m.json");
const laender = require("world-countries");

const land = topo.feature(welt, welt.objects.countries);
land.features = land.features.filter(f => f.id !== "010");
/* Genauere Mittelpunkte für Europa und häufige Herkunftsländer; Ämter an ihrem Sitz */
const GENAU = { AL: [20, 41.1], AT: [14.5, 47.5], BE: [4.6, 50.6], BG: [25.3, 42.7], CH: [8.2, 46.8], CY: [33.2, 35], CZ: [15.4, 49.8], DE: [10.4, 51.1],
  DK: [9.5, 56], EE: [25, 58.7], ES: [-3.7, 40.3], FI: [26, 64], FR: [2.4, 46.6], GB: [-1.8, 52.8], GR: [22, 39.3], HR: [16, 45.3], HU: [19.4, 47.2],
  IE: [-8, 53.2], IS: [-18.6, 64.9], IT: [12.6, 42.8], LI: [9.55, 47.15], LT: [23.9, 55.3], LU: [6.1, 49.8], LV: [24.6, 56.9], MC: [7.42, 43.74], MT: [14.4, 35.9],
  NL: [5.3, 52.2], NO: [9, 61], PL: [19.4, 52.1], PT: [-8.2, 39.6], RO: [24.9, 45.9], RS: [20.8, 44], SE: [15.5, 62], SI: [14.9, 46.1], SK: [19.6, 48.7],
  SM: [12.45, 43.94], TR: [35, 39], US: [-98, 39.5], CA: [-100, 57], MX: [-102, 23.6], CN: [104, 35], JP: [138, 36.5], KR: [127.8, 36.3], AU: [134, -25],
  NZ: [172, -41.5], IN: [79, 22], BR: [-51.9, -10.8], HK: [114.2, 22.3], TW: [121, 23.7], SG: [103.8, 1.35], IL: [34.9, 31.4], ZA: [24.7, -29], RU: [60, 58],
  EP: [11.58, 48.14], WO: [6.14, 46.2], EA: [37.6, 55.75], AP: [31.05, -17.83], OA: [11.5, 3.87], GC: [46.7, 24.7] };
const LL = {};
laender.forEach(c => { if (c.cca2 && c.latlng && c.latlng.length === 2) LL[c.cca2] = [c.latlng[1], c.latlng[0]]; });
Object.assign(LL, GENAU);

function karte(proj, schritt, lon0, lon1, lat0, lat1, w, h) {
  const punkte = [];
  for (let lat = lat1; lat >= lat0; lat -= schritt) for (let lon = lon0; lon <= lon1; lon += schritt) {
    const p = proj([lon, lat]);
    if (p && p[0] > -10 && p[0] < w + 10 && p[1] > -10 && p[1] < h + 10 && land.features.some(f => geo.geoContains(f, [lon, lat]))) punkte.push(Math.round(p[0]), Math.round(p[1]));
  }
  const orte = {};
  Object.keys(LL).sort().forEach(c => { const p = proj(LL[c]); if (p && p[0] >= 0 && p[0] <= w && p[1] >= 0 && p[1] <= h) orte[c] = [Math.round(p[0]), Math.round(p[1])]; });
  return { w, h, punkte, orte };
}
const pw = geo.geoNaturalEarth1().fitExtent([[8, 8], [992, 492]], { type: "FeatureCollection", features: land.features });
const pe = geo.geoAzimuthalEqualArea().rotate([-11, -50]).fitExtent([[8, 8], [992, 592]], { type: "MultiPoint", coordinates: [[-11, 36], [31, 36], [-11, 61], [31, 61], [10, 63], [10, 35]] });
const aus = { quelle: "Natural Earth 1:110m (world-atlas), Ländermittelpunkte aus world-countries", welt: karte(pw, 2, -180, 180, -56, 82, 1000, 500), europa: karte(pe, 0.55, -30, 50, 30, 72, 1000, 600) };
fs.writeFileSync(process.argv[2] || "data/karte.json", JSON.stringify(aus));
console.log("Welt", aus.welt.punkte.length / 2, "Punkte,", Object.keys(aus.welt.orte).length, "Orte; Europa", aus.europa.punkte.length / 2, "Punkte,", Object.keys(aus.europa.orte).length, "Orte");
