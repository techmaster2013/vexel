import { test } from "node:test";
import assert from "node:assert/strict";
import { validateDownloadManifest } from "../server/downloads.mjs";

const validGame = {
  id: "sample-game",
  title: "Sample Game",
  version: "1.0.0",
  ageRating: "everyone",
  platforms: ["ios", "ipados"],
  inputSupport: ["touch"],
  entryPoint: "index.html",
  package: {
    format: "zip",
    url: "/downloads/sample-game/1.0.0.zip",
    sizeBytes: 1024,
    sha256: "a".repeat(64)
  }
};
const manifest = (games = [validGame]) => ({
  schemaVersion: 1,
  catalogVersion: "1.0.0",
  games
});

test("accepts a valid Mini download manifest", () => {
  assert.equal(validateDownloadManifest(manifest()).games.length, 1);
});

test("rejects duplicate IDs", () => {
  assert.throws(
    () => validateDownloadManifest(manifest([validGame, validGame])),
    /unique/
  );
});

test("rejects adult age ratings from the Mini catalog", () => {
  assert.throws(
    () => validateDownloadManifest(manifest([{ ...validGame, ageRating: "18+" }])),
    /age rating/
  );
});

test("rejects package paths that escape the downloads directory", () => {
  assert.throws(
    () => validateDownloadManifest(manifest([{
      ...validGame,
      package: { ...validGame.package, url: "/downloads/../private.zip" }
    }])),
    /ZIP package/
  );
});

test("rejects invalid entry points", () => {
  assert.throws(
    () => validateDownloadManifest(manifest([{ ...validGame, entryPoint: "../index.html" }])),
    /entry point/
  );
});
