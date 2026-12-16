/* Shelfmark Library — catalogue behaviour: search, filters, layout, theme, dialog. */
(function () {
  "use strict";

  var BOOKS = window.BOOKS || [];
  var THEME_KEY = "shelfmark.theme";
  var VIEW_KEY = "shelfmark.view";

  var STATUS = {
    available: "On the shelf",
    "on-loan": "On loan",
    reference: "Reference only"
  };

  var state = {
    query: "",
    genre: "all",
    availability: "all",
    sort: "title",
    view: "grid"
  };

  var el = {};
  var lastTrigger = null;

  /* ---------- helpers ---------- */

  function $(id) { return document.getElementById(id); }

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function readStore(key, fallback) {
    try {
      var value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ }
  }

  function statusOf(book) {
    if (book.reference) return "reference";
    return book.available > 0 ? "available" : "on-loan";
  }

  function plain(value) {
    return String(value)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  /* ---------- filtering ---------- */

  function filtered() {
    var query = plain(state.query.trim());
    var rows = BOOKS.filter(function (book) {
      if (state.genre !== "all" && book.genre !== state.genre) return false;
      if (state.availability !== "all" && statusOf(book) !== state.availability) return false;
      if (!query) return true;
      var haystack = plain([book.title, book.author, book.callNo, book.genre, book.shelf].join(" "));
      return haystack.indexOf(query) !== -1;
    });

    var by = state.sort;
    rows.sort(function (a, b) {
      if (by === "author") return a.author.localeCompare(b.author, "en") || a.title.localeCompare(b.title, "en");
      if (by === "year-desc") return b.year - a.year || a.title.localeCompare(b.title, "en");
      if (by === "year-asc") return a.year - b.year || a.title.localeCompare(b.title, "en");
      if (by === "call") return a.callNo.localeCompare(b.callNo, "en", { numeric: true });
      return a.title.localeCompare(b.title, "en");
    });

    return rows;
  }

  function filtersActive() {
    return state.query.trim() !== "" || state.genre !== "all" || state.availability !== "all";
  }

  /* ---------- rendering ---------- */

  function cardMarkup(book) {
    var status = statusOf(book);
    var copiesLabel = book.reference
      ? "Reading room only"
      : (book.available > 0 ? book.available + " of " + book.copies + " on shelf" : "All copies out");

    return [
      '<li class="book-card" data-id="' + book.id + '">',
      '  <div class="book-cover">',
      '    <span class="cover-genre">' + esc(book.genre) + "</span>",
      '    <h3 class="cover-title">' + esc(book.title) + "</h3>",
      '    <span class="cover-call">' + esc(book.callNo) + "</span>",
      "  </div>",
      '  <div class="book-body">',
      '    <span class="status status--' + status + '"><span class="status-dot" aria-hidden="true"></span>' + STATUS[status] + "</span>",
      '    <p class="book-author">' + esc(book.author) + "</p>",
      '    <p class="book-meta">',
      "      <span>" + book.year + "</span>",
      "      <span>" + esc(copiesLabel) + "</span>",
      "    </p>",
      '    <div class="card-action">',
      '      <button class="btn" type="button" data-action="details" aria-label="Details for ' + esc(book.title) + '">Details</button>',
      "    </div>",
      "  </div>",
      "</li>"
    ].join("\n");
  }

  function render() {
    var rows = filtered();

    el.grid.innerHTML = rows.map(cardMarkup).join("\n");
    el.grid.dataset.view = state.view;
    el.grid.hidden = rows.length === 0;
    el.empty.hidden = rows.length !== 0;
    el.count.textContent = "Showing " + rows.length + " of " + BOOKS.length + " titles";
    el.clear.hidden = !filtersActive();
  }

  function renderStats() {
    var copies = BOOKS.reduce(function (total, book) {
      return total + (book.reference ? 0 : book.available);
    }, 0);
    var genres = BOOKS.reduce(function (list, book) {
      if (list.indexOf(book.genre) === -1) list.push(book.genre);
      return list;
    }, []);

    el.statTitles.textContent = String(BOOKS.length);
    el.statCopies.textContent = String(copies);
    el.statGenres.textContent = String(genres.length);
  }

  function fillGenres() {
    var genres = BOOKS.reduce(function (list, book) {
      if (list.indexOf(book.genre) === -1) list.push(book.genre);
      return list;
    }, []).sort();

    genres.forEach(function (genre) {
      var option = document.createElement("option");
      option.value = genre;
      option.textContent = genre;
      el.genre.appendChild(option);
    });
  }

  /* ---------- dialog ---------- */

  function recordItem(label, value, mono) {
    return [
      '<div class="record-item">',
      '  <span class="record-label">' + esc(label) + "</span>",
      '  <span class="record-value' + (mono ? " mono" : "") + '">' + esc(value) + "</span>",
      "</div>"
    ].join("");
  }

  function openDialog(book, trigger) {
    var status = statusOf(book);
    var copiesValue = book.reference
      ? "Reading room only"
      : book.available + " of " + book.copies + " on the shelf";

    el.dialogBody.innerHTML = [
      '<div class="dialog-head">',
      "  <div>",
      '    <p class="dialog-kicker">' + esc(book.genre) + " · " + esc(book.callNo) + "</p>",
      '    <h2 class="dialog-title" id="dialog-title">' + esc(book.title) + "</h2>",
      '    <p class="dialog-author">' + esc(book.author) + "</p>",
      "  </div>",
      '  <button class="icon-btn dialog-close" type="button" data-action="close" aria-label="Close record">',
      '    <svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg>',
      "  </button>",
      "</div>",
      '<div class="dialog-body">',
      '  <p class="dialog-summary">' + esc(book.summary) + "</p>",
      '  <div class="record">',
      recordItem("First published", String(book.year)),
      recordItem("Collection", book.genre),
      recordItem("Call number", book.callNo, true),
      recordItem("Shelf", book.shelf),
      recordItem("Copies held", String(book.copies)),
      recordItem("Availability", STATUS[status]),
      "  </div>",
      '  <p class="dialog-summary">' + esc(copiesValue) + " · Ask at the issue desk with the call number to borrow.</p>",
      "</div>",
      '<div class="dialog-foot">',
      "  <span>Record " + esc(String(book.id).padStart(3, "0")) + "</span>",
      '  <button class="btn btn--compact" type="button" data-action="close">Close</button>',
      "</div>"
    ].join("\n");

    lastTrigger = trigger || null;
    if (typeof el.dialog.showModal === "function") {
      el.dialog.showModal();
    } else {
      el.dialog.setAttribute("open", "");
    }
    document.body.style.overflow = "hidden";
  }

  function closeDialog() {
    if (typeof el.dialog.close === "function" && el.dialog.open) {
      el.dialog.close();
    } else {
      el.dialog.removeAttribute("open");
    }
    document.body.style.overflow = "";
    if (lastTrigger) lastTrigger.focus();
  }

  /* ---------- theme ---------- */

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    writeStore(THEME_KEY, theme);

    var dark = theme === "dark";
    el.themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
    el.themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    el.themeToggle.setAttribute("title", dark ? "Switch to light theme" : "Switch to dark theme");
    if (el.metaTheme) el.metaTheme.setAttribute("content", dark ? "#0c0c0c" : "#ffffff");
  }

  /* ---------- mobile navigation ---------- */

  function setNav(open) {
    el.nav.classList.toggle("is-open", open);
    el.navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    el.navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  /* ---------- wiring ---------- */

  function init() {
    el.grid = $("book-grid");
    el.empty = $("empty-state");
    el.count = $("results-count");
    el.clear = $("clear-filters");
    el.search = $("search");
    el.genre = $("genre");
    el.availability = $("availability");
    el.sort = $("sort");
    el.viewGrid = $("view-grid");
    el.viewList = $("view-list");
    el.dialog = $("book-dialog");
    el.dialogBody = $("dialog-body");
    el.themeToggle = $("theme-toggle");
    el.nav = $("primary-nav");
    el.navToggle = $("nav-toggle");
    el.statTitles = $("stat-titles");
    el.statCopies = $("stat-copies");
    el.statGenres = $("stat-genres");
    el.metaTheme = document.querySelector('meta[name="theme-color"]');

    if (!el.grid) return;

    var savedView = readStore(VIEW_KEY, "grid");
    state.view = savedView === "list" ? "list" : "grid";
    setView(state.view, false);

    fillGenres();
    renderStats();
    render();
    applyTheme(document.documentElement.getAttribute("data-theme") || "light");

    el.search.addEventListener("input", function () {
      state.query = el.search.value;
      render();
    });

    el.genre.addEventListener("change", function () {
      state.genre = el.genre.value;
      render();
    });

    el.availability.addEventListener("change", function () {
      state.availability = el.availability.value;
      render();
    });

    el.sort.addEventListener("change", function () {
      state.sort = el.sort.value;
      render();
    });

    function clearAll() {
      state.query = "";
      state.genre = "all";
      state.availability = "all";
      el.search.value = "";
      el.genre.value = "all";
      el.availability.value = "all";
      render();
      el.search.focus();
    }

    el.clear.addEventListener("click", clearAll);
    $("empty-clear").addEventListener("click", clearAll);

    el.viewGrid.addEventListener("click", function () { setView("grid", true); });
    el.viewList.addEventListener("click", function () { setView("list", true); });

    el.grid.addEventListener("click", function (event) {
      var button = event.target.closest('[data-action="details"]');
      if (!button) return;
      var card = button.closest(".book-card");
      if (!card) return;
      var book = BOOKS.find(function (item) { return String(item.id) === card.dataset.id; });
      if (book) openDialog(book, button);
    });

    el.dialog.addEventListener("click", function (event) {
      if (event.target.closest('[data-action="close"]')) {
        closeDialog();
        return;
      }
      if (event.target === el.dialog) closeDialog();
    });

    el.dialog.addEventListener("close", function () {
      document.body.style.overflow = "";
    });

    el.themeToggle.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    el.navToggle.addEventListener("click", function () {
      setNav(!el.nav.classList.contains("is-open"));
    });

    el.nav.addEventListener("click", function (event) {
      if (event.target.closest(".nav-link")) setNav(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && el.nav.classList.contains("is-open")) setNav(false);
    });

    var wide = window.matchMedia("(min-width: 900px)");
    var onChange = function (event) { if (event.matches) setNav(false); };
    if (typeof wide.addEventListener === "function") wide.addEventListener("change", onChange);
    else if (typeof wide.addListener === "function") wide.addListener(onChange);
  }

  function setView(view, persist) {
    state.view = view;
    if (el.grid) el.grid.dataset.view = view;
    el.viewGrid.setAttribute("aria-pressed", view === "grid" ? "true" : "false");
    el.viewList.setAttribute("aria-pressed", view === "list" ? "true" : "false");
    if (persist) writeStore(VIEW_KEY, view);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
