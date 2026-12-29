# OwnerPilot for Android

A small app that shows the web app full screen with Chrome (a
[Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity)).
There is one OwnerPilot for every phone, and sharing, the camera and speaking a job work as
they do in Chrome. Nothing is stored in the app itself.

## Test it on your phone or the emulator

The test version is called **OwnerPilot Test**. It opens `http://localhost:3000`, and the USB
cable leads that address to your computer, so nothing has to be online.

1. Get the app file. On GitHub open **Actions > Android**, pick the newest run and download
   `ownerpilot-test-version`. Or build it here with `./gradlew assembleDebug`
   (Windows: `gradlew.bat assembleDebug`), then look in `app/build/outputs/apk/debug`.
2. Start OwnerPilot on your computer (`pnpm docker:up`, see the
   [deployment guide](../../docs/deployment.md#self-hosted-mode-windows-first)).
3. On the phone, open **Settings > About phone** and tap **Build number** seven times. Then
   turn on **USB debugging** in **Developer options**, connect the cable and tap **Allow**.
4. Install the app and lead the address through the cable:

   ```
   adb install -r app-debug.apk
   adb reverse tcp:3000 tcp:3000
   ```

   `adb` comes with Android Studio, in `%LOCALAPPDATA%\Android\Sdk\platform-tools` on
   Windows. Run the second line again each time you connect the cable.

A thin bar with the address shows on top in the test version. It goes away once the app is
online, because Chrome can then check that the app and the site belong together.

If a new test version does not install, remove the old one first: each one made on GitHub is
signed with its own throwaway key.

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
