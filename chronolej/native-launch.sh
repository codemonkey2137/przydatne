#!/data/data/com.termux/files/usr/bin/bash
set -e
cd "$HOME/chronolej-native"
out="$HOME/chronolej-films"
if [ -d "$HOME/storage/downloads" ] && [ -w "$HOME/storage/downloads" ]; then
 out="$HOME/storage/downloads/Chronolej"
fi
mkdir -p "$out"
if termux-wake-lock; then
 trap 'termux-wake-unlock >/dev/null 2>&1 || true' EXIT
else
 printf '%s\n' 'Nie udało się włączyć blokady uśpienia Termuxa.' >&2
fi
printf '%s\n' "Filmy: $out" 'Otwórz http://127.0.0.1:8765/ w Chrome, jeśli przeglądarka nie otworzy się automatycznie.'
(
 for i in $(seq 1 30); do
  if curl -fsS --max-time 1 http://127.0.0.1:8765/api/info >/dev/null 2>&1; then
   termux-open-url http://127.0.0.1:8765/ || true
   exit 0
  fi
  sleep 1
 done
) &
python native-server.py --output "$out"
