const STORAGE_KEY = "flyrank-settings";
const NOTE_LIMIT = 240;

const DEFAULTS = {
  displayName: "",
  email: "",
  portfolioUrl: "",
  timezone: "",
  motion: "",
  studioModel: "",
  note: "",
  updates: false,
};

const FIELDS = [
  { name: "displayName", id: "display-name", label: "Display name" },
  { name: "email", id: "email", label: "Email" },
  { name: "portfolioUrl", id: "portfolio-url", label: "Portfolio URL" },
  { name: "timezone", id: "timezone", label: "Timezone" },
  { name: "motion", id: "motion", label: "Motion" },
  { name: "studioModel", id: "studio-model", label: "Default 3D model" },
  { name: "note", id: "note", label: "Note" },
];

const form = document.querySelector("#settings-form");
const errorSummary = document.querySelector("#error-summary");
const errorList = document.querySelector("#error-list");
const statusEl = document.querySelector("#form-status");
const noteInput = document.querySelector("#note");
const noteCount = document.querySelector("#note-count");
const saveBtn = document.querySelector("#save-btn");
const revertBtn = document.querySelector("#revert-btn");

let saved = loadSaved();
let submitted = false;

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULTS, ...parsed, updates: Boolean(parsed.updates) };
  } catch {
    return { ...DEFAULTS };
  }
}

function readForm() {
  const data = new FormData(form);
  return {
    displayName: String(data.get("displayName") || ""),
    email: String(data.get("email") || ""),
    portfolioUrl: String(data.get("portfolioUrl") || ""),
    timezone: String(data.get("timezone") || ""),
    motion: String(data.get("motion") || ""),
    studioModel: String(data.get("studioModel") || ""),
    note: String(data.get("note") || ""),
    updates: data.get("updates") === "on",
  };
}

function applyValues(values) {
  form.elements.displayName.value = values.displayName;
  form.elements.email.value = values.email;
  form.elements.portfolioUrl.value = values.portfolioUrl;
  form.elements.timezone.value = values.timezone;
  form.elements.studioModel.value = values.studioModel;
  form.elements.note.value = values.note;
  form.elements.updates.checked = values.updates;

  const motion = form.elements.motion;
  for (const radio of motion) {
    radio.checked = radio.value === values.motion;
  }
  updateNoteCount();
}

function validators() {
  return {
    displayName(value) {
      const name = value.trim();
      if (!name) return "Enter a display name.";
      if (name.length < 2) return "Use at least 2 characters.";
      if (name.length > 40) return "Keep the name to 40 characters or fewer.";
      if (!/^[\p{L}][\p{L}\s'.-]{0,39}$/u.test(name)) {
        return "Use letters, spaces, hyphens, or apostrophes.";
      }
      return "";
    },
    email(value) {
      const email = value.trim();
      if (!email) return "Enter an email address.";
      if (email.length > 120) return "Keep the email to 120 characters or fewer.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return "Enter an email like name@example.com.";
      }
      return "";
    },
    portfolioUrl(value) {
      const url = value.trim();
      if (!url) return "";
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          return "Use an http or https link.";
        }
      } catch {
        return "Enter a full URL, including https://.";
      }
      return "";
    },
    timezone(value) {
      return value ? "" : "Choose a timezone.";
    },
    motion(value) {
      return value ? "" : "Choose a motion preference.";
    },
    studioModel(value) {
      return value ? "" : "Choose a default 3D model.";
    },
    note(value) {
      if (value.length > NOTE_LIMIT) {
        return `Keep the note to ${NOTE_LIMIT} characters or fewer.`;
      }
      return "";
    },
  };
}

function fieldControl(name) {
  if (name === "motion") {
    return (
      form.querySelector('input[name="motion"]:checked') ||
      form.querySelector('input[name="motion"]')
    );
  }
  return form.elements[name];
}

function fieldWrapper(name) {
  const control = fieldControl(name);
  return control.closest(".field");
}

function clearErrors() {
  for (const field of FIELDS) {
    const error = document.querySelector(`#${field.id}-error`);
    const wrapper = fieldWrapper(field.name);
    error.hidden = true;
    error.textContent = "";
    wrapper.classList.remove("is-invalid");
    if (field.name === "motion") {
      for (const radio of form.elements.motion) {
        radio.removeAttribute("aria-invalid");
        radio.setAttribute("aria-describedby", "motion-hint");
      }
    } else {
      const control = form.elements[field.name];
      control.removeAttribute("aria-invalid");
      const described = control.getAttribute("aria-describedby") || "";
      control.setAttribute(
        "aria-describedby",
        described
          .split(" ")
          .filter((id) => id && id !== `${field.id}-error`)
          .join(" ")
      );
    }
  }
  errorList.replaceChildren();
  errorSummary.hidden = true;
}

function showError(field, message) {
  const error = document.querySelector(`#${field.id}-error`);
  const wrapper = fieldWrapper(field.name);
  error.hidden = false;
  error.textContent = message;
  wrapper.classList.add("is-invalid");

  if (field.name === "motion") {
    for (const radio of form.elements.motion) {
      radio.setAttribute("aria-invalid", "true");
      radio.setAttribute("aria-describedby", "motion-hint motion-error");
    }
    return;
  }

  const control = form.elements[field.name];
  control.setAttribute("aria-invalid", "true");
  const described = new Set(
    (control.getAttribute("aria-describedby") || "").split(" ").filter(Boolean)
  );
  described.add(`${field.id}-error`);
  control.setAttribute("aria-describedby", [...described].join(" "));
}

function validate(values) {
  const checks = validators();
  const errors = [];
  for (const field of FIELDS) {
    const message = checks[field.name](values[field.name]);
    if (message) errors.push({ ...field, message });
  }
  return errors;
}

function renderSummary(errors, { focus = false } = {}) {
  errorList.replaceChildren();
  for (const error of errors) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `#${error.id}`;
    link.textContent = `${error.label}: ${error.message}`;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      fieldControl(error.name).focus();
    });
    item.append(link);
    errorList.append(item);
  }
  errorSummary.hidden = false;
  if (focus) errorSummary.focus();
}

function hideStatus() {
  statusEl.hidden = true;
  statusEl.textContent = "";
}

function showStatus(message) {
  statusEl.hidden = false;
  statusEl.textContent = message;
  statusEl.focus();
}

function updateNoteCount() {
  const length = noteInput.value.length;
  noteCount.textContent = `${length} / ${NOTE_LIMIT}`;
  noteCount.classList.toggle("is-near", length >= NOTE_LIMIT - 20);
}

function persist(values) {
  const clean = {
    ...values,
    displayName: values.displayName.trim(),
    email: values.email.trim(),
    portfolioUrl: values.portfolioUrl.trim(),
    note: values.note.trim(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  saved = clean;
  return clean;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  hideStatus();
  clearErrors();

  const values = readForm();
  submitted = true;
  const errors = validate(values);
  if (errors.length) {
    for (const error of errors) showError(error, error.message);
    renderSummary(errors, { focus: true });
    saveBtn.textContent = "Save settings";
    return;
  }

  persist(values);
  applyValues(saved);
  saveBtn.textContent = "Saved";
  showStatus("Settings saved on this device.");
  window.setTimeout(() => {
    saveBtn.textContent = "Save settings";
  }, 1600);
});

revertBtn.addEventListener("click", () => {
  submitted = false;
  applyValues(saved);
  clearErrors();
  hideStatus();
  showStatus(localStorage.getItem(STORAGE_KEY) ? "Reverted to your last saved settings." : "Cleared unsaved changes.");
  saveBtn.textContent = "Save settings";
});

function refreshErrors() {
  if (!submitted) return;
  clearErrors();
  const errors = validate(readForm());
  for (const error of errors) showError(error, error.message);
  if (errors.length) renderSummary(errors);
}

function onEdit() {
  updateNoteCount();
  refreshErrors();
}

form.addEventListener("input", onEdit);
form.addEventListener("change", onEdit);

applyValues(saved);
if (localStorage.getItem(STORAGE_KEY)) {
  statusEl.hidden = false;
  statusEl.textContent = "Loaded your saved settings.";
}
