(function () {
  "use strict";

  var draftKey = "gajicSiteDraft";
  var sourceData = clone(window.SITE_CONTENT);
  var data = clone(sourceData);
  try {
    var stored = localStorage.getItem(draftKey);
    if (stored) data = JSON.parse(stored);
  } catch (error) {
    console.warn("Could not read the saved draft.", error);
  }
  var cleanedLegacyRooms = false;
  var mergedNewAbstracts = false;
  var removedRetiredSeminar = false;
  var updatedCalendarView = false;
  var addedThemeSettings = false;
  var reorderedLegacyPostdocs = false;
  var addedContentSettings = false;
  var mergedLegacyInvitedTalks = false;
  var repairedPublicFileLinks = false;
  var synchronizedPaperAbstracts = false;
  var repairedHomepageLinks = false;
  var sortedSeminarTalks = false;
  var addedHomepageNotice = false;
  var repairedHomepageNotice = false;
  if (sourceData.home && sourceData.home.notice && data.home && !data.home.notice) {
    data.home.notice = clone(sourceData.home.notice);
    addedHomepageNotice = true;
  }
  if (data.home && data.home.notice) {
    if (!data.home.notice.emailImage) {
      data.home.notice.emailImage = sourceData.home && sourceData.home.notice && sourceData.home.notice.emailImage || "assets/temporary-email.png";
      repairedHomepageNotice = true;
    }
    if (Object.prototype.hasOwnProperty.call(data.home.notice, "email")) {
      delete data.home.notice.email;
      repairedHomepageNotice = true;
    }
  }
  if (data.home && Array.isArray(data.home.links)) {
    data.home.links.forEach(function (item) {
      if (item.label === "IMPRS Mathematics in the Sciences") {
        item.label = "International Max Planck Research School ‘Mathematics in the Sciences’";
        item.url = "https://www.mis.mpg.de/career/imprs";
        repairedHomepageLinks = true;
      }
    });
  }
  if (data.seminar && Array.isArray(data.seminar.talks)) {
    data.seminar.talks.forEach(function (talk) {
      var cleaned = String(talk.location || "").replace(/\bITP\s*114\b/gi, "").replace(/^[\s·,;–—-]+|[\s·,;–—-]+$/g, "").trim();
      if (cleaned !== String(talk.location || "")) { talk.location = cleaned; cleanedLegacyRooms = true; }
    });
    var seminarOrderBefore = data.seminar.talks.map(function (talk, index) {
      return [talk.date || "", talk.title || "", index].join("|");
    }).join("\n");
    data.seminar.talks = data.seminar.talks.map(function (talk, index) {
      return { talk: talk, index: index };
    }).sort(function (left, right) {
      var leftDate = /^\d{4}-\d{2}-\d{2}$/.test(left.talk.date || "") ? left.talk.date : "";
      var rightDate = /^\d{4}-\d{2}-\d{2}$/.test(right.talk.date || "") ? right.talk.date : "";
      if (leftDate && rightDate && leftDate !== rightDate) return rightDate.localeCompare(leftDate);
      if (leftDate && !rightDate) return -1;
      if (!leftDate && rightDate) return 1;
      return left.index - right.index;
    }).map(function (entry) { return entry.talk; });
    var seminarOrderAfter = data.seminar.talks.map(function (talk, index) {
      return [talk.date || "", talk.title || "", index].join("|");
    }).join("\n");
    sortedSeminarTalks = seminarOrderBefore !== seminarOrderAfter;
  }
  if (sourceData.seminar && Array.isArray(sourceData.seminar.talks) && data.seminar && Array.isArray(data.seminar.talks)) {
    sourceData.seminar.talks.forEach(function (sourceTalk) {
      if (!sourceTalk.abstract) return;
      var draftTalk = data.seminar.talks.find(function (talk) { return talk.date === sourceTalk.date && talk.title === sourceTalk.title; });
      if (draftTalk && !String(draftTalk.abstract || "").trim()) { draftTalk.abstract = sourceTalk.abstract; mergedNewAbstracts = true; }
    });
  }
  if (sourceData.research && Array.isArray(sourceData.research.papers) && data.research && Array.isArray(data.research.papers)) {
    sourceData.research.papers.forEach(function (sourcePaper) {
      var draftPaper = data.research.papers.find(function (paper) {
        return (paper.arxiv && paper.arxiv === sourcePaper.arxiv) || paper.number === sourcePaper.number;
      });
      if (draftPaper && draftPaper.abstract !== sourcePaper.abstract) {
        draftPaper.abstract = sourcePaper.abstract;
        synchronizedPaperAbstracts = true;
      }
    });
  }
  if (data.activities && Array.isArray(data.activities.seminars)) {
    var seminarCount = data.activities.seminars.length;
    data.activities.seminars = data.activities.seminars.filter(function (seminar) {
      return !/Mathematical GR and Hyperbolic PDE Seminar/i.test(seminar.title || "");
    });
    removedRetiredSeminar = data.activities.seminars.length !== seminarCount;
  }
  if (sourceData.activities && Array.isArray(sourceData.activities.invitedTalks) && data.activities && Array.isArray(data.activities.invitedTalks)) {
    sourceData.activities.invitedTalks.forEach(function (sourceTalk) {
      var alreadyPresent = data.activities.invitedTalks.some(function (talk) {
        return talk.date === sourceTalk.date && talk.place === sourceTalk.place;
      });
      if (!alreadyPresent) { data.activities.invitedTalks.push(clone(sourceTalk)); mergedLegacyInvitedTalks = true; }
    });
  }
  if (data.teaching && Array.isArray(data.teaching.notes)) {
    data.teaching.notes.forEach(function (note) {
      if (note.file === "download/bh_lecturenotes.pdf") { note.file = "download/BH_lecturenotes.pdf"; repairedPublicFileLinks = true; }
    });
  }
  if (data.team && Array.isArray(data.team.groups)) {
    data.team.groups.forEach(function (group) {
      (group.people || []).forEach(function (person) {
        if (person.url === "download/thesis_ines.pdf") { person.url = "download/thesis_ines_vega_gonzalez.pdf"; repairedPublicFileLinks = true; }
      });
    });
  }
  if (data.seminar && /([?&])mode=AGENDA(?:&|$)/i.test(data.seminar.calendarEmbed || "")) {
    data.seminar.calendarEmbed = data.seminar.calendarEmbed.replace(/([?&]mode=)AGENDA/i, "$1MONTH");
    updatedCalendarView = true;
  }
  if (sourceData.theme && data.theme) {
    Object.keys(sourceData.theme).forEach(function (key) {
      if (data.theme[key] == null) { data.theme[key] = sourceData.theme[key]; addedThemeSettings = true; }
    });
  }
  if (data.research && data.research.showFunding == null) {
    data.research.showFunding = sourceData.research.showFunding !== false;
    addedContentSettings = true;
  }
  if (data.team && Array.isArray(data.team.groups)) {
    var postdocs = data.team.groups.find(function (group) { return String(group.title || "").trim().toLowerCase() === "postdocs"; });
    if (postdocs && Array.isArray(postdocs.people)) {
      var legacyPostdocOrder = ["Lionor Kehrberger", "Simon Guisset", "Peter Zimmerman", "Gemma Hood"];
      var preferredPostdocOrder = ["Simon Guisset", "Peter Zimmerman", "Gemma Hood", "Lionor Kehrberger"];
      if (postdocs.people.map(function (person) { return person.name; }).join("|") === legacyPostdocOrder.join("|")) {
        postdocs.people.sort(function (a, b) { return preferredPostdocOrder.indexOf(a.name) - preferredPostdocOrder.indexOf(b.name); });
        reorderedLegacyPostdocs = true;
      }
    }
  }
  if (cleanedLegacyRooms || mergedNewAbstracts || removedRetiredSeminar || updatedCalendarView || addedThemeSettings || reorderedLegacyPostdocs || addedContentSettings || mergedLegacyInvitedTalks || repairedPublicFileLinks || synchronizedPaperAbstracts || repairedHomepageLinks || sortedSeminarTalks || addedHomepageNotice || repairedHomepageNotice) localStorage.setItem(draftKey, JSON.stringify(data));

  var main = document.getElementById("editor-panels");
  var nav = document.getElementById("editor-nav");
  var status = document.getElementById("editor-status");
  var importFile = document.getElementById("import-file");
  var paperPdfFile = document.getElementById("paper-pdf-file");
  var lectureNotePdfFile = document.getElementById("lecture-note-pdf-file");
  var portraitImageFile = document.getElementById("portrait-image-file");
  var saveSiteFilesButton = document.getElementById("save-site-files");
  var fileModeStatus = document.getElementById("file-mode-status");
  var pendingPdfIndex = null;
  var pendingLectureNoteIndex = null;
  var editorToken = new URLSearchParams(location.search).get("editorToken") || "";
  var directFileMode = false;
  var openItemKey = "";
  var autoSaveTimer;
  var pendingSave = false;

  var sections = [
    ["site", "Site & colours"],
    ["research", "Research"],
    ["teaching", "Teaching"],
    ["seminar", "GR & PDE seminar"],
    ["team", "Team"],
    ["activities", "Activities"],
    ["vita", "Vita"]
  ];
  var sectionIds = sections.map(function (section) { return section[0]; });
  var activeSection = sectionIds.includes(location.hash.slice(1)) ? location.hash.slice(1) : "site";

  var presets = {
    "Leipzig blue": { accent: "#1d6f96", accentDark: "#144d69", background: "#f7f7f3", surface: "#ffffff", text: "#1f2a33", muted: "#5f6b73", highlight: "#dcebf2", navBackground: "#404040" },
    "Midnight gold": { accent: "#a06f16", accentDark: "#67470d", background: "#f8f5ee", surface: "#ffffff", text: "#25231f", muted: "#6a655b", highlight: "#efe2bd", navBackground: "#404040" },
    "Forest": { accent: "#2c7254", accentDark: "#194d37", background: "#f4f7f3", surface: "#ffffff", text: "#213029", muted: "#607068", highlight: "#dcebe1", navBackground: "#404040" },
    "Slate lilac": { accent: "#6d5e9d", accentDark: "#493d75", background: "#f7f5f9", surface: "#ffffff", text: "#292631", muted: "#696471", highlight: "#e7e1f1", navBackground: "#404040" }
  };

  var repeatables = {
    "home.links": { label: "homepage link", defaults: { label: "Paste words from the introduction here", url: "https://" }, fields: [["label", "Words to make clickable", "text", true, "", "Copy these words exactly from the introduction above."], ["url", "Web address", "url", true]] },
    "research.papers": { label: "paper", defaults: { number: 1, year: new Date().getFullYear(), title: "New paper", authors: [{ name: "Dejan Gajic" }], arxiv: "", preprintPdf: "", doi: "", journal: "", journalUrl: "", abstract: "" }, fields: [["number", "Number", "number"], ["year", "Preprint year", "number"], ["title", "Published title", "text", true], ["authors", "Authors (comma-separated)", "authors", true], ["arxiv", "arXiv link", "url"], ["preprintPdf", "PDF website path (advanced)", "text", true, "", "Use the Upload, Replace or Rename PDF controls above for normal file changes."], ["doi", "DOI (bare DOI or doi.org link)"], ["journal", "Formatted journal reference", "text", true], ["journalUrl", "Journal link", "url", true], ["abstract", "Abstract", "textarea", true, "tall"]] },
    "research.reports": { label: "report", defaults: { title: "New report", description: "", url: "" }, fields: [["title", "Title", "text", true], ["description", "Description", "textarea", true], ["url", "Link", "url"]] },
    "teaching.notes": { label: "lecture note", defaults: { title: "New lecture notes", description: "Lecture notes", file: "download/filename.pdf" }, fields: [["title", "Title"], ["description", "Description"], ["file", "PDF website path (advanced)", "text", true, "", "Use the Upload, Replace or Rename PDF controls above for normal file changes."]] },
    "teaching.courses": { label: "course", defaults: { academicYear: "2026–2027", title: "New course", term: "Winter Semester 2026/27", links: [] }, fields: [["academicYear", "Academic year"], ["title", "Course title", "text", true], ["term", "Term / institution"], ["links", "Course links (one per line: Label | URL)", "links", true]] },
    "seminar.organisers": { label: "organiser", defaults: { name: "New organiser", url: "" }, fields: [["name", "Name"], ["url", "Profile link", "url"]] },
    "seminar.talks": { label: "talk", defaults: { date: new Date().toISOString().slice(0, 10), speaker: "", affiliation: "", title: "New talk", location: "", abstract: "" }, fields: [["date", "Date", "date"], ["speaker", "Speaker"], ["affiliation", "Affiliation"], ["title", "Talk title", "text", true], ["location", "Location"], ["abstract", "Abstract", "textarea", true, "tall"]] },
    "activities.seminars": { label: "seminar", defaults: { title: "New seminar", url: "", description: "" }, fields: [["title", "Title", "text", true], ["url", "Link", "url"], ["description", "Description", "textarea", true]] },
    "activities.workshops": { label: "workshop", defaults: { title: "New workshop", url: "", description: "" }, fields: [["title", "Title", "text", true], ["url", "Link", "url"], ["description", "Description", "textarea", true]] },
    "activities.invitedTalks": { label: "invited talk", defaults: { year: new Date().getFullYear(), title: "New invited talk", place: "", date: "", url: "" }, fields: [["year", "Year", "number"], ["title", "Event / seminar", "text", true], ["place", "Place"], ["date", "Date text"], ["url", "Event link", "url"]] },
    "vita.positions": { label: "position", defaults: { years: "2026–", title: "New position", institution: "" }, fields: [["years", "Years"], ["title", "Position", "text", true], ["institution", "Institution"]] },
    "vita.education": { label: "degree", defaults: { years: "", title: "New degree", institution: "", detail: "", url: "" }, fields: [["years", "Years"], ["title", "Degree", "text", true], ["institution", "Institution"], ["detail", "Detail"], ["url", "Detail link", "url"]] }
  };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function esc(value) { return String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); }
  function pathParts(path) { return path.split(".").map(function (part) { return /^\d+$/.test(part) ? Number(part) : part; }); }
  function get(path) { return pathParts(path).reduce(function (value, key) { return value == null ? undefined : value[key]; }, data); }
  function set(path, value) { var parts = pathParts(path); var last = parts.pop(); var target = parts.reduce(function (value, key) { return value[key]; }, data); target[last] = value; }
  function applyTheme() { Object.keys(data.theme).forEach(function (key) { document.documentElement.style.setProperty("--" + key.replace(/[A-Z]/g, function (letter) { return "-" + letter.toLowerCase(); }), data.theme[key]); }); }
  function markChanged(message) { status.textContent = message || "Unsaved changes"; status.className = "status-warn"; }
  function markSaved(message) { status.textContent = message || "Draft saved"; status.className = "status-good"; }
  function scheduleAutoSave(message) {
    clearTimeout(autoSaveTimer);
    pendingSave = true;
    markChanged(message || "Saving changes…");
    autoSaveTimer = setTimeout(function () { saveDraft("All changes saved"); }, 650);
  }

  function displayValue(path, type) {
    var value = get(path);
    if (type === "authors") return (value || []).map(function (author) { return author.name; }).join(", ");
    if (type === "links") return (value || []).map(function (item) { return item.label + " | " + item.url; }).join("\n");
    if (type === "lines") return (value || []).join("\n");
    return value == null ? "" : value;
  }

  function field(label, path, type, full, className, help) {
    type = type || "text";
    var value = displayValue(path, type);
    var control;
    if (type === "textarea" || type === "authors" || type === "links" || type === "lines") {
      control = '<textarea class="' + esc(className || "") + '" data-path="' + esc(path) + '" data-type="' + esc(type) + '">' + esc(value) + "</textarea>";
    } else {
      control = '<input type="' + esc(type) + '" data-path="' + esc(path) + '" data-type="' + esc(type) + '" value="' + esc(value) + '">';
    }
    return '<label class="editor-field ' + (full ? "full" : "") + '"><span>' + esc(label) + "</span>" + control + (help ? "<small>" + esc(help) + "</small>" : "") + "</label>";
  }

  function toggleField(label, path, help) {
    return '<label class="editor-toggle"><input type="checkbox" data-path="' + esc(path) + '" data-type="checkbox"' + (get(path) !== false ? " checked" : "") + '><span><strong>' + esc(label) + '</strong>' + (help ? "<small>" + esc(help) + "</small>" : "") + "</span></label>";
  }

  function panel(id, title, description, body) {
    return '<section class="editor-panel" id="editor-' + id + '"><header><h2>' + esc(title) + '</h2><p>' + esc(description) + "</p></header>" + body + "</section>";
  }

  function subsection(title, body) { return '<section class="editor-subsection"><h3>' + esc(title) + "</h3>" + body + "</section>"; }

  function repeatable(path, title) {
    var schema = repeatables[path];
    var items = get(path) || [];
    var cards = items.map(function (item, index) {
      var name = item.title || item.name || item.speaker || item.academicYear || (schema.label + " " + (index + 1));
      var itemKey = path + ":" + index;
      var fields = schema.fields.map(function (spec) {
        return field(spec[1], path + "." + index + "." + spec[0], spec[2], spec[3], spec[4], spec[5]);
      }).join("");
      var doiButton = path === "research.papers" ? '<button class="icon-button lookup-button" type="button" data-action="lookup-doi" data-index="' + index + '">Fetch DOI reference</button>' : "";
      var pdfButton = path === "research.papers" ? '<button class="icon-button pdf-button" type="button" data-action="choose-paper-pdf" data-index="' + index + '">' + (item.preprintPdf ? "Replace preprint PDF" : "Upload preprint PDF") + "</button>" :
        (path === "teaching.notes" ? '<button class="icon-button pdf-button" type="button" data-action="choose-lecture-note-pdf" data-index="' + index + '">' + (item.file && item.file !== "download/filename.pdf" ? "Replace PDF" : "Upload PDF") + "</button>" : "");
      var pdfPath = path === "research.papers" ? item.preprintPdf : (path === "teaching.notes" ? item.file : "");
      var pdfContentPath = path === "research.papers" ? path + "." + index + ".preprintPdf" : path + "." + index + ".file";
      var renamePdfButton = /^download\/.+\.pdf$/i.test(pdfPath || "") && pdfPath !== "download/filename.pdf" ? '<button class="icon-button" type="button" data-action="rename-download" data-content-path="' + esc(pdfContentPath) + '" data-item-path="' + esc(path) + '" data-index="' + index + '">Rename PDF file</button>' : "";
      var meta = path === "research.papers" ? "#" + (item.number || index + 1) + " · " + (item.year || "Year not set") : schema.label + " " + (index + 1);
      var search = path === "research.papers" ? ' data-search="' + esc([name, item.year, displayValue(path + "." + index + ".authors", "authors")].join(" ").toLowerCase()) + '"' : "";
      return '<details class="edit-card compact-edit-card' + (path === "research.papers" ? " paper-edit-card" : "") + '" data-item-path="' + esc(path) + '" data-item-index="' + index + '"' + (path === "research.papers" ? ' data-paper-index="' + index + '"' : "") + search + (openItemKey === itemKey ? " open" : "") + '><summary class="compact-edit-summary"><span><small>' + esc(meta) + '</small><strong data-item-heading>' + esc(name) + '</strong></span><span class="compact-edit-toggle">Edit</span></summary><div class="compact-edit-body"><div class="edit-card-actions compact-edit-actions">' + pdfButton + renamePdfButton + doiButton + '<button class="icon-button" type="button" data-action="move" data-path="' + path + '" data-index="' + index + '" data-direction="-1" aria-label="Move up">↑</button><button class="icon-button" type="button" data-action="move" data-path="' + path + '" data-index="' + index + '" data-direction="1" aria-label="Move down">↓</button><button class="icon-button danger" type="button" data-action="delete" data-path="' + path + '" data-index="' + index + '">Delete</button></div><div class="editor-grid">' + fields + "</div></div></details>";
    }).join("");
    var filter = path === "research.papers" ? '<label class="collection-search"><span class="sr-only">Search papers</span><input id="paper-search" type="search" placeholder="Search papers by title, author or year"></label>' : "";
    return '<div class="collection-toolbar"><span><strong data-collection-count="' + esc(path) + '">' + items.length + '</strong> items</span>' + filter + '<button class="add-button" type="button" data-action="add" data-path="' + path + '">+ Add ' + esc(schema.label) + (path === "research.papers" ? " manually" : "") + '</button></div><div class="repeatable-list">' + (cards || '<div class="editor-empty">No items yet.</div>') + "</div>";
  }

  function nextPaperNumber() {
    return (data.research.papers || []).reduce(function (highest, paper) {
      return Math.max(highest, Number(paper.number) || 0);
    }, 0) + 1;
  }

  function quickPaperForm() {
    return '<div class="paper-quick-add"><div class="paper-quick-intro"><p class="eyebrow">Quick add</p><h4>Add a new paper</h4><p>Paste a DOI to fill the publication details automatically. Add an arXiv link or identifier if one is available.</p></div><div class="paper-quick-fields"><label class="editor-field"><span>DOI <small>(optional)</small></span><input id="quick-paper-doi" type="text" placeholder="10.xxxx/… or https://doi.org/…"></label><label class="editor-field"><span>arXiv link or ID <small>(optional)</small></span><input id="quick-paper-arxiv" type="text" placeholder="2401.12345 or an arXiv link"></label><button class="button" type="button" data-action="quick-add-paper">Add paper</button></div><p class="paper-quick-hint">The next paper will be numbered <strong>#' + esc(nextPaperNumber()) + '</strong> and placed at the top of the list.</p></div>';
  }

  function renderSite() {
    var presetButtons = Object.keys(presets).map(function (name) { return '<button type="button" class="preset-button" style="--swatch:' + presets[name].accent + '" data-action="preset" data-preset="' + esc(name) + '">' + esc(name) + "</button>"; }).join("");
    var colours = Object.keys(data.theme).map(function (key) { return field(key.replace(/([A-Z])/g, " $1").replace(/^./, function (c) { return c.toUpperCase(); }), "theme." + key, "color"); }).join("");
    return panel("site", "Site & colours", "Edit the name, introduction, contact details, imagery and complete colour template.",
      subsection("Identity", '<div class="editor-grid">' + field("Name", "meta.name") + field("Role", "meta.role") + field("Leipzig University logo path", "meta.universityLogo") + field("Leipzig University link", "meta.universityUrl", "url") + field("Search description", "meta.pageDescription", "textarea", true) + "</div>") +
      subsection("Colour template", '<div class="color-presets">' + presetButtons + '</div><div class="editor-grid three">' + colours + "</div>") +
      subsection("Homepage portrait", '<div class="asset-upload-card"><img src="' + esc(data.home.portrait) + '" alt="Current homepage portrait"><div><strong>Current portrait</strong><code>' + esc(data.home.portrait) + '</code><p>Choose a JPG, PNG or WebP image. The website keeps the full photograph visible without cropping it.</p><button class="button secondary" type="button" data-action="choose-portrait">Choose new portrait</button></div></div>') +
      subsection("Temporary homepage notice", toggleField("Show the temporary contact notice", "home.notice.enabled", "Turn this off when Leipzig University services are available again.") + '<div class="asset-upload-card contact-email-preview"><img src="' + esc(data.home.notice.emailImage || "assets/temporary-email.png") + '" alt="Current temporary contact email"><div><strong>Current contact email</strong><code>' + esc(data.home.notice.emailImage || "assets/temporary-email.png") + '</code><p>The public website displays this address as an image to reduce automated spam harvesting.</p></div></div><div class="editor-grid notice-editor-grid">' + field("Notice text", "home.notice.text", "textarea", true) + field("Temporary email image path", "home.notice.emailImage", "text", true) + "</div>") +
      subsection("Homepage introduction and links", '<div class="editor-grid">' + field("Introduction", "home.intro", "textarea", true, "tall") + '</div><p class="editor-note">To add a link inside this introduction, click <strong>Add homepage link</strong>, copy the exact words that should be clickable, and paste the web address.</p>' + repeatable("home.links", "Links within the homepage introduction")) +
      subsection("Homepage contact and captions", '<div class="editor-grid">' + field("Address (one line per row)", "home.address", "lines", true) + field("Office", "home.office") + field("Entrance caption", "home.entranceNote") + field("Photo credit", "home.photoCredit") + field("Institute image path", "home.instituteImage") + field("Email image path", "home.emailImage") + "</div>")
    );
  }

  function renderResearch() {
    var collaboratorFields = Object.keys(data.research.collaborators).map(function (key) {
      var collaborator = data.research.collaborators[key];
      return '<details class="edit-card compact-edit-card"><summary class="compact-edit-summary"><span><small>Collaborator</small><strong>' + esc(collaborator.name) + '</strong></span><span class="compact-edit-toggle">Edit</span></summary><div class="compact-edit-body"><div class="editor-grid">' + field("Name", "research.collaborators." + key + ".name") + field("Profile link", "research.collaborators." + key + ".url", "url") + "</div></div></details>";
    }).join("");
    return panel("research", "Research", "Papers, abstracts, journal links and collaborator profiles.",
      subsection("Papers", quickPaperForm() + '<p class="editor-note">Open <strong>Edit</strong> to change a paper or upload its PDF. When this editor is opened with the supplied launcher, PDFs are copied directly into <strong>download</strong>. DOI details come from Crossref.</p>' + repeatable("research.papers", "Papers")) +
      subsection("Research introduction & funding", toggleField("Show the ERC funding box", "research.showFunding", "Turn this off to remove the entire ERC box from the public Research page.") + '<div class="editor-grid funding-editor-grid">' + field("Introduction", "research.intro", "textarea", true, "tall") + field("Funding text", "research.fundingText", "textarea", true) + field("Funding link", "research.fundingUrl", "url") + field("Funding logo path", "research.fundingLogo") + "</div>") +
      subsection("Collaborator links", '<div class="repeatable-list">' + collaboratorFields + "</div>") +
      subsection("Reports", repeatable("research.reports", "Reports"))
    );
  }

  function renderTeaching() {
    return panel("teaching", "Teaching", "Add lecture-note PDFs and courses without changing the page layout.", subsection("Lecture notes", repeatable("teaching.notes", "Lecture notes")) + subsection("Courses", repeatable("teaching.courses", "Courses")));
  }

  function renderSeminar() {
    return panel("seminar", "GR & PDE seminar", "Calendar settings, organisers, talk details and clickable abstracts.",
      subsection("Talks", '<p class="editor-note">Talks are ordered newest first. New talks are added at the top automatically.</p>' + repeatable("seminar.talks", "Talks")) +
      subsection("Seminar details", '<div class="editor-grid">' + field("Title", "seminar.title", "text", true) + field("Time", "seminar.time") + field("Location", "seminar.location") + field("Mailing-list link", "seminar.mailingList", "url") + field("Google Calendar embed link", "seminar.calendarEmbed", "url", true) + field("Calendar subscription link", "seminar.calendarIcs", "url", true) + "</div>") +
      subsection("Organisers", repeatable("seminar.organisers", "Organisers")) +
      subsection("Older archive", '<div class="editor-grid">' + field("One talk per line", "seminar.archive", "lines", true, "tall") + "</div>")
    );
  }

  function renderTeam() {
    var groups = data.team.groups.map(function (group, groupIndex) {
      var formerMembers = (group.title || "").trim().toLowerCase() === "former members";
      var people = group.people.map(function (person, personIndex) {
        var base = "team.groups." + groupIndex + ".people." + personIndex;
        return '<details class="edit-card compact-edit-card person-editor" data-person-index="' + personIndex + '"><summary class="compact-edit-summary"><span><small>' + (formerMembers ? "Former member" : "Team member") + '</small><strong>' + esc(person.name || "New person") + '</strong></span><span class="compact-edit-toggle">Edit</span></summary><div class="compact-edit-body"><div class="edit-card-actions compact-edit-actions"><button class="icon-button" type="button" data-action="move-person" data-group="' + groupIndex + '" data-index="' + personIndex + '" data-direction="-1" aria-label="Move ' + esc(person.name || "person") + ' up"' + (personIndex === 0 ? " disabled" : "") + '>↑ Move up</button><button class="icon-button" type="button" data-action="move-person" data-group="' + groupIndex + '" data-index="' + personIndex + '" data-direction="1" aria-label="Move ' + esc(person.name || "person") + ' down"' + (personIndex === group.people.length - 1 ? " disabled" : "") + '>↓ Move down</button><button class="icon-button danger" type="button" data-action="delete-person" data-group="' + groupIndex + '" data-index="' + personIndex + '">Delete</button></div><div class="editor-grid three">' + field("Name", base + ".name") + field(formerMembers ? "Thesis link" : "Profile link", base + ".url", "url") + field(formerMembers ? "Degree and year" : "Note", base + ".note") + "</div></div></details>";
      }).join("");
      return '<details class="group-editor" data-group-index="' + groupIndex + '"><summary class="group-editor-summary"><span><small>Group · ' + group.people.length + ' people</small><strong>' + esc(group.title || "New group") + '</strong></span><span class="compact-edit-toggle">Manage</span></summary><div class="group-editor-body"><div class="group-title-row">' + field("Group heading", "team.groups." + groupIndex + ".title") + '<button type="button" class="icon-button danger" data-action="delete-group" data-index="' + groupIndex + '">Delete group</button></div><div class="collection-toolbar"><span><strong>' + group.people.length + '</strong> people</span><button class="add-button" type="button" data-action="add-person" data-group="' + groupIndex + '">+ Add person</button></div><div class="repeatable-list">' + (people || '<div class="editor-empty">No people yet.</div>') + "</div></div></details>";
    }).join("");
    return panel("team", "Team", "Add, edit and reorder people within each group.",
      subsection("People", '<div class="collection-toolbar"><span><strong>' + data.team.groups.length + '</strong> groups</span><button class="add-button" type="button" data-action="add-group">+ Add group</button></div><div class="group-list">' + groups + "</div>") +
      subsection("Open positions", '<div class="editor-grid">' + field("Status text", "team.openings.text") + field("Optional link", "team.openings.url", "url") + "</div>")
    );
  }

  function renderActivities() {
    return panel("activities", "Activities", "Seminars, workshops and invited talks.", subsection("Invited talks", '<p class="editor-note">New talks are added at the top. Use the arrow buttons if you need to adjust the order.</p>' + repeatable("activities.invitedTalks", "Invited talks")) + subsection("Seminars", repeatable("activities.seminars", "Seminars")) + subsection("Workshops", repeatable("activities.workshops", "Workshops")));
  }

  function renderVita() {
    return panel("vita", "Vita", "Academic positions, education and the CV download.", subsection("CV file", '<div class="editor-grid">' + field("Button label", "vita.cvLabel") + field("PDF path", "vita.cvFile") + "</div>") + subsection("Positions", repeatable("vita.positions", "Positions")) + subsection("Education", repeatable("vita.education", "Education")));
  }

  function sectionCount(id) {
    if (id === "research") return data.research.papers.length;
    if (id === "teaching") return data.teaching.notes.length + data.teaching.courses.length;
    if (id === "seminar") return data.seminar.talks.length;
    if (id === "team") return data.team.groups.reduce(function (total, group) { return total + group.people.length; }, 0);
    if (id === "activities") return data.activities.seminars.length + data.activities.workshops.length + data.activities.invitedTalks.length;
    if (id === "vita") return data.vita.positions.length + data.vita.education.length;
    return "";
  }

  function switchSection(id, scroll) {
    if (!sectionIds.includes(id)) return;
    activeSection = id;
    main.querySelectorAll(".editor-panel").forEach(function (panelElement) {
      panelElement.hidden = panelElement.id !== "editor-" + id;
    });
    var selectedButton;
    nav.querySelectorAll("[data-section]").forEach(function (button) {
      var selected = button.dataset.section === id;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-current", selected ? "page" : "false");
      if (selected) selectedButton = button;
    });
    var navScroller = nav.parentElement;
    if (selectedButton && navScroller.scrollWidth > navScroller.clientWidth) {
      navScroller.scrollLeft = Math.max(0, selectedButton.offsetLeft - (navScroller.clientWidth - selectedButton.offsetWidth) / 2);
    }
    history.replaceState(null, "", location.pathname + location.search + "#" + id);
    if (scroll) {
      var layout = document.querySelector(".editor-layout");
      window.scrollTo({ top: Math.max(0, layout.offsetTop - 16), behavior: "smooth" });
    }
  }

  function render() {
    applyTheme();
    nav.innerHTML = sections.map(function (section) {
      var count = sectionCount(section[0]);
      return '<button type="button" data-action="switch-section" data-section="' + section[0] + '"><span>' + esc(section[1]) + '</span>' + (count !== "" ? '<small>' + count + "</small>" : "") + "</button>";
    }).join("");
    main.innerHTML = [renderSite(), renderResearch(), renderTeaching(), renderSeminar(), renderTeam(), renderActivities(), renderVita()].join("");
    switchSection(activeSection, false);
  }

  function inputValue(input) {
    var type = input.dataset.type;
    if (type === "checkbox") return input.checked;
    if (type === "number") return input.value === "" ? "" : Number(input.value);
    if (type === "lines") return input.value.split("\n").map(function (line) { return line.trim(); }).filter(Boolean);
    if (type === "links") return input.value.split("\n").map(function (line) {
      var parts = line.split("|");
      return { label: (parts.shift() || "Link").trim(), url: parts.join("|").trim() };
    }).filter(function (item) { return item.label || item.url; });
    if (type === "authors") {
      var old = get(input.dataset.path) || [];
      return input.value.split(",").map(function (name) {
        name = name.trim();
        var existing = old.find(function (author) { return author.name === name; });
        if (existing) return existing;
        var collaborator = Object.values(data.research.collaborators).find(function (person) { return person.name === name; });
        return collaborator ? { name: name, url: collaborator.url } : { name: name };
      }).filter(function (author) { return author.name; });
    }
    return input.value;
  }

  function saveDraft(message) {
    clearTimeout(autoSaveTimer);
    pendingSave = false;
    data.meta.lastUpdated = new Date().toISOString().slice(0, 10);
    localStorage.setItem(draftKey, JSON.stringify(data));
    markSaved(message || "Draft saved in this browser");
  }

  function download(name, text, type) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function downloadFile(name, file) {
    var url = URL.createObjectURL(file);
    var anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function safeAssetName(name) {
    var original = String(name || "file").normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    var dot = original.lastIndexOf(".");
    var extension = dot > 0 ? original.slice(dot).toLowerCase().replace(/[^.a-z0-9]/g, "") : "";
    var stem = (dot > 0 ? original.slice(0, dot) : original).replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "") || "file";
    return stem + extension;
  }

  async function helperFetch(path, options) {
    options = options || {};
    options.headers = Object.assign({}, options.headers || {}, { "X-Editor-Token": editorToken });
    var response = await fetch(path, options);
    var result = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(result.error || "The local website helper could not save this file.");
    return result;
  }

  async function connectLocalHelper() {
    if (!editorToken) {
      fileModeStatus.textContent = "Uploads need the Open Website Editor launcher to be copied directly into assets and download.";
      fileModeStatus.className = "file-mode-status file-mode-manual";
      saveSiteFilesButton.textContent = "Download website update";
      return;
    }
    try {
      await helperFetch("/__editor/status", { cache: "no-store" });
      directFileMode = true;
      document.body.classList.add("direct-file-mode");
      fileModeStatus.textContent = "Connected: images, PDFs and content save directly into this website folder.";
      fileModeStatus.className = "file-mode-status file-mode-connected";
      saveSiteFilesButton.textContent = "Save website files";
      checkLinkedPreprints();
    } catch (error) {
      fileModeStatus.textContent = "The local file helper is not connected. Reopen the editor with Open Website Editor.command.";
      fileModeStatus.className = "file-mode-status file-mode-manual";
      saveSiteFilesButton.textContent = "Download website update";
    }
  }

  async function checkLinkedPreprints() {
    var linked = (data.research.papers || []).filter(function (paper) { return paper.preprintPdf; });
    if (!linked.length) return;
    var missing = await Promise.all(linked.map(async function (paper) {
      try {
        var response = await fetch(paper.preprintPdf, { method: "HEAD", cache: "no-store" });
        return response.ok ? null : paper;
      } catch (error) { return paper; }
    }));
    missing = missing.filter(Boolean);
    if (missing.length) markChanged(missing.length + " linked preprint PDF" + (missing.length === 1 ? " is" : "s are") + " missing. Open each paper and upload the PDF again.");
  }

  async function storeWebsiteFile(file, folder) {
    var filename = safeAssetName(file.name);
    if (directFileMode) {
      return helperFetch("/__editor/upload?folder=" + encodeURIComponent(folder) + "&name=" + encodeURIComponent(filename), {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file
      });
    }
    downloadFile(filename, file);
    return { path: folder + "/" + filename, direct: false };
  }

  async function renameDownloadFile(contentPath, itemPath, index) {
    var currentPath = String(get(contentPath) || "");
    if (!/^download\/.+\.pdf$/i.test(currentPath)) {
      markChanged("Upload or link a PDF before renaming it");
      return;
    }
    if (!directFileMode) {
      markChanged("Open the editor with Open Website Editor.command to rename files in the download folder");
      return;
    }
    var currentName = currentPath.split("/").pop();
    var requestedName = prompt("Filename in the download folder:", currentName);
    if (requestedName == null) return;
    requestedName = requestedName.trim();
    if (!requestedName) { markChanged("Enter a filename for the PDF"); return; }
    if (!/\.pdf$/i.test(requestedName)) requestedName += ".pdf";
    var newName = safeAssetName(requestedName);
    if (!/\.pdf$/i.test(newName)) { markChanged("The filename must end in .pdf"); return; }
    if (newName === currentName) { markSaved("The PDF already has that filename"); return; }
    try {
      markChanged("Renaming PDF…");
      var result = await helperFetch("/__editor/rename", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "download", from: currentName, to: newName })
      });
      set(contentPath, result.path);
      openItemKey = itemPath + ":" + index;
      render();
      await saveContentToWebsite("PDF renamed to " + result.name);
      focusItemEditor(itemPath, index);
    } catch (error) {
      markChanged("Could not rename the PDF: " + error.message);
    }
  }

  async function saveContentToWebsite(message) {
    saveDraft("Saving website files…");
    if (!directFileMode) { await exportContent(); return false; }
    await helperFetch("/__editor/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    markSaved(message || "Website files saved");
    return true;
  }

  async function prepareCyberduckUpload(button) {
    if (!directFileMode) {
      markChanged("Open the editor with Open Website Editor.command to prepare the Cyberduck folder");
      return;
    }
    var originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing folder…";
    try {
      await saveContentToWebsite("Website content saved");
      var result = await helperFetch("/__editor/prepare-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reveal: true })
      });
      markSaved("Cyberduck folder ready: " + result.folderName);
    } catch (error) {
      markChanged("Could not prepare the Cyberduck folder: " + error.message);
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }

  function contentFile() { return "window.SITE_CONTENT = " + JSON.stringify(data, null, 2) + ";\n"; }

  function normaliseDOI(value) {
    return String(value || "").trim()
      .replace(/^doi:\s*/i, "")
      .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
      .replace(/[?#].*$/, "");
  }

  function normaliseArxiv(value) {
    var arxiv = String(value || "").trim();
    if (!arxiv) return "";
    arxiv = arxiv.replace(/^arxiv:\s*/i, "");
    var match = arxiv.match(/(?:arxiv\.org\/(?:abs|pdf)\/)?([a-z-]+(?:\.[A-Z]{2})?\/\d{7}|\d{4}\.\d{4,5})(v\d+)?(?:\.pdf)?$/i);
    return match ? "https://arxiv.org/abs/" + match[1] + (match[2] || "") : arxiv;
  }

  function cleanMetadataText(value) {
    var element = document.createElement("template");
    element.innerHTML = String(value || "");
    return (element.content.textContent || "").replace(/\s+/g, " ").trim();
  }

  function crossrefYear(metadata) {
    var date = metadata["published-print"] || metadata.published || metadata["published-online"] || metadata.issued;
    return date && date["date-parts"] && date["date-parts"][0] ? date["date-parts"][0][0] : "";
  }

  function formatJournalReference(metadata) {
    var journal = cleanMetadataText((metadata["container-title"] || [""])[0]);
    if (!journal) throw new Error("Crossref returned no journal title for this DOI.");
    var volume = cleanMetadataText(metadata.volume);
    var issue = cleanMetadataText(metadata.issue).replace(/^0+(?=\d)/, "");
    var page = cleanMetadataText(metadata.page).replace(/(\d)-(\d)/g, "$1–$2");
    var article = cleanMetadataText(metadata["article-number"]);
    var locator = page || article;
    if (!page && article && /springer/i.test(metadata.publisher || "")) locator = "article " + article;
    var year = crossrefYear(metadata);
    var reference = journal;
    if (volume) reference += " " + volume;
    if (issue) reference += " (" + issue + ")";
    if (locator) reference += ", " + locator;
    if (year) reference += " (" + year + ")";
    return reference.replace(/\.$/, "") + ".";
  }

  function crossrefAuthors(metadata) {
    return (metadata.author || []).map(function (author) {
      var name = cleanMetadataText([author.given, author.family].filter(Boolean).join(" "));
      if (!name) return null;
      var collaborator = Object.values(data.research.collaborators).find(function (person) {
        return person.name.toLowerCase() === name.toLowerCase();
      });
      return collaborator ? { name: name, url: collaborator.url } : { name: name };
    }).filter(Boolean);
  }

  function applyCrossrefMetadata(paper, metadata, doi) {
    var journal = formatJournalReference(metadata);
    var canonicalDOI = metadata.DOI || doi;
    var authors = crossrefAuthors(metadata);
    var year = crossrefYear(metadata);
    paper.doi = canonicalDOI;
    paper.journalUrl = metadata.URL || ("https://doi.org/" + canonicalDOI);
    paper.journal = journal;
    if (metadata.title && metadata.title[0]) paper.title = cleanMetadataText(metadata.title[0]);
    if (authors.length) paper.authors = authors;
    if (year) paper.year = Number(year);
    if (metadata.abstract) paper.abstract = cleanMetadataText(metadata.abstract);
  }

  function focusItemEditor(path, index) {
    requestAnimationFrame(function () {
      var card = main.querySelector('[data-item-path="' + path + '"][data-item-index="' + index + '"]');
      if (!card) return;
      card.open = true;
      card.scrollIntoView({ behavior: "smooth", block: "start" });
      var preferred = card.querySelector('[data-path="' + path + "." + index + '.title"]') || card.querySelector("input, textarea");
      if (preferred) preferred.focus();
    });
  }

  function focusTeamEditor(groupIndex, personIndex) {
    requestAnimationFrame(function () {
      var group = main.querySelector('[data-group-index="' + groupIndex + '"]');
      if (!group) return;
      group.open = true;
      var target = personIndex == null ? group : group.querySelector('[data-person-index="' + personIndex + '"]');
      if (target && "open" in target) target.open = true;
      (target || group).scrollIntoView({ behavior: "smooth", block: "start" });
      var input = (target || group).querySelector("input, textarea");
      if (input) input.focus();
    });
  }

  async function fetchCrossref(doi) {
    var response = await fetch("https://api.crossref.org/works/" + encodeURIComponent(doi));
    if (!response.ok) throw new Error(response.status === 404 ? "DOI not found in Crossref." : "Crossref could not retrieve this DOI.");
    return (await response.json()).message;
  }

  async function quickAddPaper(button) {
    var doiInput = document.getElementById("quick-paper-doi");
    var arxivInput = document.getElementById("quick-paper-arxiv");
    var doi = normaliseDOI(doiInput.value);
    var arxiv = normaliseArxiv(arxivInput.value);
    if (doiInput.value.trim() && !/^10\.\d{4,9}\/\S+$/i.test(doi)) {
      markChanged("Enter a valid DOI, or leave the DOI field empty to add the paper manually");
      doiInput.focus();
      return;
    }

    var paper = clone(repeatables["research.papers"].defaults);
    paper.number = nextPaperNumber();
    paper.arxiv = arxiv;
    var originalLabel = button.textContent;
    if (doi) {
      button.disabled = true;
      button.textContent = "Fetching details…";
      status.textContent = "Checking DOI metadata…";
      status.className = "";
      try {
        applyCrossrefMetadata(paper, await fetchCrossref(doi), doi);
      } catch (error) {
        button.disabled = false;
        button.textContent = originalLabel;
        markChanged("Paper was not added: " + error.message);
        return;
      }
    }

    data.research.papers.unshift(paper);
    openItemKey = "research.papers:0";
    render();
    saveDraft(doi ? "Paper added and details saved" : "Paper added — complete its details");
    focusItemEditor("research.papers", 0);
  }

  async function lookupDOI(index, button) {
    var paper = data.research.papers[index];
    var doi = normaliseDOI(paper.doi || paper.journalUrl);
    if (!/^10\.\d{4,9}\/\S+$/i.test(doi)) {
      markChanged("Enter a valid DOI before fetching the reference");
      var doiInput = main.querySelector('[data-path="research.papers.' + index + '.doi"]');
      if (doiInput) doiInput.focus();
      return;
    }
    var originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = "Fetching…";
    status.textContent = "Checking DOI metadata…";
    status.className = "";
    try {
      applyCrossrefMetadata(paper, await fetchCrossref(doi), doi);
      openItemKey = "research.papers:" + index;
      render();
      saveDraft("Journal reference fetched and saved");
      focusItemEditor("research.papers", index);
    } catch (error) {
      markChanged("DOI lookup failed: " + error.message);
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.textContent = originalLabel;
      }
    }
  }

  async function exportContent() {
    saveDraft("Draft saved; choose where to save content.js");
    var contents = contentFile();
    if (window.showSaveFilePicker) {
      try {
        var handle = await window.showSaveFilePicker({ suggestedName: "content.js", types: [{ description: "Website content", accept: { "text/javascript": [".js"] } }] });
        var writable = await handle.createWritable();
        await writable.write(contents);
        await writable.close();
        markSaved("content.js saved — publish it in the data folder");
        return;
      } catch (error) {
        if (error.name === "AbortError") { markChanged("Save cancelled; your draft is still safe"); return; }
      }
    }
    download("content.js", contents, "text/javascript");
    markSaved("content.js downloaded — replace the file in the data folder");
  }

  function filterPapers(value) {
    var query = String(value || "").trim().toLowerCase();
    var cards = Array.from(main.querySelectorAll('[data-item-path="research.papers"]'));
    var visible = 0;
    cards.forEach(function (card) {
      var match = !query || card.dataset.search.includes(query);
      card.hidden = !match;
      if (match) visible += 1;
    });
    var counter = main.querySelector('[data-collection-count="research.papers"]');
    if (counter) counter.textContent = query ? visible + " of " + cards.length : cards.length;
  }

  main.addEventListener("input", function (event) {
    if (event.target.id === "paper-search") {
      filterPapers(event.target.value);
      return;
    }
    var input = event.target.closest("[data-path]");
    if (!input) return;
    set(input.dataset.path, inputValue(input));
    if (/\.(title|name|speaker|academicYear)$/.test(input.dataset.path)) {
      var itemCard = input.closest("[data-item-path]");
      var itemHeading = itemCard && itemCard.querySelector("[data-item-heading]");
      if (itemHeading) itemHeading.textContent = String(input.value || "").trim() || "Untitled item";
    }
    if (input.type === "color") applyTheme();
    scheduleAutoSave();
  });

  main.addEventListener("toggle", function (event) {
    var item = event.target.closest("[data-item-path]");
    if (item && item.open) openItemKey = item.dataset.itemPath + ":" + item.dataset.itemIndex;
  }, true);

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-action]");
    if (!button) return;
    var action = button.dataset.action;
    var path = button.dataset.path;
    var index = Number(button.dataset.index);
    if (action === "switch-section") { switchSection(button.dataset.section, true); return; }
    if (action === "quick-add-paper") { quickAddPaper(button); return; }
    if (action === "choose-paper-pdf") { pendingPdfIndex = index; paperPdfFile.click(); return; }
    if (action === "choose-lecture-note-pdf") { pendingLectureNoteIndex = index; lectureNotePdfFile.click(); return; }
    if (action === "rename-download") { renameDownloadFile(button.dataset.contentPath, button.dataset.itemPath, index); return; }
    if (action === "choose-portrait") { portraitImageFile.click(); return; }
    if (action === "add") {
      var addedItems = get(path);
      var addedItem = clone(repeatables[path].defaults);
      if (path === "research.papers") addedItem.number = nextPaperNumber();
      var addAtTop = path === "teaching.courses" || path === "activities.invitedTalks" || path === "seminar.talks";
      if (addAtTop) addedItems.unshift(addedItem);
      else addedItems.push(addedItem);
      var addedIndex = addAtTop ? 0 : addedItems.length - 1;
      openItemKey = path + ":" + addedIndex;
      render();
      saveDraft("Item added and saved");
      focusItemEditor(path, addedIndex);
      return;
    }
    if (action === "delete") {
      if (confirm("Delete this item?")) { get(path).splice(index, 1); openItemKey = ""; render(); saveDraft("Item deleted"); }
      return;
    }
    if (action === "move") {
      var array = get(path);
      var next = index + Number(button.dataset.direction);
      if (next >= 0 && next < array.length) {
        array.splice(next, 0, array.splice(index, 1)[0]);
        openItemKey = path + ":" + next;
        render();
        saveDraft("Order updated");
        focusItemEditor(path, next);
      }
      return;
    }
    if (action === "lookup-doi") { lookupDOI(index, button); return; }
    if (action === "preset") { data.theme = clone(presets[button.dataset.preset]); render(); saveDraft("Colour template saved"); return; }
    if (action === "add-person") {
      var groupIndex = Number(button.dataset.group);
      var people = data.team.groups[groupIndex].people;
      people.push({ name: "New person", url: "", note: "" });
      render();
      saveDraft("Person added");
      focusTeamEditor(groupIndex, people.length - 1);
      return;
    }
    if (action === "move-person") {
      var moveGroupIndex = Number(button.dataset.group);
      var groupPeople = data.team.groups[moveGroupIndex].people;
      var nextPersonIndex = index + Number(button.dataset.direction);
      if (nextPersonIndex >= 0 && nextPersonIndex < groupPeople.length) {
        groupPeople.splice(nextPersonIndex, 0, groupPeople.splice(index, 1)[0]);
        render();
        saveDraft("People order updated");
        focusTeamEditor(moveGroupIndex, nextPersonIndex);
      }
      return;
    }
    if (action === "delete-person") {
      if (confirm("Delete this person?")) { data.team.groups[Number(button.dataset.group)].people.splice(index, 1); render(); saveDraft("Person deleted"); }
      return;
    }
    if (action === "add-group") {
      data.team.groups.push({ title: "New group", people: [] });
      var newGroupIndex = data.team.groups.length - 1;
      render();
      saveDraft("Group added");
      focusTeamEditor(newGroupIndex);
      return;
    }
    if (action === "delete-group") {
      if (confirm("Delete this group and everyone in it?")) { data.team.groups.splice(index, 1); render(); saveDraft("Group deleted"); }
      return;
    }
    if (action === "save-draft") { saveDraft("All changes saved"); return; }
    if (action === "preview") { saveDraft("All changes saved; preview opened"); window.open("index.html?preview=1", "site-preview"); return; }
    if (action === "save-site-files") {
      saveContentToWebsite(directFileMode ? "Website content saved directly" : "Website update downloaded").catch(function (error) { markChanged("Could not save website files: " + error.message); });
      return;
    }
    if (action === "prepare-upload") { prepareCyberduckUpload(button); return; }
    if (action === "export") { exportContent(); return; }
    if (action === "export-json") { saveDraft("Backup downloaded"); download("website-content-backup.json", JSON.stringify(data, null, 2) + "\n", "application/json"); return; }
    if (action === "import-trigger") importFile.click();
  });

  paperPdfFile.addEventListener("change", async function () {
    var file = paperPdfFile.files[0];
    var paper = pendingPdfIndex == null ? null : data.research.papers[pendingPdfIndex];
    if (!file || !paper) { paperPdfFile.value = ""; pendingPdfIndex = null; return; }
    if (!/\.pdf$/i.test(file.name)) {
      markChanged("Please choose a PDF file");
      paperPdfFile.value = "";
      pendingPdfIndex = null;
      return;
    }
    var index = pendingPdfIndex;
    try {
      markChanged("Saving preprint PDF…");
      var stored = await storeWebsiteFile(file, "download");
      paper.preprintPdf = stored.path;
      openItemKey = "research.papers:" + index;
      render();
      saveDraft(stored.direct ? "Preprint PDF saved" : "Preprint PDF selected");
      if (stored.direct) await saveContentToWebsite("Preprint PDF and website content saved");
      else markChanged("PDF downloaded. Move it into Website-readable/download before publishing the website.");
      focusItemEditor("research.papers", index);
    } catch (error) {
      markChanged("Could not save the preprint PDF: " + error.message);
    } finally {
      paperPdfFile.value = "";
      pendingPdfIndex = null;
    }
  });

  lectureNotePdfFile.addEventListener("change", async function () {
    var file = lectureNotePdfFile.files[0];
    var note = pendingLectureNoteIndex == null ? null : data.teaching.notes[pendingLectureNoteIndex];
    if (!file || !note) { lectureNotePdfFile.value = ""; pendingLectureNoteIndex = null; return; }
    if (!/\.pdf$/i.test(file.name)) {
      markChanged("Please choose a PDF file");
      lectureNotePdfFile.value = "";
      pendingLectureNoteIndex = null;
      return;
    }
    var index = pendingLectureNoteIndex;
    try {
      markChanged("Saving lecture-note PDF…");
      var stored = await storeWebsiteFile(file, "download");
      note.file = stored.path;
      openItemKey = "teaching.notes:" + index;
      render();
      saveDraft(stored.direct ? "Lecture-note PDF saved" : "Lecture-note PDF selected");
      if (stored.direct) await saveContentToWebsite("Lecture-note PDF and website content saved");
      else markChanged("PDF downloaded. Move it into Website-readable/download before publishing the website.");
      focusItemEditor("teaching.notes", index);
    } catch (error) {
      markChanged("Could not save the lecture-note PDF: " + error.message);
    } finally {
      lectureNotePdfFile.value = "";
      pendingLectureNoteIndex = null;
    }
  });

  portraitImageFile.addEventListener("change", async function () {
    var file = portraitImageFile.files[0];
    if (!file) return;
    if (!/\.(?:jpe?g|png|webp)$/i.test(file.name)) {
      markChanged("Please choose a JPG, PNG or WebP image");
      portraitImageFile.value = "";
      return;
    }
    try {
      markChanged("Saving homepage portrait…");
      var stored = await storeWebsiteFile(file, "assets");
      data.home.portrait = stored.path;
      render();
      saveDraft(stored.direct ? "Homepage portrait saved" : "Homepage portrait selected");
      if (stored.direct) await saveContentToWebsite("Homepage portrait and website content saved");
      else markChanged("Image downloaded. Move it into Website-readable/assets before publishing the website.");
    } catch (error) {
      markChanged("Could not save the homepage portrait: " + error.message);
    } finally {
      portraitImageFile.value = "";
    }
  });

  importFile.addEventListener("change", async function () {
    var file = importFile.files[0];
    if (!file) return;
    try {
      var text = await file.text();
      var start = text.indexOf("{");
      var end = text.lastIndexOf("}");
      var imported = JSON.parse(text.slice(start, end + 1));
      if (!imported.meta || !imported.theme || !imported.research) throw new Error("This is not a website content file.");
      data = imported;
      saveDraft("Content imported and saved as a draft");
      render();
    } catch (error) {
      status.textContent = "Import failed: " + error.message;
      status.className = "status-warn";
    }
    importFile.value = "";
  });

  window.addEventListener("hashchange", function () {
    var requested = location.hash.slice(1);
    if (sectionIds.includes(requested)) switchSection(requested, false);
  });

  window.addEventListener("beforeunload", function (event) {
    if (pendingSave) { event.preventDefault(); event.returnValue = ""; }
  });

  render();
  connectLocalHelper();
})();
