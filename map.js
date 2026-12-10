(function () {
  "use strict";

  var PAGE_SIZE = 5;
  var currentPage = 0;
  var CENTER = [14.56, 120.95]; // Manila Bay
  var COLORS = { Planned: "#4d78a8", Ongoing: "#d38a00", Completed: "#2e7d5b" };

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
  var sourceFeatureCount = 0;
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
      "tabs.findings": "Mga Natuklasan",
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
      "pagination.previous": "Nakaraan",
      "pagination.next": "Susunod",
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
      "about.mapText": "Ang mga tala ng reklamasyon ay pinagsama ayon sa proyekto at konektado sa mga polygon mula sa shapefile gamit ang fid. Hindi kasama ang Batangas; ang mga duplicate island record ay pinagsama sa isang proyekto.",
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
      "languageSwitchEnglish": "Lumipat sa Ingles",
      "findings.eyebrow": "Imbentaryo ng Manila Bay",
      "findings.title": "Mga natuklasan mula sa ibinigay na datos",
      "findings.intro": "Direktang buod ng mga tala ng proyekto na kasalukuyang naka-load mula sa GeoJSON source.",
      "findings.rawRecords": "Mga source record",
      "findings.projects": "Mga normalized na proyekto",
      "findings.area": "Iniulat na lawak",
      "findings.boundaries": "Mga hangganang mapa",
      "findings.statusTitle": "Mga record ayon sa kalagayan",
      "findings.locationTitle": "Mga LGU na nakatala",
      "findings.limitTitle": "Limitasyon ng datos",
      "findings.limitText": "Ang 25 source record maliban sa Batangas ay pinagsama sa 12 natatanging proyekto at konektado sa shapefile-derived polygons gamit ang fid. Ang mga iniulat na lawak ay tala ng imbentaryo at hindi kapalit ng independiyenteng survey o beripikadong hangganan.",
      "findings.hectares": "ha",
      "findings.none": "Wala",
      "findings.coastal.eyebrow": "Katangian at kalagayan",
      "findings.coastal.title": "Manila Bay Coastal Area",
      "findings.coastal.water": "Lawak ng look",
      "findings.coastal.waterNote": "Humigit-kumulang tatlong Metro Manila ang lawak ng look kapag pinagsama-sama.",
      "findings.coastal.shore": "Baybayin",
      "findings.coastal.shoreNote": "Halos katumbas ng tuwirang distansiya mula Maynila hanggang Baguio.",
      "findings.coastal.watershed": "Watershed",
      "findings.coastal.watershedNote": "Humigit-kumulang 8.5 ulit na mas malawak kaysa sa look.",
      "findings.coastal.governance": "Pamamahalang lokal",
      "findings.coastal.governanceValue": "9 na probinsya · 21 lungsod · 178 bayan",
      "findings.coastal.governanceNote": "198 lokal na pamahalaan ang dapat magtulungan sa pangangalaga.",
      "findings.coastal.rivers": "Mga sistema ng ilog",
      "findings.coastal.riversNote": "Nagdadala ng tubig, sediment, sustansiya, at pollutant patungo sa look.",
      "findings.coastal.aquaculture": "Palaisdaan noong 1995",
      "findings.coastal.aquacultureNote": "Tinatayang lawak ng aquaculture at mariculture areas.",
      "findings.ecology.title": "Ekolohiya at likas na yaman",
      "findings.ecology.text": "Mahahalagang tirahan at pangitlugan ang bakawan, latian, tidal flats, palaisdaan, yamang-dagat, at mga lugar ng migratoryong ibon. Tinatayang 167 uri ng isda at 51 uri ng coral ang nakatala noong 2025.",
      "findings.ecology.lifeTitle": "Buhay pa ang Manila Bay",
      "findings.ecology.lifeText": "17 ilog ang konektado sa look. Karamihan ng tubig at pollutant mula sa watershed ay bumubuhos patungo sa Manila Bay.",
      "findings.livelihood.eyebrow": "Kabuhayan",
      "findings.livelihood.title": "Produksyon at halagang pang-ekonomiya",
      "findings.livelihood.catch": "Taunang huli",
      "findings.livelihood.people": "Tinatayang taunang konsumo",
      "findings.livelihood.peopleValue": "8.8 milyon katao",
      "findings.livelihood.value": "Tantiyang halaga bawat taon",
      "findings.livelihood.fisherfolk": "Mga pamilyang mangingisda",
      "findings.livelihood.fisherfolkValue": "95,903 pamilya",
      "findings.share.aquaculture": "Akwakultura at marikultura",
      "findings.share.tourism": "Turismo",
      "findings.share.ports": "Mga pantalan at daungan",
      "findings.share.offshore": "Pangisdaan sa malayong katubigan",
      "findings.share.aria": "Tinatayang bahagi ng kabuhayan",
      "findings.livelihood.threat": "Banta sa kabuhayan",
      "findings.livelihood.threatText": "21 panukala at kasalukuyang reclamation ang nagbabanta sa kabuhayan ng mga mangingisda at maaaring bawasan ang pangisdaan at bakawan.",
      "findings.people.eyebrow": "Mamamayan",
      "findings.people.title": "Populasyon at panganib",
      "findings.people.reliant": "Umaasa sa look",
      "findings.people.reliantValue": "23 milyong Pilipino",
      "findings.people.reliantNote": "Para sa pagkain, trabaho, at libangan.",
      "findings.people.coastal": "36.4% ng populasyon ng Luzon",
      "findings.people.coastalValue": "14 milyong tao",
      "findings.people.coastalNote": "Sa mga coastal area ng Manila Bay.",
      "findings.people.noncoastal": "63.6% ng populasyon ng Luzon",
      "findings.people.noncoastalValue": "24.5 milyong tao",
      "findings.people.noncoastalNote": "Populasyong hindi nakatira sa baybayin ngunit konektado sa sistemang tabang at dagat.",
      "findings.people.ecoli": "Karaniwang E. coli noong Setyembre 2026",
      "findings.people.ecoliNote": "Sa limang lugar sa dalampasigan ayon sa pag-aaral na binanggit.",
      "findings.people.locationTitle": "Kalagayan ng lokasyon",
      "findings.people.locationText": "Ang Bataan, Pampanga, Bulacan, Metro Manila, at Cavite ang may baybayin sa look. Napapaligiran ito ng urbanisadong komunidad.",
      "findings.people.riskTitle": "Panganib sa kapaligiran at pagkain",
      "findings.people.riskText": "Ang bakawan ay nagsisilbing panangga sa bagyo at pagguho ng baybayin. Pinatataas ng dredging at reclamation ang panganib ng red tide at maaaring makasira sa pagkain at kabuhayan."
    }
  };

  function translate(key, fallback) {
    return currentLanguage === "fil" && translations.fil[key] ? translations.fil[key] : fallback;
  }

  function normalizeLgu(lgu) {
    var value = String(lgu || "").trim();
    var normalized = value.toLowerCase().replace(/ñ/g, "n").replace(/\s+/g, " ");
    if (/^bacoor(?:\s*,\s*cavite)?$/.test(normalized)) return "Bacoor, Cavite";
    if (/^manila(?:\s*,\s*metro manila)?$/.test(normalized)) return "Manila, Metro Manila";
    if (/^navotas(?:\s*,\s*metro manila)?$/.test(normalized)) return "Navotas, Metro Manila";
    if (/^pasay(?:\s*,\s*metro manila)?$/.test(normalized)) return "Pasay, Metro Manila";
    if (/^paranaque(?:\s*,\s*metro manila)?$/.test(normalized)) return "Parañaque, Metro Manila";
    if (/^bulacan(?:\s*,\s*central luzon)?$/.test(normalized)) return "Bulacan, Central Luzon";
    return value;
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

  function styleFor(status) {
    var c = COLORS[status] || "#476069";
    return {
      color: c,
      weight: 2,
      fillColor: c,
      fillOpacity: 0.35
    };
  }

  function popupHtml(p) {
    return '<div class="popup"><h3>' + esc(p.name) + "</h3>" +
      "<p>" + esc(statusText(p.status)) + (p.year ? ", " + esc(p.year) : "") + "</p>" +
      (p.area_ha != null ? "<p>" + esc(p.area_ha) + " " + (currentLanguage === "fil" ? "ha na lawak ng proyekto" : "ha project area") + "</p>" : "") +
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
    var totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
    if (currentPage >= totalPages) currentPage = totalPages - 1;
    if (currentPage < 0) currentPage = 0;
    var start = currentPage * PAGE_SIZE;
    var listed = matches.slice(start, start + PAGE_SIZE);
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
          (p.area_ha != null ? " · " + esc(p.area_ha) + " " + (currentLanguage === "fil" ? "ha na lawak ng proyekto" : "ha project area") : "");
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
    var rangeStart = matches.length ? start + 1 : 0;
    var rangeEnd = Math.min(start + listed.length, matches.length);
    resultSummaryEl.textContent = (currentLanguage === "fil" ? "Ipinapakita ang " : "Showing ") + rangeStart + "-" + rangeEnd +
      (currentLanguage === "fil" ? " ng " : " of ") + matches.length +
      (currentLanguage === "fil" ? " tumutugmang proyekto." : " matching projects.");

    var prevButton = document.getElementById("project-prev");
    var nextButton = document.getElementById("project-next");
    var pageLabel = document.getElementById("project-page");
    var pagination = document.getElementById("project-pagination");
    pagination.hidden = matches.length <= PAGE_SIZE;
    prevButton.disabled = currentPage === 0;
    nextButton.disabled = currentPage >= totalPages - 1;
    pageLabel.textContent = (currentLanguage === "fil" ? "Pahina " : "Page ") + (currentPage + 1) + " / " + totalPages;
    updateStats(matches);
    renderFindings();
  }

  function renderFindings() {
    var statusCounts = { Planned: 0, Ongoing: 0, Completed: 0 };
    var lguCounts = {};
    var area = 0;

    features.forEach(function (feature) {
      var p = feature.properties || {};
      if (statusCounts[p.status] !== undefined) statusCounts[p.status]++;
      area += Number(p.area_ha) || 0;
      var lgu = normalizeLgu(p.lgu) || translate("projects.notProvided", "Not provided");
      lguCounts[lgu] = (lguCounts[lgu] || 0) + 1;
    });

    document.getElementById("finding-raw-count").textContent = sourceFeatureCount;
    document.getElementById("finding-project-count").textContent = features.length;
    document.getElementById("finding-area").textContent = area.toFixed(1) + " " + translate("findings.hectares", "ha");
    document.getElementById("finding-mapped-count").textContent = features.filter(function (feature) { return Boolean(feature.geometry); }).length;

    var statusHtml = ["Planned", "Ongoing", "Completed"].map(function (status) {
      return '<div class="finding-row"><span>' + esc(statusText(status)) + '</span><strong>' + statusCounts[status] + '</strong></div>';
    }).join("");
    document.getElementById("finding-statuses").innerHTML = statusHtml;

    var lguRows = Object.keys(lguCounts).sort(function (a, b) {
      return lguCounts[b] - lguCounts[a] || a.localeCompare(b);
    }).map(function (lgu) {
      return '<div class="finding-row"><span>' + esc(lgu) + '</span><strong>' + lguCounts[lgu] + '</strong></div>';
    }).join("");
    document.getElementById("finding-lgus").innerHTML = lguRows || '<div class="finding-row"><span>' + translate("findings.none", "None") + '</span><strong>0</strong></div>';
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
    var area = shown.reduce(function (sum, f) { return sum + (Number(f.properties.area_ha) || 0); }, 0);
    var mapped = shown.filter(function (f) { return Boolean(f.geometry); }).length;
    document.getElementById("stat-count").textContent = shown.length;
    document.getElementById("stat-area").textContent = area.toFixed(1);
    document.getElementById("stat-done").textContent = mapped;
  }

  function load(data, shapeData) {
    var shapeByFid = {};
    (shapeData.features || []).forEach(function (shapeFeature) {
      var shapeProperties = shapeFeature.properties || {};
      if (shapeProperties.fid != null) shapeByFid[String(shapeProperties.fid)] = shapeFeature;
    });

    function isWithinScope(f) {
      var p = f.properties || {};
      var text = [p.name, p.description, p.lgu, p.proponents, p.purpose, p.layer].join(" ").toLowerCase();
      return text.indexOf("batangas") === -1;
    }

    var scopedFeatures = (data.features || []).filter(isWithinScope);
    sourceFeatureCount = scopedFeatures.length;
    var projectGroups = {};

    scopedFeatures.forEach(function (f) {
      var p = f.properties || {};
      var identity = (p.name || p.description || p.layer || "fid-" + p.fid)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
      if (!projectGroups[identity]) {
        projectGroups[identity] = f;
        f._shapeFids = [];
        f._areaValues = {};
      }
      if (p.fid != null) projectGroups[identity]._shapeFids.push(p.fid);

      var reportedArea = p.area_ha != null ? p.area_ha :
        (p.area_ha_mapped != null ? p.area_ha_mapped : p.area_ha_reported);
      var areaMatch = String(reportedArea == null ? "" : reportedArea).match(/[0-9]+(?:\.[0-9]+)?/);
      if (areaMatch) projectGroups[identity]._areaValues[areaMatch[0]] = Number(areaMatch[0]);
    });

    features = Object.keys(projectGroups).map(function (identity) {
      var f = projectGroups[identity];
      var p = f.properties || {};
      var rawStatus = String(p.status || "").toLowerCase();
      var status = "Planned";
      if (rawStatus.indexOf("completed") !== -1 || rawStatus.indexOf("operational") !== -1) status = "Completed";
      else if (rawStatus.indexOf("implementation") !== -1 || rawStatus.indexOf("impletation") !== -1 ||
        rawStatus.indexOf("implentation") !== -1 || rawStatus.indexOf("notice") !== -1 ||
        rawStatus.indexOf("engineering") !== -1 ||
        rawStatus.indexOf("approved") !== -1 || rawStatus.indexOf("construction") !== -1 ||
        rawStatus.indexOf("ongoing") !== -1) status = "Ongoing";

      var yearMatch = String(p.status_date || "").match(/[0-9]{4}/);

      p.project_id = p.project_id || p.id || p.fid || null;
      p.name = p.name || p.description || "Unnamed project";
      p.raw_status = p.raw_status || p.status || "";
      p.status = status;
      p.area_ha = Object.keys(f._areaValues).reduce(function (sum, area) {
        return sum + Number(area);
      }, 0) || null;
      p.agency = p.proponents || p.lgu || p.agency || "";
      p.lgu = normalizeLgu(p.lgu);
      if (!p.lgu) {
        var inferredText = [p.name, p.description, p.shape_layer].join(" ").toLowerCase();
        if (inferredText.indexOf("navotas") !== -1) p.lgu = normalizeLgu("Navotas");
        else if (inferredText.indexOf("bulacan") !== -1 || inferredText.indexOf("airport") !== -1) p.lgu = normalizeLgu("Bulacan");
        else if (inferredText.indexOf("paranaque") !== -1) p.lgu = normalizeLgu("Paranaque");
      }
      p.purpose = p.purpose || "";
      p.description = p.description || "";
      p.status_date = p.status_date || "";
      p.year = yearMatch ? Number(yearMatch[0]) : null;

      var polygons = [];
      var shapeNames = [];
      var shapeLayers = [];
      f._shapeFids.forEach(function (fid) {
        var shapeFeature = shapeByFid[String(fid)];
        if (!shapeFeature || !shapeFeature.geometry) return;
        var geometry = shapeFeature.geometry;
        if (geometry.type === "Polygon") polygons.push(geometry.coordinates);
        if (geometry.type === "MultiPolygon") geometry.coordinates.forEach(function (polygon) { polygons.push(polygon); });
        if (shapeFeature.properties.Name) shapeNames.push(shapeFeature.properties.Name);
        if (shapeFeature.properties.layer) shapeLayers.push(shapeFeature.properties.layer);
      });

      if (polygons.length) {
        f.geometry = { type: "MultiPolygon", coordinates: polygons };
        p.shape_name = shapeNames.join(" / ") || p.name;
        p.shape_layer = shapeLayers.join(" / ") || "";
      } else {
        f.geometry = null;
      }
      return f;
    });
    features.forEach(function (f, i) {
      f._id = i;
      if (f.geometry) {
        var layer = L.geoJSON(f, { style: styleFor(f.properties.status) });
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
          focusProject(f._id, btns[pos] || null);
        });
        layersById[i] = layer;
      }
    });

    render();
    var mappedLayers = Object.keys(layersById).map(function (id) { return layersById[id]; });
    if (mappedLayers.length) {
      map.fitBounds(L.featureGroup(mappedLayers).getBounds(), { padding: [40, 40] });
    }

    noteEl.hidden = true;
  }

  document.querySelectorAll(".filters input").forEach(function (input) {
    input.addEventListener("change", function () {
      activeStatuses[input.value] = input.checked;
      currentPage = 0;
      render();
    });
  });

  searchEl.addEventListener("input", function () {
    currentPage = 0;
    render();
  });

  document.getElementById("reset-filters").addEventListener("click", function () {
    searchEl.value = "";
    document.querySelectorAll(".filters input").forEach(function (input) {
      input.checked = true;
      activeStatuses[input.value] = true;
    });
    currentPage = 0;
    render();
    searchEl.focus();
  });

  document.getElementById("project-prev").addEventListener("click", function () {
    if (currentPage > 0) {
      currentPage--;
      render();
    }
  });

  document.getElementById("project-next").addEventListener("click", function () {
    var totalPages = Math.max(1, Math.ceil(visible().length / PAGE_SIZE));
    if (currentPage < totalPages - 1) {
      currentPage++;
      render();
    }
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
    window.scrollTo({ top: 0, behavior: "instant" });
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

  Promise.all([
    fetch("data/Official-GeoPortal.geojson?v=20261210al").then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }),
    fetch("data/SHAPEFILESON.geojson?v=20261210al").then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
  ])
    .then(function (datasets) { load(datasets[0], datasets[1]); })
    .catch(function () {
      listEl.innerHTML = '<li class="project-record"><h2 class="name">Project data unavailable</h2></li>';
    });
})();
