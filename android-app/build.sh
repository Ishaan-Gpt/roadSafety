#!/bin/bash
set -e
export JAVA_HOME=$HOME/workspace/tools/jdk ANDROID_HOME=$HOME/workspace/tools/android-sdk PATH=$HOME/workspace/tools/jdk/bin:$PATH
BT=$ANDROID_HOME/build-tools/34.0.0; JAR=$ANDROID_HOME/platforms/android-34/android.jar
cd "$(dirname "$0")"; rm -rf build; mkdir -p build/classes build/dex
$BT/aapt2 link -o build/unsigned.apk -I $JAR --manifest app/src/main/AndroidManifest.xml --java build/gen app/src/main/res/values/*.xml 2>/dev/null || $BT/aapt2 link -o build/unsigned.apk -I $JAR --manifest app/src/main/AndroidManifest.xml
$JAVA_HOME/bin/javac -source 17 -target 17 -cp $JAR -d build/classes app/src/main/java/com/amberspot/app/MainActivity.java
$BT/d8 --lib $JAR --output build/dex build/classes/com/amberspot/app/*.class
cd build/dex && zip -q ../unsigned.apk classes.dex && cd ../..
$BT/zipalign -f 4 build/unsigned.apk build/aligned.apk
[ -f build/debug.keystore ] || $JAVA_HOME/bin/keytool -genkeypair -keystore build/debug.keystore -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Amber Spot,O=CodeKrafters,C=IN"
$BT/apksigner sign --ks build/debug.keystore --ks-pass pass:android --key-pass pass:android --out AmberSpot.apk build/aligned.apk
$BT/apksigner verify --verbose AmberSpot.apk
cp AmberSpot.apk ../AmberSpot.apk; ls -lh AmberSpot.apk ../AmberSpot.apk
