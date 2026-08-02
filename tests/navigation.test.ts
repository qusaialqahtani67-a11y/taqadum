import assert from "node:assert/strict";
import test from "node:test";
import { resolveAgentPageLanguage, saatBackHref } from "../lib/agents/navigation.ts";
import { gatCanonicalPath, saatTrackPathForLocale } from "../lib/tracks/redirects.ts";

test("legacy GAT routes resolve to one canonical locale-preserving page", () => {
  assert.equal(gatCanonicalPath("en"), "/en/gat");
  assert.equal(gatCanonicalPath("ar"), "/ar/gat");
});

test("the retired agent catalog redirects into the matching SAAT track", () => {
  assert.equal(saatTrackPathForLocale("en"), "/en/saat-en");
  assert.equal(saatTrackPathForLocale("ar"), "/ar/saat-ar");
});

test("SAAT agent language is explicit and invalid values fall back safely", () => {
  assert.equal(resolveAgentPageLanguage("en", "ar"), "en");
  assert.equal(resolveAgentPageLanguage("ar", "en"), "ar");
  assert.equal(resolveAgentPageLanguage("invalid", "ar"), "ar");
  assert.equal(resolveAgentPageLanguage(undefined, "en"), "en");
});

test("agent back links return to the selected SAAT language track", () => {
  assert.equal(saatBackHref("en", "en"), "/en/saat-en");
  assert.equal(saatBackHref("en", "ar"), "/en/saat-ar");
  assert.equal(saatBackHref("ar", "en"), "/ar/saat-en");
  assert.equal(saatBackHref("ar", "ar"), "/ar/saat-ar");
});
