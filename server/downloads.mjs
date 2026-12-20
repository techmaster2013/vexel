import { readFile } from "node:fs/promises";

const INPUT_SUPPORT = new Set([
  "touch",
  "keyboard-required",
  "mouse-required",
  "partial",
]);
const PLATFORMS = new Set(["ios", "ipados"]);
const AGE_RATINGS = new Set(["everyone", "teen"]);

export function validateDownloadManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest))
    throw new Error("Download manifest must be an object.");
  if (manifest.schemaVersion !== 1)
    throw new Error("Unsupported download manifest schema version.");
  if (typeof manifest.catalogVersion !== "string" || !manifest.catalogVersion.trim())
    throw new Error("Download manifest needs a catalogVersion.");
  if (!Array.isArray(manifest.games))
    throw new Error("Download manifest games must be an array.");

  const ids = new Set();
  for (const game of manifest.games) {
    if (!game || typeof game !== "object" || Array.isArray(game))
      throw new Error("Each download entry must be an object.");
    if (typeof game.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(game.id) || ids.has(game.id))
      throw new Error("Download entries need unique, lowercase slug IDs.");
    ids.add(game.id);
    if (typeof game.title !== "string" || !game.title.trim())
      throw new Error(`Missing title for ${game.id}.`);
    if (typeof game.version !== "string" || !game.version.trim())
      throw new Error(`Missing version for ${game.id}.`);
    if (!AGE_RATINGS.has(game.ageRating))
      throw new Error(`Unsupported age rating for ${game.id}; only everyone and teen are allowed.`);
    if (!Array.isArray(game.platforms) || !game.platforms.length ||
        game.platforms.some((platform) => !PLATFORMS.has(platform)))
      throw new Error(`Invalid platforms for ${game.id}.`);
    if (!Array.isArray(game.inputSupport) || !game.inputSupport.length ||
        game.inputSupport.some((input) => !INPUT_SUPPORT.has(input)))
      throw new Error(`Invalid input support for ${game.id}.`);
    if (typeof game.entryPoint !== "string" || !game.entryPoint.trim() ||
        game.entryPoint.startsWith("/") || game.entryPoint.split("/").includes(".."))
      throw new Error(`Invalid entry point for ${game.id}.`);

    const pkg = game.package;
    if (!pkg || pkg.format !== "zip" || typeof pkg.url !== "string" ||
        !pkg.url.startsWith("/downloads/") || pkg.url.includes(".."))
      throw new Error(`Invalid ZIP package for ${game.id}.`);
    if (!Number.isSafeInteger(pkg.sizeBytes) || pkg.sizeBytes <= 0)
      throw new Error(`Invalid package size for ${game.id}.`);
    if (typeof pkg.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(pkg.sha256))
      throw new Error(`Invalid SHA-256 checksum for ${game.id}.`);
  }
  return manifest;
}

export async function readDownloadManifest(path) {
  const manifest = JSON.parse(await readFile(path, "utf8"));
  return validateDownloadManifest(manifest);
}
