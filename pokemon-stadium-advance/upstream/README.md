# Stadium 2 → GBA: źródła portu

To gałąź robocza, nie kolejny gotowy ROM. Poprzedni ROM 1.1 pozostaje prototypem.

Repozytoria przypięte jako prawdziwe submoduły Git:
- [stadium2-decomp](https://github.com/team-hippodrome/pokestadiumgs/tree/5815e537da2b1f15b3c8266b4efe52b5f4490351) — 5815e537da2b1f15b3c8266b4efe52b5f4490351
- [stadium2-importer](https://github.com/Deftones565/gen1recomp-mod-stadium2-importer/tree/0a25f3062355b4a49256276f1262803044bb141b) — 0a25f3062355b4a49256276f1262803044bb141b
- [showdown](https://github.com/smogon/pokemon-showdown/tree/54ec6f0868122a11932f820f89494ad6acb0f733) — 54ec6f0868122a11932f820f89494ad6acb0f733
- [gba-3d](https://github.com/MilanFIN/blob-goes-3d/tree/6be2150bcdfc22a72245f6e2f619835ca40c838b) — 6be2150bcdfc22a72245f6e2f619835ca40c838b

`sh fetch.sh` pobiera wskazane wersje i weryfikuje identyfikatory commitów.

W katalogu `battle-reference` znajdują się oryginalne, niezmodyfikowane źródła mechaniki Pokémon Showdown Gen 2 Stadium 2 wraz z licencją MIT, przeznaczone do portowania na C/ARM. Nie są jeszcze podłączone do ROM-u.

Importer wymaga własnego ROM-u Stadium 2 USA (MD5 1561c75d11cedf356a8ddb1a4a5f9d5d). Sam kod importera nie zawiera modeli Nintendo. Nie rozprowadzamy ROM-u N64 ani wyodrębnionych modeli w tej gałęzi.

Alternatywne źródło plików GLB do lokalnej konwersji: https://www.nostalgia64.com/assets/pokemon-stadium-2/models/pokemon/

Docelowy port musi zachować oryginalne siatki, tekstury, animacje i reguły Stadium 2. Żadna z tych funkcji nie jest oznaczona jako ukończona tylko dlatego, że źródła są dostępne.
