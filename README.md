# F1 Hub

Jednoduchá mobilní aplikace pro fanoušky Formule 1 vytvořená v rámci předmětu AP5PM (UTB FAI). Aplikace zobrazuje aktuální informace ze sezóny F1 – kalendář závodů s odpočtem, týmové vysílačky, seznam jezdců a průběžné pořadí šampionátu.

## Funkce aplikace

Aplikace je rozdělená do čtyř hlavních záložek:

- **Calendar (Tab 1)** – přehled závodů aktuální sezóny a odpočet do nejbližšího (nebo vybraného) závodu. Obsahuje i přepínač demo data pro otestování odpočtu mimo sezónu.
- **Team Radio (Tab 2)** – výpis týmových vysílaček z poslední session s možností přehrávání audia a filtrování podle jména, kódu, čísla jezdce nebo týmu.
- **Drivers (Tab 3)** – seznam jezdců včetně vyhledávání a možnosti přidat si jezdce mezi oblíbené (ukládá se lokálně v zařízení).
- **Standings (Tab 4)** – průběžná tabulka šampionátu jezdců a konstruktérů.

## Použité technologie

- **Ionic 9** + **Angular 22** (standalone komponenty) + **TypeScript**
- **Capacitor 8**
  - `@capacitor/android` – podpora pro Android
  - `@capacitor/preferences` – ukládání oblíbených jezdců
  - `@capacitor/haptics` – haptická odezva při interakcích
- **OpenF1 API** – data o závodech, jezdcích a nahrávky team radia
- **Jolpica F1 API** – pořadí šampionátu a záložní zdroj dat (fallback), když OpenF1 omezí přístup během živé session
- **Vitest** – unit testy

## Postup sestavení a spuštění

### Požadavky
- Node.js a npm
- Android Studio (pouze pokud chcete aplikaci spustit na Androidu)

### 1. Instalace závislostí
```bash
git clone https://github.com/Vojjtososs/f1-app.git
cd f1-app
npm install
```

### 2. Spuštění v prohlížeči
```bash
npm start
```
Aplikace se spustí na `http://localhost:4200`.

### 3. Sestavení projektu
```bash
npm run build
```

### 4. Spuštění testů
```bash
npm test
```

### 5. Sestavení a spuštění pro Android
```bash
npm run build
npx cap sync android
npx cap open android
```
Poté stačí projekt v Android Studiu spustit na emulátoru nebo připojeném zařízení.

## Rozdělení práce

- **Adam Koňařík**
  - implementace záložky **Team Radio (Tab 2)** – načítání vysílaček, vyhledávání a přehrávání audia
  - psaní unit testů pro služby a jednotlivé obrazovky (`*.spec.ts`) a testování aplikace
  - tvorba README
- **Vojtěch Bobek**
  - založení projektu, základní struktura a navigace aplikace
  - implementace záložek **Calendar (Tab 1)**, **Drivers (Tab 3)** a **Standings (Tab 4)**
  - napojení na OpenF1 API a fallback na Jolpica API, ukládání oblíbených jezdců (`Preferences`), haptická odezva a nastavení Android buildu přes Capacitor

*Poznámka: Rozdělení výše je spíš orientační, většinu věcí jsme během vývoje řešili, konzultovali a ladili společně.*
