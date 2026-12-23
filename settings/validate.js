export const STORAGE_KEY = "flyrank_capstone_settings";

export const LIGHTING_MOODS = Object.freeze(["studio", "aurora", "sunset"]);

export const DEFAULT_SETTINGS = Object.freeze({
  displayName: "Krishna",
  email: "",
  lightingMood: "studio",
  maxDpr: 1.5,
  autoRotateSpeed: 1.0,
  reducedMotion: false
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function parseFiniteNumber(input) {
  if (typeof input === "number") {
    return Number.isFinite(input) ? input : NaN;
  }
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (trimmed === "") {
      return NaN;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
}

export function validateSettings(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const errors = {};

  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  if (displayName.length === 0) {
    errors.displayName = "Display name is required.";
  } else if (displayName.length < 2 || displayName.length > 40) {
    errors.displayName = "Display name must be between 2 and 40 characters.";
  }

  let email = "";
  if (input.email === undefined || input.email === null) {
    email = "";
  } else if (typeof input.email === "string") {
    email = input.email.trim();
    if (email !== "" && !EMAIL_PATTERN.test(email)) {
      errors.email = "Enter a valid email like name@domain.tld with no spaces.";
    }
  } else {
    errors.email = "Email must be a text value.";
  }

  const lightingMood = typeof input.lightingMood === "string" ? input.lightingMood.trim() : "";
  if (!LIGHTING_MOODS.includes(lightingMood)) {
    errors.lightingMood = "Choose studio, aurora, or sunset.";
  }

  const maxDpr = parseFiniteNumber(input.maxDpr);
  if (Number.isNaN(maxDpr) || maxDpr < 1 || maxDpr > 2) {
    errors.maxDpr = "Max DPR must be a finite number between 1 and 2.";
  }

  const autoRotateSpeed = parseFiniteNumber(input.autoRotateSpeed);
  if (Number.isNaN(autoRotateSpeed) || autoRotateSpeed < 0 || autoRotateSpeed > 4) {
    errors.autoRotateSpeed = "Auto-rotate speed must be a finite number between 0 and 4.";
  }

  let reducedMotion = false;
  if (typeof input.reducedMotion === "boolean") {
    reducedMotion = input.reducedMotion;
  } else {
    errors.reducedMotion = "Reduced motion must be true or false.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    value: {
      displayName,
      email,
      lightingMood,
      maxDpr,
      autoRotateSpeed,
      reducedMotion
    }
  };
}

export function parseStoredSettings(rawJson) {
  if (typeof rawJson !== "string" || rawJson.trim() === "") {
    return null;
  }
  try {
    const parsed = JSON.parse(rawJson);
    const result = validateSettings(parsed);
    return result.valid ? result.value : null;
  } catch {
    return null;
  }
}
