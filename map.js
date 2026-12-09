(function () {
  "use strict";

  var DATA_URL = "data/Official-GeoPortal.geojson";
  var MAX_VISIBLE_PROJECTS = 6;
  var CENTER = [14.56, 120.95]; // Manila Bay
  var COLORS = { Planned: "#4d78a8", Ongoing: "#d38a00", Completed: "#2e7d5b" };

  // Source-based project records used if the optional GeoJSON file cannot be loaded.
  var FALLBACK = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          name: "Pasay Reclamation and Development Project",
          status: "Ongoing",
          area_ha: 360,
          agency: "Pasay City Government and SM Prime Holdings Inc.",
          milestone: "Reclamation milestone: as of 31 December 2025, PRA reported 360 ha reclaimed above 1.5 m MLLW and ready for horizontal construction such as roads and bridges. PRA also reported requesting Survey Authority for Phase 5 (71.43 ha) on 18 December 2025.",
          source_url: "https://www.pea.gov.ph/360-hectare-pasay-reclamation-and-development-project/"
        },
        geometry: null
      },
      {
        type: "Feature",
        properties: {
          name: "Pasay Harbor City Reclamation Project",
          status: "Ongoing",
          area_ha: 265,
          agency: "Pasay City Government and Pasay Harbor City Corporation",
          milestone: "As of 31 December 2025, PRA reported 129.23 ha of Island A remained below water. Reclamation resumed after suspension was lifted in November 2025; work was expected to continue through 2026, with total completion expected by August 2028.",
          source_url: "https://www.pea.gov.ph/265-hectare-pasay-harbor-city-reclamation-project/"
        },
        geometry: null
      },
      {
        type: "Feature",
        properties: {
          name: "Illustrative placeholder — Planned example",
          status: "Planned",
          agency: "Illustrative placeholder; not an actual project",
          is_placeholder: true,
          milestone: "Sample feature and shape for demonstrating the portal only. This is not a real project or verified location."
        },
        geometry: {
          type: "Polygon",
          coordinates: [[[120.9050, 14.4900], [120.9200, 14.4900], [120.9200, 14.4780], [120.9050, 14.4780], [120.9050, 14.4900]]]
        }
      },
      {
        type: "Feature",
        properties: {
          name: "Illustrative placeholder — Ongoing example",
          status: "Ongoing",
          agency: "Illustrative placeholder; not an actual project",
          is_placeholder: true,
          milestone: "Sample feature and shape for demonstrating the portal only. This is not a real project or verified location."
        },
        geometry: {
          type: "Polygon",
          coordinates: [[[120.9620, 14.5380], [120.9780, 14.5390], [120.9770, 14.5240], [120.9610, 14.5230], [120.9620, 14.5380]]]
        }
      },
      {
        type: "Feature",
        properties: {
          name: "Illustrative placeholder — Completed example",
          status: "Completed",
          agency: "Illustrative placeholder; not an actual project",
          is_placeholder: true,
          milestone: "Sample feature and shape for demonstrating the portal only. This is not a real project or verified location."
        },
        geometry: {
          type: "Polygon",
          coordinates: [[[120.9600, 14.5880], [120.9680, 14.5880], [120.9680, 14.5800], [120.9600, 14.5800], [120.9600, 14.5880]]]
        }
      }
    ]
  };

  var map = L.map("map", { zoomControl: true }).setView(CENTER, 12);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap contributors"
  }).addTo(map);
  map.on("popupopen", function (event) {
    window.requestAnimationFrame(function () {
      var mapTop = map.getContainer().getBoundingClientRect().top;
      var popupTop = event.popup.getElement().getBoundingClientRect().top;
      var topGap = 12;
      if (popupTop < mapTop + topGap) {
        map.panBy([0, -(mapTop + topGap - popupTop)], { animate: false });
      }
    });
  });

  var layerGroup = L.layerGroup().addTo(map);
  var features = [];
  var layersById = {};
  var activeStatuses = { Planned: true, Ongoing: true, Completed: true };

  var listEl = document.getElementById("project-list");
  var emptyEl = document.getElementById("empty");
  var noteEl = document.getElementById("data-note");
  var searchEl = document.getElementById("project-search");
  var resultSummaryEl = document.getElementById("result-summary");
  var languageToggle = document.getElementById("language-toggle");
  var currentLanguage = "en";

  try {
    currentLanguage = localStorage.getItem("baybay-language") === "fil" ? "fil" : "en";
  } catch (e) {}

  var translations = {
    fil: {
      "tabs.projects": "Mga Proyekto",
      "tabs.advocacy": "Adbokasiya",
      "skip": "Lumaktaw sa mapa",
      "languageLabel": "Ingles",
      "languageSwitch": "Lumipat sa Ingles",
      "projects.title": "Mga proyektong reklamasyon sa paligid ng Manila Bay",
      "projects.lead": "Alamin kung saan nangyayari o naganap ang reklamasyon. Pumili ng proyekto upang i-zoom ito.",
      "projects.eyebrow": "Manila Bay Geoportal",
      "projects.heroTitle": "Manila Bay para sa Tao, Hindi sa Negosyo!",
      "projects.heroLead": "Tuklasin ang mga proyekto ng reklamasyon, iniulat na lawak, at magagamit na tala ng proyekto sa buong Manila Bay.",
      "projects.heroAction": "Tingnan ang mga proyekto",
      "stats.projects": "Mga Proyekto",
      "stats.area": "Iniulat na lawak (ha)",
      "stats.mapped": "Mga hangganang mapa",
      "filters.legend": "Ipakita ang kalagayan ng proyekto",
      "statuses.Planned": "Nakaplano",
      "statuses.Ongoing": "Kasalukuyan",
      "statuses.Completed": "Natapos",
      "search.placeholder": "Maghanap ng proyekto",
      "search.label": "Maghanap ayon sa pangalan, kalagayan, o proponent",
      "advocacy.issue1": "Paano nakakaapekto ang reklamasyon sa Manila Bay sa mga pamayanang mangingisda sa Cavite at Bulacan",
      "advocacy.issue2": "Mga legal na hamon at desisyon ng Korte Suprema tungkol sa rehabilitasyon ng baybayin",
      "advocacy.issue3": "Mga panukala ng mga mangingisda para sa rehabilitasyon ng dagat bilang alternatibo sa komersyal na pag-unlad",
      "advocacy.voice1": "Basahin ang ulat tungkol sa mga mangingisdang Zambales na lumahok sa protesta laban sa reklamasyon",
      "advocacy.voice2": "Panoorin ang panayam kay Benny ng Pangisda Bulacan tungkol sa reklamasyon sa Manila Bay",
      "advocacy.voice3": "Tingnan ang mga larawan ng protesta ng mga mangingisda sa Manila Bay",
      "advocacy.caption1": "Nanawagan ang mga miyembro ng komunidad na wakasan ang reklamasyon at seabed quarrying.",
      "advocacy.caption2": "Dinala ng mga mangingisda ang mensaheng “Manila Bay para sa Tao” sa dagat.",
      "advocacy.caption3": "Nagtipon ang maliliit na bangka ng mangingisda sa Manila Bay sa panahon ng isang fluvial na protesta.",
      "advocacy.sourcesText": "Nagbibigay ang mga link na ito ng ulat at pananaw sa adbokasiya. Ang mga legal na isyu at alternatibong panukalang rehabilitasyon sa itaas ay mga paksa para sa karagdagang pananaliksik.",
      "advocacy.callout": "Sukatin ang bawat desisyon sa kung paano nito pinaglilingkuran ang mga tao at pinapanatili ang tubig na kanilang pinagmumulan ng kabuhayan.",
      "filters.reset": "I-reset",
      "projects.empty": "Walang proyekto na tumutugma sa paghahanap at mga filter. Alisin ang paghahanap o i-reset ang mga filter.",
      "advocacy.eyebrow": "Adbokasiya ng mga mangingisda",
      "advocacy.title": "Tumayo kasama ang mga pamayanang nasa baybayin",
      "advocacy.intro": "Ang Manila Bay para sa Tao ay isang kampanya ng mga mangingisda at pamayanang tumututol sa reklamasyon at seabed quarrying, lalo na sa Manila Bay, Bulacan, Cavite, at Zambales.",
      "advocacy.positionTitle": "Posisyon ng Manila Bay para sa Tao",
      "advocacy.positionText": "Tumutol ang kampanya sa mga proyekto ng reklamasyon at seabed quarrying sa Pilipinas. Nakatuon ang adbokasiya sa mga pangangailangan at kabuhayan ng maliliit na pamayanang mangingisda na apektado ng pag-unlad sa baybayin.",
      "advocacy.issuesTitle": "Mga pangunahing isyung dapat tuklasin",
      "advocacy.voicesTitle": "Matuto mula sa mga tinig ng komunidad",
      "advocacy.galleryTitle": "Mga tinig ng komunidad sa aksyon",
      "advocacy.sourcesTitle": "Mga sanggunian at karagdagang panoorin",
      "about.mapTitle": "Ipinapakita ng mapa",
      "about.mapText": "Nilo-load ang opisyal na GeoJSON record set, ngunit wala pang magagamit na hangganan ng proyekto. Ang mga record na walang geometry ay nakalista ngunit hindi inilalagay sa mapa.",
      "about.dataTitle": "Tungkol sa datos",
      "about.dataText": "Ang impormasyong ito ay mula sa opisyal na datos ng Philippine Reclamation Authority (PRA). Ito ay isang interface ng imbentaryo at hindi dapat ituring na kumpletong beripikadong imbentaryo ng Manila Bay hangga’t hindi nakumpirma ang saklaw at geometry.",
      "footer.prefix": "Baybay Geoportal. Ang mga record ng proyekto ay mula sa opisyal na datos ng Philippine Reclamation Authority (PRA).",
      "footer.verify": "Beripikahin ang datos ng hangganan at mga tuntunin ng pinagmulan bago ilathala.",
      "footer.code": "Website code:",
      "footer.tiles": "Mga tile ng mapa ©",
      "details.summary": "Mga detalye ng proyekto",
      "details.projectId": "ID ng Proyekto:",
      "details.lgu": "LGU:",
      "details.proponents": "Mga Proponent:",
      "details.purpose": "Layunin:",
      "details.description": "Paglalarawan:",
      "details.recordedStatus": "Naitala na kalagayan:",
      "projects.notReported": "Hindi iniulat ang lawak",
      "projects.reportedArea": "ha na iniulat na lawak",
      "projects.projectArea": "ha na lawak ng proyekto",
      "projects.showing": "Ipinapakita ang",
      "projects.of": "ng",
      "projects.searchHint": "— maghanap upang makita ang iba.",
      "projects.noSearchHint": ".",
      "projects.notProvided": "Hindi ibinigay",
      "languageSwitchEnglish": "Lumipat sa Ingles"
    }
  };

  function translate(key, fallback) {
    return currentLanguage === "fil" && translations.fil[key] ? translations.fil[key] : fallback;
  }

  function statusText(status) {
    if (currentLanguage !== "fil") return status;
    return translate("statuses." + status, status);
  }

  function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach(function (element) {
      var key = element.getAttribute("data-i18n");
      if (!element.dataset.i18nEnglish) element.dataset.i18nEnglish = element.textContent;
      element.textContent = currentLanguage === "fil" && translations.fil[key] ? translations.fil[key] : element.dataset.i18nEnglish;
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (element) {
      var key = element.getAttribute("data-i18n-placeholder");
      element.placeholder = translate(key, "Search projects");
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (element) {
      var key = element.getAttribute("data-i18n-aria");
      element.setAttribute("aria-label", translate(key, "Switch to Filipino"));
    });

    if (languageToggle) {
      var isFilipino = currentLanguage === "fil";
      languageToggle.setAttribute("aria-pressed", isFilipino ? "true" : "false");
      languageToggle.setAttribute("aria-label", isFilipino ? "Lumipat sa Ingles" : "Switch to Filipino");
      var label = languageToggle.querySelector("span:last-child");
      if (label) label.textContent = isFilipino ? "Ingles" : "Filipino";
      var badge = languageToggle.querySelector("span:first-child");
      if (badge) badge.textContent = isFilipino ? "FIL" : "EN";
    }

    render();
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function styleFor(status, isPlaceholder) {
    var c = COLORS[status] || "#476069";
    return {
      color: c,
      weight: 2,
      dashArray: isPlaceholder ? "6 5" : null,
      fillColor: c,
      fillOpacity: isPlaceholder ? 0.16 : 0.35
    };
  }

  function popupHtml(p) {
    return '<div class="popup"><h3>' + esc(p.name) + "</h3>" +
      "<p>" + esc(statusText(p.status)) + (p.year ? ", " + esc(p.year) : "") + "</p>" +
      (p.area_ha != null ? "<p>" + esc(p.area_ha) + " " + (currentLanguage === "fil" ? "ha na lawak ng proyekto" : "ha project area") + "</p>" : "") +
      (p.is_placeholder ? "<p><strong>Illustrative placeholder — not a real project or boundary.</strong></p>" : "") +
      (p.agency ? "<p>" + esc(p.agency) + "</p>" : "") + "</div>";
  }

  function visible() {
    var query = searchEl.value.trim().toLowerCase();
    return features.filter(function (f) {
      var p = f.properties || {};
      var matchesStatus = activeStatuses[p.status];
      var searchable = [p.name, p.status, p.raw_status, p.agency, p.lgu, p.project_id, p.purpose, p.description].join(" ").toLowerCase();
      return matchesStatus && (!query || searchable.indexOf(query) !== -1);
    });
  }

  function render() {
    var matches = visible();
    var listed = matches.slice(0, MAX_VISIBLE_PROJECTS);
    layerGroup.clearLayers();
    listEl.innerHTML = "";

    matches.forEach(function (f) {
      var layer = layersById[f._id];
      if (layer) layerGroup.addLayer(layer);
    });

    listed.forEach(function (f) {
      var id = f._id;
      var li = document.createElement("li");
      var p = f.properties || {};

      if (f.geometry) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.style.setProperty("--c", COLORS[p.status] || "");
        btn.innerHTML = '<span class="name">' + esc(p.name) + "</span>" +
          '<span class="meta">' + esc(statusText(p.status)) +
          (p.area_ha != null ? " · " + esc(p.area_ha) + " " + (currentLanguage === "fil" ? "ha na lawak ng proyekto" : "ha project area") : "") + "</span>" +
          (p.is_placeholder ? '<span class="placeholder-tag">Illustrative sample — not a real project</span>' : "");
        btn.addEventListener("click", function () { focusProject(id, btn); });
        li.appendChild(btn);
      } else {
        var record = document.createElement("article");
        record.className = "project-record";
        record.style.setProperty("--c", COLORS[p.status] || "");
        record.innerHTML = '<h2 class="name">' + esc(p.name) + "</h2>" +
          '<p class="meta">' + esc(statusText(p.status)) +
          (p.area_ha != null ? " · " + esc(p.area_ha) + " " + translate("projects.reportedArea", "ha reported area") : " · " + translate("projects.notReported", "Area not reported")) + "</p>" +
          '<details class="record-details"><summary>' + translate("details.summary", "Project details") + "</summary>" +
          (p.project_id ? '<p class="record-detail"><strong>' + translate("details.projectId", "Project ID:") + "</strong> " + esc(p.project_id) + "</p>" : "") +
          (p.lgu ? '<p class="record-detail"><strong>' + translate("details.lgu", "LGU:") + "</strong> " + esc(p.lgu) + "</p>" : "") +
          (p.agency ? '<p class="record-detail"><strong>' + translate("details.proponents", "Proponents:") + "</strong> " + esc(p.agency) + "</p>" : "") +
          (p.purpose ? '<p class="record-detail"><strong>' + translate("details.purpose", "Purpose:") + "</strong> " + esc(p.purpose) + "</p>" : "") +
          (p.description ? '<p class="record-detail"><strong>' + translate("details.description", "Description:") + "</strong> " + esc(p.description) + "</p>" : "") +
          '<p class="record-detail"><strong>' + translate("details.recordedStatus", "Recorded status:") + "</strong> " + esc(p.raw_status || translate("projects.notProvided", "Not provided")) +
          (p.status_date ? " · " + esc(p.status_date) : "") + "</p>" +
          (p.source_url ? '<a class="record-source" href="' + esc(p.source_url) + '" target="_blank" rel="noopener noreferrer">Read PRA source<span class="sr-only"> (opens in a new tab)</span></a>' : "") +
          "</details>";
        li.appendChild(record);
      }
      listEl.appendChild(li);
    });

    emptyEl.hidden = matches.length > 0;
    resultSummaryEl.textContent = (currentLanguage === "fil" ? "Ipinapakita ang " : "Showing ") + listed.length +
      (currentLanguage === "fil" ? " ng " : " of ") + matches.length +
      (currentLanguage === "fil" ? " tumutugmang proyekto" : " matching projects") +
      (matches.length > MAX_VISIBLE_PROJECTS ? (currentLanguage === "fil" ? " — maghanap upang makita ang iba." : " — search to find others.") : ".");
    updateStats(matches);
  }

  function focusProject(id, btn) {
    var layer = layersById[id];
    if (!layer) return;
    map.fitBounds(layer.getBounds(), { maxZoom: 17, padding: [40, 40] });
    layer.openPopup();
    Array.prototype.forEach.call(listEl.querySelectorAll("button"), function (b) {
      b.removeAttribute("aria-current");
    });
    if (btn) btn.setAttribute("aria-current", "true");
  }

  function updateStats(shown) {
    var officialRecords = shown.filter(function (f) { return !f.properties.is_placeholder; });
    var area = officialRecords.reduce(function (sum, f) { return sum + (Number(f.properties.area_ha) || 0); }, 0);
    var mapped = officialRecords.filter(function (f) { return Boolean(f.geometry); }).length;
    document.getElementById("stat-count").textContent = shown.length;
    document.getElementById("stat-area").textContent = area.toFixed(1);
    document.getElementById("stat-done").textContent = mapped;
  }

  function load(data, isFallback) {
    var seenIds = {};
    features = (data.features || []).filter(function (f) {
      var p = f.properties || {};
      if (p.id) {
        if (seenIds[p.id]) return false;
        seenIds[p.id] = true;
      }
      return true;
    }).map(function (f) {
      var p = f.properties || {};
      var rawStatus = String(p.status || "").toLowerCase();
      var status = "Planned";
      if (rawStatus.indexOf("completed") !== -1 || rawStatus.indexOf("operational") !== -1) status = "Completed";
      else if (rawStatus.indexOf("implementation") !== -1 || rawStatus.indexOf("impletation") !== -1 ||
        rawStatus.indexOf("implentation") !== -1 || rawStatus.indexOf("notice") !== -1 ||
        rawStatus.indexOf("engineering") !== -1 ||
        rawStatus.indexOf("approved") !== -1 || rawStatus.indexOf("construction") !== -1 ||
        rawStatus.indexOf("ongoing") !== -1) status = "Ongoing";

      var reportedArea = p.area_ha != null ? p.area_ha :
        (p.area_ha_mapped != null ? p.area_ha_mapped : p.area_ha_reported);
      var areaMatch = String(reportedArea == null ? "" : reportedArea).match(/[0-9]+(?:\.[0-9]+)?/);
      var yearMatch = String(p.status_date || "").match(/[0-9]{4}/);

      p.project_id = p.project_id || p.id || p.fid || null;
      p.name = p.name || p.description || "Unnamed project";
      p.raw_status = p.raw_status || p.status || "";
      p.status = status;
      p.area_ha = areaMatch ? Number(areaMatch[0]) : null;
      p.agency = p.proponents || p.lgu || p.agency || "";
      p.lgu = p.lgu || "";
      p.purpose = p.purpose || "";
      p.description = p.description || "";
      p.status_date = p.status_date || "";
      p.year = yearMatch ? Number(yearMatch[0]) : null;
      return f;
    });
    features.forEach(function (f, i) {
      f._id = i;
      if (f.geometry) {
        var layer = L.geoJSON(f, { style: styleFor(f.properties.status, f.properties.is_placeholder) });
        layer.bindPopup(popupHtml(f.properties), {
          maxWidth: 240,
          minWidth: 0,
          autoPan: true,
          autoPanPaddingTopLeft: [20, 32],
          autoPanPaddingBottomRight: [20, 20]
        });
        layer.on("click", function () {
          var btns = listEl.querySelectorAll("button");
          var pos = visible().indexOf(f);
          focusProject(f._id, pos < MAX_VISIBLE_PROJECTS ? btns[pos] : null);
        });
        layersById[i] = layer;
      }
    });

    render();
    var mappedLayers = Object.keys(layersById).map(function (id) { return layersById[id]; });
    if (mappedLayers.length) {
      map.fitBounds(L.featureGroup(mappedLayers).getBounds(), { padding: [40, 40] });
    }

    var hasPlaceholders = features.some(function (f) { return f.properties && f.properties.is_placeholder; });
    if (isFallback) {
      noteEl.hidden = true;
    } else if (hasPlaceholders) {
      noteEl.textContent = "Illustrative placeholders shown; PRA boundaries are unavailable.";
      noteEl.hidden = false;
    } else {
      noteEl.hidden = true;
    }
  }

  document.querySelectorAll(".filters input").forEach(function (input) {
    input.addEventListener("change", function () {
      activeStatuses[input.value] = input.checked;
      render();
    });
  });

  searchEl.addEventListener("input", render);

  document.getElementById("reset-filters").addEventListener("click", function () {
    searchEl.value = "";
    document.querySelectorAll(".filters input").forEach(function (input) {
      input.checked = true;
      activeStatuses[input.value] = true;
    });
    render();
    searchEl.focus();
  });

  function activateTab(button) {
    var target = button.getAttribute("data-tab");
    document.querySelectorAll(".tab-button").forEach(function (tab) {
      var selected = tab === button;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
    });
    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      var active = panel.id === target || panel.getAttribute("data-tab") === target;
      panel.classList.toggle("active", active);
      panel.setAttribute("aria-hidden", active ? "false" : "true");
    });
    if (target === "projects") window.setTimeout(function () { map.invalidateSize(); }, 0);
  }

  if (languageToggle) {
    languageToggle.addEventListener("click", function () {
      currentLanguage = currentLanguage === "fil" ? "en" : "fil";
      try { localStorage.setItem("baybay-language", currentLanguage); } catch (e) {}
      applyTranslations();
    });
  }

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab-button"));
  tabs.forEach(function (button) {
    button.addEventListener("click", function () { activateTab(button); });
    button.addEventListener("keydown", function (event) {
      var index = tabs.indexOf(button);
      var nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[nextIndex].focus();
      activateTab(tabs[nextIndex]);
    });
  });

  applyTranslations();

  fetch(DATA_URL)
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (data) { load(data, false); })
    .catch(function () { load(FALLBACK, true); });
})();
