const DEFAULT_LANGUAGE = "en",
  DEFAULT_TRIGGER_KEY = "none",
  DEFAULT_DBLCLICK_IN_POPUP = false,
  DEFAULT_CONTEXT_MENU_ENABLED = true,
  IS_HISTORY_ENABLED_BY_DEFAULT = true,
  SAVE_STATUS = document.querySelector("#save-status"),
  SAVE_OPTIONS_BUTTON = document.querySelector("#save-btn"),
  RESET_OPTIONS_BUTTON = document.querySelector("#reset-btn"),
  CLEAR_HISTORY_BUTTON = document.querySelector("#clear-history-btn"),
  DOWNLOAD_HISTORY_BUTTON = document.querySelector("#download-history-btn"),
  TRIGGER_KEY_SELECT = document.querySelector("#popup-dblclick-key"),
  IN_POPUP_ROW = document.querySelector("#popup-dblclick-in-popup-row"),
  CONTEXT_MENU_CHECKBOX = document.querySelector("#context-menu-checkbox"),
  NO_LOOKUP_WARNING = document.querySelector("#no-lookup-warning"),
  OS_MAC = "mac",
  KEY_COMMAND = "Command",
  KEY_META = "meta";

function saveOptions(e) {
  browser.storage.local
    .set({
      language: document.querySelector("#language-selector").value,
      interaction: {
        dblClick: {
          key: document.querySelector("#popup-dblclick-key").value,
          inPopup: document.querySelector("#popup-dblclick-in-popup").checked,
        },
        contextMenu: {
          enabled: CONTEXT_MENU_CHECKBOX.checked,
        },
      },
      history: {
        enabled: document.querySelector("#store-history-checkbox").checked,
      },
    })
    .then(showSaveStatusAnimation);

  e.preventDefault();
}

function restoreOptions() {
  let storageItem = browser.storage.local.get();

  storageItem.then((results) => {
    let language = results.language,
      interaction = results.interaction || {},
      history = results.history || { enabled: IS_HISTORY_ENABLED_BY_DEFAULT },
      definitions = results.definitions || {};

    document.querySelector("#language-selector").value =
      language || DEFAULT_LANGUAGE;

    document.querySelector("#popup-dblclick-key").value =
      (interaction.dblClick && interaction.dblClick.key) || DEFAULT_TRIGGER_KEY;
    document.querySelector("#popup-dblclick-in-popup").checked =
      interaction.dblClick?.inPopup ?? DEFAULT_DBLCLICK_IN_POPUP;
    CONTEXT_MENU_CHECKBOX.checked =
      interaction.contextMenu?.enabled ?? DEFAULT_CONTEXT_MENU_ENABLED;
    updateInPopupVisibility();
    updateNoLookupWarning();

    document.querySelector("#store-history-checkbox").checked = history.enabled;
    document.querySelector("#num-words-in-history").innerText =
      Object.keys(definitions).length;
  });
}

// The in-popup override only matters when page double-clicks are restricted
function updateInPopupVisibility() {
  IN_POPUP_ROW.hidden = TRIGGER_KEY_SELECT.value === DEFAULT_TRIGGER_KEY;
}

function updateNoLookupWarning() {
  NO_LOOKUP_WARNING.hidden =
    TRIGGER_KEY_SELECT.value !== "disabled" || CONTEXT_MENU_CHECKBOX.checked;
}

function csvEscape(value) {
  return /[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

function downloadHistory(e) {
  let fileContent = "Word,Definition\n";
  let storageItem = browser.storage.local.get("definitions");
  let anchorTag = document.querySelector("#download-history-link");

  storageItem.then((results) => {
    let definitions = results.definitions || {};

    for (const [word, meaning] of Object.entries(definitions)) {
      fileContent += `${csvEscape(word)},${csvEscape(meaning)}\n`;
    }

    anchorTag.href = globalThis.URL.createObjectURL(
      new Blob([fileContent], {
        type: "text/csv",
      }),
    );

    anchorTag.dispatchEvent(new MouseEvent("click"));
    globalThis.URL.revokeObjectURL(anchorTag.href);
  });

  e.preventDefault();
}

function resetOptions(e) {
  browser.storage.local
    .set({
      language: DEFAULT_LANGUAGE,
      interaction: {
        dblClick: {
          key: DEFAULT_TRIGGER_KEY,
          inPopup: DEFAULT_DBLCLICK_IN_POPUP,
        },
        contextMenu: {
          enabled: DEFAULT_CONTEXT_MENU_ENABLED,
        },
      },
      history: {
        enabled: IS_HISTORY_ENABLED_BY_DEFAULT,
      },
    })
    .then(restoreOptions);

  e.preventDefault();
}

function clearHistory(e) {
  browser.storage.local.set({ definitions: {} }).then(restoreOptions);
  e.preventDefault();
}

function showSaveStatusAnimation() {
  SAVE_STATUS.style.setProperty("transition", "opacity 0s ease-out");
  SAVE_STATUS.style.opacity = 1;
  globalThis.setTimeout(function () {
    SAVE_STATUS.style.setProperty("transition", "opacity 0.4s ease-out");
    SAVE_STATUS.style.opacity = 0;
  }, 1500);
}

document.addEventListener("DOMContentLoaded", restoreOptions);
TRIGGER_KEY_SELECT.addEventListener("change", () => {
  updateInPopupVisibility();
  updateNoLookupWarning();
});
CONTEXT_MENU_CHECKBOX.addEventListener("change", updateNoLookupWarning);

CLEAR_HISTORY_BUTTON.addEventListener("click", clearHistory);
DOWNLOAD_HISTORY_BUTTON.addEventListener("click", downloadHistory);

SAVE_OPTIONS_BUTTON.addEventListener("click", saveOptions);
RESET_OPTIONS_BUTTON.addEventListener("click", resetOptions);

if (globalThis.navigator.platform.toLowerCase().includes(OS_MAC)) {
  document.getElementById("popup-dblclick-key-ctrl").textContent = KEY_COMMAND;
  document.getElementById("popup-dblclick-key-ctrl").value = KEY_META;
}
