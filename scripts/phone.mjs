// Runs OwnerPilot on this computer and opens it on an Android phone (or the emulator):
//   node scripts/phone.mjs [path to the app file]
// Needs only Node.js, Docker and Android Studio. Guide: apps/android/README.md
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const site = "http://localhost:3000";
const appId = "app.ownerpilot.test";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function stop(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

function run(command, args, show = false) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    stdio: show ? "inherit" : "pipe",
  });
  return {
    missing: result.error?.code === "ENOENT",
    ok: result.status === 0,
    text: `${result.stdout ?? ""}${result.stderr ?? ""}`,
  };
}

/** Random secrets for this computer only. Kept, or everyone would be signed out. */
function makeSecrets() {
  const file = join(root, ".local", "phone.env");
  if (existsSync(file)) return;
  mkdirSync(join(root, ".local"), { recursive: true });
  const secret = () => randomBytes(32).toString("hex");
  writeFileSync(file, `AUTH_SECRET=${secret()}\nRFQ_AUTH_SECRET=${secret()}\n`);
}

async function startOwnerPilot() {
  if (run("docker", ["info"]).missing) stop("Install Docker Desktop first.");
  if (!run("docker", ["info"]).ok)
    stop(
      "Open Docker Desktop, wait until it says it is running, then try again.",
    );
  console.log("1. Starting OwnerPilot. The first time takes several minutes.");
  const compose = ["compose", "-f", "infra/docker-compose.phone.yml"];
  if (!run("docker", [...compose, "up", "-d", "--build"], true).ok)
    stop(
      "OwnerPilot did not start. If it says port 3000 is taken, stop the other program " +
        "that uses it (an older OwnerPilot: pnpm docker:down).",
    );
  for (let tries = 0; tries < 60; tries++) {
    const page = await fetch(site).catch(() => null);
    if (page?.ok) return;
    await wait(2000);
  }
  stop(`${site} does not answer. See why: docker ${compose.join(" ")} logs`);
}

function findAdb() {
  const name = process.platform === "win32" ? "adb.exe" : "adb";
  const sdks = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA &&
      join(process.env.LOCALAPPDATA, "Android", "Sdk"),
    join(homedir(), "Library", "Android", "sdk"),
    join(homedir(), "Android", "Sdk"),
  ];
  const found = sdks
    .filter(Boolean)
    .map((sdk) => join(sdk, "platform-tools", name))
    .find((path) => existsSync(path));
  if (found) return found;
  if (!run("adb", ["version"]).missing) return "adb";
  stop(
    "Android's adb tool is missing. In Android Studio open Settings > Languages & " +
      "Frameworks > Android SDK > SDK Tools and turn on Android SDK Platform-Tools.",
  );
}

/** The app file named by the person, or the newest one where it usually ends up. */
function findApp() {
  if (process.argv[2]) {
    const file = resolve(process.argv[2]);
    return existsSync(file) ? file : stop(`There is no file ${file}.`);
  }
  const folders = [
    join(root, "apps", "android", "app", "build", "outputs", "apk", "debug"),
    join(homedir(), "Downloads"),
  ];
  return folders
    .filter((folder) => existsSync(folder))
    .flatMap((folder) =>
      readdirSync(folder)
        .filter((name) => /^(app-debug|ownerpilot-test).*\.apk$/i.test(name))
        .map((name) => join(folder, name)),
    )
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}

async function openOnPhones(adb, app) {
  const phones = run(adb, ["devices"])
    .text.split("\n")
    .map((line) => line.trim().split(/\s+/))
    .filter(([, state]) =>
      ["device", "unauthorized", "offline"].includes(state),
    );
  if (!phones.length)
    stop(
      "No phone found. Connect the cable, turn on USB debugging on the phone, or start " +
        "the emulator. Then run this again.",
    );
  for (const [phone, state] of phones) {
    if (state !== "device")
      stop(
        'Unlock the phone, tap "Allow" for USB debugging, then run this again.',
      );
    const on = (...args) => run(adb, ["-s", phone, ...args]);
    if (app) {
      console.log(`2. Installing ${app} on ${phone}.`);
      let result = on("install", "-r", app);
      // Each test version from GitHub has its own key. Only the shell is removed: what
      // people saved is on this computer.
      if (/INSTALL_FAILED_UPDATE_INCOMPATIBLE/.test(result.text)) {
        on("uninstall", appId);
        result = on("install", app);
      }
      if (!result.ok) stop(`It could not be installed:\n${result.text}`);
    } else if (!on("shell", "pm", "path", appId).ok) {
      stop(
        "The app file is missing. Put ownerpilot-test.apk into your Downloads folder, or " +
          "name it: node scripts/phone.mjs C:\\path\\to\\ownerpilot-test.apk",
      );
    }
    if (!on("reverse", "tcp:3000", "tcp:3000").ok)
      stop(
        "The phone could not be linked to this computer. Reconnect the cable.",
      );
    on(
      "shell",
      "monkey",
      "-p",
      appId,
      "-c",
      "android.intent.category.LAUNCHER",
      "1",
    );
    // Crashing takes a moment, and Android does not tell us about it.
    await wait(4000);
    if (!on("shell", "pidof", appId).text.trim())
      stop(
        `OwnerPilot Test closed by itself on ${phone}. See why:\n` +
          `"${adb}" -s ${phone} logcat -d -b crash`,
      );
    console.log(`3. OwnerPilot Test is open on ${phone}.`);
  }
}

makeSecrets();
await startOwnerPilot();
await openOnPhones(findAdb(), findApp());
console.log(
  "\nRun this again each time you connect the cable or restart the computer. To stop: " +
    "docker compose -f infra/docker-compose.phone.yml stop",
);
