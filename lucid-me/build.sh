#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
version="$(sed -n 's/^MIDlet-Version: //p' MANIFEST.MF | tr -d '\r')"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
out="releases/$version"
mkdir -p "$out" build/classes build/verified .toolchain
rm -rf build/classes build/verified
mkdir -p build/classes build/verified
if [[ -n "${WTK_HOME:-}" ]]; then
  cp="$WTK_HOME/lib/cldcapi11.jar:$WTK_HOME/lib/midpapi20.jar"
  "${JAVA_HOME:?Set JAVA_HOME to JDK 6 or earlier}/bin/javac" -encoding UTF-8 -source 1.3 -target 1.3 -bootclasspath "$cp" -g:none -d build/classes src/*.java
  "$WTK_HOME/bin/preverify" -classpath "$cp" -d build/verified build/classes
else
  base=https://repo.maven.apache.org/maven2
  fetch(){ local p="$1" n="${1##*/}"; if [[ ! -s ".toolchain/$n" ]]; then curl -fL --retry 3 "$base/$p" -o ".toolchain/$n.tmp"; mv ".toolchain/$n.tmp" ".toolchain/$n"; fi; }
  fetch org/eclipse/jdt/ecj/3.26.0/ecj-3.26.0.jar
  fetch org/microemu/cldcapi11/2.0.4/cldcapi11-2.0.4.jar
  fetch org/microemu/midpapi20/2.0.4/midpapi20-2.0.4.jar
  cp=".toolchain/cldcapi11-2.0.4.jar:.toolchain/midpapi20-2.0.4.jar"
  java -jar .toolchain/ecj-3.26.0.jar -source 1.3 -target cldc1.1 -bootclasspath "$cp" -encoding UTF-8 -g:none -nowarn -d build/verified src/*.java
fi
jar cfm "$out/LucidME.jar" MANIFEST.MF -C build/verified .
size=$(wc -c < "$out/LucidME.jar" | tr -d ' ')
test "$size" -lt 65536 || { echo "JAR too large: $size"; exit 1; }
grep '^MIDlet-\|^MicroEdition-' MANIFEST.MF > "$out/LucidME.jad"
printf 'MIDlet-Jar-URL: LucidME.jar\nMIDlet-Jar-Size: %s\n' "$size" >> "$out/LucidME.jad"
python3 verify.py "$out/LucidME.jar" "$out/LucidME.jad"
echo "$out/LucidME.jar ($size bytes)"
