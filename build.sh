#!/usr/bin/env bash
# Produces an unsigned APK in out/. Signing keys are intentionally external.
set -euo pipefail
cd "$(dirname "$0")"
sdk="$ANDROID_HOME"
: "$sdk" "$ECJ_JAR"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
if [[ -n "${BUILD_TOOLS_DIR:-}" ]]; then tools="$BUILD_TOOLS_DIR"; fi
if [[ -n "${ANDROID_JAR:-}" ]]; then platform="$ANDROID_JAR"; fi
[[ -f "$platform" && -x "$tools/d8" && -f "$ECJ_JAR" ]] || {
  echo 'Check ANDROID_HOME, ECJ_JAR and SDK 35 build tools.' >&2; exit 1;
}
mkdir -p out
temp=$(mktemp -d "$PWD/out/work.XXXXXXXX")
trap 'rm -rf -- "$temp"' EXIT
mkdir -p "$temp/classes" "$temp/dex"
node pack.cjs
compile(){ java -jar "$ECJ_JAR" -encoding UTF-8 -8 -proc:none -nowarn -classpath "$platform" -d "$temp/classes" "$@"; }
compile Server.java Main.java ScreenPolicy.java PhoneStats.java PhoneAudio.java
"$tools/d8" --min-api 26 --lib "$platform" --output "$temp/dex" "$temp"/classes/io/github/tixinghaokan_eng/gamepc/*.class
"$tools/aapt" package -f -M AndroidManifest.xml -S res -A assets -I "$platform" -F "$temp/raw.apk"
(cd "$temp/dex" && zip -q ../raw.apk classes.dex)
"$tools/zipalign" -f 4 "$temp/raw.apk" out/GamePC-3.6-unsigned.apk
"$tools/zipalign" -c 4 out/GamePC-3.6-unsigned.apk
compile Server.java test/Check.java ScreenPolicy.java PhoneAudio.java
java -ea -cp "$temp/classes:$platform" io.github.tixinghaokan_eng.gamepc.Check
echo 'Built out/GamePC-3.6-unsigned.apk'
