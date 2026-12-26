POKEMON STADIUM ADVANCE PL 1.1 – 3D
Nieoficjalna samodzielna gra homebrew na GBA, inspirowana Stadium 2. To nie port kodu oryginalnego N64.
6 Pokémonów, 3 na 3, 3 puchary, 24 ataki + ruch awaryjny, PP, typy, stany, AI, dźwięk, język polski. L/R obracają modele, SELECT przełącza siatkę trójkątów. Brak trwałego zapisu.
Renderer mesh3d.h: obiekty składają się z trójwymiarowych siatek wierzchołków generowanych z elipsoid, transformacje stałoprzecinkowe, perspektywa, odrzucanie tylnych ścian, cieniowanie płaskie, sortowanie głębokości, rasteryzacja trójkątów w trybie 3 GBA. Arena ma proceduralne tło perspektywiczne. Animacja uproszczona, brak tekstur i animacji szkieletowej. Wszystkie modele własne, brak zasobów N64.
Budowanie: ./build.sh (clang/LLVM z obsługą arm-none-eabi, ld.lld, llvm-objcopy, Python 3).
Test hosta: cc -O2 -DHOST game.c -o hosttest && ./hosttest
Test kodu ARM: cc -O3 armcheck.c -o armcheck && ./armcheck Pokemon_Stadium_Advance_PL_1.1.gba
armcheck to uproszczony interpreter kontrolny ARM, a nie emulator sprzętowy. Nie mierzono FPS na rzeczywistym GBA. Wersja 1.1 została przetestowana na hoście oraz przez interpreter ARM. EmulatorJS używa mGBA, pobiera pliki z CDN, BIOS nie jest dołączony.
Materiały odniesienia: https://github.com/pret/pokeemerald (mechanika walk), https://github.com/pret/pokestadiumgs (dekompilacja wymagająca ROM-u), https://github.com/GValiente/butano i https://github.com/MilanFIN/blob-goes-3d (inne rozwiązania 3D na GBA), https://github.com/chrislewisdev/gba-pseudo-3d (perspektywa). Nie skopiowano ich kodu ani modeli w tej wersji.
