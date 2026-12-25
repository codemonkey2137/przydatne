# PSTRYK 0.2.0

Organizer MIDP 2.0 / CLDC 1.1. JAR 41344 B. Uruchomienie web: index.html, CheerpJ CDN, host zgodności MIDP uruchamia oryginalny JAR. Desktopowy host przetestowany; przeglądarka i telefon fizyczny niezweryfikowane. 83 zaliczone testy. JAR experimentalny, bez oficjalnego preverifiera. Sejf tekstowy ChaCha20/HMAC/PBKDF2 (12000 iteracji), bez audytu, ograniczona losowość CLDC. Blokada UI nie szyfruje całej pamięci. Steganografia tekstowa odstępami, nie szyfrowanie. Brak JSR-75. Font Misc Fixed 4x6, public domain, zmodyfikowane polskie glify.

Desktop: `java -cp PSTRYK-emulator.jar:PSTRYK.jar WebHost` (Windows: separator `;`).
