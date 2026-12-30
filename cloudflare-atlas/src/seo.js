/* Public-site SEO: robots.txt, sitemap.xml, language URLs (/ru/, /kk/), translated
   server-rendered shell, and landing pages for every public map layer and 1:200,000 sheet.
   Everything is built from the public catalog at request time. No data is stored in git. */

import { filterMaps } from "./catalog.js";
import { GEOLOGY_PATH, geologyBody, geologyCopy } from "./geology.js";

export const SITE = "https://kzgeology.com";
const LANGS = ["en", "ru", "kk"];
const OG_IMAGE = SITE + "/og.png";
const SEO_V = "37"; // bump to drop cached pages after a template change
const SPA_PATHS = ["/", "/about", "/about/made", "/about/geology", "/about/maps", "/sources", "/contribute", "/open-source", "/authors"];
const SITEMAP_SPA_PATHS = SPA_PATHS.filter((p) => p !== "/about/geology" && p !== "/about/maps");
const LOCALE = { en: "en_US", ru: "ru_RU", kk: "kk_KZ" };
const CATALOG_TTL = 5 * 60 * 1000;
const OBS_TTL = 60 * 1000; // observations change often (new photos and videos), so recheck sooner

const T = {
  openOnMap: { en: "Open on map", ru: "Открыть на карте", kk: "Картада ашу" },
  maps: { en: "Maps", ru: "Карты", kk: "Карталар" },
  map: { en: "Map", ru: "Карта", kk: "Карта" },
  about: { en: "About", ru: "О проекте", kk: "Жоба туралы" },
  sources: { en: "Sources", ru: "Источники", kk: "Дереккөздер" },
  mapsTitle: { en: "Maps and 1:200,000 sheets", ru: "Карты и листы 1:200 000", kk: "Карталар және 1:200 000 парақтар" },
  layers: { en: "Map layers", ru: "Слои карты", kk: "Карта қабаттары" },
  sheetsH: { en: "Geological sheets at 1:200,000", ru: "Геологические листы 1:200 000", kk: "1:200 000 геологиялық парақтар" },
  sheet: { en: "Geological sheet", ru: "Геологический лист", kk: "Геологиялық карта парағы" },
  scale: { en: "Scale", ru: "Масштаб", kk: "Масштаб" },
  edition: { en: "Edition", ru: "Издание", kk: "Басылым" },
  series: { en: "Series", ru: "Серия", kk: "Серия" },
  year: { en: "Year", ru: "Год", kk: "Жыл" },
  extent: { en: "Extent", ru: "Охват", kk: "Қамту аумағы" },
  source: { en: "Source", ru: "Источник", kk: "Дереккөз" },
  group: { en: "Group", ru: "Группа", kk: "Топ" },
  legend: { en: "Legend", ru: "Легенда", kk: "Легенда" },
  adjacent: { en: "Adjacent sheets", ru: "Соседние листы", kk: "Көрші парақтар" },
  note: { en: "Note", ru: "Примечание", kk: "Ескертпе" },
  editor: { en: "Editor", ru: "Редактор", kk: "Редактор" },
  editorName: { en: "V. F. Bespalov", ru: "В. Ф. Беспалов", kk: "В. Ф. Беспалов" },
  bespalovShort: { en: "All-Union Aerogeological Trust, 1967 (editor V. F. Bespalov)", ru: "Всесоюзный аэрогеологический трест, 1967 (редактор В. Ф. Беспалов)", kk: "Бүкілодақтық аэрогеологиялық трест, 1967 (редакторы В. Ф. Беспалов)" },
  digitized: { en: "Digitized from", ru: "Оцифровано по", kk: "Мына дереккөзден цифрланған" },
  sheetCredit: {
    en: "Gosgeolkarta 1:200,000 geological sheets. Scans from Mail.ru and geokniga.org.",
    ru: "Листы геологической карты 1:200 000 (Госгеолкарта). Сканы с Mail.ru и geokniga.org.",
    kk: "1:200 000 геологиялық карта парақтары (Мемгеолкарта). Скандар Mail.ru және geokniga.org сайттарынан.",
  },
  authorsDesc: { en: "Authors and contributors of kzgeology.", ru: "Авторы и участники проекта kzgeology.", kk: "kzgeology жобасының авторлары мен қатысушылары." },
  homeTitle: {
    en: "Kazakhstan geology map: geological map of Kazakhstan | kzgeology",
    ru: "Геологическая карта Казахстана и карта недропользования | kzgeology",
    kk: "Қазақстан геология картасы: геологиялық карта онлайн | kzgeology",
  },
  homeDesc: {
    en: "Kazakhstan geology on kzgeology: the 1:1.5M geological map of Kazakhstan, 1:200,000 sheets, faults, mineral deposits and seismicity. Free, no login.",
    ru: "Геологическая карта Казахстана 1:1 500 000, листы 1:200 000, разломы, месторождения, сейсмичность и карта недропользования: лицензии, участки под заявки и аукционы. Бесплатно, без входа.",
    kk: "Қазақстан геология картасы және Қазақстанның геологиялық картасы онлайн: 1:1 500 000 геологиялық карта, 1:200 000 парақтар, жарылымдар, кен орындары және сейсмикалық белсенділік. Тегін, кірусіз.",
  },
  mapsDesc: {
    en: "All {l} map layers and {n} geological sheets at 1:200,000 on kzgeology, with sources and map extents.",
    ru: "Все {l} слоя карты и {n} геологических листов 1:200 000 на kzgeology, с источниками и охватом.",
    kk: "kzgeology сайтындағы барлық {l} карта қабаты мен 1:200 000 масштабтағы {n} геологиялық парақ, дереккөздері мен қамту аумағымен.",
  },
  sheetDesc: {
    en: "Geological sheet {id} at 1:200,000, edition {ed}{year}. Covers {ext}. Open it on the kzgeology map, the free geological map viewer for Kazakhstan.",
    ru: "Геологический лист {id} масштаба 1:200 000, издание {ed}{year}. Охват: {ext}. Откройте его на карте kzgeology, бесплатной геологической карте Казахстана.",
    kk: "{id} геологиялық карта парағы, масштабы 1:200 000, {ed}-басылым{year}. Қамту аумағы: {ext}. Оны Қазақстанның тегін геологиялық картасы kzgeology-да ашыңыз.",
  },
  layerDesc: {
    en: "{title}: a layer in the {group} group on the kzgeology map. Source: {cite}.",
    ru: "{title}: слой группы «{group}» на карте kzgeology. Источник: {cite}.",
    kk: "{title}: kzgeology картасындағы «{group}» тобының қабаты. Дереккөз: {cite}.",
  },
  layerDescNoCite: {
    en: "{title}: a layer in the {group} group on the kzgeology map.",
    ru: "{title}: слой группы «{group}» на карте kzgeology.",
    kk: "{title}: kzgeology картасындағы «{group}» тобының қабаты.",
  },
  sheetTitle: { en: "Geological sheet {id}, 1:200,000", ru: "Геологический лист {id}, 1:200 000", kk: "{id} геологиялық карта парағы, 1:200 000" },
  yearPart: { en: ", {y}", ru: ", {y} год", kk: ", {y} жыл" },
  extentPart: { en: " Extent: {ext}.", ru: " Охват: {ext}.", kk: " Қамту аумағы: {ext}." },
  sheets500H: { en: "Geological sheets at 1:500,000", ru: "Геологические листы 1:500 000", kk: "1:500 000 геологиялық парақтар" },
  sheet500Title: { en: "Geological sheet {id}, 1:500,000", ru: "Геологический лист {id}, 1:500 000", kk: "{id} геологиялық карта парағы, 1:500 000" },
  sheet500Desc: {
    en: "Geological sheet {id} at 1:500,000, {series}. Covers {ext}. Open it on the kzgeology map, the free geological map viewer for Kazakhstan.",
    ru: "Геологический лист {id} масштаба 1:500 000, {series}. Охват: {ext}. Откройте его на карте kzgeology, бесплатной геологической карте Казахстана.",
    kk: "{id} геологиялық карта парағы, масштабы 1:500 000, {series}. Қамту аумағы: {ext}. Оны Қазақстанның тегін геологиялық картасы kzgeology-да ашыңыз.",
  },
  series500: {
    south: { en: "South Kazakhstan series", ru: "Южно-Казахстанская серия", kk: "Оңтүстік Қазақстан сериясы" },
    central: { en: "Central Kazakhstan series", ru: "Центрально-Казахстанская серия", kk: "Орталық Қазақстан сериясы" },
    east: { en: "East Kazakhstan series", ru: "Восточно-Казахстанская серия", kk: "Шығыс Қазақстан сериясы" },
  },
  observationsH: { en: "Field observations", ru: "Полевые наблюдения", kk: "Далалық бақылаулар" },
  observationsDesc: {
    en: "Field observations on the kzgeology map: outcrops, pits, ore, faults and more, with photos and coordinates.",
    ru: "Полевые наблюдения на карте kzgeology: обнажения, карьеры, руды, разломы и другое, с фото и координатами.",
    kk: "kzgeology картасындағы далалық бақылаулар: жыныс шығымдары, карьерлер, кен, жарылымдар және басқалары, фото мен координаттарымен.",
  },
  type: { en: "Type", ru: "Тип", kk: "Түрі" },
  observer: { en: "Observer", ru: "Наблюдатель", kk: "Бақылаушы" },
  date: { en: "Date", ru: "Дата", kk: "Күні" },
  coordinates: { en: "Coordinates", ru: "Координаты", kk: "Координаттар" },
  interpretation: { en: "Interpretation", ru: "Интерпретация", kk: "Интерпретация" },
  photos: { en: "Photos", ru: "Фотографии", kk: "Фотосуреттер" },
  videos: { en: "Videos", ru: "Видео", kk: "Бейнежазбалар" },
  notePill: { en: "Note", ru: "Записка", kk: "Жазба" },
  noteFilter: { en: "With explanatory note ({n})", ru: "С объяснительной запиской ({n})", kk: "Түсіндірме жазбасы бар ({n})" },
  noteFilterAll: { en: "All sheets", ru: "Все листы", kk: "Барлық парақтар" },
  explNote: { en: "Explanatory note", ru: "Объяснительная записка", kk: "Түсіндірме жазба" },
  explNotes: { en: "Explanatory notes", ru: "Объяснительные записки", kk: "Түсіндірме жазбалар" },
  noteKindGeo: { en: "Geological", ru: "Геологическая", kk: "Геологиялық" },
  noteKindHydro: { en: "Hydrogeological", ru: "Гидрогеологическая", kk: "Гидрогеологиялық" },
  noteKindForecast: { en: "Mineral forecast report", ru: "Отчет с картой прогноза полезных ископаемых", kk: "Пайдалы қазбалар болжамы туралы есеп" },
  notePages: { en: "{n} pages", ru: "{n} стр.", kk: "{n} бет" },
  noteRead: { en: "Read / print PDF", ru: "Читать / печатать PDF", kk: "PDF оқу / басып шығару" },
  noteLang: { en: "Text in Russian", ru: "Текст на русском языке", kk: "Мәтіні орыс тілінде" },
  noteOpen: { en: "Open to view and print.", ru: "Открыто для просмотра и печати.", kk: "Қарауға және басып шығаруға ашық." },
  notFound: { en: "Page not found", ru: "Страница не найдена", kk: "Бет табылмады" },
};

const TYPE_LABELS = {
  outcrop: { en: "Outcrop", ru: "Обнажение", kk: "Жыныс шығымы" },
  pit: { en: "Pit or quarry", ru: "Карьер", kk: "Қарьер" },
  ore: { en: "Ore", ru: "Руда", kk: "Кен" },
  waste: { en: "Waste rock", ru: "Вскрышная порода", kk: "Бос жыныс" },
  fault: { en: "Fault or structure", ru: "Разлом или структура", kk: "Жарылым немесе құрылым" },
  contact: { en: "Contact", ru: "Контакт", kk: "Контакт" },
  fold: { en: "Fold", ru: "Складка", kk: "Қатпар" },
  core: { en: "Core", ru: "Керн", kk: "Керн" },
  other: { en: "Other", ru: "Другое", kk: "Басқа" },
};

function tr(key, lang, vars) {
  const row = T[key];
  let s = (row && (row[lang] || row.en)) || key;
  if (vars) for (const k of Object.keys(vars)) s = s.split("{" + k + "}").join(String(vars[k]));
  return s;
}

/* ---------- small helpers ---------- */

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function ldJson(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, "\\u003c") + "</script>";
}

function trim(s, n) {
  s = String(s || "").replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  const sp = cut.lastIndexOf(" ");
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[ ,;:.]+$/, "") + "…";
}

function prefix(lang) {
  return lang === "en" ? "" : "/" + lang;
}

function localPath(lang, rest) {
  if (rest === "/") return lang === "en" ? "/" : "/" + lang + "/";
  return prefix(lang) + rest;
}

function absUrl(lang, rest) {
  return SITE + localPath(lang, rest);
}

function pick(obj, field, lang) {
  if (!obj) return "";
  if (lang === "ru" && obj[field + "_ru"]) return obj[field + "_ru"];
  if (lang === "kk" && obj[field + "_kk"]) return obj[field + "_kk"];
  return obj[field] || "";
}

function fmtDeg(n) {
  return Number(n).toFixed(2);
}

function extentText(b, lang) {
  if (!Array.isArray(b) || b.length < 4) return "";
  const [w, s, e, n] = b.map(Number);
  if (![w, s, e, n].every(Number.isFinite)) return "";
  if (lang === "ru") return `${fmtDeg(s)}–${fmtDeg(n)}° с. ш., ${fmtDeg(w)}–${fmtDeg(e)}° в. д.`;
  if (lang === "kk") return `${fmtDeg(s)}–${fmtDeg(n)}° с. е., ${fmtDeg(w)}–${fmtDeg(e)}° ш. б.`;
  return `${fmtDeg(s)}–${fmtDeg(n)}° N, ${fmtDeg(w)}–${fmtDeg(e)}° E`;
}

function zoomFor(b) {
  const [w, s, e, n] = b.map(Number);
  const dlon = Math.max(e - w, 0.01);
  const dlat = Math.max(n - s, 0.01);
  const lat = (s + n) / 2;
  const zl = Math.log2(1406 / dlon);
  const zt = Math.log2((843.75 * Math.cos((lat * Math.PI) / 180)) / dlat);
  const z = Math.min(zl, zt) - 0.5;
  return Math.round(Math.max(3, Math.min(12, z)) * 10) / 10;
}

function viewHash(b) {
  if (Array.isArray(b) && b.length >= 4 && b.every((x) => Number.isFinite(Number(x)))) {
    const [w, s, e, n] = b.map(Number);
    return `map=${zoomFor(b)}/${((s + n) / 2).toFixed(4)}/${((w + e) / 2).toFixed(4)}`;
  }
  return "map=4.4/48.5/67.0";
}

function slugOk(s) {
  return /^[a-z0-9][a-z0-9_-]{0,80}$/.test(s);
}

// 1:500,000 sheet ids use Cyrillic letters (K-41-А); slugs and display names use Latin ones.
function sheet500Slug(id) {
  return String(id || "")
    .toLowerCase()
    .replace(/[абвг]/g, (c) => ({ а: "a", б: "b", в: "v", г: "g" }[c]));
}

function latinSheetId(id) {
  return String(id || "").replace(/[АБВГабвг]/g, (c) => ({ А: "A", Б: "B", В: "V", Г: "G", а: "a", б: "b", в: "v", г: "g" }[c]));
}

function series500Name(series, lang) {
  const s = String(series || "").toLowerCase();
  let key = null;
  if (/south|южн|оңт/i.test(s)) key = "south";
  else if (/central|центр|орта/i.test(s)) key = "central";
  else if (/east|восточ|шығы/i.test(s)) key = "east";
  if (key) return T.series500[key][lang];
  return String(series || "");
}

function typeLabel(typ, lang) {
  const row = TYPE_LABELS[typ] || TYPE_LABELS.other;
  return row[lang] || row.en;
}

function obsField(p, field, lang) {
  const i18n = p[field + "_i18n"];
  const key = lang === "en" ? "en" : lang;
  let v = i18n && typeof i18n === "object" && typeof i18n[key] === "string" && i18n[key].trim() ? i18n[key] : "";
  if (!v && p[field] != null) v = String(p[field]).trim();
  if (!v && i18n && typeof i18n === "object" && typeof i18n.en === "string") v = i18n.en.trim();
  return v;
}

function firstPhoto(p) {
  const photos = Array.isArray(p.photos) ? p.photos : [];
  for (const ph of photos) {
    if (ph && typeof ph.src === "string" && /^\/data\/observations\//.test(ph.src)) return ph;
  }
  return null;
}

// Latin URL slug for an observation, from its English name (RU, KK, then base name if EN is missing).
const TRANSLIT = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  ә: "a", ғ: "g", қ: "q", ң: "ng", ө: "o", ұ: "u", ү: "u", һ: "h", і: "i",
  є: "ye", ї: "yi", ґ: "g",
};

function obsSlugSource(o) {
  const p = o.p || {};
  const i18n = p.n_i18n && typeof p.n_i18n === "object" ? p.n_i18n : {};
  for (const v of [i18n.en, p.n, i18n.ru, i18n.kk]) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

function obsSlugify(name) {
  let s = String(name || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  s = s.replace(/['’‘ʼ`´′]/g, "");
  s = Array.from(s).map((c) => (TRANSLIT[c] !== undefined ? TRANSLIT[c] : c)).join("");
  return s.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/g, "");
}

// Base slugs stay as they are unless two observations share one; then each gets its own id suffix,
// so adding new observations never moves an existing slug unless there is an exact collision.
function assignObsSlugs(list) {
  const ids = new Set(list.map((o) => o.id.toLowerCase()));
  const groups = new Map();
  for (const o of list) {
    let base = obsSlugify(obsSlugSource(o));
    if (!base) base = o.id.toLowerCase();
    o._base = base;
    if (!groups.has(base)) groups.set(base, []);
    groups.get(base).push(o);
  }
  const taken = new Set();
  const bySlug = {};
  const order = list.slice().sort((a, b) => (a.id.toLowerCase() < b.id.toLowerCase() ? -1 : 1));
  const pending = [];
  for (const o of order) {
    const clash = groups.get(o._base).length > 1 || (ids.has(o._base) && o._base !== o.id.toLowerCase());
    if (clash) pending.push(o);
    else { o.slug = o._base; taken.add(o.slug); }
  }
  for (const o of pending) {
    const id = o.id.toLowerCase();
    let slug = o._base + "-" + id.slice(0, 4);
    if (taken.has(slug) || (ids.has(slug) && slug !== id)) slug = o._base + "-" + id;
    let n = 2;
    while (taken.has(slug) || (ids.has(slug) && slug !== id)) slug = o._base + "-" + id + "-" + n++;
    o.slug = slug;
    taken.add(slug);
  }
  for (const o of list) { delete o._base; bySlug[o.slug] = o; }
  return bySlug;
}

function obsRest(o) {
  return "/observations/" + (o.slug || o.id);
}

function obsTitle(name, lang) {
  const n = String(name || "").trim();
  const low = n.toLowerCase();
  if (lang === "ru") {
    const geo = /геолог/.test(low);
    const kz = /казахстан/.test(low);
    let mid = "";
    if (!geo && !kz) mid = ", геология Казахстана";
    else if (!geo && kz) mid = ", геология";
    else if (geo && !kz) mid = ", Казахстан";
    return n + mid + " · kzgeology";
  }
  if (lang === "kk") {
    const geo = /геолог/.test(low);
    const kz = /қазақстан/.test(low);
    let mid = "";
    if (!geo && !kz) mid = ", Қазақстан геологиясы";
    else if (!geo && kz) mid = ", геологиясы";
    else if (geo && !kz) mid = ", Қазақстан";
    return n + mid + " · kzgeology";
  }
  const geo = /geolog/.test(low);
  const kz = /kazakh/.test(low);
  let mid = "";
  if (!geo && !kz) mid = " geology, Kazakhstan";
  else if (!geo && kz) mid = " geology";
  else if (geo && !kz) mid = ", Kazakhstan";
  return n + mid + " · kzgeology";
}

// 1:200,000 sheet count shown across the site (About, Sources, legend): 502 sheets covering
// Kazakhstan. sheets.json has 498 files because some scans combine several sheets.
const SHEET_COUNT_200K = 502;

/* ---------- i18n table (parsed from the same i18n.js the browser loads) ---------- */

let STR_MEMO = null;
let GEO_DISPLAY = {};

async function loadStrings(env, origin) {
  if (STR_MEMO) return STR_MEMO;
  const out = {};
  try {
    const res = await env.ASSETS.fetch(new Request(origin + "/i18n.js"));
    const src = await res.text();
    const display = /\/\/ GEO1967_DISPLAY_START\s*var GEO1967_DISPLAY = ([\s\S]*?);\s*\/\/ GEO1967_DISPLAY_END/.exec(src);
    if (display) {
      try { GEO_DISPLAY = JSON.parse(display[1]); } catch (e) {}
    }
    const re = /^\s*"([^"]+)":\s*\{\s*en:\s*("(?:[^"\\]|\\.)*"),\s*kk:\s*("(?:[^"\\]|\\.)*"),\s*ru:\s*("(?:[^"\\]|\\.)*")\s*\}/gm;
    let m;
    while ((m = re.exec(src))) {
      try {
        out[m[1]] = { en: JSON.parse(m[2]), kk: JSON.parse(m[3]), ru: JSON.parse(m[4]) };
      } catch (e) {}
    }
  } catch (e) {}
  if (Object.keys(out).length > 50) STR_MEMO = out;
  return out;
}

function sv(S, key, lang) {
  const r = S && S[key];
  return r ? r[lang] || r.en || "" : "";
}

/* ---------- catalog (public only) ---------- */

let CAT = null;
let SHEETS = null;

async function loadCatalog(env) {
  if (CAT && Date.now() - CAT.at < CATALOG_TTL) return CAT;
  const obj = await env.TILES.get("public/maps.json");
  if (!obj) return CAT || { at: Date.now(), maps: [], byId: {}, groups: [], uploaded: null };
  let data;
  try {
    data = filterMaps(JSON.parse(await obj.text()));
  } catch (e) {
    return CAT || { at: Date.now(), maps: [], byId: {}, groups: [], uploaded: null };
  }
  const maps = [];
  const byId = {};
  const groups = [];
  for (const g of data.groups || []) {
    const gm = [];
    for (const m of g.maps || []) {
      if (!m || !m.id || !slugOk(String(m.id).toLowerCase())) continue;
      const row = { ...m, _group: g };
      maps.push(row);
      gm.push(row);
      byId[String(m.id).toLowerCase()] = row;
    }
    groups.push({ g, maps: gm });
  }
  CAT = { at: Date.now(), maps, byId, groups, uploaded: obj.uploaded ? new Date(obj.uploaded).toISOString().slice(0, 10) : null };
  return CAT;
}


function sheetNotes(s) {
  const out = [];
  for (const n of Array.isArray(s && s.notes) ? s.notes : []) {
    if (!n || typeof n.url !== "string" || !/^\/data\/notes-200k\/[a-z0-9-]+\.pdf$/.test(n.url)) continue;
    out.push({ url: n.url, title: String(n.title || ""), kind: n.kind === "hydro" || n.kind === "forecast" ? n.kind : "geo", pages: Number(n.pages) || 0, bytes: Number(n.bytes) || 0, source: n.source || "geokniga.org", sourceUrl: typeof n.sourceUrl === "string" && /^https:\/\/www\.geokniga\.org\//.test(n.sourceUrl) ? n.sourceUrl : "" });
  }
  return out;
}

function noteKindLabel(kind, lang) {
  const k = kind === "hydro" ? "noteKindHydro" : kind === "forecast" ? "noteKindForecast" : "noteKindGeo";
  return tr(k, lang);
}

function fmtBytes(n, lang) {
  if (!n) return "";
  const mb = n / (1024 * 1024);
  const unit = { en: "MB", ru: "МБ", kk: "МБ" }[lang] || "MB";
  const v = mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10;
  return String(v).replace(".", lang === "en" ? "." : ",") + " " + unit;
}

async function loadSheets(env) {
  if (SHEETS && Date.now() - SHEETS.at < CATALOG_TTL) return SHEETS;
  // Catalog with explanatory note links ships with the Worker assets; fall back to the R2 copy.
  let text = null;
  try {
    const a = await env.ASSETS.fetch(new Request(SITE + "/docs/note-files/geo200-sheets.json"));
    if (a.ok) text = await a.text();
  } catch (e) {}
  if (text == null) {
    const obj = await env.TILES.get("public/data/geo200-pilot/sheets.json");
    if (obj) text = await obj.text();
  }
  if (text == null) return SHEETS || { at: Date.now(), list: [], bySlug: {}, uploaded: null, attribution: "" };
  let d;
  try {
    d = JSON.parse(text);
  } catch (e) {
    return SHEETS || { at: Date.now(), list: [], bySlug: {}, uploaded: null, attribution: "" };
  }
  let sheetsUploaded = null;
  try {
    const ho = await env.TILES.head("public/data/geo200-pilot/sheets.json");
    if (ho && ho.uploaded) sheetsUploaded = new Date(ho.uploaded).toISOString().slice(0, 10);
  } catch (e) {}
  const list = [];
  const bySlug = {};
  for (const s of d.sheets || []) {
    const slug = String(s.id || "").toLowerCase();
    if (!slugOk(slug) || !Array.isArray(s.bounds) || s.bounds.length < 4) continue;
    const row = { id: s.id, slug, edition: s.edition, series: s.series, bounds: s.bounds, year: s.year || null, source: s.source || null, notes: sheetNotes(s) };
    list.push(row);
    bySlug[slug] = row;
  }
  list.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  SHEETS = { at: Date.now(), list, bySlug, uploaded: sheetsUploaded, attribution: d.attribution || "" };
  return SHEETS;
}

let SHEETS500 = null;

async function loadSheets500(env) {
  if (SHEETS500 && Date.now() - SHEETS500.at < CATALOG_TTL) return SHEETS500;
  const obj = await env.TILES.get("public/data/geo500/sheets.json");
  if (!obj) return SHEETS500 || { at: Date.now(), list: [], bySlug: {}, uploaded: null, attribution: "" };
  let d;
  try {
    d = JSON.parse(await obj.text());
  } catch (e) {
    return SHEETS500 || { at: Date.now(), list: [], bySlug: {}, uploaded: null, attribution: "" };
  }
  const list = [];
  const bySlug = {};
  for (const s of d.sheets || []) {
    const slug = sheet500Slug(s.id);
    if (!slugOk(slug) || !Array.isArray(s.bounds) || s.bounds.length < 4) continue;
    const row = { id: s.id, displayId: latinSheetId(s.id), slug, edition: s.edition, series: s.series, bounds: s.bounds, url: s.url || null };
    list.push(row);
    bySlug[slug] = row;
  }
  list.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  SHEETS500 = { at: Date.now(), list, bySlug, uploaded: obj.uploaded ? new Date(obj.uploaded).toISOString().slice(0, 10) : null, attribution: d.attribution || "" };
  return SHEETS500;
}

let OBS = null;

export function invalidateObservationsCache() {
  OBS = null;
}

async function loadObservations(env) {
  if (OBS && Date.now() - OBS.at < OBS_TTL) return OBS;
  const obj = await env.TILES.get("public/data/observations.json");
  if (!obj) return OBS || { at: Date.now(), list: [], byId: {}, bySlug: {}, ver: "0", uploaded: null };
  let d;
  try {
    d = JSON.parse(await obj.text());
  } catch (e) {
    return OBS || { at: Date.now(), list: [], byId: {}, bySlug: {}, ver: "0", uploaded: null };
  }
  const list = [];
  const byId = {};
  for (const f of d.features || []) {
    const p = f.properties || {};
    const id = String(p.id || "");
    if (!id || !/^[a-z0-9_-]+$/i.test(id)) continue;
    let lat = null;
    let lng = null;
    const g = f.geometry;
    if (g && g.type === "Point" && Array.isArray(g.coordinates) && g.coordinates.length >= 2) {
      lng = Number(g.coordinates[0]);
      lat = Number(g.coordinates[1]);
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    list.push({ id, lat, lng, p });
    byId[id.toLowerCase()] = list[list.length - 1];
  }
  list.sort((a, b) => (obsField(a.p, "n", "en") < obsField(b.p, "n", "en") ? -1 : 1));
  const bySlug = assignObsSlugs(list);
  const ver = String(obj.httpEtag || obj.etag || (obj.uploaded ? new Date(obj.uploaded).getTime() : "") || "0").replace(/[^A-Za-z0-9]/g, "") || "0";
  OBS = { at: Date.now(), list, byId, bySlug, ver, uploaded: obj.uploaded ? new Date(obj.uploaded).toISOString().slice(0, 10) : null };
  return OBS;
}

/* ---------- shared head tags ---------- */

function headTags({ lang, title, desc, rest, ogType, extra, url, altRest, image }) {
  url = url || absUrl(lang, rest);
  const alt = altRest || rest;
  let h = "";
  h += `<meta name="description" content="${esc(desc)}">`;
  h += `<link rel="canonical" href="${esc(url)}">`;
  for (const l of LANGS) h += `<link rel="alternate" hreflang="${l}" href="${esc(absUrl(l, alt))}">`;
  h += `<link rel="alternate" hreflang="x-default" href="${esc(absUrl("en", alt))}">`;
  h += `<meta property="og:site_name" content="kzgeology">`;
  h += `<meta property="og:type" content="${ogType || "website"}">`;
  h += `<meta property="og:title" content="${esc(title)}">`;
  h += `<meta property="og:description" content="${esc(desc)}">`;
  h += `<meta property="og:url" content="${esc(url)}">`;
  const img = image && image.url ? image : { url: OG_IMAGE, w: 1200, h: 630 };
  h += `<meta property="og:image" content="${esc(img.url)}">`;
  if (img.w && img.h) h += `<meta property="og:image:width" content="${Number(img.w)}"><meta property="og:image:height" content="${Number(img.h)}">`;
  h += `<meta property="og:locale" content="${LOCALE[lang]}">`;
  for (const l of LANGS) if (l !== lang) h += `<meta property="og:locale:alternate" content="${LOCALE[l]}">`;
  h += `<meta name="twitter:card" content="summary_large_image">`;
  h += `<meta name="twitter:title" content="${esc(title)}">`;
  h += `<meta name="twitter:description" content="${esc(desc)}">`;
  h += `<meta name="twitter:image" content="${esc(img.url)}">`;
  h += extra || "";
  return h;
}

const PUBLISHER = { "@type": "Organization", name: "kzgeology", url: SITE + "/" };

/* ---------- server-rendered SPA shell (home and About pages) ---------- */

function spaMeta(rest, lang, S, sheetCount) {
  const sub = sv(S, "sub.maps", lang) || "Geological maps of Kazakhstan";
  const pageKey = { "/about": "about.h1", "/about/made": "made.h1", "/sources": "src.h1", "/contribute": "contrib.h1", "/open-source": "code.h1", "/authors": "authors.h1" }[rest];
  if (rest === "/") {
    const title = tr("homeTitle", lang);
    const desc = tr("homeDesc", lang);
    return {
      title,
      desc,
      type: "website",
      ld: [{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "kzgeology",
        alternateName: {
          en: ["Kazakhstan geology", "Kazakhstan geology map", "Geological map of Kazakhstan"],
          ru: ["Геологическая карта Казахстана", "Геология Казахстана", "Карта геологии Казахстана"],
          kk: ["Қазақстан геология картасы", "Қазақстанның геологиялық картасы"],
        }[lang],
        url: SITE + "/",
        description: desc,
        inLanguage: LANGS,
        publisher: PUBLISHER,
      }],
    };
  }
  if (rest === "/about/geology") {
    const c = geologyCopy(lang);
    const url = absUrl(lang, GEOLOGY_PATH);
    return {
      title: c.title,
      desc: c.desc,
      type: "website",
      canonical: url,
      altRest: GEOLOGY_PATH,
      ld: [{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: c.h1,
        description: c.desc,
        url,
        inLanguage: lang,
        isPartOf: { "@type": "WebSite", name: "kzgeology", url: SITE + "/" },
        publisher: PUBLISHER,
      }],
    };
  }
  if (rest === "/about/maps") {
    const url = absUrl(lang, "/maps");
    return { title: tr("mapsTitle", lang) + " · kzgeology", desc: tr("mapsTitle", lang), type: "website", canonical: url, altRest: "/maps", ld: [] };
  }
  const h1 = sv(S, pageKey, lang) || pageKey;
  const title = h1 + " · kzgeology";
  const descKey = { "/about": "about.lead", "/about/made": "made.body", "/sources": "src.lead", "/contribute": "contrib.lead", "/open-source": "code.lead" }[rest];
  const desc = descKey ? trim(sv(S, descKey, lang), 200) : tr("authorsDesc", lang);
  const url = absUrl(lang, rest);
  return {
    title,
    desc,
    type: "website",
    ld: [
      {
        "@context": "https://schema.org",
        "@type": rest === "/about" ? "AboutPage" : "WebPage",
        name: title,
        description: desc,
        url,
        inLanguage: lang,
        isPartOf: { "@type": "WebSite", name: "kzgeology", url: SITE + "/" },
      },
    ],
  };
}

const SPA_LINKS = new Set(["/", "/about", "/about/made", "/about/geology", "/about/maps", "/sources", "/contribute", "/open-source", "/authors", "/maps", "/geology", "/geology/"]);

async function renderSpa(env, request, rest, lang, ctxInfo) {
  const origin = new URL(request.url).origin;
  const S = await loadStrings(env, origin);
  const sh = await loadSheets(env).catch(() => null);
  const meta = spaMeta(rest, lang, S, sh && sh.list.length);
  const asset = await env.ASSETS.fetch(new Request(new URL("/", request.url)));
  const extra = meta.ld.map(ldJson).join("");
  const head = headTags({ lang, title: meta.title, desc: meta.desc, rest, ogType: meta.type, extra, url: meta.canonical, altRest: meta.altRest });
  const t = (key) => sv(S, key, lang);
  let geologyHtml = "";
  let mapsHtml = "";
  if (rest === "/about/geology") {
    geologyHtml = geologyBody(lang, { esc, prefix: prefix(lang) });
  }
  if (rest === "/about/maps") {
    try {
      const cat = await loadCatalog(env);
      if (cat && sh) {
        const sh500 = await loadSheets500(env).catch(() => null);
        const obs = await loadObservations(env).catch(() => null);
        mapsHtml = mapsBody(lang, cat, sh, sh500, obs);
      }
    } catch (e) {}
  }
  // Remove atlas-only elements in a separate pass so later translation handlers
  // cannot reinsert their translated text into the public page.
  const publicAsset = new HTMLRewriter()
    .on("a#logout-btn", { element(el) { el.remove(); } }) // atlas-only link; /__auth/logout is 404 on the public site
    .transform(asset);
  let rw = new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("lang", lang);
        el.setAttribute("data-ssr-title", meta.title);
        el.setAttribute("data-ssr-path", rest);
      },
    })
    .on("title", { element(el) { el.setInnerContent(meta.title); } })
    .on("h1.brand", {
      element(el) {
        const label = sv(S, "seo.brandLabel", lang) || "kzgeology: Kazakhstan geology map";
        const href = prefix(lang) + "/";
        const inner = `<a href="${esc(href)}" data-i18n-title="seo.brandLabel" data-i18n-aria="seo.brandLabel" title="${esc(label)}" aria-label="${esc(label)}">kzgeology</a>`;
        if (rest !== "/") el.replace(`<span class="brand">${inner}</span>`, { html: true });
        else el.setInnerContent(inner, { html: true });
      },
    })
    .on("head", { element(el) { el.append(head, { html: true }); } })
    .on("#about-geology-embed", {
      element(el) {
        if (!geologyHtml) return;
        el.setAttribute("data-embed-lang", lang);
        el.setInnerContent(geologyHtml, { html: true });
      },
    })
    .on("#about-maps-embed", {
      element(el) {
        if (!mapsHtml) return;
        el.setAttribute("data-embed-lang", lang);
        el.setInnerContent(mapsHtml, { html: true });
      },
    });
  if (lang !== "en") {
    rw = rw
      .on("[data-i18n]", {
        element(el) {
          const v = t(el.getAttribute("data-i18n"));
          if (!v) return;
          const attr = el.getAttribute("data-i18n-attr");
          if (attr) el.setAttribute(attr, v);
          else el.setInnerContent(v);
        },
      })
      .on("[data-i18n-html]", { element(el) { const v = t(el.getAttribute("data-i18n-html")); if (v) el.setInnerContent(v, { html: true }); } })
      .on("[data-i18n-aria]", { element(el) { const v = t(el.getAttribute("data-i18n-aria")); if (v) el.setAttribute("aria-label", v); } })
      .on("[data-i18n-title]", { element(el) { const v = t(el.getAttribute("data-i18n-title")); if (v) el.setAttribute("title", v); } })
      .on("[data-i18n-placeholder]", { element(el) { const v = t(el.getAttribute("data-i18n-placeholder")); if (v) el.setAttribute("placeholder", v); } })
      .on(".lang-switch [data-lang]", { element(el) { el.setAttribute("aria-pressed", String(el.getAttribute("data-lang") === lang)); } })
      .on('a[href^="/"]', {
        element(el) {
          const href = el.getAttribute("href") || "";
          const path = href.split("#")[0].split("?")[0];
          if (SPA_LINKS.has(path) && !href.startsWith("//")) el.setAttribute("href", prefix(lang) + (path === "/" ? "/" : href));
        },
      });
  } else {
    rw = rw.on(".lang-switch [data-lang]", { element(el) { el.setAttribute("aria-pressed", String(el.getAttribute("data-lang") === "en")); } });
  }
  const out = rw.transform(publicAsset);
  const headers = new Headers(out.headers);
  headers.delete("Content-Length");
  headers.delete("ETag");
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(out.body, { status: out.status, headers });
}

/* ---------- landing pages ---------- */

function page({ lang, rest, title, desc, ld, body, noindex, image }) {
  const head = headTags({ lang, title, desc, rest, ogType: "website", extra: (ld || []).map(ldJson).join(""), image });
  const switcher = LANGS.map((l) => {
    const label = { en: "EN", kk: "ҚАЗ", ru: "РУ" }[l];
    return l === lang
      ? `<span aria-current="true">${label}</span>`
      : `<a href="${esc(localPath(l, rest))}" hreflang="${l}" lang="${l}">${label}</a>`;
  }).join('<span class="sp-dot" aria-hidden="true">·</span>');
  const p = prefix(lang);
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${noindex ? '<meta name="robots" content="noindex">' : ""}
<link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#fafaf9">
<link rel="preload" href="/fonts/source-serif-pro-semibold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/fonts/fonts.css?v=1">
<link rel="stylesheet" href="/seo.css?v=8">
${head}
</head>
<body>
<header class="sp-top">
<a class="sp-brand" href="${p}/">kzgeology</a>
<nav class="sp-nav" aria-label="${esc(tr("map", lang))}">
<a href="${p}/">${esc(tr("map", lang))}</a>
<a href="${p}/maps">${esc(tr("maps", lang))}</a>
<a href="${p}/about">${esc(tr("about", lang))}</a>
</nav>
<div class="sp-lang" role="group" aria-label="Language">${switcher}</div>
</header>
<main class="sp">
${body}
</main>
<footer class="sp-foot"><a href="${p}/sources">${esc(tr("sources", lang))}</a><a href="${p}/about">${esc(tr("about", lang))}</a><a href="${p}/authors">${{ en: "Authors", ru: "Авторы", kk: "Авторлар" }[lang]}</a></footer>
</body>
</html>`;
}

function crumbs(lang, items) {
  // items: [{name, rest}] last item has no link
  const p = prefix(lang);
  const html = items
    .map((it, i) => (i < items.length - 1 ? `<a href="${esc(it.rest === "/" ? p + "/" : p + it.rest)}">${esc(it.name)}</a>` : `<span>${esc(it.name)}</span>`))
    .join('<span class="sp-sep" aria-hidden="true">/</span>');
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => {
      const e = { "@type": "ListItem", position: i + 1, name: it.name };
      if (it.url) e.item = it.url;
      return e;
    }),
  };
  return { html: `<nav class="sp-crumb" aria-label="Breadcrumb">${html}</nav>`, ld };
}

function facts(rows) {
  const r = rows.filter((x) => x[1] !== "" && x[1] != null);
  return '<dl class="sp-facts">' + r.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("") + "</dl>";
}


function notesCard(sheet, lang) {
  const notes = sheet.notes || [];
  if (!notes.length) return "";
  const h = notes.length > 1 ? tr("explNotes", lang) : tr("explNote", lang);
  let out = `<section class="sp-note-card" aria-labelledby="sp-note-h"><h2 id="sp-note-h">${esc(h)}</h2>`;
  for (const n of notes) {
    const meta = [noteKindLabel(n.kind, lang), n.pages ? tr("notePages", lang, { n: n.pages }) : "", fmtBytes(n.bytes, lang), tr("noteLang", lang)].filter(Boolean).join(" · ");
    const credit = n.sourceUrl
      ? `<a href="${esc(n.sourceUrl)}" target="_blank" rel="noopener">${esc(n.source || "geokniga.org")}</a>`
      : esc(n.source || "geokniga.org");
    out += `<div class="sp-note-item">` +
      (n.title ? `<p class="sp-note-title">${esc(n.title)}</p>` : "") +
      `<p class="sp-note-meta">${esc(meta)}</p>` +
      `<p class="sp-note-src">${esc(tr("source", lang))}: ${credit}</p>` +
      `<p><a class="sp-note-btn" href="${esc(n.url)}" target="_blank" rel="noopener">${esc(tr("noteRead", lang))}</a></p>` +
      `</div>`;
  }
  out += `<p class="sp-note-open">${esc(tr("noteOpen", lang))}</p></section>`;
  return out;
}

function sheetPage(sheet, lang, sheets) {
  const rest = "/sheets/" + sheet.slug;
  const ext = extentText(sheet.bounds, lang);
  const year = sheet.year ? tr("yearPart", lang, { y: sheet.year }) : "";
  const title = tr("sheetTitle", lang, { id: sheet.id });
  const desc = tr("sheetDesc", lang, { id: sheet.id, ed: sheet.edition, year, ext: ext.replace(/\.$/, "") });
  const credit = lang === "en" && sheets.attribution ? sheets.attribution : tr("sheetCredit", lang);
  const [w, s, e, n] = sheet.bounds;
  const deep = `${prefix(lang)}/#${viewHash(sheet.bounds)}&l=geo200&ov=`;
  const near = sheets.list
    .filter((o) => o.slug !== sheet.slug && o.bounds[0] <= e + 0.02 && o.bounds[2] >= w - 0.02 && o.bounds[1] <= n + 0.02 && o.bounds[3] >= s - 0.02)
    .slice(0, 12);
  const cr = crumbs(lang, [
    { name: "kzgeology", rest: "/", url: absUrl(lang, "/") },
    { name: tr("maps", lang), rest: "/maps", url: absUrl(lang, "/maps") },
    { name: sheet.id, rest },
  ]);
  const body =
    cr.html +
    `<h1>${esc(title)}</h1>` +
    `<p class="sp-lede">${esc(desc)}</p>` +
    facts([
      [tr("scale", lang), "1:200,000"],
      [tr("edition", lang), esc(sheet.edition)],
      [tr("series", lang), esc(sheet.series)],
      [tr("year", lang), sheet.year ? esc(sheet.year) : ""],
      [tr("extent", lang), esc(ext)],
      [tr("source", lang), esc(credit)],
    ]) +
    `<p><a class="sp-cta" href="${esc(deep)}">${esc(tr("openOnMap", lang))}</a></p>` +
    notesCard(sheet, lang) +
    (near.length
      ? `<h2>${esc(tr("adjacent", lang))}</h2><ul class="sp-chips">` + near.map((o) => `<li><a href="${esc(prefix(lang) + "/sheets/" + o.slug)}">${esc(o.id)}</a></li>`).join("") + "</ul>"
      : "");
  const sheetLd = {
    "@context": "https://schema.org",
    "@type": "Map",
    name: title,
    description: desc,
    url: absUrl(lang, rest),
    inLanguage: lang,
    spatialCoverage: { "@type": "Place", geo: { "@type": "GeoShape", box: `${s} ${w} ${n} ${e}` } },
    isPartOf: { "@type": "CollectionPage", name: tr("mapsTitle", lang), url: absUrl(lang, "/maps") },
    publisher: PUBLISHER,
    isAccessibleForFree: true,
    citation: credit,
  };
  if (sheet.year) sheetLd.datePublished = String(sheet.year);
  return page({ lang, rest, title: title + " · kzgeology", desc, ld: [sheetLd, cr.ld], body });
}

function sheet500Page(sheet, lang, sheets500) {
  const rest = "/sheets500/" + sheet.slug;
  const ext = extentText(sheet.bounds, lang);
  const seriesName = series500Name(sheet.series, lang);
  const title = tr("sheet500Title", lang, { id: sheet.displayId });
  const desc = tr("sheet500Desc", lang, { id: sheet.displayId, series: seriesName, ext: ext.replace(/\.$/, "") });
  const credit = sheets500.attribution || "";
  const [w, s, e, n] = sheet.bounds;
  const deep = `${prefix(lang)}/#${viewHash(sheet.bounds)}&l=geo500&ov=`;
  const near = sheets500.list
    .filter((o) => o.slug !== sheet.slug && o.bounds[0] <= e + 0.02 && o.bounds[2] >= w - 0.02 && o.bounds[1] <= n + 0.02 && o.bounds[3] >= s - 0.02)
    .slice(0, 12);
  const cr = crumbs(lang, [
    { name: "kzgeology", rest: "/", url: absUrl(lang, "/") },
    { name: tr("maps", lang), rest: "/maps", url: absUrl(lang, "/maps") },
    { name: sheet.displayId, rest },
  ]);
  const body =
    cr.html +
    `<h1>${esc(title)}</h1>` +
    `<p class="sp-lede">${esc(desc)}</p>` +
    facts([
      [tr("scale", lang), "1:500,000"],
      [tr("series", lang), esc(seriesName)],
      [tr("extent", lang), esc(ext)],
      [tr("source", lang), esc(credit)],
    ]) +
    `<p><a class="sp-cta" href="${esc(deep)}">${esc(tr("openOnMap", lang))}</a></p>` +
    (near.length
      ? `<h2>${esc(tr("adjacent", lang))}</h2><ul class="sp-chips">` + near.map((o) => `<li><a href="${esc(prefix(lang) + "/sheets500/" + o.slug)}">${esc(o.displayId)}</a></li>`).join("") + "</ul>"
      : "");
  const sheetLd = {
    "@context": "https://schema.org",
    "@type": "Map",
    name: title,
    description: desc,
    url: absUrl(lang, rest),
    inLanguage: lang,
    spatialCoverage: { "@type": "Place", geo: { "@type": "GeoShape", box: `${s} ${w} ${n} ${e}` } },
    isPartOf: { "@type": "CollectionPage", name: tr("mapsTitle", lang), url: absUrl(lang, "/maps") },
    publisher: PUBLISHER,
    isAccessibleForFree: true,
  };
  if (credit) sheetLd.citation = credit;
  return page({ lang, rest, title: title + " · kzgeology", desc, ld: [sheetLd, cr.ld], body });
}

function observationsIndex(lang, obs) {
  const rest = "/observations";
  const title = tr("observationsH", lang);
  const desc = tr("observationsDesc", lang);
  const cr = crumbs(lang, [
    { name: "kzgeology", rest: "/", url: absUrl(lang, "/") },
    { name: title, rest },
  ]);
  let items = "";
  for (const o of obs.list) {
    const name = obsField(o.p, "n", lang);
    const photo = firstPhoto(o.p);
    const thumb = photo
      ? `<img class="sp-thumb" src="${esc(photo.src)}"${photo.w && photo.h ? ` width="${Number(photo.w)}" height="${Number(photo.h)}"` : ""} loading="lazy" alt="">`
      : "";
    items += `<li><a class="sp-obs" href="${esc(prefix(lang) + obsRest(o))}">${thumb}<span><span class="sp-obs-name">${esc(name)}</span><span class="sp-obs-type">${esc(typeLabel(o.p.typ, lang))}</span></span></a></li>`;
  }
  const body = cr.html + `<h1>${esc(title)}</h1><p class="sp-lede">${esc(desc)}</p><ul class="sp-obs-list">${items}</ul>`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description: desc,
    url: absUrl(lang, rest),
    inLanguage: lang,
    isPartOf: { "@type": "WebSite", name: "kzgeology", url: SITE + "/" },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: obs.list.length,
      itemListElement: obs.list.map((o, i) => ({ "@type": "ListItem", position: i + 1, name: obsField(o.p, "n", lang), url: absUrl(lang, obsRest(o)) })),
    },
  };
  return page({ lang, rest, title: title + " · kzgeology", desc, ld: [ld, cr.ld], body });
}

function observationPage(o, lang, obs) {
  const rest = obsRest(o);
  const p = o.p;
  const name = obsField(p, "n", lang);
  const obsText = obsField(p, "obs", lang);
  const interp = obsField(p, "interp", lang);
  const desc = trim(obsText, 155) || name;
  const dateStr = String(p.at || "").slice(0, 10);
  const coords = `${o.lat.toFixed(4)}, ${o.lng.toFixed(4)}`;
  const deep = `${prefix(lang)}/#map=13/${o.lat.toFixed(4)}/${o.lng.toFixed(4)}&obs=${encodeURIComponent(o.id)}`;
  const cr = crumbs(lang, [
    { name: "kzgeology", rest: "/", url: absUrl(lang, "/") },
    { name: tr("observationsH", lang), rest: "/observations", url: absUrl(lang, "/observations") },
    { name, rest },
  ]);
  let body =
    cr.html +
    `<h1>${esc(name)}</h1>` +
    facts([
      [tr("type", lang), esc(typeLabel(p.typ, lang))],
      [tr("observer", lang), esc(String(p.by || ""))],
      [tr("date", lang), esc(dateStr)],
      [tr("coordinates", lang), esc(coords)],
    ]) +
    `<p><a class="sp-cta" href="${esc(deep)}">${esc(tr("openOnMap", lang))}</a></p>`;
  if (obsText) body += `<div class="sp-article"><p>${esc(obsText).replace(/\n/g, "<br>")}</p></div>`;
  if (interp) body += `<h2>${esc(tr("interpretation", lang))}</h2><div class="sp-article"><p>${esc(interp).replace(/\n/g, "<br>")}</p></div>`;
  const photos = (Array.isArray(p.photos) ? p.photos : []).filter((ph) => ph && typeof ph.src === "string" && /^\/data\/observations\//.test(ph.src));
  if (photos.length) {
    body += `<h2>${esc(tr("photos", lang))}</h2><div class="sp-photos">` + photos.map((ph) => {
      const w = Number(ph.w) || 0;
      const h = Number(ph.h) || 0;
      return `<img src="${esc(ph.src)}"${w && h ? ` width="${w}" height="${h}"` : ""} loading="lazy" alt="${esc(name)}">`;
    }).join("") + "</div>";
  }
  const videos = (Array.isArray(p.videos) ? p.videos : []).filter((v) => v && typeof v.src === "string" && /^\/data\/observations\//.test(v.src));
  if (videos.length) {
    body += `<h2>${esc(tr("videos", lang))}</h2><div class="sp-videos">` + videos.map((v) => {
      const cap = obsField(v, "cap", lang);
      return `<figure class="sp-video"><video controls playsinline preload="metadata" src="${esc(v.src)}"></video>` +
        (cap ? `<figcaption>${esc(cap)}</figcaption>` : "") + `</figure>`;
    }).join("") + "</div>";
  }
  const idx = obs.list.findIndex((x) => x.id === o.id);
  const prev = idx > 0 ? obs.list[idx - 1] : null;
  const next = idx >= 0 && idx < obs.list.length - 1 ? obs.list[idx + 1] : null;
  body += `<nav class="sp-pager">` +
    `<span>${prev ? `<a href="${esc(prefix(lang) + obsRest(prev))}">&lsaquo; ${esc(obsField(prev.p, "n", lang))}</a>` : ""}</span>` +
    `<span>${next ? `<a href="${esc(prefix(lang) + obsRest(next))}">${esc(obsField(next.p, "n", lang))} &rsaquo;</a>` : ""}</span>` +
    `</nav>`;
  body += `<p><a href="${esc(prefix(lang) + "/observations")}">${esc(tr("observationsH", lang))}</a></p>`;
  const photo = firstPhoto(p);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    name: name,
    headline: name,
    description: desc,
    url: absUrl(lang, rest),
    inLanguage: lang,
    isPartOf: { "@type": "WebSite", name: "kzgeology", url: SITE + "/" },
    about: { "@type": "Place", name, geo: { "@type": "GeoCoordinates", latitude: o.lat, longitude: o.lng } },
    publisher: PUBLISHER,
  };
  if (dateStr) ld.datePublished = dateStr;
  if (p.by) ld.author = { "@type": "Person", name: String(p.by) };
  if (photo) ld.image = [SITE + photo.src];
  const pw = photo ? Number(photo.w) || 0 : 0;
  const phh = photo ? Number(photo.h) || 0 : 0;
  const image = photo ? { url: SITE + photo.src, w: pw, h: phh } : null;
  return page({ lang, rest, title: obsTitle(name, lang), desc, ld: [ld, cr.ld], body, image });
}

const BESPALOV = {
  name: "Geological map of the Kazakh Soviet Socialist Republic and adjacent territories of the union republics",
  editor: "V. F. Bespalov",
  publisher: "All-Union Aerogeological Trust",
  year: "1967",
  scale: "1:1,500,000",
};

const SED_BASINS = {
  title: {
    en: "Sedimentary basins of Kazakhstan",
    ru: "Осадочные бассейны Казахстана",
    kk: "Қазақстанның шөгінді бассейндері",
  },
  desc: {
    en: "Sedimentary basins of Kazakhstan on the map: Precaspian, Ustyurt, Mangyshlak, Chu-Sarysu, Tengiz, South Turgay and more. Free, no login.",
    ru: "Осадочные бассейны Казахстана на карте: Прикаспийский, Устюртский, Мангышлакский, Чу-Сарысуйский, Тенизский, Южно-Тургайский и другие. Бесплатно, без входа.",
    kk: "Қазақстанның шөгінді бассейндері картада: Каспий маңы, Үстірт, Маңғышлақ, Шу-Сарысу, Теңіз, Оңтүстік Торғай және басқалары. Тегін, кірусіз.",
  },
  names: {
    en: ["Precaspian", "Ustyurt", "Mangyshlak", "Aral", "North Turgay", "South Turgay", "North Kazakhstan", "Tengiz", "Chu-Sarysu", "Syrdarya", "Balkhash", "Ili", "Alakol", "Zaysan", "Pre-Irtysh"],
    ru: ["Прикаспийский", "Устюртский", "Мангышлакский", "Аральский", "Северо-Тургайский", "Южно-Тургайский", "Северо-Казахстанский", "Тенизский", "Чу-Сарысуйский", "Сырдарьинский", "Балхашский", "Илийский", "Алакольский", "Зайсанский", "Прииртышский"],
    kk: ["Каспий маңы", "Үстірт", "Маңғышлақ", "Арал", "Солтүстік Торғай", "Оңтүстік Торғай", "Солтүстік Қазақстан", "Теңіз", "Шу-Сарысу", "Сырдария", "Балқаш", "Іле", "Алакөл", "Зайсан", "Ертіс маңы"],
  },
};

function seoLegendLabel(m, x, lang) {
  const label = lang === "ru" && x.l_ru ? x.l_ru : lang === "kk" && x.l_kk ? x.l_kk : x.l;
  if (m.id !== "mineral-kz-lithology" || (lang !== "en" && x["l_" + lang])) return label;
  let key = x.l;
  if (!GEO_DISPLAY[key]) {
    key = Object.keys(GEO_DISPLAY).find(k => (GEO_DISPLAY[k].raw || []).includes(x.l)) || x.l;
  }
  return (GEO_DISPLAY[key] && GEO_DISPLAY[key][lang]) || label;
}

function layerPage(m, lang, S) {
  const rest = "/maps/" + String(m.id).toLowerCase();
  const gname = pick(m._group, "name", lang);
  const sedBasins = String(m.id).toLowerCase() === "sedimentary-basins";
  const title = sedBasins ? SED_BASINS.title[lang] : (pick(m, "title", lang) || m.id);
  const bespalov = m.cite === "Prof. Bespalov";
  const citeText = bespalov
    ? `${tr("digitized", lang)}: ${sv(S, "about.cap1967", lang) || BESPALOV.name + ", " + BESPALOV.scale + ". " + BESPALOV.publisher + ", " + BESPALOV.year + "."} ${tr("editor", lang)}: ${tr("editorName", lang)}.`
    : m.cite || "";
  const citeShort = bespalov ? tr("bespalovShort", lang) : String(m.cite || "").replace(/[ .]+$/, "");
  const ext = extentText(m.bbox, lang);
  const desc = sedBasins
    ? SED_BASINS.desc[lang]
    : trim((citeShort ? tr("layerDesc", lang, { title, group: gname, cite: citeShort }) : tr("layerDescNoCite", lang, { title, group: gname })) + (ext ? tr("extentPart", lang, { ext: ext.replace(/\.$/, "") }) : ""), 260);
  const hash = viewHash(m.bbox) + (m.overlay ? "&ov=" + encodeURIComponent(m.id) : "&m=" + encodeURIComponent(m.id) + "&ov=");
  const deep = `${prefix(lang)}/#${hash}`;
  const legend = (m.legend || []).filter((x) => x && (x.l || x.l_ru || x.l_kk));
  const shown = legend.slice(0, 80);
  const note = pick(m, "legendNote", lang);
  const cr = crumbs(lang, [
    { name: "kzgeology", rest: "/", url: absUrl(lang, "/") },
    { name: tr("maps", lang), rest: "/maps", url: absUrl(lang, "/maps") },
    { name: title, rest },
  ]);
  let body =
    cr.html +
    `<h1>${esc(title)}</h1>` +
    `<p class="sp-lede">${esc(desc)}</p>` +
    facts([
      [tr("group", lang), esc(gname)],
      [tr("extent", lang), esc(ext)],
      [tr("source", lang), esc(citeText)],
    ]) +
    `<p><a class="sp-cta" href="${esc(deep)}">${esc(tr("openOnMap", lang))}</a></p>`;
  if (note) body += `<p class="sp-note">${esc(note)}</p>`;
  if (shown.length) {
    body += `<h2>${esc(tr("legend", lang))}</h2><ul class="sp-legend">`;
    for (const x of shown) {
      const label = seoLegendLabel(m, x, lang);
      const c = /^#[0-9a-fA-F]{3,8}$/.test(x.c || "") ? x.c : "#999";
      body += `<li><span class="sp-sw" style="background:${c}"></span><span>${esc(label)}</span></li>`;
    }
    body += "</ul>";
  }
  const ld = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: title,
    description: desc,
    url: absUrl(lang, rest),
    inLanguage: lang,
    isAccessibleForFree: true,
    publisher: PUBLISHER,
    includedInDataCatalog: { "@type": "DataCatalog", name: "kzgeology", url: absUrl(lang, "/maps") },
    creator: [
      { "@type": "Person", name: "Aknur Zhakanova" },
      { "@type": "Person", name: "Yerkebulan Tazabek" },
    ],
    // Each layer keeps the terms of its original source, listed on /sources (see LICENSE).
    license: absUrl(lang, "/sources"),
    keywords: ["geology", "Kazakhstan", gname, ...(sedBasins ? SED_BASINS.names[lang] : [])].filter(Boolean),
  };
  if (m.cite) ld.citation = bespalov ? `${BESPALOV.publisher}, ${BESPALOV.year}. ${BESPALOV.name}. Scale ${BESPALOV.scale}. Editor: ${BESPALOV.editor}.` : m.cite;
  if (bespalov) {
    ld.isBasedOn = {
      "@type": "Map",
      name: BESPALOV.name,
      description: "Scale " + BESPALOV.scale,
      datePublished: BESPALOV.year,
      editor: { "@type": "Person", name: BESPALOV.editor },
      publisher: { "@type": "Organization", name: BESPALOV.publisher },
    };
  }
  if (Array.isArray(m.bbox) && m.bbox.length >= 4) {
    const [w, s, e, n] = m.bbox;
    ld.spatialCoverage = { "@type": "Place", geo: { "@type": "GeoShape", box: `${s} ${w} ${n} ${e}` } };
  }
  return page({ lang, rest, title: title + " · kzgeology", desc, ld: [ld, cr.ld], body });
}

function zoneOf(id) {
  return String(id).split("_")[0].split("-").slice(0, 2).join("-");
}

function mapsBody(lang, cat, sheets, sheets500, obs) {
  const p = prefix(lang);
  const title = tr("mapsTitle", lang);
  const desc = tr("mapsDesc", lang, { l: cat.maps.length, n: SHEET_COUNT_200K });
  let body = `<h1>${esc(title)}</h1><p class="sp-lede">${esc(desc)}</p>`;
  body += `<h2>${esc(tr("layers", lang))}</h2>`;
  for (const g of cat.groups) {
    if (!g.maps.length) continue;
    body += `<h3>${esc(pick(g.g, "name", lang))}</h3><ul class="sp-list">`;
    for (const m of g.maps) {
      body += `<li><a href="${esc(p + "/maps/" + String(m.id).toLowerCase())}">${esc(pick(m, "title", lang))}</a></li>`;
    }
    body += "</ul>";
  }
  body += `<h2>${esc(tr("sheetsH", lang))}</h2>`;
  const noted = sheets.list.filter((s) => s.notes && s.notes.length).length;
  if (noted) {
    body += `<div class="sp-note-filter" role="group" aria-label="${esc(tr("sheetsH", lang))}"><button type="button" class="sp-note-toggle" data-note-filter aria-pressed="false">${esc(tr("noteFilter", lang, { n: noted }))}</button></div>`;
  }
  const zones = new Map();
  for (const s of sheets.list) {
    const z = zoneOf(s.id);
    if (!zones.has(z)) zones.set(z, []);
    zones.get(z).push(s);
  }
  for (const [z, list] of zones) {
    body += `<div class="sp-zone" data-zone200><h3>${esc(z)}</h3><ul class="sp-chips">` + list.map((s) => `<li${s.notes && s.notes.length ? ' class="sp-has-note"' : ""}><a href="${esc(p + "/sheets/" + s.slug)}">${esc(s.id)}${s.notes && s.notes.length ? `<span class="sp-note-pill">${esc(tr("notePill", lang))}</span>` : ""}</a></li>`).join("") + "</ul></div>";
  }
  if (noted) {
    body += `<script>(function(){var b=document.querySelector("[data-note-filter]");if(!b)return;b.addEventListener("click",function(){var on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",on?"true":"false");document.documentElement.classList.toggle("sp-notes-only",on);var zones=document.querySelectorAll("[data-zone200]");zones.forEach(function(z){z.hidden=on&&!z.querySelector("li.sp-has-note");});});})();</script>`;
  }
  body += `<h2>${esc(tr("sheets500H", lang))}</h2>`;
  if (sheets500 && sheets500.list.length) {
    const seriesGroups = new Map();
    for (const s of sheets500.list) {
      const name = series500Name(s.series, lang);
      if (!seriesGroups.has(name)) seriesGroups.set(name, []);
      seriesGroups.get(name).push(s);
    }
    for (const [name, list] of seriesGroups) {
      body += `<h3>${esc(name)}</h3><ul class="sp-chips">` + list.map((s) => `<li><a href="${esc(p + "/sheets500/" + s.slug)}">${esc(s.displayId)}</a></li>`).join("") + "</ul>";
    }
  }
  body += `<h2>${esc(tr("observationsH", lang))}</h2>`;
  if (obs && obs.list.length) {
    body += `<ul class="sp-list">` + obs.list.map((o) => `<li><a href="${esc(p + obsRest(o))}">${esc(obsField(o.p, "n", lang))}</a></li>`).join("") + "</ul>";
  }
  return body;
}

function indexPage(lang, cat, sheets, sheets500, obs) {
  const rest = "/maps";
  const title = tr("mapsTitle", lang);
  const desc = tr("mapsDesc", lang, { l: cat.maps.length, n: SHEET_COUNT_200K });
  const cr = crumbs(lang, [
    { name: "kzgeology", rest: "/", url: absUrl(lang, "/") },
    { name: tr("maps", lang), rest },
  ]);
  const body = cr.html + mapsBody(lang, cat, sheets, sheets500, obs);
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description: desc,
    url: absUrl(lang, rest),
    inLanguage: lang,
    isPartOf: { "@type": "WebSite", name: "kzgeology", url: SITE + "/" },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: cat.maps.length,
      itemListElement: cat.maps.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: pick(m, "title", lang), url: absUrl(lang, "/maps/" + String(m.id).toLowerCase()) })),
    },
  };
  return page({ lang, rest, title: title + " · kzgeology", desc, ld: [ld, cr.ld], body });
}

function notFoundPage(lang) {
  const t = tr("notFound", lang);
  const body = `<h1>${esc(t)}</h1><p><a class="sp-cta" href="${prefix(lang)}/maps">${esc(tr("maps", lang))}</a></p>`;
  return page({ lang, rest: "/maps", title: t + " · kzgeology", desc: t, ld: [], body, noindex: true });
}


function geologyPage(lang) {
  const c = geologyCopy(lang);
  const rest = GEOLOGY_PATH;
  const cr = crumbs(lang, [
    { name: "kzgeology", rest: "/", url: absUrl(lang, "/") },
    { name: c.h1, rest, url: absUrl(lang, rest) },
  ]);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: c.h1,
    description: c.desc,
    inLanguage: lang,
    url: absUrl(lang, rest),
    isPartOf: { "@type": "WebSite", name: "kzgeology", url: SITE + "/" },
    publisher: PUBLISHER,
  };
  const body = cr.html + geologyBody(lang, { esc, prefix: prefix(lang) });
  return page({ lang, rest, title: c.title, desc: c.desc, ld: [ld, cr.ld], body });
}

/* ---------- sitemap and robots ---------- */

function sitemapAll(rest, lastmod) {
  // One <url> per language version, each listing all alternates.
  let x = "";
  for (const l of LANGS) {
    x += "<url><loc>" + esc(absUrl(l, rest)) + "</loc>";
    if (lastmod) x += "<lastmod>" + lastmod + "</lastmod>";
    for (const a of LANGS) x += `<xhtml:link rel="alternate" hreflang="${a}" href="${esc(absUrl(a, rest))}"/>`;
    x += `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(absUrl("en", rest))}"/></url>`;
  }
  return x;
}

async function buildSitemap(env) {
  const cat = await loadCatalog(env);
  const sheets = await loadSheets(env);
  const sheets500 = await loadSheets500(env);
  const obs = await loadObservations(env);
  let x = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
  for (const rest of SITEMAP_SPA_PATHS) x += sitemapAll(rest, null);
  x += sitemapAll(GEOLOGY_PATH, null);
  x += sitemapAll("/maps", cat.uploaded);
  for (const m of cat.maps) x += sitemapAll("/maps/" + String(m.id).toLowerCase(), cat.uploaded);
  for (const s of sheets.list) x += sitemapAll("/sheets/" + s.slug, sheets.uploaded);
  for (const s of sheets500.list) x += sitemapAll("/sheets500/" + s.slug, sheets500.uploaded);
  x += sitemapAll("/observations", obs.uploaded);
  for (const o of obs.list) x += sitemapAll(obsRest(o), obs.uploaded);
  x += "</urlset>\n";
  return { xml: x, urls: (SITEMAP_SPA_PATHS.length + 2 + cat.maps.length + sheets.list.length + sheets500.list.length + 1 + obs.list.length) * LANGS.length };
}

export function robotsBody(indexable) {
  if (!indexable) return "User-agent: *\nDisallow: /\n";
  return [
    "# The maps on kzgeology.com are open to view and print in the browser.",
    "# Automated scraping or bulk downloading of map archives and tiles is not permitted.",
    "User-agent: *",
    "Allow: /",
    "Disallow: /data/",
    "Disallow: /tiles/",
    "Disallow: /maps.json",
    "Disallow: /__auth/",
    "Disallow: /__donate",
    "Disallow: /inbox",
    "Disallow: /docs/",
    "Disallow: /*?lang=",
    "",
    "Sitemap: " + SITE + "/sitemap.xml",
    "",
  ].join("\n");
}

/* ---------- routing ---------- */

export function splitLang(path) {
  const m = /^\/(ru|kk)(\/.*)?$/.exec(path);
  if (m) return { lang: m[1], rest: m[2] || "", prefixed: true };
  return { lang: "en", rest: path, prefixed: false };
}

function htmlHeaders(extra) {
  return {
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "X-Frame-Options": "DENY",
    ...extra,
  };
}

function redirect(location, status = 301) {
  return new Response(null, { status, headers: { Location: location, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
}

const OBS_PAGE_CC = "public, max-age=60, s-maxage=300";

async function cachedHtml(request, ctx, key, build, status = 200, cc = null) {
  const cache = caches.default;
  const ck = new Request("https://seo-cache.invalid/" + SEO_V + "/" + key);
  let hit = null;
  try { hit = await cache.match(ck); } catch (e) {}
  let body;
  if (hit) {
    body = await hit.text();
  } else {
    body = await build();
    if (status === 200) {
      const rec = new Response(body, { headers: { "Cache-Control": cc ? "public, max-age=300" : "public, max-age=3600" } });
      try { ctx && ctx.waitUntil ? ctx.waitUntil(cache.put(ck, rec)) : await cache.put(ck, rec); } catch (e) {}
    }
  }
  const headers = htmlHeaders({ "Cache-Control": status === 200 ? (cc || "public, max-age=300, s-maxage=3600") : "no-store" });
  return new Response(request.method === "HEAD" ? null : body, { status, headers });
}

/* Returns a Response when the SEO layer handles the request, else null. Public site only. */
export async function seoRoute(request, env, ctx, path) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);

  if (path === "/sitemap.xml") {
    const cache = caches.default;
    const ck = new Request("https://seo-cache.invalid/" + SEO_V + "/sitemap");
    let xml = null;
    try { const hit = await cache.match(ck); if (hit) xml = await hit.text(); } catch (e) {}
    if (!xml) {
      xml = (await buildSitemap(env)).xml;
      const rec = new Response(xml, { headers: { "Cache-Control": "public, max-age=3600" } });
      try { ctx && ctx.waitUntil ? ctx.waitUntil(cache.put(ck, rec)) : await cache.put(ck, rec); } catch (e) {}
    }
    return new Response(request.method === "HEAD" ? null : xml, {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=3600", "X-Content-Type-Options": "nosniff" },
    });
  }

  const { lang, rest: rawRest, prefixed } = splitLang(path);
  if (prefixed && rawRest === "") return redirect(`/${lang}/${url.search}`);
  let rest = rawRest;

  // ?lang= on a public page: send to the language URL
  if (!prefixed || rest === "/" || SPA_PATHS.includes(rest)) {
    const q = url.searchParams.get("lang");
    if (q && (SPA_PATHS.includes(rest) || rest === "/")) {
      const want = q.toLowerCase().slice(0, 2) === "kz" ? "kk" : q.toLowerCase().slice(0, 2);
      if (LANGS.includes(want)) {
        const sp = new URLSearchParams(url.search);
        sp.delete("lang");
        const qs = sp.toString();
        return redirect(localPath(want, rest) + (qs ? "?" + qs : ""), 301);
      }
    }
  }

  // trailing slash on our own pages
  if (rest.length > 1 && rest.endsWith("/")) {
    const bare = rest.replace(/\/+$/, "");
    if (SPA_PATHS.includes(bare) || /^\/(maps|sheets|sheets500|observations)(\/|$)/.test(bare)) return redirect((prefixed ? "/" + lang : "") + bare + url.search);
  }

  if (SPA_PATHS.includes(rest)) {
    if (!prefixed) return null; // English pages are served by the main handler through renderSpa
    return renderSpa(env, request, rest, lang);
  }


  if (rest === "/geology") {
    return redirect((prefixed ? "/" + lang : "") + GEOLOGY_PATH + url.search);
  }
  if (rest === GEOLOGY_PATH) {
    return cachedHtml(request, ctx, `${lang}/geology`, async () => geologyPage(lang));
  }

  if (rest === "/maps") {
    return cachedHtml(request, ctx, `${lang}/maps`, async () => indexPage(lang, await loadCatalog(env), await loadSheets(env), await loadSheets500(env), await loadObservations(env)));
  }

  const mm = /^\/maps\/([^/]+)$/.exec(rest);
  if (mm) {
    const id = mm[1];
    if (id !== id.toLowerCase()) return redirect((prefixed ? "/" + lang : "") + "/maps/" + id.toLowerCase());
    const cat = await loadCatalog(env);
    const m = cat.byId[id];
    if (!m) return new Response(request.method === "HEAD" ? null : notFoundPage(lang), { status: 404, headers: htmlHeaders({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }) });
    const S = await loadStrings(env, url.origin);
    const cacheKey = id === "mineral-kz-lithology" ? `${lang}/maps/${id}/labels-cf63` : `${lang}/maps/${id}`;
    return cachedHtml(request, ctx, cacheKey, async () => layerPage(m, lang, S));
  }

  const sm = /^\/sheets\/([^/]+)$/.exec(rest);
  if (sm) {
    const id = sm[1];
    if (id !== id.toLowerCase()) return redirect((prefixed ? "/" + lang : "") + "/sheets/" + id.toLowerCase());
    const sheets = await loadSheets(env);
    const s = sheets.bySlug[id];
    if (!s) return new Response(request.method === "HEAD" ? null : notFoundPage(lang), { status: 404, headers: htmlHeaders({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }) });
    return cachedHtml(request, ctx, `${lang}/sheets/${id}`, async () => sheetPage(s, lang, sheets));
  }

  const sm500 = /^\/sheets500\/([^/]+)$/.exec(rest);
  if (sm500) {
    let raw = sm500[1];
    try { raw = decodeURIComponent(raw); } catch (e) {}
    const slug = sheet500Slug(raw);
    if (raw !== slug) return redirect((prefixed ? "/" + lang : "") + "/sheets500/" + slug);
    const sheets500 = await loadSheets500(env);
    const s = sheets500.bySlug[slug];
    if (!s) return new Response(request.method === "HEAD" ? null : notFoundPage(lang), { status: 404, headers: htmlHeaders({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }) });
    return cachedHtml(request, ctx, `${lang}/sheets500/${slug}`, async () => sheet500Page(s, lang, sheets500));
  }

  if (rest === "/observations") {
    const obsIdx = await loadObservations(env);
    return cachedHtml(request, ctx, `${lang}/observations/o${obsIdx.ver || "0"}`, async () => observationsIndex(lang, obsIdx), 200, OBS_PAGE_CC);
  }

  const om = /^\/observations\/([^/]+)$/.exec(rest);
  if (om) {
    let key = om[1];
    try { key = decodeURIComponent(key); } catch (e) {}
    const base = (prefixed ? "/" + lang : "") + "/observations/";
    const obs = await loadObservations(env);
    const lower = key.toLowerCase();
    let o = obs.bySlug[lower] || null;
    if (o) {
      if (key !== o.slug) return redirect(base + o.slug + url.search);
      return cachedHtml(request, ctx, `${lang}/observations/${o.slug}/o${obs.ver || "0"}`, async () => observationPage(o, lang, obs), 200, OBS_PAGE_CC);
    }
    // old hex-id URLs move permanently to the readable slug
    o = obs.byId[lower] || null;
    if (!o) {
      const messy = obsSlugify(key);
      if (messy && messy !== key && obs.bySlug[messy]) return redirect(base + obs.bySlug[messy].slug + url.search);
    }
    if (o) return redirect(base + o.slug + url.search);
    return new Response(request.method === "HEAD" ? null : notFoundPage(lang), { status: 404, headers: htmlHeaders({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }) });
  }

  if (prefixed) {
    return new Response(request.method === "HEAD" ? null : notFoundPage(lang), { status: 404, headers: htmlHeaders({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }) });
  }
  return null;
}

export { renderSpa, SPA_PATHS };
