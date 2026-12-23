import {
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  parseStoredSettings,
  validateSettings
} from "./validate.js";

const FIELD_ORDER = [
  "displayName",
  "email",
  "lightingMood",
  "maxDpr",
  "autoRotateSpeed",
  "reducedMotion"
];

const form = document.getElementById("settings-form");
const statusBox = document.getElementById("status-summary");
const resetBtn = document.getElementById("reset-btn");

const controls = {
  displayName: document.getElementById("displayName"),
  email: document.getElementById("email"),
  lightingMood: document.getElementById("lightingMood"),
  maxDpr: document.getElementById("maxDpr"),
  autoRotateSpeed: document.getElementById("autoRotateSpeed"),
  reducedMotion: document.getElementById("reducedMotion")
};

const errorNodes = {
  displayName: document.getElementById("displayName-error"),
  email: document.getElementById("email-error"),
  lightingMood: document.getElementById("lightingMood-error"),
  maxDpr: document.getElementById("maxDpr-error"),
  autoRotateSpeed: document.getElementById("autoRotateSpeed-error"),
  reducedMotion: document.getElementById("reducedMotion-error")
};

const touchedFields = new Set();
let hasSubmitted = false;

function setStatus(message, tone = "neutral", errorMessages = []) {
  statusBox.className = "status-box";
  if (tone === "success") {
    statusBox.classList.add("status-box--success");
  } else if (tone === "error") {
    statusBox.classList.add("status-box--error");
  }

  const children = [];
  const summaryText = document.createElement("span");
  summaryText.textContent = message;
  children.push(summaryText);

  if (errorMessages.length > 0) {
    const list = document.createElement("ul");
    list.className = "status-box__list";
    for (const msg of errorMessages) {
      const item = document.createElement("li");
      item.textContent = msg;
      list.appendChild(item);
    }
    children.push(list);
  }

  statusBox.replaceChildren(...children);
}

function setFieldError(name, message) {
  const control = controls[name];
  const errorNode = errorNodes[name];
  const hintId = name + "-hint";
  const errorId = name + "-error";

  if (message) {
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-describedby", hintId + " " + errorId);
    errorNode.textContent = message;
    errorNode.hidden = false;
  } else {
    control.removeAttribute("aria-invalid");
    control.setAttribute("aria-describedby", hintId);
    errorNode.textContent = "";
    errorNode.hidden = true;
  }
}

function clearAllErrors() {
  for (const name of FIELD_ORDER) {
    setFieldError(name, "");
  }
}

function applySettingsToForm(values) {
  controls.displayName.value = values.displayName;
  controls.email.value = values.email;
  controls.lightingMood.value = values.lightingMood;
  controls.maxDpr.value = String(values.maxDpr);
  controls.autoRotateSpeed.value = String(values.autoRotateSpeed);
  controls.reducedMotion.checked = Boolean(values.reducedMotion);
}

function readFormValues() {
  return {
    displayName: controls.displayName.value,
    email: controls.email.value,
    lightingMood: controls.lightingMood.value,
    maxDpr: controls.maxDpr.value,
    autoRotateSpeed: controls.autoRotateSpeed.value,
    reducedMotion: controls.reducedMotion.checked
  };
}

function loadInitialSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      applySettingsToForm(DEFAULT_SETTINGS);
      setStatus("Using default settings.");
      return;
    }
    const parsed = parseStoredSettings(raw);
    if (parsed) {
      applySettingsToForm(parsed);
      setStatus("Loaded saved settings from this browser.");
      return;
    }
    applySettingsToForm(DEFAULT_SETTINGS);
    setStatus("Saved settings were unreadable, so defaults are shown.", "error");
  } catch {
    applySettingsToForm(DEFAULT_SETTINGS);
    setStatus("Local storage is unavailable. Using default settings.");
  }
}

for (const name of FIELD_ORDER) {
  const control = controls[name];
  const eventName = control.tagName === "SELECT" || control.type === "checkbox" ? "change" : "input";

  control.addEventListener(eventName, () => {
    if (!hasSubmitted && !touchedFields.has(name)) {
      return;
    }
    const result = validateSettings(readFormValues());
    setFieldError(name, result.valid ? "" : (result.errors[name] || ""));
  });

  control.addEventListener("blur", () => {
    touchedFields.add(name);
    const result = validateSettings(readFormValues());
    setFieldError(name, result.valid ? "" : (result.errors[name] || ""));
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  hasSubmitted = true;

  const result = validateSettings(readFormValues());
  if (!result.valid) {
    const orderedMessages = [];
    let firstInvalid = null;

    for (const name of FIELD_ORDER) {
      const msg = result.errors[name] || "";
      setFieldError(name, msg);
      if (msg) {
        orderedMessages.push(msg);
        if (!firstInvalid) {
          firstInvalid = controls[name];
        }
      }
    }

    const countLabel = orderedMessages.length === 1 ? "1 error" : orderedMessages.length + " errors";
    setStatus("Please fix " + countLabel + " before saving:", "error", orderedMessages);

    if (firstInvalid) {
      firstInvalid.focus();
    }
    return;
  }

  clearAllErrors();
  applySettingsToForm(result.value);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result.value));
    setStatus("Settings saved to this browser for " + result.value.displayName + ".", "success");
  } catch {
    setStatus("Settings are valid, but this browser blocked saving to local storage.", "error");
  }
});

resetBtn.addEventListener("click", () => {
  touchedFields.clear();
  hasSubmitted = false;
  clearAllErrors();
  applySettingsToForm(DEFAULT_SETTINGS);
  setStatus("Reset to default settings. Click Save Settings to store them.");
});

loadInitialSettings();
