# Rodokmen

Interaktivní český rodokmen čtyř rodů sestavený z matrik. Web běží na GitHub Pages a nepotřebuje server ani databázi.

## Spuštění

```
npm install
npm run dev        # vývoj
npm run kontrola   # kontrola dat
npm run strom      # soubory ke stažení (PDF, PNG, SVG), vyžaduje Google Chrome
npm run build      # kontrola dat, typů a sestavení do složky dist
npm run nasadit    # sestavení a nahrání do větve gh-pages
```

## Data

Data jsou ve složce `src/data`, oddělená od vzhledu.

| Soubor | Obsah |
|---|---|
| `osoby.json` | osoby: jméno, údaje o narození a úmrtí, místa, povolání, jistota, odkazy na záznamy |
| `manzelstvi.json` | rodiny: otec, matka, svatba |
| `rodic-dite.json` | které dítě patří do které rodiny |
| `zaznamy.json` | badatelské záznamy a prameny |
| `pribehy.json` | příběhy v kronice |
| `udalosti.json` | dějinné události a stěhování |
| `vetve.json` | rody, větve a jejich barvy |

Novou osobu přidáte tak, že ji zapíšete do `osoby.json`, její rodiče nebo manželství do `manzelstvi.json` a vazbu na rodiče do `rodic-dite.json`. Pak spusťte `npm run kontrola` a `npm run strom`. Interaktivní strom, generace, časová osa i vyhledávání se přepočítají samy.

## Jistota

- `dolozeno`: osobu i její vazbu na rodinu potvrzuje zápis v prameni.
- `pravdepodobne`: jméno, místo a věk souhlasí, přímý důkaz chybí.
- `hypoteza`: pravděpodobná osoba, ke které navíc vede další neověřený článek.

## Soukromí

Žijící lidé ve veřejných datech nejsou a nepatří do nich. Jsou jen v `src/data/rodina-sifra.json`, zašifrovaní heslem (PBKDF2 a AES-GCM). Soubor vytváří `scripts/zasifruj.mjs`. Po zadání hesla se rodina přidá k veřejným datům jen v paměti stránky (`odemkniRodinu` v `src/lib/data.ts`), takže je ve stromu, generacích, mezi lidmi i ve statistikách; zamčení nebo obnovení stránky ji odstraní. Zkouší to `scripts/rodina.mjs`. Heslo ani nešifrovaný zdroj do repozitáře nepatří. U nejmladší zveřejněné generace jsou jen roky. `npm run kontrola` zastaví sestavení, pokud by v datech byl člověk, který může žít.

## Statistiky

Záložka Statistiky se stahuje až při otevření. Souřadnice obcí jsou v `src/data/mista.json`; po přidání nové obce ji doplňte do `scripts/geokod.mjs`, spusťte `node scripts/geokod.mjs` a výsledek zkontrolujte.
