# Lucid ME 1.1.0

Rekonstrukcja pulpitu Ubuntu 10.04 LTS dla CLDC 1.1 / MIDP 2.0. Nie jest systemem Linux. Wszystkie grafiki rysowane kodem; bez JSR-75, M3G, obrazków i bibliotek w MIDlecie. Angielskie nazwy naśladują oryginał. Hasło jest atrapą; dowolne hasło lub puste pole odblokowuje ekran. Nigdy nie wpisuj prawdziwego hasła.

## Struktura
- src/*.java — Main, Desktop, Window, App, Boot, Cursor, Theme, Vfs, TextInput i osiem aplikacji.
- MANIFEST.MF — MIDlet metadata.
- build.sh, build.xml, verify.py — kompilacja, preweryfikacja, kontrola artefaktów.
- releases/wersja/LucidME.jar i LucidME.jad — generowane wydania; releases/versions.json — historia.
- index.html — strona pobierania i uruchamiania.

## Kompilacja
Linux: JDK 11+ (zalecany 17), curl, Python 3, bash. bash build.sh albo ant. ECJ 3.26.0 z -source 1.3 -target cldc1.1 generuje preverified bytecode. Alternatywnie WTK 2.5.2: ustaw WTK_HOME i JAVA_HOME na stary JDK obsługujący -source 1.3 -target 1.3, uruchom bash build.sh. WTK nie jest dystrybuowany.

## Sterowanie
Strzałki / 2 4 6 8: ruch kursora. OK/5 klik; dwuklik <400 ms otwiera ikonę; OK+strzałka przesuwa okno. Lewy softkey: kontekst; prawy: zmiana okna / wyjście z pisania. 1 Apps, 3 zegar, 7 pulpit, 9 zamknij, * tapeta, # blokada. Klik treści terminala/gedit/kalkulatora/Firefox włącza wpisywanie. Multitap 0–9, OK lub # wykonuje polecenie terminala; # zapisuje gedit; * nowa linia w gedit, spacja w terminalu; lewy softkey/C kasuje; strzałki sprzętowe przesuwają kursor tekstu. Prawy softkey wychodzi z pisania. W kalkulatorze kierunki wybierają działania, # liczy. Saper: klik odsłania pole, lewy softkey stawia flagę, górny pasek resetuje. Na najmniejszych ekranach nazwy panelu skrócone, część tekstu obcięta.

## Instalacja
J2ME Loader: pobierz JAR, otwórz go w aplikacji, wybierz Nokia / 240x320 i tryb pełnoekranowy. FreeJ2ME: java -jar freej2me.jar file:///pełna/ścieżka/LucidME.jar 240 320 2. KEmulator/WTK: otwórz JAD lub JAR. Telefon: przenieś oba pliki do tego samego katalogu, uruchom JAD lub JAR w zależności od modelu; przy OTA serwer powinien użyć MIME text/vnd.sun.j2me.app-descriptor i application/java-archive. Wymaga MIDP 2.0/CLDC 1.1 i wolnej pamięci.

## Ograniczenia i testy
Aplikacje systemowe, apt, sudo i dane sprzętowe są symulacją. Firefox offline; pliki wyłącznie VFS/RMS. Wpisywanie multitap, nie słownik T9. Własny bufor i tapeta mają fallback przy braku RAM. Wersja wbudowanego emulatora jest osobnym programem; internet wymagany przez CheerpJ.
Testy: 128x160, 176x208, 240x320, 320x240, 360x640: start, login, klawisze, aktywacja menu, dwuklik, przeciąganie, minimalizacja/maksymalizacja, cztery pulpity, wpisywanie, RMS po restarcie, top, apt, saper, wyłączanie. verify.py sprawdza klasę, preverify metadata i rozmiar, nie zastępuje testu na telefonie.

## 1.1.0
Menu strzałkami i OK, lewy/prawy softkey cofa poziom. Na małych ekranach nowe okna maksymalizują się. Dolny prawy narożnik okna służy do zmiany rozmiaru. Pulpit zachowuje stan wcześniej zminimalizowanych okien. W System są Preferences (tapeta, prędkość, pojedynczy/dwuklik, RMS), Keyboard Help oraz Diagnostics z rzeczywistymi testami stanu. Lewy softkey na polu sapera stawia flagę. Emulator obsługuje też dotyk, poza klawiaturą. Logi startowe używają własnego fontu 5x7.
