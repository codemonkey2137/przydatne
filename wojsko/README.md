# WOJSKO.CSS 2.1 / Woodland Forge XL

[Demo](https://codemonkey2137.github.io/przydatne/wojsko/demo.html) · [Dokumentacja](https://codemonkey2137.github.io/przydatne/wojsko/) · [Generator](https://codemonkey2137.github.io/przydatne/wojsko/woodland-forge-xl.html) · [Arkusz](https://codemonkey2137.github.io/przydatne/wojsko/wojsko.css)

## Instalacja (hotlink)

```html
<link rel="stylesheet" href="https://codemonkey2137.github.io/przydatne/wojsko/wojsko.css">
<script defer src="https://codemonkey2137.github.io/przydatne/wojsko/typewriter.js"></script>
```

Arkusz obejmuje również podstawowe elementy HTML, nie tylko klasy; najlepiej ładować na własnej stronie, nie bezrefleksyjnie obok innego frameworka. JavaScript opcjonalny: obsługuje wyłącznie typewriter-ink, nie zakładki, paginację ani logikę aplikacji.

### Kompletny przykład
```html
<!doctype html>
<html lang="pl" data-theme="archive">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moja strona</title>
<link rel="stylesheet" href="https://codemonkey2137.github.io/przydatne/wojsko/wojsko.css">
<script defer src="https://codemonkey2137.github.io/przydatne/wojsko/typewriter.js"></script>
</head>
<body><main class="container">
<h1>Rejestr sprzętu</h1>
<p class="typewriter-ink" data-tw-strength=".65">Raport gotowy.</p>
<article class="field-crate-box wojsko-wear-medium pad">
 <span class="field-serial">NR 001</span>
 <h2>Magazyn</h2>
 <button class="btn btn-primary">Zatwierdź</button>
 <span class="badge badge-good">AKTYWNE</span>
</article>
</main></body></html>
```

## Motywy
Ustaw `data-theme` na html. Dostępne: `archive`, `barracks`, `blueprint`, `flecktarn`, `woodland`, `urban`, `desert`, `midnight`, `olive`. Motyw domyślny przykładu: archive. Atrybut `data-wojsko-light` na html włącza tryb lekki; usuń go, by wrócić do tekstur. 
```js
document.documentElement.dataset.theme = 'woodland';
document.documentElement.toggleAttribute('data-wojsko-light', true);
```

## Personalizacja
```css
:root, [data-theme="archive"] {
 --field-accent: #65704a;
 --field-radius: 0px;
 --field-control-height: 2rem;
 --field-pattern-size: 900px 900px;
}
```

Fonty: publiczne wydanie nie zawiera binarnych fontów z lokalnego demo; klasy zachowane, korzystają z lokalnych krojów i fallbacków. Jeżeli masz licencję webfont, zadeklaruj odpowiednią rodzinę samodzielnie:
```css
@font-face {
 font-family: "Wojsko veteran";
 src: url("./moj-legalny-font.woff2") format("woff2");
 font-display: swap;
}
```

## Typewriter
```html
<p class="typewriter-ink" data-tw-strength=".65">Raport z ćwiczeń.</p>
```
```js
WojskoTypewriter.apply(document);
WojskoTypewriter.restore(document);
```
Po dynamicznej zmianie treści ponownie wywołaj apply. Siła 0–1.5.

## Kamuflaż i generator
Woodland Forge XL to samodzielny generator HTML z dwoma silnikami (wielokolorowym i dwutonowym), regulowaną paletą do 32 barw, do 96 masek, natywnym renderowaniem do 4096² i eksportem do 8192² przez skalowanie. Okres zwiększa obszar unikalnego wzoru; rozmiar plam zmienia skalę geometrii; gęstość zmienia częstotliwość; pokrycie zmienia udział kolejnych masek; zróżnicowanie modyfikuje ich skalę i proporcje. Seed umożliwia powtórzenie wzoru. Obłość, liczba oktaw i progi sterują pipeline Clouds → Threshold → Blur → Threshold. Tryb 1×1 wyświetla jeden kafel, 5×5 pięć powtórzeń w obu osiach; „Jedna wielka mapa ×5” tworzy rozleglejszy kafel. Opcjonalne Sandstone, szum, splot, grunge, miękkie cienie są rekonstrukcjami procedury z 2008 r. PNG eksportuj do własnego projektu, a CSS z Base64 wklej do arkusza. Duże rozdzielczości i liczba masek wymagają pamięci. Algorytm to dekoracyjna rekonstrukcja, nie certyfikowane moro ani identyczny Photoshop.

```html
<div class="camo pad" style="--field-pattern:url('./moro.png'); --field-pattern-size:900px 900px">
  Tekst na własnym kafelku
</div>
```

## Katalog 160 klas
### `.accent`
Kolor akcentowy aktywnego motywu.
```html
<div class="accent">Przykład</div>
```

### `.active`
Stan aktywny; używaj na elemencie nawigacji, zakładce lub kontrolce zgodnie z jej selektorem.
```html
<nav class="navbar"><a class="active" href="#start" aria-current="page">Start</a></nav>
```

### `.alert`
Bazowy blok komunikatu.
```html
<div class="alert">Komunikat</div>
```

### `.alert-danger`
Komunikat błędu lub zagrożenia; łącz z alert.
```html
<div class="alert alert-danger">Komunikat</div>
```

### `.alert-success`
Komunikat powodzenia; łącz z alert.
```html
<div class="alert alert-success">Komunikat</div>
```

### `.alert-warning`
Ostrzeżenie; łącz z alert.
```html
<div class="alert alert-warning">Komunikat</div>
```

### `.badge`
Mała plakietka statusu.
```html
<span class="badge">Status</span>
```

### `.badge-danger`
Plakietka błędu.
```html
<span class="badge badge-danger">Status</span>
```

### `.badge-good`
Plakietka powodzenia.
```html
<span class="badge badge-good">Status</span>
```

### `.badge-info`
Plakietka informacyjna.
```html
<span class="badge badge-info">Status</span>
```

### `.badge-warning`
Plakietka ostrzegawcza.
```html
<span class="badge badge-warning">Status</span>
```

### `.breadcrumbs`
Ścieżka nawigacji: lista z elementami li i odnośnikami.
```html
<ol class="breadcrumbs"><li><a href="#start">Start</a></li><li><a href="#nav">Dokumentacja</a></li><li>Komponenty</li></ol>
```

### `.btn`
Styl przycisku, także dla odnośnika a.
```html
<button class="btn">Zatwierdź</button>
```

### `.btn-block`
Przycisk na całą szerokość.
```html
<button class="btn-block">Zatwierdź</button>
```

### `.btn-camo`
Przycisk z kamuflażem.
```html
<button class="btn-camo">Zatwierdź</button>
```

### `.btn-danger`
Przycisk działania niebezpiecznego.
```html
<button class="btn-danger">Zatwierdź</button>
```

### `.btn-group`
Kontener grupujący przyciski.
```html
<div class="btn-group"><button>Tak</button><button>Nie</button></div>
```

### `.btn-lg`
Większy przycisk.
```html
<button class="btn-lg">Zatwierdź</button>
```

### `.btn-outline`
Przycisk z obramowaniem.
```html
<button class="btn-outline">Zatwierdź</button>
```

### `.btn-primary`
Podstawowe działanie, malowana powierzchnia.
```html
<button class="btn-primary">Zatwierdź</button>
```

### `.btn-quiet`
Przycisk o spokojniejszym wyglądzie.
```html
<button class="btn-quiet">Zatwierdź</button>
```

### `.btn-sm`
Mały przycisk.
```html
<button class="btn-sm">Zatwierdź</button>
```

### `.btn-spray`
Liternictwo szablonowe/spray.
```html
<button class="btn-spray">Zatwierdź</button>
```

### `.btn-stamp`
Przycisk w postaci pieczęci; zawiera span.
```html
<button class="btn-stamp"><span>TOP SECRET</span></button>
```

### `.btn-stamp-black`
Czarna pieczęć; łącz z btn-stamp.
```html
<button class="btn-stamp btn-stamp-black"><span>TOP SECRET</span></button>
```

### `.btn-stamp-green`
Zielona pieczęć; łącz z btn-stamp.
```html
<button class="btn-stamp btn-stamp-green"><span>TOP SECRET</span></button>
```

### `.btn-stamp-round`
Okrągła pieczęć; łącz z btn-stamp.
```html
<button class="btn-stamp btn-stamp-round"><span>TAJNE</span></button>
```

### `.btn-text`
Wewnętrzny span z delikatnie przekrzywioną etykietą.
```html
<button><span class="btn-text">ROZKAZ</span></button>
```

### `.btn-tilted`
Celowo przekrzywiony przycisk.
```html
<button class="btn-tilted">Zatwierdź</button>
```

### `.camo`
Tło z kafelkiem aktywnego motywu.
```html
<div class="camo pad">Próbka moro</div>
```

### `.camo-dark`
Kamuflaż z ciemnym przykryciem dla czytelności tekstu.
```html
<div class="camo-dark">Przykład</div>
```

### `.camo-sample`
Próbka wzoru kamuflażu.
```html
<div class="camo-sample" style="min-height:100px"></div>
```

### `.card`
Kontener karty.
```html
<div class="card"><div class="card-header">Karta / card</div><div class="card-body"><p>Zawartość karty. Nagłówek, treść, stopka.</p></div><div class="card-footer"><button class="btn-sm btn-primary">Otwórz dialog</button></div></div>
```

### `.card-body`
Treść karty.
```html
<article class="card"><div class="card-body">Treść</div></article>
```

### `.card-footer`
Stopka karty.
```html
<article class="card"><div class="card-footer">Treść</div></article>
```

### `.card-header`
Nagłówek karty.
```html
<article class="card"><div class="card-header">Treść</div></article>
```

### `.check`
Etykieta z polem checkbox.
```html
<label class="check"><input type="checkbox"> Aktywne</label>
```

### `.cluster`
Elastyczny układ wierszowy zawijający elementy.
```html
<div class="cluster"><button>A</button><button>B</button></div>
```

### `.container`
Główny kontener treści.
```html
<main class="container"><h1>Raport</h1><p>Treść strony.</p></main>
```

### `.field`
Grupa etykiety, kontrolki i opcjonalnego opisu.
```html
<div class="field"><label for="fname">Nazwa</label><input id="fname" type="text"></div>
```

### `.field-camo-banner`
Baner z motywem moro.
```html
<div class="field-camo-banner"><h3>Magazyn</h3></div>
```

### `.field-camo-frame`
Rama z motywem moro.
```html
<div class="field-camo-frame">Rama Woodland</div>
```

### `.field-caption`
Podpis ilustracji lub elementu.
```html
<div class="field-caption">Przykład</div>
```

### `.field-catalog-label`
Krótki opis katalogowy.
```html
<small class="field-catalog-label">Opis techniczny</small>
```

### `.field-crate`
Liternictwo skrzyni transportowej.
```html
<div class="field-crate">Przykład</div>
```

### `.field-crate-box`
Panel imitujący malowaną skrzynię.
```html
<article class="field-crate-box"><span class="field-serial">EWIDENCJA // NR 07-026</span><h2 class="field-crate">MAGAZYN TECHNICZNY</h2><p class="font-ussr">WYPOSAŻENIE / DOKUMENTACJA</p><hr class="hr-warning"/><div class="cluster"><span class="field-label-plate">SEKCJA A-04</span><span class="field-tape">SPRAWDZONO</span></div><p>Przykład panelu imitującego malowaną skrzynię transportową.</p><div class="cluster"><a class="btn btn-primary" href="#buttons">Otwórz katalog</a><a class="btn btn-camo" href="#colors">Tekstura</a></div></article>
```

### `.field-cut`
Dekoracyjna forma z przyciętym narożnikiem.
```html
<div class="field-cut">Przykład</div>
```

### `.field-equipment`
Układ paneli wyposażenia.
```html
<div class="field-equipment"><article class="field-crate-box"><span class="field-serial">EWIDENCJA // NR 07-026</span><h2 class="field-crate">MAGAZYN TECHNICZNY</h2><p class="font-ussr">WYPOSAŻENIE / DOKUMENTACJA</p><hr class="hr-warning"/><div class="cluster"><span class="field-label-plate">SEKCJA A-04</span><span class="field-tape">SPRAWDZONO</span></div><p>Przykład panelu imitującego malowaną skrzynię transportową.</p><div class="cluster"><a class="btn btn-primary" href="#buttons">Otwórz katalog</a><a class="btn btn-camo" href="#colors">Tekstura</a></div></article><div class="stack"><article class="field-metal-plate"><span class="field-serial">TABLICZKA / FIELD-07</span><h3 class="font-ruler-900">PANEL SPRZĘTOWY</h3><div class="cluster"><span class="field-label-plate">ZASILANIE</span><label class="switch"><input checked="" type="checkbox"/> AKTYWNE</label></div><progress max="100" value="68">68%</progress><label for="equip-range">Poziom podświetlenia</label><input type="range" value="68"/></article><article class="field-paper"><span class="field-serial" style="color:#4a412f">KARTA DOKUMENTU 026</span><h3 class="font-capture">EGZEMPLARZ KONTROLNY</h3><span class="field-stamp field-stamp-large">TOP SECRET</span><p class="font-ruler-400">Próbka dekoracyjna • wzór dokumentu</p></article></div></div>
```

### `.field-index`
Nawigacja indeksu.
```html
<nav class="field-index"><a href="#">Indeks elementów</a></nav>
```

### `.field-label-plate`
Tabliczka identyfikacyjna.
```html
<span class="field-label-plate">SEKCJA A-04</span>
```

### `.field-logo`
Logo; alternatywna nazwa wojsko-logo.
```html
<div class="field-logo">[MOJA STRONA]</div>
```

### `.field-metal-plate`
Panel/tablica metalowa.
```html
<article class="field-metal-plate"><span class="field-serial">TABLICZKA / FIELD-07</span><h3 class="font-ruler-900">PANEL SPRZĘTOWY</h3><div class="cluster"><span class="field-label-plate">ZASILANIE</span><label class="switch"><input checked="" type="checkbox"/> AKTYWNE</label></div><progress max="100" value="68">68%</progress><label for="equip-range">Poziom podświetlenia</label><input type="range" value="68"/></article>
```

### `.field-paper`
Papierowy dokument ewidencyjny.
```html
<article class="field-paper"><span class="field-serial" style="color:#4a412f">KARTA DOKUMENTU 026</span><h3 class="font-capture">EGZEMPLARZ KONTROLNY</h3><span class="field-stamp field-stamp-large">TOP SECRET</span><p class="font-ruler-400">Próbka dekoracyjna • wzór dokumentu</p></article>
```

### `.field-rivets`
Dekoracja imitująca nity.
```html
<div class="field-rivets">Przykład</div>
```

### `.field-serial`
Numer seryjny.
```html
<span class="field-serial">EWIDENCJA // NR 07-026</span>
```

### `.field-spray`
Napis malowany sprayem.
```html
<div class="field-spray">Przykład</div>
```

### `.field-stamp`
Pieczątka, domyślnie czerwony tusz.
```html
<span class="field-stamp">TOP SECRET</span>
```

### `.field-stamp-black`
Czarny tusz pieczątki.
```html
<span class="field-stamp field-stamp-black">TOP SECRET</span>
```

### `.field-stamp-green`
Zielony tusz pieczątki.
```html
<span class="field-stamp field-stamp-green">TOP SECRET</span>
```

### `.field-stamp-large`
Większa pieczątka.
```html
<span class="field-stamp field-stamp-large">TOP SECRET</span>
```

### `.field-stamp-round`
Okrągła pieczątka.
```html
<span class="field-stamp field-stamp-round">TAJNE</span>
```

### `.field-stencil`
Tekst szablonowy.
```html
<div class="field-stencil">Przykład</div>
```

### `.field-tape`
Etykieta przypominająca taśmę.
```html
<span class="field-tape">SPRAWDZONO</span>
```

### `.field-technical`
Tekst techniczny i jego potomkowie.
```html
<span class="field-technical">KATALOG TECHNICZNY // NR 002</span>
```

### `.field-upright`
Prostuje dekoracyjne przekrzywienie.
```html
<div class="field-upright">Przykład</div>
```

### `.font-akwa`
Wymusza krój akwa. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-akwa">Zażółć gęślą jaźń</p>
```

### `.font-bohemian`
Wymusza krój bohemian. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-bohemian">Zażółć gęślą jaźń</p>
```

### `.font-capsmall`
Wymusza krój capsmall. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-capsmall">Zażółć gęślą jaźń</p>
```

### `.font-captain`
Wymusza krój captain. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-captain">Zażółć gęślą jaźń</p>
```

### `.font-capture`
Wymusza krój capture. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-capture">Zażółć gęślą jaźń</p>
```

### `.font-hermes`
Wymusza krój hermes. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-hermes">Zażółć gęślą jaźń</p>
```

### `.font-jmh`
Wymusza krój jmh. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-jmh">Zażółć gęślą jaźń</p>
```

### `.font-kenyan`
Wymusza krój kenyan. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-kenyan">Zażółć gęślą jaźń</p>
```

### `.font-kingthings`
Wymusza krój kingthings. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-kingthings">Zażółć gęślą jaźń</p>
```

### `.font-octin`
Wymusza krój octin. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-octin">Zażółć gęślą jaźń</p>
```

### `.font-octin-legacy`
Wymusza krój octin-legacy. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-octin-legacy">Zażółć gęślą jaźń</p>
```

### `.font-royal`
Wymusza krój royal. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-royal">Zażółć gęślą jaźń</p>
```

### `.font-ruler-100`
Wymusza krój ruler-100. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-100">Zażółć gęślą jaźń</p>
```

### `.font-ruler-100-italic`
Wymusza krój ruler-100-italic w kursywie. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-100-italic">Zażółć gęślą jaźń</p>
```

### `.font-ruler-300`
Wymusza krój ruler-300. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-300">Zażółć gęślą jaźń</p>
```

### `.font-ruler-300-italic`
Wymusza krój ruler-300-italic w kursywie. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-300-italic">Zażółć gęślą jaźń</p>
```

### `.font-ruler-400`
Wymusza krój ruler-400. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-400">Zażółć gęślą jaźń</p>
```

### `.font-ruler-400-italic`
Wymusza krój ruler-400-italic w kursywie. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-400-italic">Zażółć gęślą jaźń</p>
```

### `.font-ruler-700`
Wymusza krój ruler-700. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-700">Zażółć gęślą jaźń</p>
```

### `.font-ruler-700-italic`
Wymusza krój ruler-700-italic w kursywie. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-700-italic">Zażółć gęślą jaźń</p>
```

### `.font-ruler-900`
Wymusza krój ruler-900. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-900">Zażółć gęślą jaźń</p>
```

### `.font-ruler-900-italic`
Wymusza krój ruler-900-italic w kursywie. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ruler-900-italic">Zażółć gęślą jaźń</p>
```

### `.font-smallz`
Wymusza krój smallz. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-smallz">Zażółć gęślą jaźń</p>
```

### `.font-smallz-clean`
Wymusza krój smallz-clean. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-smallz-clean">Zażółć gęślą jaźń</p>
```

### `.font-stamped`
Wymusza krój stamped. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-stamped">Zażółć gęślą jaźń</p>
```

### `.font-template`
Wymusza krój template. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-template">Zażółć gęślą jaźń</p>
```

### `.font-top-secret`
Wymusza krój top-secret. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-top-secret">Zażółć gęślą jaźń</p>
```

### `.font-ussr`
Wymusza krój ussr. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ussr">Zażółć gęślą jaźń</p>
```

### `.font-ussr-web`
Wymusza krój ussr-web. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-ussr-web">Zażółć gęślą jaźń</p>
```

### `.font-veteran`
Wymusza krój veteran. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-veteran">Zażółć gęślą jaźń</p>
```

### `.font-zai`
Wymusza krój zai. W publicznym wydaniu używa lokalnego fontu lub kroju zastępczego.
```html
<p class="font-zai">Zażółć gęślą jaźń</p>
```

### `.grid`
Układ CSS grid.
```html
<div class="grid"><button>A</button><button>B</button></div>
```

### `.grid-2`
Układ dwóch kolumn z regułami responsywnymi.
```html
<div class="grid-2"><button>A</button><button>B</button></div>
```

### `.grid-3`
Układ trzech kolumn z regułami responsywnymi.
```html
<div class="grid-3"><button>A</button><button>B</button></div>
```

### `.grow`
Elastyczne wypełnienie wolnego miejsca w układzie.
```html
<div class="cluster"><span class="grow">Wypełnia miejsce</span><button>OK</button></div>
```

### `.h1`
Wizualny odpowiednik nagłówka poziomu 1; stosuj semantyczne h1–h6, dla h7 użyj odpowiedniego role i aria-level.
```html
<div class="h1" role="heading" aria-level="1">Nagłówek</div>
```

### `.h2`
Wizualny odpowiednik nagłówka poziomu 2; stosuj semantyczne h1–h6, dla h7 użyj odpowiedniego role i aria-level.
```html
<div class="h2" role="heading" aria-level="2">Nagłówek</div>
```

### `.h3`
Wizualny odpowiednik nagłówka poziomu 3; stosuj semantyczne h1–h6, dla h7 użyj odpowiedniego role i aria-level.
```html
<div class="h3" role="heading" aria-level="3">Nagłówek</div>
```

### `.h4`
Wizualny odpowiednik nagłówka poziomu 4; stosuj semantyczne h1–h6, dla h7 użyj odpowiedniego role i aria-level.
```html
<div class="h4" role="heading" aria-level="4">Nagłówek</div>
```

### `.h5`
Wizualny odpowiednik nagłówka poziomu 5; stosuj semantyczne h1–h6, dla h7 użyj odpowiedniego role i aria-level.
```html
<div class="h5" role="heading" aria-level="5">Nagłówek</div>
```

### `.h6`
Wizualny odpowiednik nagłówka poziomu 6; stosuj semantyczne h1–h6, dla h7 użyj odpowiedniego role i aria-level.
```html
<div class="h6" role="heading" aria-level="6">Nagłówek</div>
```

### `.h7`
Wizualny odpowiednik nagłówka poziomu 7; stosuj semantyczne h1–h6, dla h7 użyj odpowiedniego role i aria-level.
```html
<div class="h7" role="heading" aria-level="7">Nagłówek</div>
```

### `.help`
Tekst pomocniczy kontrolki lub pola.
```html
<p class="help">Uzupełnij pole.</p>
```

### `.hr-camo`
Separator z kamuflażem.
```html
<hr class="hr-camo">
```

### `.ink-black`
Tusz czarny na pieczęci lub zgodnym elemencie.
```html
<span class="field-stamp ink-black">TUSZ</span>
```

### `.ink-blue`
Tusz niebieski na pieczęci lub zgodnym elemencie.
```html
<span class="field-stamp ink-blue">TUSZ</span>
```

### `.ink-green`
Tusz zielony na pieczęci lub zgodnym elemencie.
```html
<span class="field-stamp ink-green">TUSZ</span>
```

### `.ink-red`
Tusz czerwony na pieczęci lub zgodnym elemencie.
```html
<span class="field-stamp ink-red">TUSZ</span>
```

### `.ink-sand`
Tusz piaskowy na pieczęci lub zgodnym elemencie.
```html
<span class="field-stamp ink-sand">TUSZ</span>
```

### `.input-group`
Pole i przycisk w jednym wierszu.
```html
<div class="input-group"><input type="search"><button>Szukaj</button></div>
```

### `.inset`
Wgłębiony obszar treści.
```html
<div class="inset mono">.inset — wnęka</div>
```

### `.label`
Wygląd etykiety dla elementu niesemantycznego.
```html
<div class="label">Przykład</div>
```

### `.list-group`
Lista nawigacji lub pozycji.
```html
<ul class="list-group"><li><a href="#type">Typografia</a></li><li><a href="#buttons">Przyciski</a></li><li><a href="#reference">Skrót klas</a></li></ul>
```

### `.mb`
Dolny margines.
```html
<div class="mb">Przykład</div>
```

### `.mono`
Krój techniczny o stałej szerokości.
```html
<div class="cluster mono"><span class="tag">WOJSKO / 01</span><span class="tag">1.0</span><span>EWIDENCJA POLOWA / PL</span></div>
```

### `.mt`
Górny margines.
```html
<div class="mt">Treść z marginesem u góry.</div>
```

### `.muted`
Stonowany kolor tekstu.
```html
<div class="muted">Przykład</div>
```

### `.navbar`
Pasek nawigacji; najlepiej nav z odnośnikami.
```html
<nav class="navbar"><div class="container"><a href="#start">Start</a><a href="#docs">Dokumentacja</a></div></nav>
```

### `.no-margin`
Usuwa margines elementu.
```html
<div class="no-margin">Przykład</div>
```

### `.pad`
Dodaje wewnętrzny odstęp.
```html
<div class="panel pad">Treść z odstępem.</div>
```

### `.pagination`
Lista przycisków/odnośników stronicowania; logikę stron zapewnia aplikacja.
```html
<ul class="pagination"><li><button aria-current="page" data-page="1">1</button></li><li><button data-page="2">2</button></li><li><button data-page="3">3</button></li></ul>
```

### `.panel`
Bazowy panel treści.
```html
<div class="panel">Przykład</div>
```

### `.panel-title`
Nagłówek panelu.
```html
<div class="panel-title">Przykład</div>
```

### `.spinner`
Dekoracyjny wskaźnik oczekiwania; stan dostępności ustaw osobno.
```html
<span aria-hidden="true" class="spinner"></span>
```

### `.sr-only`
Ukrywa wizualnie, pozostawia tekst dla czytników ekranu.
```html
<div class="sr-only">Przykład</div>
```

### `.stack`
Pionowy układ z odstępem.
```html
<div class="stack"><button>A</button><button>B</button></div>
```

### `.stamp-divider`
Linia oddzielająca treść okrągłej pieczęci.
```html
<span class="stamp-round"><small>ARCHIWUM</small><span class="stamp-divider"></span><strong>OK</strong></span>
```

### `.stamp-round`
Okrągła pieczęć z małym i dużym napisem.
```html
<span class="stamp-round"><small>ARCHIWUM</small><strong>TAJNE</strong><small>NR 07</small></span>
```

### `.stat`
Kontener wskaźnika liczbowego.
```html
<div class="stat"><span class="stat-label">Pozycje</span><span class="stat-value">024</span></div>
```

### `.stat-label`
Etykieta wskaźnika.
```html
<span class="stat-label">Pozycje</span>
```

### `.stat-value`
Wartość wskaźnika.
```html
<span class="stat-value">024</span>
```

### `.status-dot`
Kropka stanu; zapewnij również opis tekstowy.
```html
<i class="status-dot"></i>
```

### `.switch`
Styl przełącznika checkbox.
```html
<label class="switch"><input type="checkbox"> Aktywne</label>
```

### `.tab-panel`
Panel zawartości zakładki; logikę wyboru zapewnia aplikacja.
```html
<div aria-labelledby="tab-a" class="tab-panel" role="tabpanel">Pierwsza zakładka. Kliknij inną lub użyj strzałek.</div>
```

### `.table-compact`
Tabela z mniejszymi odstępami.
```html
<div class="table-wrap"><table class="table-compact"><tr><th>ID</th><th>Nazwa</th></tr><tr><td>01</td><td>Raport</td></tr></table></div>
```

### `.table-wrap`
Kontener umożliwiający przewijanie szerokiej tabeli.
```html
<div class="table-wrap"><table class="table-compact"><tr><th>ID</th><th>Nazwa</th></tr><tr><td>01</td><td>Raport</td></tr></table></div>
```

### `.tabs`
Pasek zakładek; sam CSS nie przełącza paneli.
```html
<div aria-label="Przykład zakładek" class="tabs" role="tablist"><button aria-controls="pane-a" aria-selected="true" role="tab">Przegląd</button><button aria-controls="pane-b" aria-selected="false" role="tab" tabindex="-1">Szczegóły</button><button aria-controls="pane-c" aria-selected="false" role="tab" tabindex="-1">Notatki</button></div>
```

### `.tag`
Etykieta/tag.
```html
<span class="tag">WOJSKO / 01</span>
```

### `.text-center`
Wyrównanie tekstu do środka.
```html
<div class="text-center">Przykład</div>
```

### `.text-danger`
Kolor błędu.
```html
<small class="text-danger">Przykładowy komunikat.</small>
```

### `.text-good`
Kolor powodzenia.
```html
<div class="text-good">Przykład</div>
```

### `.text-right`
Wyrównanie do prawej.
```html
<div class="text-right">Przykład</div>
```

### `.text-warning`
Kolor ostrzeżenia.
```html
<div class="text-warning">Przykład</div>
```

### `.toolbar`
Pasek narzędzi.
```html
<div class="toolbar"><button>A</button><button>B</button></div>
```

### `.typewriter-ink`
Efekt nierównego druku; pełne działanie wymaga typewriter.js.
```html
<p class="typewriter-ink">Zażółć gęślą jaźń ?!@. 123</p>
```

### `.uppercase`
Wielkie litery.
```html
<div class="uppercase">Przykład</div>
```

### `.w-full`
Szerokość 100%.
```html
<div class="w-full">Przykład</div>
```

### `.wojsko-color`
Lokalne nadpisanie koloru i tła za pomocą zmiennych --wojsko-color i --wojsko-bg.
```html
<button class="wojsko-color" style="--wojsko-color:#e36b5f;--wojsko-bg:#25251e">KOLOR</button>
```

### `.wojsko-logo`
Duże logo w stylu wojskowej sygnatury.
```html
<div class="wojsko-logo">[MOJA STRONA]</div>
```

### `.wojsko-logo-auto`
Automatyczne dekoracyjne nawiasy logo; łącz z wojsko-logo.
```html
<div class="wojsko-logo wojsko-logo-auto">MOJA STRONA</div>
```

### `.wojsko-painted`
Malowany element z regulowanymi odpryskami.
```html
<div class="wojsko-painted" style="padding:1rem">SPRZĘT / 04</div>
```

### `.wojsko-wear-heavy`
Silne zużycie.
```html
<div class="wojsko-painted wojsko-wear-heavy" style="padding:1rem">SPRZĘT / 04</div>
```

### `.wojsko-wear-medium`
Średnie zużycie.
```html
<div class="wojsko-painted wojsko-wear-medium" style="padding:1rem">SPRZĘT / 04</div>
```

### `.wojsko-wear-off`
Wyłącza odpryski.
```html
<div class="wojsko-painted wojsko-wear-off" style="padding:1rem">SPRZĘT / 04</div>
```

### `.wojsko-wear-subtle`
Lekkie zużycie.
```html
<div class="wojsko-painted wojsko-wear-subtle" style="padding:1rem">SPRZĘT / 04</div>
```


## Zmienne CSS
- `--alert-color` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-accent` — Kolor akcentu
- `--field-accent-ink` — Tekst na akcencie
- `--field-bg` — Tło strony
- `--field-bolt` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-c1` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-c2` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-c3` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-c4` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-c5` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-camo-ink` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-camo-veil` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-control-font` — Krój kontrolek
- `--field-control-height` — Minimalna wysokość kontrolek
- `--field-danger` — Błąd
- `--field-display-font` — Krój ekspozycyjny
- `--field-fastener` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-focus` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-font` — Krój tekstu
- `--field-good` — Powodzenie
- `--field-grain` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-heading-font` — Krój nagłówków
- `--field-index-font` — Krój nawigacji
- `--field-info` — Informacja
- `--field-ink-mask` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-ink-red` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-label-font` — Krój etykiet
- `--field-line` — Obramowania
- `--field-line-soft` — Delikatne separatory
- `--field-mark` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-metal` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-mono` — Krój monospace
- `--field-muted` — Tekst drugorzędny
- `--field-panel` — Tło panelu
- `--field-paper` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-pattern` — Kafelek moro jako url(...)
- `--field-pattern-size` — Rozmiar kafelka CSS w pikselach
- `--field-radius` — Promień narożników (nie wszystkie elementy go dziedziczą)
- `--field-raised` — Powierzchnia przycisku
- `--field-shadow` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-space` — Bazowy odstęp
- `--field-spray-font` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-stamp-color` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-stamp-font` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--field-technical-font` — Krój techniczny
- `--field-text` — Tekst główny
- `--field-warning` — Ostrzeżenie
- `--field-well` — Tło wnęki
- `--wear-1-bottom` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-1-left` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-1-right` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-1-surface` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-1-top` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-2-bottom` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-2-left` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-2-right` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-2-surface` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-2-top` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-3-bottom` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-3-left` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-3-right` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-3-surface` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wear-3-top` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-camo-background` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-color` — Lokalny kolor tekstu
- `--wojsko-header-angle` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-paper-red` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-red` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-wear-bottom` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-wear-left` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-wear-right` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-wear-surface` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.
- `--wojsko-wear-top` — zmienna robocza/tematyczna; jej wartości i użycia dostępne w wojsko.css.

## Uwagi
Katalog obejmuje publiczne klasy z demonstracji 2.1. Klasy pomocnicze demo-* oraz tw-* nie są stabilnym publicznym API. Tekstury są w arkuszu. Nie publikujemy niezweryfikowanych licencyjnie plików fontów. Hotlink GitHub Pages korzysta z gałęzi main, więc aktualizacje mogą zmieniać wygląd. Kopię wersjonowaną można pobrać z repozytorium i hostować lokalnie.
