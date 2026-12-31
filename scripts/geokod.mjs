// Jednorázové dohledání souřadnic obcí (Nominatim, OpenStreetMap). Posílají se jen názvy obcí.
// Hledá se v kraji té rodové linie, kde se obec v datech vyskytuje. Hotové záznamy v mista.json se nepřepisují.
import fs from 'node:fs';
const KRAJ = { // západ, sever, východ, jih
  pribyl: '14.95,50.65,16.0,49.95', spachman: '13.2,49.85,13.95,49.4', ksir: '14.1,50.75,14.8,50.25', macela: '15.15,50.25,15.85,49.9', jinde: '12.1,51.1,18.9,48.55',
};
const OBCE = {
  pribyl: 'Chotělice,Robousy,Červeněves,Starý Bydžov,Smidary,Smidarská Lhota,Dvořiště,Dymokury,Velké Kozojedy,Janovice,Milíčeves,Chroustov,Velké Hlušice,Hlušice,Nemyčeves,Osek,Kněžice,Křičov,Malé Hlušice,Petrovice,Stříbrnice,Nevratice,Podlíží,Skřivany,Lhota Bradlecká,Smrkovice,Loučná Hora,Žeretice,Horní Hradišťko,Žlunice,Lískovice,Sloveč,Sběř,Jičín,Železnice,Vohnišťany,Chlumec nad Cidlinou,Soběraz,Vysoké Veselí,Hrobičany,Kumburk,Volanice,Kozojídky,Prasek,Chomutice,Myštěves,Probluz,Kozojedy,Žantov,Běrunice,Nouzov,Šaplava,Malé Kasalice,Králův Městec,Mnichovo Hradiště,Hradišťko',
  spachman: 'Mešno,Kakejcov,Veselá,Raková,Kornatice,Zdemyslice,Hořehledy,Vlčice,Příkosice,Losiná,Hladomříž,Blovice,Milínov,Mirošov,Rokycany,Poříčí,Štítov,Šťáhlavy,Chválenice,Žákava,Nevid,Hradiště',
  ksir: 'Želízy,Boží Voda,Ješovice,Vehlovice,Mlazice,Liběchov,Malý Hubenov,Osinalice,Stračí,Hubenov,Vliněves,Snědovice,Radouň,Medonosy,Polepy,Jestřebice,Vrbice,Strachaly,Nový Bor,Fröhlichsdorf',
  macela: 'Osičky,Bělá,Staré Ždánice,Oktaviánov,Mlékosrby,Rohoznice,Pravy,Písek',
};
const cil = 'src/data/mista.json'; const M = fs.existsSync(cil) ? JSON.parse(fs.readFileSync(cil, 'utf8')) : {};
const chybi = [];
for (const [kraj, s] of Object.entries(OBCE)) for (const obec of s.split(',')) {
  if (M[obec]) continue;
  const u = new URL('https://nominatim.openstreetmap.org/search');
  u.search = new URLSearchParams({ q: obec, format: 'jsonv2', limit: '5', viewbox: KRAJ[kraj], bounded: '1', 'accept-language': 'cs' });
  const v = await (await fetch(u, { headers: { 'User-Agent': 'genealogy-geocoder/1.0' } })).json();
  const x = v.find(r => r.category === 'place') ?? v.find(r => r.category === 'boundary');
  if (x) { M[obec] = [+(+x.lat).toFixed(4), +(+x.lon).toFixed(4)]; console.log(obec, x.type, x.display_name); } else chybi.push(obec);
  await new Promise(r => setTimeout(r, 1100));
}
fs.writeFileSync(cil, JSON.stringify(M, null, 1) + '\n');
console.log('Nenalezeno:', chybi.join(', '));
// Po prvním běhu byly ručně opraveny přímo v mista.json: Poříčí (Spálené Poříčí), Nouzov, Horní Hradišťko, Hradiště,
// obce s přívlastkem Velké/Malé, Kumburk, Králův Městec, Boží Voda, Mlazice a Nový Bor. Podlíží, Vohnišťany, Hladomříž,
// Mühlberg a Neudorf spolehlivou polohu nemají a na mapě se neukazují.
