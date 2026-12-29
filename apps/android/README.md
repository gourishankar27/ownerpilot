# OwnerPilot for Android

A small app that shows the web app full screen with Chrome (a
[Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity)).
There is one OwnerPilot for every phone, and sharing, the camera and speaking a job work as
they do in Chrome. Nothing is stored in the app itself.

## Test it on your phone or the emulator

The test version is called **OwnerPilot Test**. It opens `http://localhost:3000`, and the USB
cable leads that address to your computer, so nothing has to be online.

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), Node.js and
Android Studio on the computer.

1. Get the app file. On GitHub open **Actions > Android**, pick the newest run, download
   `ownerpilot-test-version` and unpack it into your Downloads folder. Or build it here with
   `./gradlew assembleDebug` (Windows: `gradlew.bat assembleDebug`).
2. On the phone, open **Settings > About phone** and tap **Build number** seven times. Then
   turn on **USB debugging** in **Developer options**. For the emulator, start it from
   Android Studio's Device Manager instead.
3. Connect the cable and tap **Allow** on the phone.
4. Open Docker Desktop. Then, in the folder of this repository:

   ```
   node scripts/phone.mjs
   ```

It starts OwnerPilot with its own empty database, installs the app and opens it. The first
time takes several minutes. Run it again each time you connect the cable. What you type in is
kept in Docker on your computer.

To try the AI helper, add `ANTHROPIC_API_KEY=...` to `.local/phone.env` and run it again. That
file never goes to GitHub.

A thin bar with the address shows on top in the test version. It goes away once the app is
online, because Chrome can then check that the app and the site belong together.

## Make the version for Google Play

This needs the web app online first, on its final address.

1. Make a signing key, once, and keep it and its passwords somewhere safe outside this
   folder. Never commit it. Android Studio does this under **Build > Generate Signed App
   Bundle**.
2. Build with the real address:

   ```
   ./gradlew bundleRelease -Pownerpilot.address=https://app.example.com
   ```

3. In the Play Console, turn on Play App Signing and copy the SHA-256 fingerprints of the app
   signing key and your upload key. Put both into `ANDROID_CERTIFICATES` on the web server,
   with a comma between them.
4. Install the app from a Play test track. When the address bar is gone, the two are linked.

Raise `versionCode` in `app/build.gradle.kts` for every upload. `applicationId` can never
change after the first one.
