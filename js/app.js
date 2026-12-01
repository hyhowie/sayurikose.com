/* ==========================================================================
   Sayuri Kose Portfolio — Client Renderer & Interactive Viewer
   Reads JSON files in /data/ so all content can be edited in Pages CMS or
   GitHub without any build step.
   ========================================================================== */

(function () {
  "use strict";

  const rootPrefix = document.documentElement.dataset.root || ".";
  const pageType = document.documentElement.dataset.page || "home";

  function resolvePath(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path) || path.startsWith("mailto:")) return path;
    const clean = path.replace(/^\/+/, "");
    return `${rootPrefix}/${clean}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderRichText(text) {
    if (!text) return "";
    return text
      .split(/\n\s*\n/)
      .map((para) => para.trim())
      .filter(Boolean)
      .map((para) => {
        const escaped = escapeHtml(para);
        const withLinks = escaped.replace(
          /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
          '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
        );
        const withBreaks = withLinks.replace(/\n/g, "<br>");
        return `<p>${withBreaks}</p>`;
      })
      .join("");
  }

  async function fetchJson(relativePath) {
    const res = await fetch(resolvePath(relativePath));
    if (!res.ok) throw new Error(`Could not load ${relativePath}`);
    return res.json();
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileMenu() {
    const openBtn = document.querySelector("[data-menu-open]");
    const closeBtn = document.querySelector("[data-menu-close]");
    const drawer = document.querySelector("[data-mobile-drawer]");
    if (!openBtn || !closeBtn || !drawer) return;

    function openDrawer() {
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      openBtn.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }

    function closeDrawer() {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      openBtn.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      openBtn.focus();
    }

    openBtn.addEventListener("click", openDrawer);
    closeBtn.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        closeDrawer();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Populate Shared Site Info (Wordmark, Footer, Tagline)
     ------------------------------------------------------------------------ */
  function hydrateChrome(site) {
    document.querySelectorAll("[data-site-name]").forEach((el) => {
      el.textContent = site.name;
    });
    document.querySelectorAll("[data-site-tagline]").forEach((el) => {
      el.textContent = site.tagline;
    });
    document.querySelectorAll("[data-site-location]").forEach((el) => {
      el.textContent = site.locationLine;
    });
    document.querySelectorAll("[data-site-copyright]").forEach((el) => {
      el.textContent = `© ${site.copyrightYear || new Date().getFullYear()} ${site.name}`;
    });
    document.querySelectorAll("[data-site-instagram]").forEach((el) => {
      el.href = site.instagramUrl;
      if (el.dataset.showHandle === "true") {
        el.textContent = `Instagram (${site.instagramHandle}) ↗`;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Page 1: Viewport-Fitted Homepage Grid
     - Landscape / Desktop: always fits 4 columns x 2 full rows above fold
     - Portrait / Vertical: always fits 2 columns x 3 (or 4 on tall phones) full rows
     ------------------------------------------------------------------------ */
  function fitHomepageGrid() {
    const grid = document.getElementById("project-grid");
    const header = document.querySelector(".site-header");
    const intro = document.querySelector(".intro-strip");
    if (!grid || !header) return;

    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const isPortrait = vh > vw || vw < 760;

    const cols = isPortrait ? 2 : 4;

    // Measure actual pixel bottom of the chrome above the grid (header + main padding + intro)
    const topAnchor = intro || header;
    const chromeBottom = topAnchor.getBoundingClientRect().bottom + window.scrollY;

    const container = grid.parentElement;
    const cs = window.getComputedStyle(container);
    const availW =
      container.clientWidth -
      parseFloat(cs.paddingLeft || 0) -
      parseFloat(cs.paddingRight || 0);

    const minColGap = isPortrait
      ? Math.max(14, Math.round(availW * 0.05))
      : Math.max(32, Math.round(availW * 0.045));
    const maxTileByW = (availW - (cols - 1) * minColGap) / cols;

    const baseTop = isPortrait
      ? Math.max(12, Math.round(vh * 0.02))
      : Math.max(18, Math.round(vh * 0.032));
    const availH = Math.max(240, vh - chromeBottom - baseTop);

    // Use 4x2 in portrait only if full-width tiles fit 4 rows cleanly; otherwise 3x2
    const minRowGap = isPortrait
      ? Math.max(16, Math.round(vh * 0.022))
      : Math.max(28, Math.round(vh * 0.04));
    const visibleRows = isPortrait
      ? availH >= 4 * (maxTileByW + minRowGap)
        ? 4
        : 3
      : 2;

    const maxTileByH = (availH - visibleRows * minRowGap) / visibleRows;
    const tileSize = Math.max(100, Math.floor(Math.min(maxTileByW, maxTileByH)));

    // Guarantee Row (visibleRows + 1) starts at or below vh (never awkwardly peeking)
    const maxRowGap = isPortrait
      ? Math.round(tileSize * 0.45)
      : Math.round(tileSize * 0.48);
    const neededGap = Math.ceil((availH - visibleRows * tileSize) / visibleRows);
    const clampedRowGap = Math.max(minRowGap, Math.min(neededGap, maxRowGap));

    const slackH = Math.max(0, availH - visibleRows * tileSize - visibleRows * clampedRowGap);
    const extraTop = Math.round(slackH * 0.42);
    const finalRowGap = Math.ceil((availH - extraTop - visibleRows * tileSize) / visibleRows);

    const rawColGap = cols > 1 ? Math.floor((availW - cols * tileSize) / (cols - 1)) : 0;
    const maxColGap = isPortrait ? Math.round(tileSize * 0.48) : Math.round(tileSize * 0.65);
    const finalColGap = Math.max(minColGap, Math.min(rawColGap, maxColGap));

    grid.style.setProperty("--grid-cols", String(cols));
    grid.style.setProperty("--tile-size", `${tileSize}px`);
    grid.style.setProperty("--row-gap", `${Math.max(minRowGap, finalRowGap)}px`);
    grid.style.setProperty("--col-gap", `${finalColGap}px`);
    grid.style.marginTop = `${baseTop + extraTop}px`;
  }

  async function initHome() {
    const gridEl = document.getElementById("project-grid");
    if (!gridEl) return;

    const scheduleFit = () => window.requestAnimationFrame(fitHomepageGrid);
    fitHomepageGrid();
    window.addEventListener("resize", scheduleFit, { passive: true });
    window.addEventListener("orientationchange", scheduleFit, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleFit);
    }

    try {
      const data = await fetchJson("data/projects.json");
      const projects = data.projects || [];

      gridEl.innerHTML = projects
        .map((project, idx) => {
          const href = `${rootPrefix}/project/?id=${encodeURIComponent(project.slug)}`;
          const imgSrc = resolvePath(project.coverImage);
          const loading = idx < 8 ? "eager" : "lazy";
          const alt = escapeHtml(project.coverAlt || project.title);
          return `
            <li>
              <a class="project-tile" href="${href}" aria-label="${escapeHtml(project.title)} (${escapeHtml(project.year)})">
                <img src="${imgSrc}" alt="${alt}" loading="${loading}" decoding="async" />
                <div class="project-overlay">
                  <div class="project-overlay-inner">
                    <h2 class="project-tile-title">${escapeHtml(project.title)}</h2>
                    <p class="project-tile-meta">${escapeHtml(project.year)}</p>
                  </div>
                </div>
              </a>
            </li>
          `;
        })
        .join("");

      fitHomepageGrid();
    } catch (err) {
      gridEl.innerHTML = `<li class="status-message">Unable to load projects right now.</li>`;
    }
  }

  /* ------------------------------------------------------------------------
     Page 2: 1-Click Project Detail View + Gallery & Lightbox
     ------------------------------------------------------------------------ */
  async function initProject(site) {
    const container = document.getElementById("project-detail");
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const slug = params.get("id");

    try {
      const data = await fetchJson("data/projects.json");
      const projects = data.projects || [];
      const index = projects.findIndex((p) => p.slug === slug);
      const project = index >= 0 ? projects[index] : projects[0];

      if (!project) {
        container.innerHTML = `<p class="status-message">Project not found. <a class="external-link" href="${rootPrefix}/">Return to projects</a></p>`;
        return;
      }

      // Dynamic SEO title & meta description
      document.title = `${project.title} — ${site.name}`;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && project.summary) {
        metaDesc.setAttribute("content", project.summary);
      }

      const headerLabel = document.querySelector("[data-project-header-title]");
      if (headerLabel) headerLabel.textContent = project.title;

      // Build complete image list (cover + optional gallery photos)
      const slides = [
        {
          image: resolvePath(project.coverImage),
          alt: project.coverAlt || project.title,
          caption: "",
        },
        ...(project.gallery || []).map((item) => ({
          image: resolvePath(item.image),
          alt: item.alt || project.title,
          caption: item.caption || "",
        })),
      ];

      const metaFields = [
        { label: "Date", value: project.year },
        { label: "Role", value: project.role },
        { label: "Location", value: project.location },
      ].filter((f) => f.value);

      const prevProject = index > 0 ? projects[index - 1] : null;
      const nextProject = index >= 0 && index < projects.length - 1 ? projects[index + 1] : null;

      container.innerHTML = `
        <section class="project-media-block" aria-label="Project photographs">
          <div class="media-stage" id="media-stage" role="button" tabindex="0" aria-label="Open photograph in fullscreen">
            <img id="stage-img" src="${slides[0].image}" alt="${escapeHtml(slides[0].alt)}" />
          </div>
          <div class="media-bar">
            <p class="media-caption" id="stage-caption">${escapeHtml(slides[0].caption)}</p>
            <div class="media-controls">
              ${
                slides.length > 1
                  ? `
                    <button type="button" class="icon-btn" id="prev-slide" aria-label="Previous image">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                    </button>
                    <span class="media-counter" id="slide-counter">1 / ${slides.length}</span>
                    <button type="button" class="icon-btn" id="next-slide" aria-label="Next image">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                    </button>
                  `
                  : ""
              }
              <button type="button" class="icon-btn" id="open-lightbox" aria-label="Fullscreen view">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
              </button>
            </div>
          </div>
          ${
            slides.length > 1
              ? `
                <div class="media-thumbs" id="media-thumbs" role="tablist" aria-label="Select image">
                  ${slides
                    .map(
                      (s, i) => `
                        <button type="button" class="media-thumb ${i === 0 ? "is-active" : ""}" data-slide-index="${i}" aria-label="View image ${i + 1}">
                          <img src="${s.image}" alt="" loading="lazy" />
                        </button>
                      `
                    )
                    .join("")}
                </div>
              `
              : ""
          }
        </section>

        <article class="project-editorial">
          ${project.category ? `<p class="project-eyebrow">${escapeHtml(project.category)}</p>` : ""}
          <h1 class="project-title">${escapeHtml(project.title)}</h1>
          ${project.subtitle ? `<p class="project-subtitle">${escapeHtml(project.subtitle)}</p>` : ""}

          ${
            metaFields.length
              ? `
                <div class="project-meta-grid">
                  ${metaFields
                    .map(
                      (f) => `
                        <div>
                          <span class="meta-item-label">${escapeHtml(f.label)}</span>
                          <span class="meta-item-value">${escapeHtml(f.value)}</span>
                        </div>
                      `
                    )
                    .join("")}
                </div>
              `
              : ""
          }

          <div class="project-body">${renderRichText(project.body)}</div>

          ${
            project.credits && project.credits.length
              ? `
                <ul class="project-credits" aria-label="Credits">
                  ${project.credits.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
                </ul>
              `
              : ""
          }

          ${
            project.links && project.links.length
              ? `
                <div class="project-links">
                  ${project.links
                    .map(
                      (link) => `
                        <a class="external-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">
                          <span>${escapeHtml(link.label)}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      `
                    )
                    .join("")}
                </div>
              `
              : ""
          }
        </article>

        <nav class="project-pager" aria-label="Adjacent projects">
          ${
            prevProject
              ? `
                <a class="pager-link" href="${rootPrefix}/project/?id=${encodeURIComponent(prevProject.slug)}">
                  <span class="pager-dir">← Previous</span>
                  <span class="pager-title">${escapeHtml(prevProject.title)}</span>
                </a>
              `
              : "<span></span>"
          }
          ${
            nextProject
              ? `
                <a class="pager-link pager-link--next" href="${rootPrefix}/project/?id=${encodeURIComponent(nextProject.slug)}">
                  <span class="pager-dir">Next →</span>
                  <span class="pager-title">${escapeHtml(nextProject.title)}</span>
                </a>
              `
              : ""
          }
        </nav>
      `;

      initGalleryControls(slides);
    } catch (err) {
      container.innerHTML = `<p class="status-message">Unable to load this project. <a class="external-link" href="${rootPrefix}/">Back to projects</a></p>`;
    }
  }

  function initGalleryControls(slides) {
    let active = 0;
    const stage = document.getElementById("media-stage");
    const stageImg = document.getElementById("stage-img");
    const stageCaption = document.getElementById("stage-caption");
    const counter = document.getElementById("slide-counter");
    const prevBtn = document.getElementById("prev-slide");
    const nextBtn = document.getElementById("next-slide");
    const openLbBtn = document.getElementById("open-lightbox");
    const thumbs = Array.from(document.querySelectorAll(".media-thumb"));

    const lightbox = document.getElementById("lightbox");
    const lbImg = document.getElementById("lightbox-img");
    const lbCaption = document.getElementById("lightbox-caption");
    const lbClose = document.getElementById("lightbox-close");
    const lbPrev = document.getElementById("lightbox-prev");
    const lbNext = document.getElementById("lightbox-next");

    function setSlide(nextIdx) {
      active = (nextIdx + slides.length) % slides.length;
      const current = slides[active];
      stageImg.src = current.image;
      stageImg.alt = current.alt;
      if (stageCaption) stageCaption.textContent = current.caption;
      if (counter) counter.textContent = `${active + 1} / ${slides.length}`;
      thumbs.forEach((btn, i) => btn.classList.toggle("is-active", i === active));
      if (lightbox && lightbox.classList.contains("is-open")) {
        lbImg.src = current.image;
        lbImg.alt = current.alt;
        lbCaption.textContent = current.caption || `${active + 1} / ${slides.length}`;
      }
    }

    function openLightbox() {
      if (!lightbox) return;
      const current = slides[active];
      lbImg.src = current.image;
      lbImg.alt = current.alt;
      lbCaption.textContent = current.caption || (slides.length > 1 ? `${active + 1} / ${slides.length}` : "");
      if (lbPrev) lbPrev.hidden = slides.length <= 1;
      if (lbNext) lbNext.hidden = slides.length <= 1;
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      lbClose.focus();
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    if (prevBtn) prevBtn.addEventListener("click", () => setSlide(active - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => setSlide(active + 1));
    if (openLbBtn) openLbBtn.addEventListener("click", openLightbox);
    if (stage) {
      stage.addEventListener("click", openLightbox);
      stage.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox();
        }
      });
    }
    thumbs.forEach((btn) => {
      btn.addEventListener("click", () => setSlide(Number(btn.dataset.slideIndex)));
    });

    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", () => setSlide(active - 1));
    if (lbNext) lbNext.addEventListener("click", () => setSlide(active + 1));
    if (lightbox) {
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLightbox();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (lightbox && lightbox.classList.contains("is-open")) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft" && slides.length > 1) setSlide(active - 1);
        if (e.key === "ArrowRight" && slides.length > 1) setSlide(active + 1);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Page 3: Selected Works / Archive
     ------------------------------------------------------------------------ */
  async function initArchive() {
    const listEl = document.getElementById("archive-list");
    const filterEl = document.getElementById("archive-filters");
    const introEl = document.getElementById("archive-intro");
    if (!listEl) return;

    try {
      const data = await fetchJson("data/archive.json");
      const works = data.works || [];
      if (introEl && data.intro) introEl.textContent = data.intro;

      const categories = ["All", ...new Set(works.map((w) => w.category).filter(Boolean))];
      let currentFilter = "All";

      function renderList() {
        const visible =
          currentFilter === "All"
            ? works
            : works.filter((w) => w.category === currentFilter);

        listEl.innerHTML = visible
          .map(
            (w) => `
              <li class="archive-item">
                <a class="archive-link" href="${escapeHtml(w.url)}" target="_blank" rel="noopener noreferrer">
                  <div class="archive-date">
                    <span>${escapeHtml(w.date)}</span>
                    ${w.category ? `<span class="archive-cat">${escapeHtml(w.category)}</span>` : ""}
                  </div>
                  <div>
                    <h2 class="archive-title">${escapeHtml(w.title)}</h2>
                    ${w.subtitleJp ? `<p class="archive-jp">${escapeHtml(w.subtitleJp)}</p>` : ""}
                    ${w.summary ? `<p class="archive-summary">${escapeHtml(w.summary)}</p>` : ""}
                  </div>
                  <span class="archive-arrow" aria-hidden="true">↗</span>
                </a>
              </li>
            `
          )
          .join("");
      }

      if (filterEl && categories.length > 2) {
        filterEl.innerHTML = categories
          .map(
            (cat) => `
              <button type="button" class="filter-btn ${cat === "All" ? "is-active" : ""}" data-filter="${escapeHtml(cat)}" aria-pressed="${cat === "All" ? "true" : "false"}">
                ${escapeHtml(cat)}
              </button>
            `
          )
          .join("");

        filterEl.querySelectorAll(".filter-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            currentFilter = btn.dataset.filter;
            filterEl.querySelectorAll(".filter-btn").forEach((b) => {
              const active = b === btn;
              b.classList.toggle("is-active", active);
              b.setAttribute("aria-pressed", active ? "true" : "false");
            });
            renderList();
          });
        });
      }

      renderList();
    } catch (err) {
      listEl.innerHTML = `<li class="status-message">Unable to load selected works.</li>`;
    }
  }

  /* ------------------------------------------------------------------------
     Page 4: About / Biography
     ------------------------------------------------------------------------ */
  function initAbout(site) {
    const bioEl = document.getElementById("about-bio");
    const factsEl = document.getElementById("about-facts");

    if (bioEl && site.aboutParagraphs) {
      bioEl.innerHTML = site.aboutParagraphs
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join("");
    }

    if (factsEl && site.aboutHighlights) {
      factsEl.innerHTML = site.aboutHighlights
        .map(
          (item) => `
            <div class="fact-row">
              <dt>${escapeHtml(item.label)}</dt>
              <dd>${escapeHtml(item.value)}</dd>
            </div>
          `
        )
        .join("");
    }
  }

  /* ------------------------------------------------------------------------
     Page 5: Minimalist Contact Page
     ------------------------------------------------------------------------ */
  function initContact(site) {
    const emailEl = document.getElementById("contact-email");
    const enEl = document.getElementById("contact-en");
    const jpEl = document.getElementById("contact-jp");
    const companyEl = document.getElementById("contact-company");

    if (emailEl && site.email) {
      emailEl.textContent = site.email;
      emailEl.href = `mailto:${site.email}`;
    }
    if (enEl && site.contactEn) enEl.textContent = site.contactEn;
    if (jpEl && site.contactJp) jpEl.textContent = site.contactJp;
    if (companyEl && site.company) companyEl.textContent = site.company;
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  async function boot() {
    initMobileMenu();
    let site = {
      name: "Sayuri Kose",
      tagline: "Journalist · Editor · Translator",
      locationLine: "Nagasaki, Japan / The Hague, Netherlands",
      email: "hello@sayurikose.com",
      instagramHandle: "@nl_nas",
      instagramUrl: "https://www.instagram.com/nl_nas/",
      company: "UNNYA (KVK: 96548924)",
      copyrightYear: "2026",
    };

    try {
      site = await fetchJson("data/site.json");
    } catch (err) {
      // Fall back to default metadata above
    }

    hydrateChrome(site);

    if (pageType === "home") await initHome();
    if (pageType === "project") await initProject(site);
    if (pageType === "archive") await initArchive();
    if (pageType === "about") initAbout(site);
    if (pageType === "contact") initContact(site);
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
