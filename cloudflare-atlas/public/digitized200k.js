/* Digitized geology 1:200k (beta) & Digitized faults 1:200k (beta): view-only vector layers, atlas only.
   Reads /tiles/digitized/manifest.json (signed-in atlas) and loads the versioned
   PMTiles it points at, so refreshed data shows up without a code deploy. */
(function () {
  'use strict';
  var SITE = window.ATLAS_SITE || { mode: 'atlas' };
  if (SITE.mode === 'public') return;

  var SRC = 'digitized200k';
  var FILL = 'atlas-ov-digitized200k';
  var CONTACT = 'atlas-ov-digitized200k-contact';
  var SEAM = 'atlas-ov-digitized200k-seam';
  var FAULT = 'atlas-ov-digitized-faults-200k';
  var FAULT_INF = 'atlas-ov-digitized-faults-200k-inferred';
  var MANIFEST = '/tiles/digitized/manifest.json';
  var REFRESH_MS = 5 * 60 * 1000;

  var on = false;
  var faultsOn = false;
  var manifest = null;
  var loadedUrl = null;
  var popup = null;
  var lastCheck = 0;
  var btn = null;
  var faultBtn = null;

  function lang() { return (window.atlasI18n && window.atlasI18n.lang) ? window.atlasI18n.lang() : 'en'; }
  function t(k) { return (window.atlasI18n && window.atlasI18n.t) ? window.atlasI18n.t(k) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var PERIODS = [
    ['KZ', { en: 'Cenozoic', ru: 'Кайнозой', kk: 'Кайнозой' }],
    ['PZ', { en: 'Paleozoic', ru: 'Палеозой', kk: 'Палеозой' }],
    ['PG', { en: 'Paleogene', ru: 'Палеоген', kk: 'Палеоген' }],
    ['CM', { en: 'Cambrian', ru: 'Кембрий', kk: 'Кембрий' }],
    ['CR', { en: 'Cretaceous', ru: 'Мел', kk: 'Бор' }],
    ['PT', { en: 'Proterozoic', ru: 'Протерозой', kk: 'Протерозой' }],
    ['PR', { en: 'Proterozoic', ru: 'Протерозой', kk: 'Протерозой' }],
    ['AR', { en: 'Archean', ru: 'Архей', kk: 'Архей' }],
    ['Q', { en: 'Quaternary', ru: 'Четвертичный', kk: 'Төрттік' }],
    ['N', { en: 'Neogene', ru: 'Неоген', kk: 'Неоген' }],
    ['K', { en: 'Cretaceous', ru: 'Мел', kk: 'Бор' }],
    ['J', { en: 'Jurassic', ru: 'Юра', kk: 'Юра' }],
    ['T', { en: 'Triassic', ru: 'Триас', kk: 'Триас' }],
    ['P', { en: 'Permian', ru: 'Пермь', kk: 'Пермь' }],
    ['C', { en: 'Carboniferous', ru: 'Карбон', kk: 'Тас көмір' }],
    ['D', { en: 'Devonian', ru: 'Девон', kk: 'Девон' }],
    ['S', { en: 'Silurian', ru: 'Силур', kk: 'Силур' }],
    ['O', { en: 'Ordovician', ru: 'Ордовик', kk: 'Ордовик' }]
  ];
  var INTRUSIVE = {
    gamma: { en: 'granite', ru: 'граниты', kk: 'граниттер' },
    delta: { en: 'diorite', ru: 'диориты', kk: 'диориттер' },
    gabbro: { en: 'gabbro', ru: 'габбро', kk: 'габбро' },
    nu: { en: 'gabbro / ultramafic', ru: 'габбро / ультрамафиты', kk: 'габбро / ультрамафиттер' },
    pi: { en: 'porphyry / syenite', ru: 'порфиры / сиениты', kk: 'порфирлер / сиениттер' },
    sigma: { en: 'ultramafic', ru: 'ультрамафиты', kk: 'ультрамафиттер' }
  };
  var UNKNOWN = { en: 'Not determined', ru: 'Не определён', kk: 'Анықталмаған' };

  // ICS unit names for tile age values (see tools/ics/soviet_ics_map.py).
  var ICS_NAMES = {
    Holocene: { en: 'Holocene', ru: 'Голоцен', kk: 'Голоцен' },
    UpperPleistocene: { en: 'Upper Pleistocene', ru: 'Верхний плейстоцен', kk: 'Жоғарғы плейстоцен' },
    MiddlePleistocene: { en: 'Middle Pleistocene', ru: 'Средний плейстоцен', kk: 'Ортаңғы плейстоцен' },
    LowerPleistocene: { en: 'Lower Pleistocene', ru: 'Нижний плейстоцен', kk: 'Төменгі плейстоцен' },
    Pleistocene: { en: 'Pleistocene', ru: 'Плейстоцен', kk: 'Плейстоцен' },
    Quaternary: { en: 'Quaternary', ru: 'Четвертичный', kk: 'Төрттік' },
    Piacenzian: { en: 'Piacenzian (Upper Pliocene)', ru: 'Пьяченцский (верхний плиоцен)', kk: 'Пьяченца (жоғарғы плиоцен)' },
    Zanclean: { en: 'Zanclean (Lower Pliocene)', ru: 'Занклский (нижний плиоцен)', kk: 'Занкл (төменгі плиоцен)' },
    Pliocene: { en: 'Pliocene', ru: 'Плиоцен', kk: 'Плиоцен' },
    UpperMiocene: { en: 'Upper Miocene', ru: 'Верхний миоцен', kk: 'Жоғарғы миоцен' },
    MiddleMiocene: { en: 'Middle Miocene', ru: 'Средний миоцен', kk: 'Ортаңғы миоцен' },
    LowerMiocene: { en: 'Lower Miocene', ru: 'Нижний миоцен', kk: 'Төменгі миоцен' },
    Miocene: { en: 'Miocene', ru: 'Миоцен', kk: 'Миоцен' },
    Neogene: { en: 'Neogene', ru: 'Неоген', kk: 'Неоген' },
    Chattian: { en: 'Chattian (Upper Oligocene)', ru: 'Хаттский (верхний олигоцен)', kk: 'Хатт (жоғарғы олигоцен)' },
    Rupelian: { en: 'Rupelian (Lower Oligocene)', ru: 'Рюпельский (нижний олигоцен)', kk: 'Рюпель (төменгі олигоцен)' },
    Oligocene: { en: 'Oligocene', ru: 'Олигоцен', kk: 'Олигоцен' },
    Priabonian: { en: 'Priabonian (Upper Eocene)', ru: 'Приабонский (верхний эоцен)', kk: 'Приабон (жоғарғы эоцен)' },
    Ypresian: { en: 'Ypresian (Lower Eocene)', ru: 'Ипрский (нижний эоцен)', kk: 'Ипр (төменгі эоцен)' },
    Eocene: { en: 'Eocene', ru: 'Эоцен', kk: 'Эоцен' },
    Paleocene: { en: 'Paleocene', ru: 'Палеоцен', kk: 'Палеоцен' },
    Paleogene: { en: 'Paleogene', ru: 'Палеоген', kk: 'Палеоген' },
    Cenozoic: { en: 'Cenozoic', ru: 'Кайнозой', kk: 'Кайнозой' },
    Maastrichtian: { en: 'Maastrichtian', ru: 'Маастрихтский', kk: 'Маастрихт' },
    Campanian: { en: 'Campanian', ru: 'Кампанский', kk: 'Кампан' },
    Santonian: { en: 'Santonian', ru: 'Сантонский', kk: 'Сантон' },
    Coniacian: { en: 'Coniacian', ru: 'Коньякский', kk: 'Коньяк' },
    Turonian: { en: 'Turonian', ru: 'Туронский', kk: 'Турон' },
    Cenomanian: { en: 'Cenomanian', ru: 'Сеноманский', kk: 'Сеноман' },
    UpperCretaceous: { en: 'Upper Cretaceous', ru: 'Верхний мел', kk: 'Жоғарғы бор' },
    Albian: { en: 'Albian', ru: 'Альбский', kk: 'Альб' },
    Aptian: { en: 'Aptian', ru: 'Аптский', kk: 'Апт' },
    LowerCretaceous: { en: 'Lower Cretaceous', ru: 'Нижний мел', kk: 'Төменгі бор' },
    Cretaceous: { en: 'Cretaceous', ru: 'Мел', kk: 'Бор' },
    UpperJurassic: { en: 'Upper Jurassic', ru: 'Верхняя юра', kk: 'Жоғарғы юра' },
    MiddleJurassic: { en: 'Middle Jurassic', ru: 'Средняя юра', kk: 'Ортаңғы юра' },
    LowerJurassic: { en: 'Lower Jurassic', ru: 'Нижняя юра', kk: 'Төменгі юра' },
    Jurassic: { en: 'Jurassic', ru: 'Юра', kk: 'Юра' },
    UpperTriassic: { en: 'Upper Triassic', ru: 'Верхний триас', kk: 'Жоғарғы триас' },
    MiddleTriassic: { en: 'Middle Triassic', ru: 'Средний триас', kk: 'Ортаңғы триас' },
    LowerTriassic: { en: 'Lower Triassic', ru: 'Нижний триас', kk: 'Төменгі триас' },
    Triassic: { en: 'Triassic', ru: 'Триас', kk: 'Триас' },
    UpperPermian: { en: 'Upper Permian', ru: 'Верхняя пермь', kk: 'Жоғарғы пермь' },
    Cisuralian: { en: 'Cisuralian (Lower Permian)', ru: 'Приуральский (нижняя пермь)', kk: 'Приураль (төменгі пермь)' },
    Permian: { en: 'Permian', ru: 'Пермь', kk: 'Пермь' },
    UpperPennsylvanian: { en: 'Upper Pennsylvanian (Upper Carboniferous)', ru: 'Верхний пенсильваний (верхний карбон)', kk: 'Жоғарғы пенсильваний (жоғарғы тас көмір)' },
    Moscovian: { en: 'Moscovian', ru: 'Московский', kk: 'Мәскеу' },
    Bashkirian: { en: 'Bashkirian', ru: 'Башкирский', kk: 'Башқұрт' },
    Pennsylvanian: { en: 'Pennsylvanian (Middle Carboniferous)', ru: 'Пенсильваний (средний карбон)', kk: 'Пенсильваний (ортаңғы тас көмір)' },
    Serpukhovian: { en: 'Serpukhovian', ru: 'Серпуховский', kk: 'Серпухов' },
    Visean: { en: 'Visean', ru: 'Визейский', kk: 'Визе' },
    Tournaisian: { en: 'Tournaisian', ru: 'Турнейский', kk: 'Турне' },
    Mississippian: { en: 'Mississippian (Lower Carboniferous)', ru: 'Миссисипий (нижний карбон)', kk: 'Миссисипий (төменгі тас көмір)' },
    Carboniferous: { en: 'Carboniferous', ru: 'Карбон', kk: 'Тас көмір' },
    Famennian: { en: 'Famennian', ru: 'Фаменский', kk: 'Фамен' },
    Frasnian: { en: 'Frasnian', ru: 'Франский', kk: 'Фран' },
    UpperDevonian: { en: 'Upper Devonian', ru: 'Верхний девон', kk: 'Жоғарғы девон' },
    Givetian: { en: 'Givetian', ru: 'Живетский', kk: 'Живет' },
    Eifelian: { en: 'Eifelian', ru: 'Эйфельский', kk: 'Эйфель' },
    MiddleDevonian: { en: 'Middle Devonian', ru: 'Средний девон', kk: 'Ортаңғы девон' },
    LowerDevonian: { en: 'Lower Devonian', ru: 'Нижний девон', kk: 'Төменгі девон' },
    Devonian: { en: 'Devonian', ru: 'Девон', kk: 'Девон' },
    Pridoli: { en: 'Pridoli', ru: 'Пржидольский', kk: 'Пржидол' },
    Ludlow: { en: 'Ludlow', ru: 'Лудловский', kk: 'Лудлов' },
    Wenlock: { en: 'Wenlock', ru: 'Венлокский', kk: 'Венлок' },
    Llandovery: { en: 'Llandovery', ru: 'Лландоверийский', kk: 'Лландовери' },
    Silurian: { en: 'Silurian', ru: 'Силур', kk: 'Силур' },
    UpperOrdovician: { en: 'Upper Ordovician', ru: 'Верхний ордовик', kk: 'Жоғарғы ордовик' },
    MiddleOrdovician: { en: 'Middle Ordovician', ru: 'Средний ордовик', kk: 'Ортаңғы ордовик' },
    LowerOrdovician: { en: 'Lower Ordovician', ru: 'Нижний ордовик', kk: 'Төменгі ордовик' },
    Ordovician: { en: 'Ordovician', ru: 'Ордовик', kk: 'Ордовик' },
    Furongian: { en: 'Furongian (Upper Cambrian)', ru: 'Фуронгский (верхний кембрий)', kk: 'Фуронг (жоғарғы кембрий)' },
    Miaolingian: { en: 'Miaolingian (Middle Cambrian)', ru: 'Мяолинский (средний кембрий)', kk: 'Мяолин (ортаңғы кембрий)' },
    LowerCambrian: { en: 'Lower Cambrian', ru: 'Нижний кембрий', kk: 'Төменгі кембрий' },
    Cambrian: { en: 'Cambrian', ru: 'Кембрий', kk: 'Кембрий' },
    Paleozoic: { en: 'Paleozoic', ru: 'Палеозой', kk: 'Палеозой' },
    Neoproterozoic: { en: 'Neoproterozoic', ru: 'Неопротерозой', kk: 'Неопротерозой' },
    Mesoproterozoic: { en: 'Mesoproterozoic', ru: 'Мезопротерозой', kk: 'Мезопротерозой' },
    Paleoproterozoic: { en: 'Paleoproterozoic', ru: 'Палеопротерозой', kk: 'Палеопротерозой' },
    Proterozoic: { en: 'Proterozoic', ru: 'Протерозой', kk: 'Протерозой' },
    Archean: { en: 'Archean', ru: 'Архей', kk: 'Архей' },
  };
  var ICS_ORDER = ['Holocene', 'UpperPleistocene', 'MiddlePleistocene', 'LowerPleistocene', 'Pleistocene', 'Quaternary', 'Piacenzian', 'Zanclean', 'Pliocene', 'UpperMiocene', 'MiddleMiocene', 'LowerMiocene', 'Miocene', 'Neogene', 'Chattian', 'Rupelian', 'Oligocene', 'Priabonian', 'Ypresian', 'Eocene', 'Paleocene', 'Paleogene', 'Cenozoic', 'Maastrichtian', 'Campanian', 'Santonian', 'Coniacian', 'Turonian', 'Cenomanian', 'UpperCretaceous', 'Albian', 'Aptian', 'LowerCretaceous', 'Cretaceous', 'UpperJurassic', 'MiddleJurassic', 'LowerJurassic', 'Jurassic', 'UpperTriassic', 'MiddleTriassic', 'LowerTriassic', 'Triassic', 'UpperPermian', 'Cisuralian', 'Permian', 'UpperPennsylvanian', 'Moscovian', 'Bashkirian', 'Pennsylvanian', 'Serpukhovian', 'Visean', 'Tournaisian', 'Mississippian', 'Carboniferous', 'Famennian', 'Frasnian', 'UpperDevonian', 'Givetian', 'Eifelian', 'MiddleDevonian', 'LowerDevonian', 'Devonian', 'Pridoli', 'Ludlow', 'Wenlock', 'Llandovery', 'Silurian', 'UpperOrdovician', 'MiddleOrdovician', 'LowerOrdovician', 'Ordovician', 'Furongian', 'Miaolingian', 'LowerCambrian', 'Cambrian', 'Paleozoic', 'Neoproterozoic', 'Mesoproterozoic', 'Paleoproterozoic', 'Proterozoic', 'Archean'];

  function ageName(age) {
    var a = String(age || '').trim();
    var L = lang();
    if (!a || /^unknown$/i.test(a)) return UNKNOWN[L] || UNKNOWN.en;
    if (ICS_NAMES[a]) return ICS_NAMES[a][L] || ICS_NAMES[a].en;
    var ip = a.split('_');
    if (ip.length > 1 && ICS_NAMES[ip[1]]) {
      var rk = INTRUSIVE[ip[0]] ? (INTRUSIVE[ip[0]][L] || INTRUSIVE[ip[0]].en) : ip[0];
      return rk + ', ' + (ICS_NAMES[ip[1]][L] || ICS_NAMES[ip[1]].en);
    }
    var parts = a.split('_');
    var rock = '';
    var code = parts[parts.length - 1];
    if (parts.length > 1 && INTRUSIVE[parts[0]]) rock = INTRUSIVE[parts[0]][L] || INTRUSIVE[parts[0]].en;
    var up = code.toUpperCase();
    for (var i = 0; i < PERIODS.length; i++) {
      if (up.indexOf(PERIODS[i][0]) === 0) {
        var nm = PERIODS[i][1][L] || PERIODS[i][1].en;
        return (rock ? rock + ', ' : '') + nm + ' (' + a + ')';
      }
    }
    return a;
  }

  function map() { return window.atlasMap; }

  var opts = null;
  var faultOpts = null;
  var bounds = null;
  var pending = null;
  var legendRows = [];
  var legendSig = '';
  var boundsUrl = null;

  var TEXT = {
    intrusive: { en: 'Intrusive rocks', ru: 'Интрузивные породы', kk: 'Интрузивті жыныстар' },
    contacts: { en: 'Geological contacts', ru: 'Геологические контакты', kk: 'Геологиялық шекаралар' },
    seam: { en: 'Sheet seam difference', ru: 'Расхождение на стыке листов', kk: 'Парақ түйісуіндегі айырмашылық' },
    faults: { en: 'Fault', ru: 'Разлом', kk: 'Жарылым' },
    faultsInferred: { en: 'Inferred fault', ru: 'Предполагаемый разлом', kk: 'Болжамды жарылым' }
  };
  function entry(c, names, g) { return { t: 0, c: c, l: names.en, l_ru: names.ru, l_kk: names.kk, g: g }; }
  var faultLegendRows = [
    entry('#b31217', TEXT.faults, 'line'),
    { t: 0, c: '#b31217', l: TEXT.faultsInferred.en, l_ru: TEXT.faultsInferred.ru, l_kk: TEXT.faultsInferred.kk, g: 'line', dash: true }
  ];

  function periodOf(age) {
    var a = String(age || '').trim();
    if (!a || /^unknown$/i.test(a)) return null;
    var parts = a.split('_');
    if (parts.length > 1 && (INTRUSIVE[parts[0]] || parts[0] === 'nu' || parts[0] === 'sigma')) return 'intrusive';
    if (INTRUSIVE[a]) return 'intrusive';
    var up = parts[parts.length - 1].toUpperCase();
    for (var i = 0; i < PERIODS.length; i++) {
      if (up.indexOf(PERIODS[i][0]) === 0) return PERIODS[i][1].en === 'Proterozoic' ? 'PR' : PERIODS[i][0];
    }
    return null;
  }

  function namesOf(key) {
    if (key === 'intrusive') return TEXT.intrusive;
    if (!key) return UNKNOWN;
    if (key === 'CR') key = 'K';
    for (var i = 0; i < PERIODS.length; i++) if (PERIODS[i][0] === key) return PERIODS[i][1];
    return UNKNOWN;
  }

  function updateLegend() {
    var m = map();
    if (!on || !m || !m.getLayer(FILL)) return;
    if (m.getLayoutProperty(FILL, 'visibility') === 'none') return;
    var L = lang();
    var seen = {};
    var legacy = {};
    m.queryRenderedFeatures({ layers: [FILL] }).forEach(function (f) {
      var p = f.properties || {};
      var a = String(p.age || '').trim();
      var c = /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#d9d9d9';
      if (ICS_NAMES[a]) { seen[a] = c; return; }
      var k = periodOf(a) || 'unknown';
      if (k === 'CR') k = 'K';
      if (!legacy[k]) legacy[k] = {};
      legacy[k][c] = (legacy[k][c] || 0) + 1;
    });
    var rows = [];
    ICS_ORDER.forEach(function (a) {
      if (!seen[a]) return;
      var nm = ICS_NAMES[a];
      rows.push({ t: 0, c: seen[a], l: nm.en, l_ru: nm.ru, l_kk: nm.kk, g: 'fill' });
    });
    var sequence = ['Q', 'KZ', 'N', 'PG', 'K', 'J', 'T', 'P', 'C', 'D', 'S', 'O', 'CM', 'PZ', 'PR', 'AR', 'intrusive', 'unknown'];
    sequence.forEach(function (k) {
      if (!legacy[k]) return;
      var c = Object.keys(legacy[k]).sort(function (a, b) { return legacy[k][b] - legacy[k][a] || a.localeCompare(b); })[0];
      rows.push(entry(c, namesOf(k === 'unknown' ? null : k), 'fill'));
    });
    rows.push(entry('#75695e', TEXT.contacts, 'line'));
    rows.push(entry('#8c6a5a', TEXT.seam, 'line'));
    var sig = L + JSON.stringify(rows);
    if (sig === legendSig) return;
    legendSig = sig;
    legendRows = rows;
    if (opts) opts('legend');
  }

  function ensureProtocol() {
    if (window.__pmtilesReg || !window.pmtiles || !window.maplibregl || !maplibregl.addProtocol) return;
    try {
      var proto = new pmtiles.Protocol();
      maplibregl.addProtocol('pmtiles', proto.tile.bind(proto));
    } catch (e) {}
    window.__pmtilesReg = true;
  }

  function loadBounds(url) {
    if (!url || boundsUrl === url) return Promise.resolve(bounds);
    boundsUrl = url;
    return fetch(url, { credentials: 'same-origin', headers: { Range: 'bytes=0-126' } }).then(function (r) {
      if (!r.ok) throw new Error('header');
      return r.arrayBuffer();
    }).then(function (buf) {
      if (buf.byteLength < 127) throw new Error('header');
      var v = new DataView(buf);
      if (v.getUint8(7) !== 3) throw new Error('version');
      bounds = [v.getInt32(102, true) / 1e7, v.getInt32(106, true) / 1e7, v.getInt32(110, true) / 1e7, v.getInt32(114, true) / 1e7];
      if (on && opts) opts('bounds');
      if (faultsOn && faultOpts) faultOpts('bounds');
      return bounds;
    }).catch(function () { boundsUrl = null; return bounds; });
  }

  function removeGeoLayers() {
    var m = map();
    if (!m) return;
    try {
      [SEAM, CONTACT, FILL].forEach(function (id) { if (m.getLayer(id)) m.removeLayer(id); });
    } catch (e) {}
    cleanupSourceIfUnused();
  }

  function removeFaultLayer() {
    var m = map();
    if (!m) return;
    try {
      [FAULT_INF, FAULT].forEach(function (id) { if (m.getLayer(id)) m.removeLayer(id); });
    } catch (e) {}
    cleanupSourceIfUnused();
  }

  function cleanupSourceIfUnused() {
    var m = map();
    if (!m) return;
    if (!on && !faultsOn) {
      try {
        [FAULT_INF, FAULT, SEAM, CONTACT, FILL].forEach(function (id) { if (m.getLayer(id)) m.removeLayer(id); });
        if (m.getSource(SRC)) m.removeSource(SRC);
      } catch (e) {}
      loadedUrl = null;
    }
  }

  function ensureSource(url) {
    var m = map();
    if (!m || !url) return false;
    ensureProtocol();
    if (loadedUrl && loadedUrl !== url) {
      try {
        [FAULT_INF, FAULT, SEAM, CONTACT, FILL].forEach(function (id) { if (m.getLayer(id)) m.removeLayer(id); });
        if (m.getSource(SRC)) m.removeSource(SRC);
      } catch (e) {}
      loadedUrl = null;
    }
    if (!m.getSource(SRC)) {
      m.addSource(SRC, { type: 'vector', url: 'pmtiles://' + location.origin + url });
      loadedUrl = url;
    }
    return true;
  }

  function syncLayers(url) {
    var m = map();
    if (!m || !url) return;
    if (!on && !faultsOn) { cleanupSourceIfUnused(); return; }
    ensureSource(url);
    if (on) {
      var hidden = window.atlasLayerVisible ? !window.atlasLayerVisible('ov:digitized200k') : false;
      var vis = hidden ? 'none' : 'visible';
      if (!m.getLayer(FILL)) {
        m.addLayer({
          id: FILL, type: 'fill', source: SRC, 'source-layer': 'units',
          metadata: { 'atlas:band': 'raster' },
          layout: { visibility: vis },
          paint: { 'fill-color': ['coalesce', ['get', 'color'], '#d9d9d9'], 'fill-opacity': 0.85 }
        });
      }
      if (!m.getLayer(CONTACT)) {
        m.addLayer({
          id: CONTACT, type: 'line', source: SRC, 'source-layer': 'contacts',
          minzoom: 5,
          metadata: { 'atlas:band': 'line' },
          layout: { visibility: vis, 'line-join': 'round' },
          paint: { 'line-color': 'rgba(60,50,40,0.55)', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.3, 10, 0.6, 13, 0.9] }
        });
      }
      if (!m.getLayer(SEAM)) {
        m.addLayer({
          id: SEAM, type: 'line', source: SRC, 'source-layer': 'seam_mismatches',
          minzoom: 10,
          metadata: { 'atlas:band': 'line' },
          layout: { visibility: vis, 'line-join': 'round', 'line-cap': 'butt' },
          paint: {
            'line-color': 'rgba(95,68,54,0.45)',
            'line-dasharray': [3, 3],
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.7, 13, 1.1]
          }
        });
      }
      if (window.atlasSyncDigitized200k) window.atlasSyncDigitized200k();
    } else {
      removeGeoLayers();
    }
    if (faultsOn) {
      var fHidden = window.atlasLayerVisible ? !window.atlasLayerVisible('ov:digitized-faults-200k') : false;
      var fVis = fHidden ? 'none' : 'visible';
      if (!m.getLayer(FAULT)) {
        m.addLayer({
          id: FAULT, type: 'line', source: SRC, 'source-layer': 'faults',
          filter: ['!=', ['get', 'kind'], 'inferred'],
          metadata: { 'atlas:band': 'line' },
          layout: { visibility: fVis, 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#b31217',
            'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.4, 9, 1.8, 12, 2.4, 14, 2.8]
          }
        });
      }
      if (!m.getLayer(FAULT_INF)) {
        m.addLayer({
          id: FAULT_INF, type: 'line', source: SRC, 'source-layer': 'faults',
          filter: ['==', ['get', 'kind'], 'inferred'],
          metadata: { 'atlas:band': 'line' },
          layout: { visibility: fVis, 'line-join': 'round', 'line-cap': 'butt' },
          paint: {
            'line-color': '#b31217',
            'line-dasharray': [4, 2.5],
            'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.3, 9, 1.7, 12, 2.2, 14, 2.5]
          }
        });
      }
      if (window.atlasSyncDigitized200kFaults) window.atlasSyncDigitized200kFaults();
    } else {
      removeFaultLayer();
    }
    loadBounds(url);
  }

  function syncButtons() {
    if (btn) {
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.hidden = !manifest && !on;
    }
    if (faultBtn) {
      faultBtn.classList.toggle('on', faultsOn);
      faultBtn.setAttribute('aria-pressed', faultsOn ? 'true' : 'false');
      faultBtn.hidden = !manifest && !faultsOn;
    }
  }

  function checkManifest(force) {
    var now = Date.now();
    if (pending) return pending;
    if (!force && now - lastCheck < REFRESH_MS) return Promise.resolve(manifest);
    lastCheck = now;
    pending = fetch(MANIFEST, { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (mf) {
      if (mf && mf.url) {
        manifest = mf;
        if ((on || faultsOn) && map()) syncLayers(mf.url);
        syncButtons();
      }
      pending = null;
      return manifest;
    }).catch(function () { pending = null; return manifest; });
    return pending;
  }

  function setOn(v, changed) {
    on = !!v;
    if (changed) opts = changed;
    syncButtons();
    if (!on) {
      closePopup();
      removeGeoLayers();
      legendSig = '';
      return Promise.resolve(false);
    }
    if (!legendRows.length) legendRows = [entry('#75695e', TEXT.contacts, 'line'), entry('#8c6a5a', TEXT.seam, 'line')];
    return checkManifest(true).then(function (mf) {
      if (!on || !mf || !mf.url) return false;
      syncLayers(mf.url);
      var m = map();
      return !!(m && m.getLayer(FILL));
    });
  }

  function setFaultsOn(v, changed) {
    faultsOn = !!v;
    if (changed) faultOpts = changed;
    syncButtons();
    if (!faultsOn) {
      removeFaultLayer();
      return Promise.resolve(false);
    }
    return checkManifest(true).then(function (mf) {
      if (!faultsOn || !mf || !mf.url) return false;
      syncLayers(mf.url);
      var m = map();
      return !!(m && m.getLayer(FAULT));
    });
  }

  function closePopup() { if (popup) { popup.remove(); popup = null; } }

  function row(label, value, mono) {
    if (!value) return '';
    return '<div class="pp-kv"><span class="pp-k">' + esc(label) + '</span> ' + (mono ? '<span class="pp-k" style="color:inherit">' : '') + esc(value) + (mono ? '</span>' : '') + '</div>';
  }

  function popupHtml(p) {
    var h = '<div class="pp"><div class="pp-theme">' + esc(t('layer.digitized200k')) + '</div>';
    h += '<div class="pp-l"><span class="digitized200k-swatch" style="display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid rgba(0,0,0,.25);margin-right:6px;vertical-align:-1px;background:' + esc(p.color || '#d9d9d9') + '"></span>' + esc(p.code || '') + '</div>';
    h += row(t('digitized200k.age'), ageName(p.age));
    h += row(t('digitized200k.suite'), p.suite, true);
    if (p.name) h += '<div class="pp-kv" style="margin-top:3px">' + esc(p.name) + '</div>';
    h += row(t('digitized200k.sheet'), p.sheet, true);
    return h + '</div>';
  }

  var lastProps = null, lastLngLat = null;

  function shownRect(el) {
    if (!el || el.hidden) return null;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return null;
    var r = el.getBoundingClientRect();
    return (r.width > 0 && r.height > 0) ? r : null;
  }

  function fitPopup() {
    if (!popup) return;
    var el = popup.getElement && popup.getElement();
    if (!el) return;
    el.style.translate = '';
    var pr = el.getBoundingClientRect();
    if (!pr.width) return;
    var pad = 12, left = pad, right = window.innerWidth - pad, top = pad, bottom = window.innerHeight - pad;
    var panel = shownRect(document.getElementById('panel'));
    if (panel && panel.right < window.innerWidth * 0.75 && panel.left < 60) left = Math.max(left, panel.right + pad);
    var leg = shownRect(document.getElementById('legend'));
    if (leg && leg.left > window.innerWidth * 0.35 && pr.bottom > leg.top && pr.top < leg.bottom) right = Math.min(right, leg.left - pad);
    var hdr = shownRect(document.querySelector('header.top'));
    if (hdr) top = Math.max(top, hdr.bottom + pad);
    var dx = 0, dy = 0;
    if (pr.left < left) dx = left - pr.left;
    else if (pr.right > right) dx = right - pr.right;
    if (pr.top < top) dy = top - pr.top;
    else if (pr.bottom > bottom) dy = bottom - pr.bottom;
    if (dx || dy) el.style.translate = dx + 'px ' + dy + 'px';
  }

  function showPopup(lngLat, p) {
    var m = map();
    closePopup();
    lastProps = p; lastLngLat = lngLat;
    var box = document.createElement('div');
    box.innerHTML = popupHtml(p);
    popup = new maplibregl.Popup({ maxWidth: '320px', className: 'atlas-pop digitized200k-pop' }).setLngLat(lngLat).setDOMContent(box).addTo(m);
    var me = popup;
    popup.on('close', function () { if (popup === me) popup = null; });
    fitPopup();
  }

  function onMapClick(e) {
    var m = map();
    if (!on || !m || !m.getLayer(FILL)) return false;
    if (m.getLayoutProperty(FILL, 'visibility') === 'none') { closePopup(); return false; }
    var hits = m.queryRenderedFeatures(e.point, { layers: [FILL] });
    if (!hits.length) { closePopup(); return false; }
    showPopup(e.lngLat, hits[0].properties || {});
    return true;
  }

  var toggle = null;
  var faultToggle = null;

  function insertButtons() {
    if (!btn || !document.body.contains(btn)) {
      var anchor = document.getElementById('geo200-toggle');
      if (anchor) {
        var block = anchor.closest('.layer-block') || anchor;
        var wrap = document.createElement('div');
        wrap.className = 'layer-block';
        wrap.innerHTML = '<button type="button" class="map-btn ov-btn" id="digitized200k-toggle" aria-pressed="false"' + (manifest ? '' : ' hidden') + ' style="-webkit-tap-highlight-color:transparent"><span class="ov-box"></span><span data-i18n="layer.digitized200k"></span></button>';
        block.after(wrap);
        btn = wrap.querySelector('button');
        btn.querySelector('[data-i18n]').textContent = t('layer.digitized200k');
        btn.addEventListener('click', function () { if (toggle) toggle(); });
      }
    }
    if (!faultBtn || !document.body.contains(faultBtn)) {
      var fAnchor = document.querySelector('[data-id="mineral-kz-faults"]') || document.querySelector('[data-id="active-faults"]');
      if (fAnchor) {
        var fBlock = fAnchor.closest('.layer-block') || fAnchor;
        var fWrap = document.createElement('div');
        fWrap.className = 'layer-block';
        fWrap.innerHTML = '<button type="button" class="map-btn ov-btn" id="digitized-faults-200k-toggle" aria-pressed="false"' + (manifest ? '' : ' hidden') + ' style="-webkit-tap-highlight-color:transparent"><span class="ov-box"></span><span data-i18n="layer.digitized200kFaults"></span></button>';
        fBlock.after(fWrap);
        faultBtn = fWrap.querySelector('button');
        faultBtn.querySelector('[data-i18n]').textContent = t('layer.digitized200kFaults');
        faultBtn.addEventListener('click', function () { if (faultToggle) faultToggle(); });
      }
    }
    syncButtons();
  }

  function start() {
    var tries = 0;
    (function wait() {
      if (map() && document.getElementById('geo200-toggle')) {
        insertButtons();
        if (!manifest && !pending) checkManifest(true);
        var m = map();
        m.on('styledata', function () {
          if ((on || faultsOn) && loadedUrl && !m.getSource(SRC) && m.isStyleLoaded()) {
            var u = loadedUrl; loadedUrl = null; syncLayers(u);
          }
        });
        m.on('idle', updateLegend);
        m.on('move', fitPopup);
        m.on('resize', fitPopup);
        var panelToggle = document.getElementById('layers-btn');
        if (panelToggle) panelToggle.addEventListener('click', function () { setTimeout(fitPopup, 350); });
        setInterval(function () { if (on || faultsOn) checkManifest(false); }, REFRESH_MS);
        return;
      }
      if (++tries < 200) setTimeout(wait, 150);
    })();
  }

  if (window.atlasI18n && window.atlasI18n.onChange) window.atlasI18n.onChange(function () {
    if (btn) btn.querySelector('[data-i18n]').textContent = t('layer.digitized200k');
    if (faultBtn) faultBtn.querySelector('[data-i18n]').textContent = t('layer.digitized200kFaults');
    if (popup && lastProps) showPopup(lastProps && lastLngLat, lastProps);
  });

  window.atlasDigitized200k = {
    onMapClick: onMapClick,
    closePopup: closePopup,
    refresh: function () { return checkManifest(true); },
    active: function () { return on; },
    setOn: setOn,
    setToggle: function (fn) { toggle = fn; },
    legend: function () { return legendRows; },
    bbox: function () { return bounds; }
  };
  window.atlasDigitized200kFaults = {
    refresh: function () { return checkManifest(true); },
    active: function () { return faultsOn; },
    setOn: setFaultsOn,
    setToggle: function (fn) { faultToggle = fn; },
    legend: function () { return faultLegendRows; },
    bbox: function () { return bounds; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
