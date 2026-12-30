# Rodokmen

Interaktivní český rodokmen čtyř rodů sestavený z matrik. Web běží na GitHub Pages a nepotřebuje server ani databázi.

## Spuštění

```
npm install
npm run dev        # vývoj
npm run kontrola   # kontrola dat
npm run strom      # nový velký strom (SVG, PNG, PDF, WebP), vyžaduje Google Chrome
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

Žijící lidé v datech nejsou a nepatří do nich. U nejmladší zveřejněné generace jsou jen roky. `npm run kontrola` zastaví sestavení, pokud by v datech byl člověk, který může žít.
