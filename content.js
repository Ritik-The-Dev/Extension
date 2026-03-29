let selectedText = "";

// ✅ ONLY ONE EVENT LISTENER
document.addEventListener("mouseup", (e) => {
  // ❌ IGNORE clicks on popup
  if (e.target.id === "highlight-popup") return;

  const text = window.getSelection().toString().trim();

  if (text.length > 0) {
    selectedText = text;
    showSavePopup();
  } else {
    removeExistingPopup();
  }
});

// ✅ SAVE FUNCTION
function saveHighlight(text) {
  console.log("SAVE FUNCTION CALLED", text);
  if (!text) return console.log("No text to save");

  chrome.storage.local.get(["highlights"], (res) => {
    const highlights = res.highlights || [];

    const newItem = {
      id: Date.now(),
      text,
      url: window.location.href,
      site: window.location.hostname,
      starred: false,
    };

    highlights.push(newItem);

    chrome.storage.local.set({ highlights }, () => {
      console.log("Saved:", newItem);
      showToast("✅ Saved!");
    });
  });
}

// ✅ POPUP UI (clean + stable)
function showSavePopup() {
  removeExistingPopup();

  const selection = window.getSelection();
  if (!selection.rangeCount) return;

  const rect = selection.getRangeAt(0).getBoundingClientRect();

  const popup = document.createElement("div");
  popup.id = "highlight-popup";
  popup.innerText = "💾 Save";

  Object.assign(popup.style, {
    position: "fixed",
    top: `${rect.top - 50}px`,
    left: `${rect.left + rect.width / 2}px`,
    transform: "translateX(-50%)",
    background: "linear-gradient(135deg, #2563eb, #7c3aed)",
    color: "#fff",
    padding: "10px 16px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: "500",
    cursor: "pointer",
    zIndex: 999999,
    boxShadow: "0 8px 25px rgba(0,0,0,0.25)",
    transition: "all 0.2s ease",
  });

  // ✅ FIX: prevent losing selection on click
  popup.onmousedown = (e) => e.preventDefault();

  // ✅ Hover effect (NOW correctly scoped)
  popup.onmouseenter = () => (popup.style.background = "#333");
  popup.onmouseleave = () => (popup.style.background = "#111");
  popup.onmouseenter = () => {
    popup.style.transform = "translateX(-50%) scale(1.05)";
  };

  popup.onmouseleave = () => {
    popup.style.transform = "translateX(-50%) scale(1)";
  };
  const textToSave = selectedText;

  popup.onclick = () => {
    console.log("Saving:", textToSave);
    saveHighlight(textToSave);
    window.getSelection().removeAllRanges();
    popup.remove();
  };

  document.body.appendChild(popup);
}

// ✅ REMOVE POPUP
function removeExistingPopup() {
  const existing = document.getElementById("highlight-popup");
  if (existing) existing.remove();
}

function showToast(msg) {
  const t = document.createElement("div");

  t.innerText = msg;

  Object.assign(t.style, {
    position: "fixed",
    bottom: "30px",
    left: "50%",
    transform: "translateX(-50%) scale(0.9)",
    background: "linear-gradient(135deg, #22c55e, #16a34a)",
    color: "#fff",
    padding: "12px 20px",
    borderRadius: "999px",
    fontSize: "14px",
    zIndex: 999999,
    opacity: "0",
    transition: "all 0.3s ease",
  });

  document.body.appendChild(t);

  setTimeout(() => {
    t.style.opacity = "1";
    t.style.transform = "translateX(-50%) scale(1)";
  }, 50);

  setTimeout(() => t.remove(), 2000);
}
