# MIDI Lab 1.5 — web / bank dzielony

Polski eksperymentalny syntezator mowy z pełnym bankiem odzyskanym z wersji 1.3 (bank MIDI Lab 1.2). Wersja 1.4 nie miała dostępnej kopii źródłowej; interfejs sześciu ikon oraz cztery fazy kalibracji odtworzono na podstawie zachowanego projektu MIDP 2.0. Nie jest to identyczna kopia 1.4.

## Demo

https://codemonkey2137.github.io/przydatne/midi-lab/

## Moduły

- index.html — interfejs; style.css — uzupełnienie TuiCss.
- bank-loader.js — pobieranie paczek, dekompresja gzip, pamięć podręczna i deduplikacja żądań.
- engine.js — polskie reguły wymowy, dyfony, PCM, SWS3/SWS4, hybryda, rezonator, MIDI.
- ui.js — sterowanie, Web Speech, Web MIDI, eksport WAV/MID, profil JSON i kalibracja.
- bank/index.json + 43 pliki pack-*.bin — 1198 osobno skompresowanych bloków (około 14,1 MiB łącznie). Każdy blok ma indeks paczki, przesunięcie i długość. Bank nie jest pobierany przy uruchomieniu strony.

Bank: dwa głosy eSpeak, 2888 dyfonów, 548 słów na głos oraz 12 nagrań wzorcowych na głos. Dyfony używają µ-law i parametrów formantów. Głos systemowy wymaga odpowiedniego głosu przeglądarki; może korzystać z sieci. MIDI jest eksperymentalne, a lokalna aproksymacja nie odzwierciedla dokładnie sprzętowego syntezatora GM. Zrozumiałość syntezy nie jest potwierdzona; kalibracja odrzuca niezweryfikowane profile.

## Hotlink i integracja

Osadzenie gotowego interfejsu:

```html
<iframe src="https://codemonkey2137.github.io/przydatne/midi-lab/" title="MIDI Lab" style="width:100%;height:80vh;border:0" allow="autoplay; midi"></iframe>
```

Własny interfejs, bez ładowania całej aplikacji:

```html
<script src="https://cdn.jsdelivr.net/gh/codemonkey2137/przydatne@main/midi-lab/bank-loader.js"></script>
<script src="https://cdn.jsdelivr.net/gh/codemonkey2137/przydatne@main/midi-lab/engine.js"></script>
<button id="speak">Odtwórz</button>
<script>
document.getElementById('speak').onclick = async () => {
  const ctx = new AudioContext();
  await ctx.resume();
  const pcm = await MIDILab.synthesize('Dzień dobry', {voice:0, mode:'dict'});
  const buffer = ctx.createBuffer(1, pcm.length, MIDILab.sampleRate);
  buffer.copyToChannel(pcm, 0);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.onended = () => ctx.close();
  source.start();
};
</script>
```

API: MIDILab.synthesize(text, options) -> Promise<Float32Array>, MIDILab.wav(text, options) -> Promise<Uint8Array>, MIDILab.midi(text, options) -> Promise<Uint8Array>. Próbkowanie 16000 Hz. Opcje: voice 0/1, mode dict/pcm/ref/s3/s4/hyb/res/m3/m4/m8, speed 0.5–2, vol 0–1, pitch 0.65–1.55, instrument 0–127, voices 1–8, range 0/2/12/24, hz 25/50/100/200, cc 7/11. Systemowy TTS działa tylko w UI (Web Speech nie udostępnia PCM). Maksymalnie 300 znaków. MIDILab.cacheStats() pokazuje lokalną pamięć podręczną. Produkcyjnie warto przypiąć adresy CDN do SHA konkretnego commitu.

## Kalibracja i ograniczenia

Wybierz falę dźwiękową, następnie odtwarzaj i oceniaj × / − / ✓. Trzy próby referencyjne, pięć polifonii, 21 konfiguracji oraz do sześciu prób walidacyjnych. Jeżeli wszystkie próby zawiodą, ustawienia nie zmienią się. Test lokalny Web Audio nie mierzy polifonii telefonu. Web MIDI zależy od przeglądarki i podłączonego urządzenia.

Wymagana współczesna przeglądarka z Fetch, Web Audio i DecompressionStream. Otwieraj przez HTTPS albo lokalny serwer HTTP, nie file://. TuiCss 2.1.2 jest ładowany z unpkg. Dane banku przygotowano przy użyciu eSpeak, SciPy i Praat/Parselmouth; biblioteki te nie są wymagane w przeglądarce. Nie ustanowiono tutaj nowej licencji na cudze komponenty. Ich własne warunki licencyjne pozostają w mocy.
