#!/bin/bash
# Builds AmberSpot.apk with Google's command-line tools, no Gradle. Needs a JDK (17 or newer), build-tools 35 and platform 35.
# ANDROID_BT=.../build-tools/35.0.0 ANDROID_JAR=.../platforms/android-35/android.jar ./build.sh
# The signing key is made on first use outside the repository (KEYSTORE). Keep it: an update must be signed with the same key.
set -e
cd "$(dirname "$0")"; ROOT=$(cd .. && pwd); BT=${ANDROID_BT:?}; JAR=${ANDROID_JAR:?}; KEYSTORE=${KEYSTORE:-$HOME/.amber-spot/app.keystore}; OUT=${OUT:-$(mktemp -d)}
rm -rf "$OUT/work"; mkdir -p "$OUT/work/assets/site" "$OUT/work/classes" "$OUT/work/dex"; A=$OUT/work/assets/site
for f in camera.html dashboard.html clock.html pipeline.html index.html app.html phone.html manifest.webmanifest sw.js engine agents data site; do cp -r "$ROOT/$f" "$A/"; done; rm -f "$A/site/readme-app.png" "$A/site/og.jpg" "$A/site/clock/shot.png"; rm -rf "$A/data/local"
"$BT/aapt2" compile --dir app/src/main/res -o "$OUT/work/res.zip"
"$BT/aapt2" link -o "$OUT/work/unsigned.apk" -I "$JAR" --manifest app/src/main/AndroidManifest.xml -A "$OUT/work/assets" "$OUT/work/res.zip"
javac -nowarn --release 17 -cp "$JAR" -d "$OUT/work/classes" app/src/main/java/com/amberspot/app/MainActivity.java
"$BT/d8" --release --min-api 29 --lib "$JAR" --output "$OUT/work/dex" "$OUT"/work/classes/com/amberspot/app/*.class
(cd "$OUT/work/dex" && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/work/unsigned.apk" "$OUT/work/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then mkdir -p "$(dirname "$KEYSTORE")"; keytool -genkeypair -keystore "$KEYSTORE" -storepass amberspot -keypass amberspot -alias app -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Amber Spot"; fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:amberspot --ks-key-alias app --out "$OUT/AmberSpot.apk" "$OUT/work/aligned.apk"
"$BT/apksigner" verify --verbose "$OUT/AmberSpot.apk" | head -5; ls -lh "$OUT/AmberSpot.apk"
