# PSTRYK 0.3.0

MIDP 2.0 / CLDC 1.1. JAR 47 474 B. Prawdziwy ekran rozruchowy BootLCD w MIDlecie, przed odczytem RMS i pulpitem. Natywne fonty bitmapowe Misc Fixed 4×6, 6×10, 8×13 (public domain) z polskimi znakami i automatycznym doborem rozmiaru. Zachowane 15 modułów i dotychczasowe magazyny RMS.

`PSTRYK.jar` / `PSTRYK.jad`: instalacja. `PSTRYK-emulator.jar`: host AWT z BootHost. `index.html`: podgląd CheerpJ; wymaga CDN. Stary PSTRYK-boot.jar nie jest już używany przez stronę.

99 zaliczonych testów (98 asercji testowych i test rzeczywistego JAR w desktopowym hoście AWT). Brak testu na fizycznym telefonie, oficjalnym preverifierze CLDC i w docelowej przeglądarce. Nie można zagwarantować fizycznego odświeżenia LCD w 1 ms. Sejf nieaudytowany; nie przechowywać danych krytycznych.
