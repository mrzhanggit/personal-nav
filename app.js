/* ==========================================================================
   CHENGBIN INDEX · Magazine Navigation Engine (v3)
   100% lossless rendering of live links.json (12 categories, 31 links)
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE_THEME = "chengbin_nav_theme_v3";
  const STORAGE_PINS = "chengbin_nav_pins_v3";
  const STORAGE_RECENT = "chengbin_nav_recent_v3";

  const SVG_SUN = `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`;
  const SVG_MOON = `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>`;

  const WINGS = [
    {
      id: "reading",
      folio: "SECTION 01 · 思想书房与年度特刊",
      title: "思想书房与文章精选",
      subtitle: "深度交互精读、方法论手册与年度特刊",
      art: null,
      layout: "lead",
      darkSpread: false,
      warmSpread: false,
      categories: ["精读书房", "文章库"],
      atlasClass: "seg-reading",
      atlasLabel: "精读与文章"
    },
    {
      id: "history",
      folio: "SECTION 02 · 文明与历史长卷",
      bannerKicker: "CHAPTER II · ATLAS OF CIVILIZATIONS",
      title: "跨越千年的文明地图",
      subtitle: "从吴军文明史、文艺复兴四城到八大帝国交互年表",
      art: "assets/art/nav_art_history.jpg",
      artAlt: "古典黄铜浑仪、罗盘与文艺复兴穹顶油画",
      layout: "split",
      darkSpread: false,
      warmSpread: true,
      categories: ["吴军系列", "世界历史", "文明的故事 · 跨卷专题", "文明的故事 · 文艺复兴", "历史时间线"],
      atlasClass: "seg-history",
      atlasLabel: "文明与历史"
    },
    {
      id: "atelier",
      folio: "SECTION 03 · 暗夜跨页 · AI 与编程工坊",
      bannerKicker: "CHAPTER III · AI & CRAFT ATELIER",
      title: "与工具共舞的实战工坊",
      subtitle: "Claude Code、命令行进阶、Python 30 课与 Git 修炼之旅",
      art: "assets/art/nav_art_atelier.jpg",
      artAlt: "黄铜银行家台灯、钢笔与几何多面体油画",
      layout: "gallery",
      darkSpread: true,
      warmSpread: false,
      categories: ["AI 工具课程", "编程学习"],
      atlasClass: "seg-atelier",
      atlasLabel: "AI 与编程"
    },
    {
      id: "salon",
      folio: "SECTION 04 · 声音、语言与工作台",
      bannerKicker: "CHAPTER IV · VOICES & WORKBENCH",
      title: "播客沙龙与个人数字仪盘",
      subtitle: "投资大师金句、图像记词与每日资产及习惯复盘",
      art: "assets/art/nav_art_cabinet.jpg",
      artAlt: "黑胶唱机、金怀表与热浓缩咖啡油画",
      layout: "split",
      darkSpread: false,
      warmSpread: false,
      categories: ["播客", "英语学习", "个人工具"],
      atlasClass: "seg-salon",
      atlasLabel: "播客与工具"
    }
  ];

  let allCategoriesMap = new Map();
  let flatLinks = [];
  let activeWing = "all";
  let searchQuery = "";
  let currentSerendipityItem = null;
  let lastFocusedEl = null;
  let pinnedUrls = loadJSON(STORAGE_PINS, []);
  let recentHistory = loadJSON(STORAGE_RECENT, []);

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function resolveUrl(rawUrl) {
    if (!rawUrl) return "#";
    if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
    const isLocal = location.hostname === "127.0.0.1" || location.hostname === "localhost" || location.protocol === "file:";
    return isLocal ? "https://chengbin.vip/personal-nav/" + rawUrl.replace(/^\//, "") : rawUrl;
  }

  function formatPublisherLabel(rawUrl) {
    if (!/^https?:\/\//i.test(rawUrl)) return "chengbin.vip · 站内专题";
    try {
      const host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
      if (host === "chengbin.vip") return "chengbin.vip · 站内馆藏";
      if (host.endsWith(".chengbin.vip")) return host;
      if (host.endsWith("github.io")) return "GitHub 精读专刊";
      if (host.endsWith("agentos-app.net")) return "独立交互专题";
      if (host.endsWith("workbuddy.link")) return "离线归档文库";
      if (host.endsWith("qwenwork.host")) return "互动实验工坊";
      return host;
    } catch (_) {
      return "馆藏站点";
    }
  }

  function escapeHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function highlightText(text, query) {
    const safe = escapeHtml(text);
    if (!query) return safe;
    const escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(`(${escapedQ})`, "gi"), '<mark class="search-hl">$1</mark>');
  }

  // Theme management (Unified inline SVG icons!)
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME) || "light";
    document.documentElement.setAttribute("data-theme", saved);
    updateThemeBtn(saved);
  }
  function updateThemeBtn(theme) {
    const btn = document.getElementById("themeToggleBtn");
    if (!btn) return;
    btn.innerHTML = theme === "dark" ? `${SVG_SUN}<span class="desktop-label">暖纸</span>` : `${SVG_MOON}<span class="desktop-label">暗夜</span>`;
    btn.setAttribute("aria-label", theme === "dark" ? "切换暖纸浅色模式" : "切换黑曜石暗夜模式");
  }
  document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
    const curr = document.documentElement.getAttribute("data-theme") || "light";
    const next = curr === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_THEME, next);
    updateThemeBtn(next);
  });

  // Info popover with aria-expanded sync
  const infoBtn = document.getElementById("infoPopoverBtn");
  const infoPop = document.getElementById("infoPopover");
  function setInfoOpen(open) {
    infoPop?.classList.toggle("open", open);
    infoBtn?.setAttribute("aria-expanded", String(open));
  }
  infoBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setInfoOpen(!infoPop?.classList.contains("open"));
  });
  document.addEventListener("click", (e) => {
    if (infoPop?.classList.contains("open") && !infoPop.contains(e.target) && e.target !== infoBtn) {
      setInfoOpen(false);
    }
  });

  // Mobile expandable search toggle with aria-expanded sync
  const mobileSearchTrigger = document.getElementById("mobileSearchTrigger");
  const mobileSearchRow = document.getElementById("mobileSearchRow");
  const mobileSearchWrap = document.getElementById("mobileSearchWrap");
  const mobileSearchInput = document.getElementById("mobileSearchInput");
  const mobileClearBtn = document.getElementById("mobileClearSearch");

  function openMobileSearch() {
    mobileSearchRow?.classList.add("open");
    mobileSearchTrigger?.setAttribute("aria-expanded", "true");
    mobileSearchInput?.focus();
  }
  mobileSearchTrigger?.addEventListener("click", () => {
    const isOpen = mobileSearchRow?.classList.toggle("open");
    mobileSearchTrigger.setAttribute("aria-expanded", String(Boolean(isOpen)));
    if (isOpen) mobileSearchInput?.focus();
  });

  // Hero "全部馆藏 ↓" resets any active filter first
  document.getElementById("heroAllBtn")?.addEventListener("click", () => {
    if (activeWing !== "all" || searchQuery) {
      activeWing = "all";
      renderControls();
      setSearch("");
    }
    setTimeout(() => {
      document.getElementById("wing-reading")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 30);
  });

  // Track recent visits
  function recordVisit(rawUrl) {
    const item = flatLinks.find((l) => l.url === rawUrl);
    if (!item) return;
    recentHistory = [{ url: item.url, ts: Date.now() }, ...recentHistory.filter((x) => x.url !== item.url)].slice(0, 8);
    saveJSON(STORAGE_RECENT, recentHistory);
    renderHeroPicks();
    renderControls();
  }

  function toggleStar(url) {
    if (pinnedUrls.includes(url)) {
      pinnedUrls = pinnedUrls.filter((x) => x !== url);
    } else {
      pinnedUrls = [url, ...pinnedUrls];
    }
    saveJSON(STORAGE_PINS, pinnedUrls);
    renderControls();
    renderPinned();
    renderMainWings();
    updateModalStarBtn();
  }

  // P1-10 FIX: Clean semantic non-redundant Hero Quick-Access tags
  function renderHeroPicks() {
    const container = document.getElementById("heroPicksGrid");
    const labelEl = document.getElementById("heroPicksLabel");
    if (!container) return;

    const defaults = [
      { url: "https://mrzhanggit.github.io/cjg-reading/", badge: "旗舰精读 · 思维训练" },
      { url: "https://rwh.chengbin.vip", badge: "大师金句 · 投资播客" },
      { url: "https://mrzhanggit.github.io/asset-dashboard/", badge: "每日仪盘 · 资产追踪" }
    ];

    let picks = [];
    if (recentHistory.length > 0) {
      if (labelEl) labelEl.textContent = "继续阅读 & 高频直达";
      recentHistory.slice(0, 3).forEach((r) => {
        const found = flatLinks.find((l) => l.url === r.url);
        if (found) picks.push({ ...found, badge: `最近翻阅 · ${found.category}` });
      });
    } else if (labelEl) {
      labelEl.textContent = "高频直达 & 编辑精选";
    }

    defaults.forEach((d) => {
      if (picks.length < 3 && !picks.some((p) => p.url === d.url)) {
        const found = flatLinks.find((l) => l.url === d.url);
        if (found) picks.push({ ...found, badge: d.badge });
      }
    });

    container.innerHTML = picks
      .map(
        (p) => `
      <a class="pick-mini" href="${resolveUrl(p.url)}" target="_blank" rel="noopener" data-track-url="${escapeHtml(p.url)}">
        <span class="pick-mini-tag">${escapeHtml(p.badge)}</span>
        <span class="pick-mini-title">${escapeHtml(p.title)}</span>
        <span class="pick-mini-sub">${escapeHtml(p.subtitle)}</span>
      </a>`
      )
      .join("");

    container.querySelectorAll("[data-track-url]").forEach((a) => {
      a.addEventListener("click", () => recordVisit(a.getAttribute("data-track-url")));
    });
  }

  function renderControls() {
    const pillsEl = document.getElementById("deptPills");
    const atlasTrack = document.getElementById("atlasTrack");
    const catChipsEl = document.getElementById("catIndexChips");
    const total = flatLinks.length || 1;

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = (l) => !q || `${l.title} ${l.subtitle || ""} ${l.tag || ""} ${l.category}`.toLowerCase().includes(q);
    const totalMatchedAll = flatLinks.filter(matchesSearch).length;

    const wingCounts = WINGS.map((w) => {
      const fullCount = flatLinks.filter((l) => w.categories.includes(l.category)).length;
      const count = q ? flatLinks.filter((l) => w.categories.includes(l.category) && matchesSearch(l)).length : fullCount;
      return { ...w, count, fullCount, pct: Math.round((fullCount / total) * 100) };
    });

    const starCount = pinnedUrls.map((u) => flatLinks.find((l) => l.url === u)).filter((l) => l && matchesSearch(l)).length;
    const recentCount = recentHistory.map((r) => flatLinks.find((l) => l.url === r.url)).filter((l) => l && matchesSearch(l)).length;

    if (pillsEl) {
      pillsEl.innerHTML =
        `<button class="dept-pill ${activeWing === "all" ? "active" : ""}" data-wing="all" type="button" role="tab" aria-selected="${activeWing === "all"}">全部馆藏 <span class="pill-count tabular">${q ? totalMatchedAll : total}</span></button>` +
        wingCounts
          .map(
            (w) =>
              `<button class="dept-pill ${activeWing === w.id ? "active" : ""} ${q && w.count === 0 ? "dimmed" : ""}" data-wing="${w.id}" type="button" role="tab" aria-selected="${activeWing === w.id}">${w.atlasLabel} <span class="pill-count tabular">${w.count}</span></button>`
          )
          .join("") +
        `<button class="dept-pill ${activeWing === "starred" ? "active" : ""} ${q && starCount === 0 ? "dimmed" : ""}" data-wing="starred" type="button" role="tab" aria-selected="${activeWing === "starred"}">★ 收藏 <span class="pill-count tabular">${starCount}</span></button>` +
        (recentCount > 0 || activeWing === "recent"
          ? `<button class="dept-pill ${activeWing === "recent" ? "active" : ""}" data-wing="recent" type="button" role="tab" aria-selected="${activeWing === "recent"}">⏱ 最近 <span class="pill-count tabular">${recentCount}</span></button>`
          : "");

      pillsEl.querySelectorAll(".dept-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeWing = btn.getAttribute("data-wing");
          renderControls();
          renderMainWings();
        });
      });
    }

    if (atlasTrack) {
      atlasTrack.innerHTML = wingCounts
        .map((w) => `<div class="atlas-seg ${w.atlasClass}" style="width:${(w.fullCount / total) * 100}%" title="${w.atlasLabel}：${w.fullCount} 篇 (${w.pct}%)"></div>`)
        .join("");
    }

    if (catChipsEl) {
      const chipHtml = [];
      WINGS.forEach((w) => {
        w.categories.forEach((catName) => {
          const cat = allCategoriesMap.get(catName);
          if (!cat) return;
          chipHtml.push(
            `<button type="button" class="cat-chip" data-jump-cat="${catSafeId(catName)}">
              <span class="cat-chip-dot ${w.atlasClass}"></span>
              <span>${escapeHtml(catName)}</span>
              <span class="cat-chip-n tabular">${cat.links.length}</span>
            </button>`
          );
        });
      });
      catChipsEl.innerHTML = chipHtml.join("");
      catChipsEl.querySelectorAll("[data-jump-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const catId = btn.getAttribute("data-jump-cat");
          if (activeWing !== "all" || searchQuery) {
            activeWing = "all";
            setSearch("");
          }
          setTimeout(() => {
            document.getElementById(catId)?.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 40);
        });
      });
    }
  }

  function renderPinned() {
    const section = document.getElementById("pinnedSection");
    const strip = document.getElementById("pinnedStrip");
    if (!section || !strip) return;

    const pinnedItems = pinnedUrls.map((u) => flatLinks.find((l) => l.url === u)).filter(Boolean);
    if (pinnedItems.length === 0 || searchQuery.trim() !== "" || activeWing === "starred") {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    strip.innerHTML =
      `<span class="pinned-label">★ 置顶收藏</span>` +
      pinnedItems
        .map(
          (item) => `
        <span class="pinned-pill">
          <a href="${resolveUrl(item.url)}" target="_blank" rel="noopener" data-track-url="${escapeHtml(item.url)}">${escapeHtml(item.title)} ↗</a>
          <button type="button" class="pinned-unstar" data-star-url="${escapeHtml(item.url)}" aria-label="移除收藏">×</button>
        </span>`
        )
        .join("");

    strip.querySelectorAll("[data-star-url]").forEach((b) => b.addEventListener("click", () => toggleStar(b.getAttribute("data-star-url"))));
    strip.querySelectorAll("[data-track-url]").forEach((a) => a.addEventListener("click", () => recordVisit(a.getAttribute("data-track-url"))));
  }

  // P0-2 FIX: Flagship Collector's Card for Section 01 Lead (Zero stretched white void!)
  function buildFlagshipCardHtml(item, q) {
    const isStarred = pinnedUrls.includes(item.url);
    const folioNum = String(item.globalIndex).padStart(2, "0");
    const pubLabel = formatPublisherLabel(item.url);
    // Extract concise reading capabilities from subtitle if separated by '·' or '+'
    const rawSub = item.subtitle || "";
    const parts = rawSub.split("·");
    const leadSummary = parts[0]?.trim() || rawSub;
    const featurePills = parts[1] ? parts[1].split("+").map((s) => s.trim()).filter(Boolean) : ["章节导读卡", "划线批注", "全文检索"];

    return `
      <article class="mag-card flagship-card accent-top" data-nav-card data-raw-url="${escapeHtml(item.url)}">
        <span class="flagship-watermark" aria-hidden="true">${folioNum}</span>
        <div>
          <div class="card-top-row">
            <div class="card-index-wrap">
              <span class="card-folio-num tabular">${folioNum}</span>
              ${item.tag ? `<span class="card-tag-pill">${highlightText(item.tag, q)}</span>` : ""}
            </div>
            <button type="button" class="star-btn ${isStarred ? "starred" : ""}" data-star-url="${escapeHtml(item.url)}" aria-label="${isStarred ? "取消置顶收藏" : "收藏置顶"}">${isStarred ? "★" : "☆"}</button>
          </div>
          <a class="card-link-area" href="${resolveUrl(item.url)}" target="_blank" rel="noopener" title="${escapeHtml(item.url)}" data-track-url="${escapeHtml(item.url)}">
            <span class="kicker" style="margin-top:6px;">FLAGSHIP READING · 旗舰交互精读</span>
            <h4 class="card-headline">${highlightText(item.title, q)}</h4>
            <p class="card-desc">${highlightText(leadSummary, q)}</p>
          </a>
          <div class="flagship-features">
            ${featurePills
              .map(
                (feat, idx) =>
                  `<div class="flagship-feat-row"><span class="flagship-feat-num tabular">0${idx + 1}</span><span>${escapeHtml(feat)}</span></div>`
              )
              .join("")}
          </div>
        </div>
        <div class="card-foot">
          <span>${escapeHtml(pubLabel)}</span>
          <span class="card-open-hint">进入精读书房 ↗</span>
        </div>
      </article>`;
  }

  function buildCardHtml(item, q, extraClass) {
    const isStarred = pinnedUrls.includes(item.url);
    const isAccent = item.url.includes("future-ai-magazine") || item.url.includes("satoshis-armor-magazine");
    const folioNum = String(item.globalIndex).padStart(2, "0");
    const pubLabel = formatPublisherLabel(item.url);

    // P0-3 FIX: Strip card puts star button cleanly inside right-hand action cluster!
    if (extraClass === "strip-card") {
      return `
        <article class="mag-card strip-card ${isAccent ? "accent-top" : ""}" data-nav-card data-raw-url="${escapeHtml(item.url)}">
          <div class="strip-main">
            <div class="card-top-row" style="margin-bottom:4px;">
              <div class="card-index-wrap">
                <span class="card-folio-num tabular">${folioNum}</span>
                ${item.tag ? `<span class="card-tag-pill">${highlightText(item.tag, q)}</span>` : ""}
              </div>
            </div>
            <a class="card-link-area" href="${resolveUrl(item.url)}" target="_blank" rel="noopener" title="${escapeHtml(item.url)}" data-track-url="${escapeHtml(item.url)}">
              <h4 class="card-headline">${highlightText(item.title, q)}</h4>
              <p class="card-desc">${highlightText(item.subtitle || "", q)}</p>
            </a>
          </div>
          <div class="card-foot">
            <button type="button" class="star-btn ${isStarred ? "starred" : ""}" data-star-url="${escapeHtml(item.url)}" aria-label="${isStarred ? "取消置顶收藏" : "收藏置顶"}">${isStarred ? "★" : "☆"}</button>
            <span>${escapeHtml(pubLabel)}</span>
            <span class="card-open-hint">翻阅 ↗</span>
          </div>
        </article>`;
    }

    return `
      <article class="mag-card ${isAccent ? "accent-top" : ""} ${extraClass || ""}" data-nav-card data-raw-url="${escapeHtml(item.url)}">
        <div>
          <div class="card-top-row">
            <div class="card-index-wrap">
              <span class="card-folio-num tabular">${folioNum}</span>
              ${item.tag ? `<span class="card-tag-pill">${highlightText(item.tag, q)}</span>` : ""}
            </div>
            <button type="button" class="star-btn ${isStarred ? "starred" : ""}" data-star-url="${escapeHtml(item.url)}" aria-label="${isStarred ? "取消置顶收藏" : "收藏置顶"}">${isStarred ? "★" : "☆"}</button>
          </div>
          <a class="card-link-area" href="${resolveUrl(item.url)}" target="_blank" rel="noopener" title="${escapeHtml(item.url)}" data-track-url="${escapeHtml(item.url)}">
            <h4 class="card-headline">${highlightText(item.title, q)}</h4>
            <p class="card-desc">${highlightText(item.subtitle || "", q)}</p>
          </a>
        </div>
        <div class="card-foot">
          <span>${escapeHtml(pubLabel)}</span>
          <span class="card-open-hint">翻阅 ↗</span>
        </div>
      </article>`;
  }

  function catSafeId(name) {
    return "cat-" + encodeURIComponent(name).replace(/%/g, "");
  }

  function buildCatBlock(cat, q, gridClass, cardExtraClass) {
    return `
      <div class="cat-group" id="${catSafeId(cat.name)}" data-cat-name="${escapeHtml(cat.name)}">
        <div class="cat-group-head">
          <h3 class="cat-group-name">${escapeHtml(cat.name)}</h3>
          <span class="cat-group-count tabular">${cat.links.length} 篇</span>
        </div>
        <div class="${gridClass}">
          ${cat.links.map((item) => buildCardHtml(item, q, cardExtraClass)).join("")}
        </div>
      </div>`;
  }

  function bindCardEvents(root) {
    root.querySelectorAll("[data-star-url]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleStar(btn.getAttribute("data-star-url"));
      });
    });
    root.querySelectorAll("[data-track-url]").forEach((a) => {
      a.addEventListener("click", () => recordVisit(a.getAttribute("data-track-url")));
    });
  }

  function renderMainWings() {
    const root = document.getElementById("wingsContainer");
    const emptyEl = document.getElementById("emptyState");
    const heroEl = document.getElementById("hero");
    const atlasBox = document.getElementById("atlasBarBox");
    const searchStatusEl = document.getElementById("searchStatusBar");
    const searchStatusText = document.getElementById("searchStatusText");
    if (!root) return;

    const rawQ = searchQuery.trim();
    const q = rawQ.toLowerCase();

    // P1-9 FIX: Hide Hero AND collapse 12-Category Atlas during active search so results sit immediately at top!
    heroEl?.classList.toggle("compact-hidden", rawQ.length > 0);
    atlasBox?.classList.toggle("hidden-on-search", rawQ.length > 0);

    if (activeWing === "starred" || activeWing === "recent") {
      const sourceItems =
        activeWing === "starred"
          ? pinnedUrls.map((u) => flatLinks.find((l) => l.url === u)).filter(Boolean)
          : recentHistory.map((r) => flatLinks.find((l) => l.url === r.url)).filter(Boolean);

      const matched = sourceItems.filter((l) => !q || `${l.title} ${l.subtitle || ""} ${l.tag || ""} ${l.category}`.toLowerCase().includes(q));
      if (searchStatusEl) searchStatusEl.classList.toggle("visible", rawQ.length > 0);
      if (searchStatusText) searchStatusText.textContent = `检索「${rawQ}」命中 ${matched.length} 篇馆藏`;

      if (matched.length === 0) {
        root.innerHTML = "";
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;
      const heading = activeWing === "starred" ? "★ 我的星标收藏" : "⏱ 最近翻阅记录";
      root.innerHTML = `
        <section class="wing-section">
          <div class="container">
            <div class="wing-folio"><span class="wing-folio-tag">${heading}</span><span class="tabular">${matched.length} 篇</span></div>
            <div class="cards-grid ${matched.length >= 3 ? "cols-3" : ""}">
              ${matched.map((item) => buildCardHtml(item, rawQ, "")).join("")}
            </div>
          </div>
        </section>`;
      bindCardEvents(root);
      return;
    }

    let totalMatched = 0;
    const htmlParts = [];

    WINGS.forEach((wing) => {
      if (activeWing !== "all" && activeWing !== wing.id) return;

      const wingCats = wing.categories
        .map((name) => allCategoriesMap.get(name))
        .filter(Boolean)
        .map((c) => ({
          name: c.name,
          links: c.links.filter((l) => !q || `${l.title} ${l.subtitle || ""} ${l.tag || ""} ${c.name}`.toLowerCase().includes(q))
        }))
        .filter((c) => c.links.length > 0);

      if (wingCats.length === 0) return;
      const wingLinkCount = wingCats.reduce((acc, c) => acc + c.links.length, 0);
      totalMatched += wingLinkCount;

      const spreadClass = wing.darkSpread ? "wing-section wing-dark" : wing.warmSpread ? "wing-section wing-warm" : "wing-section";

      let bannerHtml = "";
      if (!q && wing.art) {
        if (wing.layout === "split") {
          bannerHtml = `
            <div class="wing-banner-split">
              <img src="${wing.art}" alt="${wing.artAlt}" decoding="async" />
              <div class="wing-banner-copy">
                <span class="kicker">${wing.bannerKicker || wing.folio}</span>
                <h2>${wing.title}</h2>
                <p>${wing.subtitle}</p>
              </div>
            </div>`;
        } else {
          bannerHtml = `
            <div class="wing-banner-gallery accent-top">
              <div>
                <span class="kicker">${wing.bannerKicker || wing.folio}</span>
                <h2>${wing.title}</h2>
                <p>${wing.subtitle}</p>
              </div>
              <img src="${wing.art}" alt="${wing.artAlt}" decoding="async" />
            </div>`;
        }
      }

      let bodyHtml = "";
      if (wing.id === "reading" && !q && wingCats.length === 2) {
        const leadCat = wingCats[0];
        const articlesCat = wingCats[1];
        bodyHtml = `
          <div class="lead-spread-grid">
            <div class="lead-feature-col" id="${catSafeId(leadCat.name)}" data-cat-name="${escapeHtml(leadCat.name)}">
              <div class="cat-group-head">
                <h3 class="cat-group-name">${escapeHtml(leadCat.name)}</h3>
                <span class="cat-group-count tabular">旗舰精读</span>
              </div>
              ${leadCat.links.map((item) => buildFlagshipCardHtml(item, rawQ)).join("")}
            </div>
            <div id="${catSafeId(articlesCat.name)}" data-cat-name="${escapeHtml(articlesCat.name)}">
              <div class="cat-group-head">
                <h3 class="cat-group-name">${escapeHtml(articlesCat.name)}</h3>
                <span class="cat-group-count tabular">${articlesCat.links.length} 篇</span>
              </div>
              <div class="cards-grid">
                ${articlesCat.links.map((item) => buildCardHtml(item, rawQ, "")).join("")}
              </div>
            </div>
          </div>`;
      } else if (wing.id === "history" && !q) {
        const parts = [];
        const byName = new Map(wingCats.map((c) => [c.name, c]));
        if (byName.has("吴军系列")) parts.push(buildCatBlock(byName.get("吴军系列"), rawQ, "cards-grid cols-3", ""));
        if (byName.has("世界历史") && byName.has("文明的故事 · 跨卷专题")) {
          parts.push(
            `<div class="duo-cat-row">` +
              buildCatBlock(byName.get("世界历史"), rawQ, "cards-grid cols-1", "") +
              buildCatBlock(byName.get("文明的故事 · 跨卷专题"), rawQ, "cards-grid cols-1", "") +
              `</div>`
          );
        }
        if (byName.has("文明的故事 · 文艺复兴")) parts.push(buildCatBlock(byName.get("文明的故事 · 文艺复兴"), rawQ, "cards-grid", ""));
        if (byName.has("历史时间线")) parts.push(buildCatBlock(byName.get("历史时间线"), rawQ, "timeline-plaque-grid", ""));
        bodyHtml = parts.join("");
      } else {
        bodyHtml = wingCats
          .map((cat) => {
            if (cat.links.length === 1) return buildCatBlock(cat, rawQ, "cards-grid cols-1", "strip-card");
            if (cat.name === "历史时间线" && cat.links.length >= 4) return buildCatBlock(cat, rawQ, "timeline-plaque-grid", "");
            if (cat.links.length === 3) return buildCatBlock(cat, rawQ, "cards-grid cols-3", "");
            return buildCatBlock(cat, rawQ, "cards-grid", "");
          })
          .join("");
      }

      htmlParts.push(`
        <section class="${spreadClass}" id="wing-${wing.id}">
          <div class="container">
            <div class="wing-folio">
              <span class="wing-folio-tag">${wing.folio}</span>
              <span class="tabular">${wingLinkCount} 篇馆藏</span>
            </div>
            ${bannerHtml}
            ${bodyHtml}
          </div>
        </section>`);
    });

    root.innerHTML = htmlParts.join("");
    bindCardEvents(root);

    if (searchStatusEl) searchStatusEl.classList.toggle("visible", rawQ.length > 0);
    if (searchStatusText) searchStatusText.textContent = `检索「${rawQ}」命中 ${totalMatched} 篇馆藏`;
    if (emptyEl) emptyEl.hidden = totalMatched > 0;
  }

  // Serendipity Modal with full keyboard focus management
  const modalBackdrop = document.getElementById("serendipityModal");
  function openSerendipityModal() {
    if (!flatLinks.length) return;
    if (!modalBackdrop?.classList.contains("open")) {
      lastFocusedEl = document.activeElement;
    }
    let pick = flatLinks[Math.floor(Math.random() * flatLinks.length)];
    if (flatLinks.length > 1 && currentSerendipityItem && pick.url === currentSerendipityItem.url) {
      pick = flatLinks[(flatLinks.indexOf(pick) + 1) % flatLinks.length];
    }
    currentSerendipityItem = pick;
    document.getElementById("modalCatTag").textContent = `NO.${String(pick.globalIndex).padStart(2, "0")} · ${pick.category}`;
    document.getElementById("modalTitle").textContent = pick.title;
    document.getElementById("modalSub").textContent = pick.subtitle || "点击即刻打开此篇馆藏专题。";
    const linkEl = document.getElementById("modalOpenLink");
    if (linkEl) {
      linkEl.href = resolveUrl(pick.url);
      linkEl.onclick = () => recordVisit(pick.url);
    }
    updateModalStarBtn();
    modalBackdrop?.classList.add("open");
    linkEl?.focus();
  }

  function closeSerendipityModal() {
    modalBackdrop?.classList.remove("open");
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function updateModalStarBtn() {
    const btn = document.getElementById("modalStarBtn");
    if (!btn || !currentSerendipityItem) return;
    const isStarred = pinnedUrls.includes(currentSerendipityItem.url);
    btn.textContent = isStarred ? "★ 已收藏" : "☆ 收藏置顶";
  }

  document.getElementById("randomPickBtn")?.addEventListener("click", openSerendipityModal);
  document.getElementById("modalRerollBtn")?.addEventListener("click", openSerendipityModal);
  document.getElementById("modalStarBtn")?.addEventListener("click", () => {
    if (currentSerendipityItem) toggleStar(currentSerendipityItem.url);
  });
  document.getElementById("modalCloseBtn")?.addEventListener("click", closeSerendipityModal);
  modalBackdrop?.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeSerendipityModal();
  });

  // Synchronized Desktop + Mobile Search Inputs (Both with clean custom clear buttons!)
  const desktopSearchInput = document.getElementById("navSearchInput");
  const desktopSearchWrap = document.getElementById("desktopSearchWrap");
  const desktopClearBtn = document.getElementById("desktopClearSearch");

  function setSearch(val) {
    searchQuery = val;
    if (desktopSearchInput && desktopSearchInput.value !== val) desktopSearchInput.value = val;
    if (mobileSearchInput && mobileSearchInput.value !== val) mobileSearchInput.value = val;
    const hasVal = val.trim().length > 0;
    desktopSearchWrap?.classList.toggle("has-value", hasVal);
    mobileSearchWrap?.classList.toggle("has-value", hasVal);
    renderControls();
    renderPinned();
    renderMainWings();
  }

  desktopSearchInput?.addEventListener("input", (e) => setSearch(e.target.value));
  mobileSearchInput?.addEventListener("input", (e) => setSearch(e.target.value));
  desktopClearBtn?.addEventListener("click", () => { setSearch(""); desktopSearchInput?.focus(); });
  mobileClearBtn?.addEventListener("click", () => { setSearch(""); mobileSearchInput?.focus(); });
  document.getElementById("clearSearchStatusBtn")?.addEventListener("click", () => setSearch(""));

  document.querySelectorAll("[data-hot-tag]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWing = "all";
      renderControls();
      setSearch(btn.getAttribute("data-hot-tag"));
    });
  });

  document.getElementById("resetFilterBtn")?.addEventListener("click", () => {
    activeWing = "all";
    renderControls();
    setSearch("");
  });

  // Keyboard shortcuts + Modal Focus Trap
  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab" && modalBackdrop?.classList.contains("open")) {
      const focusables = Array.from(modalBackdrop.querySelectorAll("a[href], button:not([disabled])"));
      if (focusables.length) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }
    const inInput = ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (window.innerWidth <= 680) openMobileSearch();
      else desktopSearchInput?.focus();
    } else if (e.key === "/" && !inInput) {
      e.preventDefault();
      if (window.innerWidth <= 680) openMobileSearch();
      else desktopSearchInput?.focus();
    } else if (e.key === "Escape") {
      if (modalBackdrop?.classList.contains("open")) closeSerendipityModal();
      setInfoOpen(false);
      if (document.activeElement === desktopSearchInput) desktopSearchInput.blur();
      if (document.activeElement === mobileSearchInput) mobileSearchInput.blur();
    }
  });

  // Floating Back-to-Top button (On mobile, only surface when scrolling UP to prevent overlapping cards!)
  const floatTopBtn = document.getElementById("floatTopBtn");
  let lastScrollY = window.scrollY;
  window.addEventListener("scroll", () => {
    const currY = window.scrollY;
    const isMobile = window.innerWidth <= 680;
    const scrollingUp = currY < lastScrollY;
    const shouldShow = currY > 520 && (!isMobile || scrollingUp);
    floatTopBtn?.classList.toggle("show", shouldShow);
    lastScrollY = currY;
  }, { passive: true });
  floatTopBtn?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // Bootstrap from links.json with automatic fallback for any future new categories!
  async function boot() {
    initTheme();
    let data = null;
    for (const candidate of ["links.json", "assets/links.json"]) {
      try {
        const r = await fetch(candidate + "?t=" + Date.now());
        if (r.ok) {
          data = await r.json();
          break;
        }
      } catch (_) {}
    }
    if (!data || !Array.isArray(data.categories)) {
      const root = document.getElementById("wingsContainer");
      if (root) {
        root.innerHTML = `<section class="empty-state"><h3>馆藏索引暂未加载</h3><p>未能读取 <code>links.json</code>，请刷新页面重试。</p></section>`;
      }
      return;
    }

    const rawCatMap = new Map(data.categories.map((c) => [c.name, c.links]));
    const mappedNames = new Set(WINGS.flatMap((w) => w.categories));
    // Auto-append any future unmapped category into Section 04 so nothing is ever dropped
    data.categories.forEach((c) => {
      if (!mappedNames.has(c.name)) {
        WINGS[3].categories.push(c.name);
      }
    });

    let seq = 1;
    WINGS.forEach((wing) => {
      wing.categories.forEach((catName) => {
        const links = rawCatMap.get(catName) || [];
        const enriched = links.map((l) => {
          const item = { ...l, category: catName, wingId: wing.id, globalIndex: seq++ };
          flatLinks.push(item);
          return item;
        });
        allCategoriesMap.set(catName, { name: catName, links: enriched });
      });
    });

    const countBadge = document.getElementById("totalCountLabel");
    if (countBadge) countBadge.textContent = `${flatLinks.length} 篇馆藏 · ${allCategoriesMap.size} 个专栏`;
    const heroNum = document.getElementById("heroTotalNum");
    if (heroNum) heroNum.textContent = String(flatLinks.length);
    const emptyNum = document.getElementById("emptyTotalNum");
    if (emptyNum) emptyNum.textContent = String(flatLinks.length);

    renderHeroPicks();
    renderControls();
    renderPinned();
    renderMainWings();
  }

  boot();
})();
