// ==========================================
// 1. APPLICATION STATE
// ==========================================
let balData = null;
let modulesExpanded = false;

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

    // Render initial sections once data arrives (modules stay collapsed until clicked)
    renderMandates();
    renderPillars("values");
  } catch (error) {
    console.error("Failed to load db.json:", error);
    const fallbackMsg = `
      <div style="padding: 1.5rem; background: #fee2e2; color: #991b1b; border-radius: 8px; grid-column: 1 / -1;">
        <strong>Unable to load curriculum data.</strong> If you opened <code>index.html</code> directly via <code>file://</code>, please run it through a local server (e.g., VS Code Live Server or <code>npx serve</code>) so <code>fetch('./db.json')</code> is permitted by your browser.
      </div>
    `;
    document.getElementById("mandateContainer").innerHTML = fallbackMsg;
    const modulesContainer = document.getElementById("modulesContainer");
    modulesContainer.hidden = false;
    modulesContainer.innerHTML = fallbackMsg;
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

function renderModules(stageFilter = "All") {
  if (!balData) return;
  const container = document.getElementById("modulesContainer");
  container.hidden = !modulesExpanded;
  if (!modulesExpanded) return;

  const filtered =
    stageFilter === "All"
      ? balData.modules
      : balData.modules.filter((mod) => mod.stage === stageFilter);

  container.innerHTML = filtered
    .map(
      (mod) => `
      <article class="module-card">
        <div>
          <div class="module-meta">
            <span class="module-badge">MODULE ${mod.number}</span>
            <span class="module-stage">${mod.stage}</span>
          </div>
          <h3>${mod.title}</h3>
          <p>${mod.summary}</p>
        </div>
        <button class="module-link" data-module="${mod.number}">
          View Scriptures &amp; Outcome &rarr;
        </button>
      </article>
    `
    )
    .join("");

  container.querySelectorAll(".module-link").forEach((btn) => {
    btn.addEventListener("click", () => openModuleModal(btn.dataset.module));
  });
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

  document.getElementById("moduleModal").classList.add("open");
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
      const isMatch = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", isMatch);
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible.length > 0) {
        setActiveLink(visible[0].target.id);
      }
    },
    {
      rootMargin: "-80px 0px -55% 0px",
      threshold: [0.1, 0.25, 0.5]
    }
  );

  sections.forEach((section) => observer.observe(section));

  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY < sections[0].offsetTop - 140) {
        navLinks.forEach((link) => link.classList.remove("active"));
      }
    },
    { passive: true }
  );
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

  // Curriculum Stage Filtering & Collapsible 10 Modules Toggle
  const soloBtn = document.querySelector('.filter-pill[data-stage="All"]');
  const modulesContainer = document.getElementById("modulesContainer");

  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      const stage = pill.dataset.stage;
      const isAlreadyActive = pill.classList.contains("active");

      if (stage === "All" && isAlreadyActive && modulesExpanded) {
        modulesExpanded = false;
        pill.classList.remove("active");
        soloBtn.setAttribute("aria-expanded", "false");
        modulesContainer.hidden = true;
        return;
      }

      modulesExpanded = true;
      soloBtn.setAttribute("aria-expanded", "true");
      document.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      renderModules(stage);
    });
  });

  // Modal Controls
  const moduleModal = document.getElementById("moduleModal");
  const joinModal = document.getElementById("joinModal");

  document.getElementById("closeModuleModal").addEventListener("click", () => moduleModal.classList.remove("open"));
  document.getElementById("closeJoinModal").addEventListener("click", () => joinModal.classList.remove("open"));

  ["openJoinModalNav", "openJoinModalHero", "openJoinModalBanner"].forEach((id) => {
    document.getElementById(id).addEventListener("click", () => {
      document.getElementById("joinForm").hidden = false;
      document.getElementById("joinSuccess").hidden = true;
      joinModal.classList.add("open");
    });
  });

  [moduleModal, joinModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("open");
    });
  });

  document.getElementById("joinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    e.target.hidden = true;
    document.getElementById("joinSuccess").hidden = false;
  });
});