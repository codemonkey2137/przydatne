# KRYPTA II — schowek na pliki

Uruchom `index.html` w nowoczesnej przeglądarce (HTTPS albo lokalny plik w zgodnej przeglądarce). Całość jest jednym plikiem HTML, nie wymaga serwera ani zewnętrznych bibliotek pobieranych z internetu.

## Zawartość
- Sejfy samodzielne HTML (Base64 lub ASCII85), binarne .krypta oraz kopie przyrostowe wymagające dokładnej pełnej bazy.
- AES-256-GCM, bloki 1 MiB, szyfrowany indeks, Argon2id 1.3 (64 MiB, 3 przebiegi, p=1), do 8 haseł/plików klucza. Każdy dostęp otwiera ten sam zbiór; zmiana hasła nie odwołuje starych kopii.
- Deduplikacja bloków, opcjonalna kompresja DEFLATE, katalogi, wyszukiwanie, galeria, podgląd tekstu i edytor, muzyka i filmy obsługiwane przez przeglądarkę.
- PDF: czytnik natywny lub pobranie. EPUB: bezpieczny podgląd tekstu rozdziałów, nie pełne odwzorowanie układu graficznego.
- ECDSA P-256: podpis eksportu, weryfikacja i odcisk klucza publicznego. Tożsamość podpisującego należy potwierdzić niezależnie.
- Opcjonalna parzystość XOR: odzyskanie jednego uszkodzonego rekordu w grupie do 8 bloków, jeśli pozostałe rekordy i nagłówek są nienaruszone.
- Transfer QR zaszyfrowanego kontenera do 256 KiB; odbiór z kamery/obrazu zależy od BarcodeDetector, alternatywnie wklejanie odczytanych ramek.
- Zagnieżdżone sejfy otwierane niezależnie, import/eksport KRYPTA/1, jawny ZIP, automatyczna blokada.

## Dostęp na tym komputerze i skryptozakładka
Po otwarciu sejfu rozwiń „Zapamiętaj dostęp / skryptozakładka”, opcjonalnie zachowaj zaszyfrowaną kopię i potwierdź zapamiętanie. Przeciągnij „Otwórz KRYPTĘ” na pasek zakładek; zwykła zakładka jest alternatywą, gdy przeglądarka blokuje javascript:.

**Automatyczne otwieranie działa tylko na komputerze, profilu przeglądarki i pod adresem/originem, gdzie zapisano dostęp.** Nie jest to sprzętowe powiązanie. localStorage przechowuje jedynie znacznik preferencji, nie hasło; klucz sejfu zabezpieczony lokalnym kluczem CryptoKey jest w IndexedDB. Opcjonalna zaszyfrowana kopia jest tam aktualizowana. Aplikacja prosi o trwałe przechowywanie, ale przeglądarka może odmówić lub usunąć dane. Zachowaj osobne pliki i hasło. Zmiana przeglądarki, wyczyszczenie pamięci, tryb prywatny, zmiana adresu lub przeniesienie pliku lokalnego mogą uniemożliwić automatyczne otwieranie.

**Każdy, kto ma dostęp do tego profilu lub może wykonać skrypt na tym samym originie, może otworzyć zapamiętany sejf.** Nie włączaj tej opcji na współdzielonym komputerze, ani na originie z niezaufanymi stronami. Zakładka nie zawiera hasła. Można usunąć zapamiętany dostęp przyciskiem „Zapomnij dostęp”.

## Limity i testy
- 2 GiB danych logicznych i 10 000 plików w formacie binarnym (praktyczny limit zależy od urządzenia i RAM).
- Eksport HTML do 128 MiB zaszyfrowanego kontenera przed kodowaniem; lokalna kopia do 128 MiB; podgląd pojedynczego pliku do 256 MiB; jawny ZIP do 256 MiB.
- 13 testów silnika zaliczonych w Node.js z Web Crypto i osadzonym WASM, w tym zły klucz, uszkodzony szyfrogram, zgodność v1, deduplikacja, odzyskanie bloku, podpis, QR i oba kodowania. Testy można uruchomić też w interfejsie.
- Pełny test przeglądarkowy był zablokowany przez politykę środowiska; interfejs, kamera, czytniki i trwałość pamięci nie są potwierdzone testem E2E. Implementacja nie przeszła niezależnego audytu bezpieczeństwa.

Nie publikuj własnych kluczy, haseł ani prywatnych sejfów w tym publicznym repozytorium. Wbudowany generator QR zawiera kod Kazuhiko Arase na licencji MIT (informacja licencyjna w HTML).
