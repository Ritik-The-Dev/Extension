const list = document.getElementById("list");
const searchInput = document.getElementById("search");

let currentFilter = "all";
let searchQuery = "";

const icons = {
  star: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M12 17.3L18.2 21l-1.6-7L22 9.3l-7.2-.6L12 2 9.2 8.7 2 9.3l5.4 4.7-1.6 7z"
    stroke="currentColor" stroke-width="1.5"/>
  </svg>`,

  starFilled: `<svg width="16" height="16" viewBox="0 0 24 24" fill="#facc15">
    <path d="M12 17.3L18.2 21l-1.6-7L22 9.3l-7.2-.6L12 2 9.2 8.7 2 9.3l5.4 4.7-1.6 7z"/>
  </svg>`,

  delete: `<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none">
    <path d="M3 6h18M8 6v14m8-14v14M5 6l1-2h12l1 2"/>
  </svg>`,

  brain: `<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" fill="none">
    <path d="M9 2a4 4 0 0 0-4 4v1a3 3 0 0 0 0 6v3a4 4 0 0 0 8 0v-3a3 3 0 0 0 0-6V6a4 4 0 0 0-4-4z"/>
  </svg>`,
};

// 🔥 LOAD
function load() {
  chrome.storage.local.get(["highlights"], (res) => {
    let data = res.highlights || [];

    // filter
    if (currentFilter === "starred") {
      data = data.filter((item) => item.starred);
    }

    // search
    if (searchQuery) {
      data = data.filter(
        (item) =>
          item.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.url.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    render(data.reverse());
  });
}

// 🎯 RENDER
function render(data) {
  list.innerHTML = "";

  if (data.length === 0) {
    list.innerHTML = "<div class='empty'>No highlights</div>";
    return;
  }

  data.forEach((item, index) => {
    const div = document.createElement("div");
    div.className = "card";

    if (item.starred) div.classList.add("starred");

    div.innerHTML = `
      <div class="meta">${formatSite(item.url)}</div>
      <div class="text">${item.text}</div>

      <div class="actions">
        <button class="btn star">
  ${item.starred ? icons.starFilled : icons.star}
</button>
        <button class="btn summarize">Summarize</button>
        <button class="btn delete">Delete</button>
      </div>

      <div class="summary hidden"></div>
    `;

    // ⭐ star toggle
    div
      .querySelector(".star")
      .addEventListener("click", () => toggleStar(item.id));

    // ❌ delete
    div
      .querySelector(".delete")
      .addEventListener("click", () => deleteItem(item.id));

    // 🧠 summarize
    div
      .querySelector(".summarize")
      .addEventListener("click", () =>
        summarize(item.text, div.querySelector(".summary")),
      );

    // 🔥 expand on click
    div.querySelector(".text").addEventListener("click", () => {
      div.querySelector(".text").classList.toggle("expanded");
    });

    list.appendChild(div);
  });
}

// ⭐ toggle
function toggleStar(id) {
  chrome.storage.local.get(["highlights"], (res) => {
    const data = res.highlights || [];

    const updated = data.map((item) =>
      item.id === id ? { ...item, starred: !item.starred } : item,
    );

    chrome.storage.local.set({ highlights: updated }, load);
  });
}

// ❌ delete
function deleteItem(id) {
  chrome.storage.local.get(["highlights"], (res) => {
    const data = res.highlights || [];

    const updated = data.filter((item) => item.id !== id);

    chrome.storage.local.set({ highlights: updated }, load);
  });
}

// 🧠 summarize
async function summarize(text, el) {
  el.classList.remove("hidden");
  el.classList.add("bold");
  el.innerText = "Summarizing...";

  try {
    const res = await fetch("http://localhost:5000/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    const data = await res.json();
    el.innerText = data.summary;
  } catch {
    el.innerText = "Error generating summary";
  }
}

// 🔍 search
searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  load();
});

// 🔘 filters
document.getElementById("filter-all").onclick = () => {
  currentFilter = "all";
  updateFilterUI("all");
  load();
};

document.getElementById("filter-starred").onclick = () => {
  currentFilter = "starred";
  updateFilterUI("starred");
  load();
};

function updateFilterUI(type) {
  document
    .querySelectorAll(".filter")
    .forEach((btn) => btn.classList.remove("active"));

  if (type === "all") {
    document.getElementById("filter-all").classList.add("active");
  } else {
    document.getElementById("filter-starred").classList.add("active");
  }
}
// 🧹 delete all
document.getElementById("delete-all").onclick = () => {
  showDeleteConfirm();
};

function showDeleteConfirm() {
  document.getElementById("confirm-modal").classList.remove("hidden");
}

document.getElementById("cancel-delete").onclick = () => {
  document.getElementById("confirm-modal").classList.add("hidden");
};

document.getElementById("confirm-delete").onclick = () => {
  const includeStarred = document.getElementById("include-starred").checked;

  chrome.storage.local.get(["highlights"], (res) => {
    let data = res.highlights || [];  

    if (!includeStarred) {
      data = data.filter((item) => item.starred);
    } else {
      data = [];
    }

    chrome.storage.local.set({ highlights: data }, load);
  });

  document.getElementById("confirm-modal").classList.add("hidden");
};

// 🌐 clean site name
function formatSite(url) {
  try {
    const u = new URL(url);
    return u.hostname.replace("www.", "");
  } catch {
    return "unknown";
  }
}

load();
