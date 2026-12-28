// Verified GeoKniga source PDFs for 1:200,000 explanatory notes.
// Each URL serves the exact file published at /data/notes-200k/<slug>.pdf.
// When a note is not yet in R2, the Worker fetches it from here once and stores it in R2.
export const NOTE_ORIGINS = {
  "k-39-v.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/k-39-v-geologicheskaya-karta-sssr-seriya-mangyshlak-balhanskaya.pdf",
  "k-39-vi.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/k-39-vi-geologicheskaya-karta-sssr-seriya-mangyshlak-balhanskaya.pdf",
  "k-39-xii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/k-39-xiii-geologicheskaya-karta-sssr-seriya-mangyshlak-balhanskaya.pdf",
  "k-42-i.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/k-42-i-geologicheskaya-karta-sssr-kyzylkumskaya-seriya.pdf",
  "k-42-ii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/k-42-ii-geologicheskaya-karta-sssr-severo-tyan-shanskaya-seriya.pdf",
  "k-42-iii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/k-42-iii-geologicheskaya-karta-sssr-severo-tyan-shanskaya-seriya.pdf",
  "k-42-iv.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/k-42-iv-geologicheskaya-i-gidrogeologicheskaya-karta-sssr-seriya-severo-tya.pdf",
  "k-42-ix.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/k-42-ix-geologicheskaya-karta-sssr-geologicheskaya-karta-i-karta-poleznyh-i.pdf",
  "l-39-xiii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/l-39-xiii-astrahan-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federa.pdf",
  "l-41-vi.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/l-41-vi-geologicheskaya-karta-sssr-seriya-ulutau-kokchetavskaya.pdf",
  "l-42-i-geo.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/l-42-i-geologicheskaya-karta-sssr-seriya-ulutau-kokchetavskaya.pdf",
  "l-42-i-hydro.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/l-42-i-gidrogeologicheskaya-karta-sssr-seriya-ulutau-kokchetavskaya.pdf",
  "l-44-iv-x.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/l-44-ivx-severnaya-polovina-geologicheskaya-karta-shingiz-tarbagatayskaya-s.pdf",
  "m-40-vi.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-40-vi-dzhusa-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federacii-.pdf",
  "m-40-ix.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-40-ix-sovetskiy-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federac.pdf",
  "m-40-x.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-40-x-ilinka-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federacii-i.pdf",
  "m-40-xi.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-40-xi-orsk-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federacii-iz.pdf",
  "m-40-xii-xviii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-40-xii-yasnyy-xviii-severnaya-chast-gosudarstvennaya-geologicheskaya-kart.pdf",
  "m-41-i.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-41-i-anihovka-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federacii.pdf",
  "m-41-ii-viii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-41-iiviii-koskol-gosudarstvennaya-geologichekaya-karta-rossiyskoy-federac.pdf",
  "m-41-vii-xiii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-41-viixiii-svetlyy-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-fede.pdf",
  "m-45-xiv.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/m-45-xiv-ust-koksa-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federa.pdf",
  "n-41-xiv.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-41-xiv-troick-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federacii.pdf",
  "n-41-xix.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-41-xix-varna-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federacii-.pdf",
  "n-41-xx.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-41-xx-boskol-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federacii-.pdf",
  "n-41-xxv.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-41-xxv-kartaly-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federaci.pdf",
  "n-41-xxvi-xxvii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-41-xxvi-xxvii-zaayatskiy-gosudarstvennaya-geologicheskaya-karta-rossiysko.pdf",
  "n-41-xxxi-xxxii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-41-xxxi-xxxii-bredy-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-fed.pdf",
  "n-42-iv-v.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/o-42-xxxv-abatskoe-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-federa.pdf",
  "n-42-xviii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-42-xviii-poltavka-gosudarstvennaya-geologicheskaya-karta-rf-izdanie-vtoro.pdf",
  "n-43-xiii-xiv.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-43-xiv-tavricheskoe-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-fed.pdf",
  "n-43-xvii-xxiii.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-43-xvii-xxiii-zhuravka-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-.pdf",
  "n-43-xix-xx.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-43-xixxx-orehovo-russkaya-polyana-gosudarstvennaya-geologicheskaya-karta-.pdf",
  "n-43-xxi.pdf": "https://www.geokniga.org/sites/geokniga/files/mapcomments/n-43-xxi-cherlakskiy-gosudarstvennaya-geologicheskaya-karta-rossiyskoy-fede.pdf",
};

// Notes that are not byte-identical GeoKniga PDFs (compressed scans, or converted from .doc).
// These ship with the Worker assets under /docs/note-files/ (direct requests there return 404).
export const NOTE_BUNDLED = new Set([
  "m-44-x.pdf",
  "m-44-xi.pdf",
  "m-45-vii.pdf",
  "m-44-xxii-xxiii.pdf",
]);

export const NOTE_FILES_DIR = "/docs/note-files/";
