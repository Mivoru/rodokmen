// Zašifruje soukromou část rodokmenu. Nešifrovaný soubor a heslo do repozitáře nepatří.
// Použití: RODINA_HESLO=… node scripts/zasifruj.mjs CESTA/rodina.json
import fs from 'node:fs';
const heslo = process.env.RODINA_HESLO?.trim(), vstup = process.argv[2]; if (!heslo || !vstup) throw new Error('Chybí RODINA_HESLO nebo cesta k souboru.');
const b64 = b => Buffer.from(b).toString('base64'), iter = 4_000_000, sul = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
const text = JSON.stringify(JSON.parse(fs.readFileSync(vstup, 'utf8')));
const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(heslo), 'PBKDF2', false, ['deriveKey']);
const klic = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sul, iterations: iter }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, klic, new TextEncoder().encode(text));
fs.writeFileSync('src/data/rodina-sifra.json', JSON.stringify({ iter, sul: b64(sul), iv: b64(iv), data: b64(data) }) + '\n'); console.log('Zašifrováno.');
