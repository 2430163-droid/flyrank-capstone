import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SETTINGS,
  parseStoredSettings,
  validateSettings
} from "./validate.js";

test("accepts valid settings with empty optional email and zero speed", () => {
  const result = validateSettings({
    displayName: "Krishna",
    email: "",
    lightingMood: "aurora",
    maxDpr: 1.5,
    autoRotateSpeed: 0,
    reducedMotion: true
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, {
    displayName: "Krishna",
    email: "",
    lightingMood: "aurora",
    maxDpr: 1.5,
    autoRotateSpeed: 0,
    reducedMotion: true
  });
});

test("accepts default settings and string numeric values including zero", () => {
  assert.equal(validateSettings(DEFAULT_SETTINGS).valid, true);

  const fromStrings = validateSettings({
    displayName: "  Ada  ",
    email: "  ada@example.com  ",
    lightingMood: "sunset",
    maxDpr: "2",
    autoRotateSpeed: "0",
    reducedMotion: false
  });

  assert.equal(fromStrings.valid, true);
  assert.equal(fromStrings.value.displayName, "Ada");
  assert.equal(fromStrings.value.email, "ada@example.com");
  assert.equal(fromStrings.value.maxDpr, 2);
  assert.equal(fromStrings.value.autoRotateSpeed, 0);
});

test("rejects multiple invalid fields matching the drill example", () => {
  const result = validateSettings({
    displayName: "   ",
    email: "bad-email",
    lightingMood: "neon",
    maxDpr: 3,
    autoRotateSpeed: -1,
    reducedMotion: true
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.displayName);
  assert.ok(result.errors.email);
  assert.ok(result.errors.lightingMood);
  assert.ok(result.errors.maxDpr);
  assert.ok(result.errors.autoRotateSpeed);
  assert.equal(result.errors.reducedMotion, undefined);
});

test("enforces displayName trimmed length bounds (2 to 40)", () => {
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, displayName: "A" }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, displayName: "  A  " }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, displayName: "AB" }).valid, true);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, displayName: "a".repeat(40) }).valid, true);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, displayName: "a".repeat(41) }).valid, false);
});

test("validates optional email format and rejects spaces", () => {
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, email: "   " }).valid, true);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, email: "a b@example.com" }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, email: "user@domain" }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, email: "user@domain.c" }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, email: "user@domain.co" }).valid, true);
});

test("rejects invalid lightingMood values", () => {
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, lightingMood: "studio" }).valid, true);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, lightingMood: "neon" }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, lightingMood: "" }).valid, false);
});

test("enforces maxDpr bounds (1 to 2) and rejects NaN, Infinity, and blanks", () => {
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, maxDpr: 1 }).valid, true);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, maxDpr: 2 }).valid, true);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, maxDpr: 0.9 }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, maxDpr: 2.1 }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, maxDpr: NaN }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, maxDpr: Infinity }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, maxDpr: "" }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, maxDpr: null }).valid, false);
});

test("enforces autoRotateSpeed bounds (0 to 4) and rejects NaN and Infinity", () => {
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, autoRotateSpeed: 0 }).valid, true);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, autoRotateSpeed: 4 }).valid, true);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, autoRotateSpeed: -0.1 }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, autoRotateSpeed: 4.1 }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, autoRotateSpeed: NaN }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, autoRotateSpeed: Infinity }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, autoRotateSpeed: -Infinity }).valid, false);
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, autoRotateSpeed: "" }).valid, false);
});

test("rejects non-boolean reducedMotion", () => {
  assert.equal(validateSettings({ ...DEFAULT_SETTINGS, reducedMotion: "true" }).valid, false);
});

test("parseStoredSettings safely handles missing, corrupt, and invalid JSON", () => {
  assert.equal(parseStoredSettings(null), null);
  assert.equal(parseStoredSettings(""), null);
  assert.equal(parseStoredSettings("{not valid json"), null);
  assert.equal(parseStoredSettings(JSON.stringify({ displayName: "X" })), null);

  const valid = parseStoredSettings(JSON.stringify(DEFAULT_SETTINGS));
  assert.deepEqual(valid, DEFAULT_SETTINGS);
});
