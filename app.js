// ==========================================
// 1. APPLICATION STATE
// ==========================================
let balData = null;

// ==========================================
// 2. ASYNC DATA LOADER
// ==========================================
async function loadDatabase() {
  try {
    const response = await fetch("./db.json");
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    balData = await response.json();

    renderMandates();
    renderPillars("values");
    renderModuleDropdown();
  } catch (error) {
    console.error("Failed to load db.json:", error);
    const fallbackMsg = `
      <div style="padding: 1.5rem; background: #fee2e2; color: #991b1b; border-radius: 8px; grid-column: 1 / -1;">
        <strong>Unable to load curriculum data.</strong> If you opened <code>index.html</code> directly via <code>file://</code>, please run it through a local server (e.g., VS Code Live Server or <code>npx serve</code>) so <code>fetch('./db.json')</code> is permitted by your browser.
      </div>
    `;
    document.getElementById("mandateContainer").innerHTML = fallbackMsg;
    document.getElementById("modulesDropdownMenu").innerHTML =
      `<li style="padding: 0.75rem; color: #991b1b; font-size: 0.85rem;">Unable to load modules.</li>`;
  }
}

// ==========================================
// 3. DOM RENDERING FUNCTIONS
// ==========================================
function renderMandates() {
  if (!balData) return;
  const container = document.getElementById("mandateContainer");
  container.innerHTML = balData.mandates
    .map(
      (item) => `
      <div class="mandate-item">
        <h3>${item.title}</h3>
        <p>${item.text}</p>
      </div>
    `
    )
    .join("");
}

function renderPillars(tabKey = "values") {
  if (!balData) return;
  const container = document.getElementById("pillarsContainer");
  const dataset =
    tabKey === "objectives"
      ? balData.objectives
      : tabKey === "methodology"
      ? balData.methodology
      : balData.coreValues;

  container.innerHTML = dataset
    .map(
      (item) => `
      <article class="pillar-card">
        <div class="pillar-num">${item.num}</div>
        <h3>${item.title}</h3>
        <p>${item.desc}</p>
      </article>
    `
    )
    .join("");
}

function renderModuleDropdown() {
  if (!balData) return;
  const menu = document.getElementById("modulesDropdownMenu");

  menu.innerHTML = balData.modules
    .map(
      (mod) => `
      <li role="none">
        <button type="button" class="dropdown-item-btn" role="menuitem" data-module="${mod.number}">
          <span class="dropdown-mod-num">${mod.number}</span>
          <span class="dropdown-mod-title">${mod.title}</span>
        </button>
      </li>
    `
    )
    .join("");

  menu.querySelectorAll(".dropdown-item-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModulesDropdown();
      openModuleModal(btn.dataset.module);
    });
  });
}

function setModulesDropdownOpen(isOpen) {
  const btn = document.getElementById("modulesDropdownBtn");
  const menu = document.getElementById("modulesDropdownMenu");
  btn.setAttribute("aria-expanded", String(isOpen));
  menu.hidden = !isOpen;
}

function closeModulesDropdown() {
  setModulesDropdownOpen(false);
}

// ==========================================
// 4. INTERACTIVE MODALS, COUNTDOWN & SCROLL SPY
// ==========================================
function openModuleModal(moduleNumber) {
  if (!balData) return;
  const mod = balData.modules.find((m) => m.number === moduleNumber);
  if (!mod) return;

  const modalBody = document.getElementById("moduleModalBody");
  modalBody.innerHTML = `
    <span class="section-tag">MODULE ${mod.number} • ${mod.stage}</span>
    <h3 class="modal-title">${mod.title}</h3>
    <p>${mod.summary}</p>
    <h4 style="margin-top:1.25rem; font-size:0.9rem; color:var(--navy-900);">KEY SCRIPTURES</h4>
    <div class="scripture-pills">
      ${mod.scriptures.map((s) => `<span class="scripture-pill">${s}</span>`).join("")}
    </div>
    <div class="outcome-box">
      <strong>Expected Formation Outcome:</strong>
      <p style="margin-top:0.35rem; font-size:0.95rem;">${mod.outcome}</p>
    </div>
  `;

  const idx = balData.modules.indexOf(mod);
  const total = balData.modules.length;
  currentModuleIndex = idx;
  document.getElementById("moduleCount").textContent = `Module ${idx + 1} of ${total}`;
  document.getElementById("modulePrev").disabled = idx === 0;
  document.getElementById("moduleNext").disabled = idx === total - 1;
  document.getElementById("moduleModal").querySelector(".modal-dialog").scrollTop = 0;

  document.getElementById("moduleModal").classList.add("open");
}

let currentModuleIndex = 0;

function stepModule(dir) {
  if (!balData) return;
  const next = balData.modules[currentModuleIndex + dir];
  if (next) openModuleModal(next.number);
}

function updateMondayCountdown() {
  const el = document.getElementById("countdownTimer");
  const now = new Date();
  const nextMonday = new Date(now);

  const dayOfWeek = now.getDay();
  const daysUntilMonday = (1 - dayOfWeek + 7) % 7;

  nextMonday.setDate(now.getDate() + daysUntilMonday);
  nextMonday.setHours(20, 30, 0, 0);

  if (now > nextMonday) {
    nextMonday.setDate(nextMonday.getDate() + 7);
  }

  const diff = nextMonday - now;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);

  if (days === 0 && hours === 0 && mins <= 30) {
    el.textContent = "LIVE SOON: Session starts at 8:30 PM on Google Meet!";
  } else {
    el.textContent = `Next Class Starts In: ${days}d ${hours}h ${mins}m`;
  }
}

function setupScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if (!sections.length) return;

  const setActiveLink = (id) => {
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
    });
  };

  // Active section = the last one whose top edge has reached the bottom of the
  // sticky navbar (or the last section once the page is scrolled to the end).
  const update = () => {
    const navbar = document.getElementById("navbar");
    const line = (navbar ? navbar.getBoundingClientRect().bottom : 0) + 2;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    let current = null;
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= line) current = section;
    });
    if (atBottom) current = sections[sections.length - 1];

    setActiveLink(current ? current.id : "");
  };

  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    },
    { passive: true }
  );
  window.addEventListener("resize", update);
  update();
}

// Keep --nav-h / --footer-h in sync with the real navbar and footer heights so
// anchor links scroll sections to just below the sticky navbar instead of
// underneath it (and so the last section can always scroll that far).
function trackLayoutHeights() {
  const items = [
    ["--nav-h", document.getElementById("navbar")],
    ["--footer-h", document.querySelector("footer")]
  ].filter(([, el]) => el);

  const update = () =>
    items.forEach(([name, el]) =>
      document.documentElement.style.setProperty(name, `${el.offsetHeight}px`)
    );

  update();
  window.addEventListener("resize", update);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(update);
    items.forEach(([, el]) => observer.observe(el));
  }
}

// ==========================================
// 5. INITIALIZATION & EVENT LISTENERS
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();

  loadDatabase();
  updateMondayCountdown();
  setInterval(updateMondayCountdown, 60000);
  setupScrollSpy();
  trackLayoutHeights();

  // Back to the Top pill (footer)
  const backToTop = document.getElementById("backToTop");
  if (backToTop) {
    backToTop.addEventListener("click", (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      history.replaceState(null, "", window.location.pathname + window.location.search);
    });
  }

  // Mobile Menu Toggle
  const mobileToggle = document.getElementById("mobileToggle");
  const navLinks = document.getElementById("navLinks");
  mobileToggle.addEventListener("click", () => navLinks.classList.toggle("active"));

  // Pillar Tab Switching
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderPillars(btn.dataset.tab);
    });
  });

  // All 10 Modules Dropdown Toggle & Outside Click Close
  const dropdownBtn = document.getElementById("modulesDropdownBtn");
  const dropdownWrapper = document.getElementById("moduleDropdown");

  dropdownBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isExpanded = dropdownBtn.getAttribute("aria-expanded") === "true";
    setModulesDropdownOpen(!isExpanded);
  });

  document.addEventListener("click", (e) => {
    if (!dropdownWrapper.contains(e.target)) {
      closeModulesDropdown();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (document.getElementById("moduleModal").classList.contains("open")) {
      if (e.key === "ArrowRight") stepModule(1);
      if (e.key === "ArrowLeft") stepModule(-1);
    }
    if (e.key === "Escape") {
      closeModulesDropdown();
      document.getElementById("moduleModal").classList.remove("open");
      document.getElementById("joinModal").classList.remove("open");
    }
  });

  // Modal Controls
  const moduleModal = document.getElementById("moduleModal");
  const joinModal = document.getElementById("joinModal");

  document.getElementById("modulePrev").addEventListener("click", () => stepModule(-1));
  document.getElementById("moduleNext").addEventListener("click", () => stepModule(1));

  // Swipe left/right inside the module popup
  let touchX = null, touchY = null;
  const dialog = moduleModal.querySelector(".modal-dialog");
  dialog.addEventListener("touchstart", (e) => {
    touchX = e.changedTouches[0].clientX;
    touchY = e.changedTouches[0].clientY;
  }, { passive: true });
  dialog.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    touchX = touchY = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) stepModule(dx < 0 ? 1 : -1);
  }, { passive: true });

  document.getElementById("closeModuleModal").addEventListener("click", () => moduleModal.classList.remove("open"));
  document.getElementById("closeJoinModal").addEventListener("click", () => joinModal.classList.remove("open"));

  ["openJoinModalNav", "openJoinModalHero", "openJoinModalBanner"].forEach((id) => {
    document.getElementById(id).addEventListener("click", () => {
      joinModal.classList.add("open");
    });
  });

  [moduleModal, joinModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("open");
    });
  });
});
