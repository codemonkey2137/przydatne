# Rdzeń reguł Stadium 2 na ARM

Przeniesiono wybrane obliczenia ze źródeł Showdown, zachowanych w ../battle-reference. Licencja MIT.
Test lokalny: cc -std=c99 -Wall -Wextra -Werror -O2 test.c -o test && ./test
Kompilacja nagłówka w jednostce testowej ARM: clang --target=arm-none-eabi -mcpu=arm7tdmi -marm -ffreestanding -O2 -c ...
To nie jest pełna logika walk: zdarzenia, wybór ruchów, efekty, kolejność i integracja z ROM-em nie są ukończone. Nie ma jeszcze konwersji oryginalnych modeli.