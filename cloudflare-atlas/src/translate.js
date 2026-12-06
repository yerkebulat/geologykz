/* Geology-aware translation of observation text into en, ru and kk through
   Workers AI. Never throws: returns null when the model fails or answers badly. */

export const TRANSLATE_MODEL = "@cf/qwen/qwen3.8-27b";
export const LANGS = ["en", "ru", "kk"];

export const TRANSLATE_SYSTEM =
  "You are a professional geology translator. You translate field-geology notes into English (en), Russian (ru) and Kazakh (kk). " +
  "Use correct standard geological terminology as used by geologists in Kazakhstan and Russia, for example ignimbrite is игнимбрит, " +
  "pillow lava is подушечная лава (жастық лава), sheeted dikes are параллельные дайки (параллель дайкалар), drill core is керн, " +
  "outcrop is обнажение (жер бетіне шығу), fault is разлом (жарылым), mudstone is аргиллит or алевролит (сазтас), lithocap is литокэп, " +
  "ophiolite is офиолит, tuff is туф, rhyolite is риолит, syenite is сиенит, granodiorite is гранодиорит, stratigraphic unit is свита or толща (свита), volcanic neck is некк (жерловина), flow-banding is флюидальность, fiamme is фьямме. " +
  "Keep numbers, units, citations such as Fisher & Knipe, 2001, and abbreviations exactly. " +
  "Transliterate people and place names sensibly, into Cyrillic for ru and kk and Latin for en, using the established Russian or Kazakh spelling when one exists. " +
  "Do not add, explain or omit anything. Keep the register plain and the length close to the source. " +
  "The input is a JSON object of id to text. For each id detect the source language (en, ru or kk). " +
  "Reply with strict JSON only, no markdown fences, in the form " +
  '{"src":{"<id>":"en|ru|kk"},"en":{"<id>":"..."},"ru":{"<id>":"..."},"kk":{"<id>":"..."}} ' +
  "with every id present under en, ru and kk.";

function extractJson(text) {
  const s = String(text || "");
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch (e) {
    return null;
  }
}

/* texts: { id: string }. Returns { src:{id:lang}, en:{id}, ru:{id}, kk:{id} } or null.
   The source-language text is always the original, verbatim. */
export async function translateTexts(env, texts) {
  const ids = Object.keys(texts).filter((k) => String(texts[k] || "").trim());
  if (!ids.length || !env || !env.AI) return null;
  const input = {};
  for (const k of ids) input[k] = String(texts[k]);
  for (let attempt = 0; attempt < 2; attempt++) {
    const out = await tryTranslate(env, ids, input);
    if (out) return out;
  }
  return null;
}

async function tryTranslate(env, ids, input) {
  try {
    const res = await env.AI.run(TRANSLATE_MODEL, {
      messages: [
        { role: "system", content: TRANSLATE_SYSTEM },
        { role: "user", content: JSON.stringify(input) },
      ],
      temperature: 0.1,
      max_tokens: 8000,
      chat_template_kwargs: { enable_thinking: false },
    });
    let raw = res && res.response != null ? res.response : null;
    if (raw == null && res && res.choices && res.choices[0]) raw = res.choices[0].message && res.choices[0].message.content;
    const j = typeof raw === "object" && raw ? raw : extractJson(raw);
    if (!j || !j.src || typeof j.en !== "object" || typeof j.ru !== "object" || typeof j.kk !== "object") return null;
    const out = { src: {}, en: {}, ru: {}, kk: {} };
    for (const k of ids) {
      const src = LANGS.includes(j.src[k]) ? j.src[k] : null;
      if (!src) return null;
      out.src[k] = src;
      for (const l of LANGS) {
        const v = l === src ? input[k] : String((j[l] && j[l][k]) || "").trim();
        if (!v) return null;
        out[l][k] = v;
      }
    }
    return out;
  } catch (e) {
    return null;
  }
}

/* Translate one observation. fields: { name, obs, interp, caps: [string] }.
   Returns { src, name_i18n, obs_i18n, interp_i18n, cap_i18n: [obj|null] } or null. */
export async function translateObservation(env, fields) {
  const texts = { n: fields.name || "", obs: fields.obs || "", interp: fields.interp || "" };
  (fields.caps || []).forEach((c, i) => { if (String(c || "").trim()) texts["c" + i] = c; });
  const r = await translateTexts(env, texts);
  if (!r) return null;
  const pick = (k) => (r.src[k] ? { en: r.en[k], ru: r.ru[k], kk: r.kk[k] } : null);
  return {
    src: { n: r.src.n || null, obs: r.src.obs || null, interp: r.src.interp || null },
    name_i18n: pick("n"),
    obs_i18n: pick("obs"),
    interp_i18n: pick("interp"),
    cap_i18n: (fields.caps || []).map((_, i) => pick("c" + i)),
  };
}
