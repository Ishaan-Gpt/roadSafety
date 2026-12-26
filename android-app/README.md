# Amber Spot for Android

The app opens on the proof camera. All pages are packed inside, so it opens with no signal, and the photo reader runs on the phone.

What the phone adds to the website:
- a signing key made in the phone's own key store, which cannot be copied out
- the light sensor, GPS and GPS time
- a note when the phone reports a made-up position, or when its clock does not match GPS time
- sealed photos are sent as files, because chat apps often squeeze pictures and that would break the seal

Android 10 or newer. It has not been tried on a real phone yet: the pages inside it were tested in a browser with a stand-in for the phone (`node scripts/check-app.mjs`). It asks for the camera and the position, and nothing else. It sends nothing anywhere by itself.

Build it with `build.sh` (Google's command-line tools, no Gradle). The signing key is made outside this repository and is never committed.
