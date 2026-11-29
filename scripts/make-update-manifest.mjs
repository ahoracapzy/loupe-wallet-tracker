// Builds the folder that gets uploaded to the update server:
//   <out>/Loupe_<version>_x64-setup.exe          (the installer)
//   <out>/latest.json                            (what the app reads to learn about new versions)
// Usage: node scripts/make-update-manifest.mjs <built-files-folder> <tag, e.g. v1.1.0> <https://base/url> [out-folder]
import fs from "node:fs";
import path from "node:path";

const [dir, tag, baseUrlRaw, out = "update-out"] = process.argv.slice(2);
if (!dir || !tag || !baseUrlRaw) {
  console.error("Usage: node scripts/make-update-manifest.mjs <folder> <tag> <base-url> [out]");
  process.exit(1);
}
const baseUrl = baseUrlRaw.replace(/\/+$/, "");
const version = tag.replace(/^v/, "");

// The tag must match the version inside the app, or the app would offer the wrong thing.
const conf = JSON.parse(fs.readFileSync("src-tauri/tauri.conf.json", "utf8"));
if (conf.version !== version) {
  console.error(`Tag ${tag} does not match the app version ${conf.version} in src-tauri/tauri.conf.json.`);
  process.exit(1);
}

function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)],
  );
}
const files = walk(dir);
const installer = files.find((f) => f.endsWith("-setup.exe"));
const sigFile = installer && files.find((f) => f === `${installer}.sig`);
if (!installer || !sigFile) {
  console.error("Could not find the installer (-setup.exe) and its .sig file. Is the signing key set in GitHub?");
  process.exit(1);
}

fs.mkdirSync(out, { recursive: true });
const publicName = `Loupe_${version}_x64-setup.exe`;
fs.copyFileSync(installer, path.join(out, publicName));

// What people see in the "update available" bar: RELEASE_NOTES, else release-notes.txt, else just the version.
let notes = process.env.RELEASE_NOTES;
if (!notes && fs.existsSync("release-notes.txt")) notes = fs.readFileSync("release-notes.txt", "utf8").trim();
const manifest = {
  version,
  notes: notes || `Loupe ${version}`,
  pub_date: new Date().toISOString(),
  platforms: {
    "windows-x86_64": {
      signature: fs.readFileSync(sigFile, "utf8").trim(),
      url: `${baseUrl}/${publicName}`,
    },
  },
};
fs.writeFileSync(path.join(out, "latest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`Ready: ${publicName} + latest.json (version ${version})`);
