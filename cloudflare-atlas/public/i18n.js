/* Lightweight client-side UI translations. No framework. */
(function (global) {
  var STORAGE = 'kzgeology-lang';
  var LANGS = { en: 1, kk: 1, ru: 1 };
  var STR = {
    "seo.brandLabel": { en: "kzgeology: Kazakhstan geology map", kk: "kzgeology: Қазақстанның геологиялық картасы", ru: "kzgeology: Геологическая карта Казахстана" },
    "nav.about": { en: "About", kk: "Жоба туралы", ru: "О проекте" },
    "nav.made": { en: "How it's made", kk: "Қалай жасалды", ru: "Как это сделано" },
    "nav.sources": { en: "Sources", kk: "Дереккөздер", ru: "Источники" },
    "nav.contribute": { en: "Contribute", kk: "Үлес қосу", ru: "Участие" },
    "nav.code": { en: "Open source", kk: "Ашық код", ru: "Исходный код" },
    "nav.authors": { en: "Authors", kk: "Авторлар", ru: "Авторы" },
    "nav.geology": { en: "Geology", kk: "Геология", ru: "Геология" },
    "nav.maps": { en: "All maps", kk: "Барлық карталар", ru: "Все карты" },
    "nav.sponsor": { en: "Sponsor", kk: "Демеуші болу", ru: "Стать спонсором" },
    "nav.donate": { en: "Donate maps", kk: "Карта ұсыну", ru: "Предложить карту" },
    "nav.donateShort": { en: "Donate", kk: "Ұсыну", ru: "Предложить" },
    "nav.play": { en: "Play", kk: "Ойын", ru: "Игра" },
    "nav.logout": { en: "Log out", kk: "Шығу", ru: "Выйти" },
    "nav.map": { en: "Map", kk: "Карта", ru: "Карта" },
    "nav.menu": { en: "Menu", kk: "Мәзір", ru: "Меню" },
    "nav.lang": { en: "Language", kk: "Тіл", ru: "Язык" },
    "sub.maps": { en: "Geological maps of Kazakhstan", kk: "Қазақстанның геологиялық карталары", ru: "Геологические карты Казахстана" },
    "webgl.title": { en: "The map cannot start because WebGL is disabled in this browser", kk: "Бұл браузерде WebGL өшірулі болғандықтан карта іске қосылмайды", ru: "Карта не может запуститься: в этом браузере отключён WebGL" },
    "webgl.body": { en: "This often happens on corporate laptops where IT policy or a virtual desktop turns off WebGL or hardware acceleration. Turn on hardware acceleration in the browser settings, or ask your IT team to allow WebGL.", kk: "Бұл көбіне IT саясаты немесе виртуалды жұмыс үстелі WebGL немесе аппараттық жеделдетуді өшіретін корпоративтік ноутбуктарда болады. Браузер баптауларында аппараттық жеделдетуді қосыңыз немесе IT бөлімінен WebGL-ге рұқсат беруді сұраңыз.", ru: "Так часто бывает на корпоративных ноутбуках, где политика IT или виртуальный рабочий стол отключает WebGL или аппаратное ускорение. Включите аппаратное ускорение в настройках браузера или попросите IT-отдел разрешить WebGL." },
    "panel.maps": { en: "Maps", kk: "Карталар", ru: "Карты" },
    "panel.hideMaps": { en: "Hide maps", kk: "Жасыру", ru: "Скрыть" },
    "panel.basemap": { en: "Basemap", kk: "Негізгі карта", ru: "Подложка" },
    "panel.map": { en: "Map", kk: "Карта", ru: "Карта" },
    "panel.sat": { en: "Satellite", kk: "Спутник", ru: "Спутник" },
    "panel.satSource": { en: "Satellite source", kk: "Спутник көзі", ru: "Источник снимков" },
    "panel.goto": { en: "Go to coordinates", kk: "Координаттарға өту", ru: "Перейти к координатам" },
    "panel.coords": { en: "Coordinates", kk: "Координаттар", ru: "Координаты" },
    "panel.go": { en: "Go", kk: "Өту", ru: "Перейти" },
    "panel.notes": { en: "Explanatory notes", kk: "Түсіндірме жазбалар", ru: "Пояснительные записки" },
    "panel.notesEn": { en: "English", kk: "Ағылшынша", ru: "Английский" },
    "panel.notesRu": { en: "Russian", kk: "Орысша", ru: "Русский" },
    "panel.notesTitle": { en: "Title", kk: "Титул", ru: "Титул" },
    "panel.notesContents": { en: "Contents", kk: "Мазмұны", ru: "Содержание" },
    "panel.sources": { en: "Sources and credits", kk: "Дереккөздер", ru: "Источники и сведения" },
    "panel.copyLink": { en: "Copy link", kk: "Сілтемені көшіру", ru: "Скопировать ссылку" },
    "panel.copied": { en: "Copied", kk: "Көшірілді", ru: "Скопировано" },
    "panel.copyFailed": { en: "Copy failed", kk: "Көшіру сәтсіз", ru: "Не удалось скопировать" },
    "panel.copy": { en: "Copy", kk: "Көшіру", ru: "Копировать" },
    "panel.copyThisLink": { en: "Copy this link", kk: "Осы сілтемені көшіріңіз", ru: "Скопируйте эту ссылку" },
    "legend.title": { en: "Legend", kk: "Легенда", ru: "Легенда" },
    "legend.hide": { en: "Hide", kk: "Жасыру", ru: "Скрыть" },
    "info.more": { en: "More ({n})", kk: "Тағы ({n})", ru: "Ещё ({n})" },
    "info.less": { en: "Show less", kk: "Азырақ көрсету", ru: "Свернуть" },
    "loading.map": { en: "Loading map…", kk: "Карта жүктелуде…", ru: "Загрузка карты…" },
    "loading.fail": { en: "Could not load map", kk: "Картаны жүктеу мүмкін болмады", ru: "Не удалось загрузить карту" },
    "loading.licenses": { en: "Loading licenses…", kk: "Лицензиялар жүктелуде…", ru: "Загрузка лицензий…" },
    "loading.licensesFail": { en: "Could not load licenses. Try again, or open the official map.", kk: "Лицензияларды жүктеу мүмкін болмады. Қайталап көріңіз немесе ресми картаны ашыңыз.", ru: "Не удалось загрузить лицензии. Попробуйте ещё раз или откройте официальную карту." },
    "loading.details": { en: "Loading details…", kk: "Мәліметтер жүктелуде…", ru: "Загрузка сведений…" },
    "loading.detailsFail": { en: "Details could not be loaded.", kk: "Мәліметтерді жүктеу мүмкін болмады.", ru: "Не удалось загрузить сведения." },
    "loading.noAttrs": { en: "No attributes for this block.", kk: "Бұл блоктың мәліметтері жоқ.", ru: "Для этого блока нет сведений." },
    "loading.relayMissing": { en: "Relay URL is missing.", kk: "Реле мекенжайы жоқ.", ru: "Адрес реле не задан." },
    "note200.title": { en: "Explanatory note", kk: "Түсіндірме жазба", ru: "Объяснительная записка" },
    "note200.geo": { en: "Geological", kk: "Геологиялық", ru: "Геологическая" },
    "note200.hydro": { en: "Hydrogeological", kk: "Гидрогеологиялық", ru: "Гидрогеологическая" },
    "note200.forecast": { en: "Mineral forecast report", kk: "Пайдалы қазбалар болжамы туралы есеп", ru: "Отчет с картой прогноза полезных ископаемых" },
    "note200.pages": { en: "{n} pages", kk: "{n} бет", ru: "{n} стр." },
    "note200.pill": { en: "Note", kk: "Жазба", ru: "Записка" },
    "note200.pillMulti": { en: "Notes ({n})", kk: "Жазбалар ({n})", ru: "Записки ({n})" },
    "note200.forecastShort": { en: "Mineral forecast", kk: "Пайдалы қазбалар болжамы", ru: "Прогноз ископаемых" },
    "note200.close": { en: "Close", kk: "Жабу", ru: "Закрыть" },
    "geo200.sheets": { en: "{n} sheets", kk: "{n} парақ", ru: "{n} листов" },
    "loading.pugfn": { en: "Loading PUGFN…", kk: "PUGFN жүктелуде…", ru: "Загрузка PUGFN…" },
    "loading.pugfnFail": { en: "Could not load PUGFN.", kk: "PUGFN жүктеу мүмкін болмады.", ru: "Не удалось загрузить PUGFN." },
    "loading.process": { en: "Loading {label}…", kk: "{label} жүктелуде…", ru: "Загрузка: {label}…" },
    "loading.processFail": { en: "Could not load {label}.", kk: "{label} жүктеу мүмкін болмады.", ru: "Не удалось загрузить: {label}." },
    "load.mapsFail": { en: "Could not load maps.", kk: "Карталарды жүктеу мүмкін болмады.", ru: "Не удалось загрузить карты." },
    "load.retry": { en: "Retry", kk: "Қайталау", ru: "Повторить" },
    "act.title": { en: "Active layers ({n})", kk: "Белсенді қабаттар ({n})", ru: "Активные слои ({n})" },
    "act.actions": { en: "Layer actions", kk: "Қабат әрекеттері", ru: "Действия со слоем" },
    "act.pinned": { en: "Always on top", kk: "Әрқашан жоғарыда", ru: "Всегда сверху" },
    "act.dragReorder": { en: "Drag to reorder", kk: "Ретін өзгерту үшін сүйреңіз", ru: "Перетащите, чтобы изменить порядок" },
    "act.up": { en: "Move up", kk: "Жоғары", ru: "Выше" },
    "act.down": { en: "Move down", kk: "Төмен", ru: "Ниже" },
    "act.zoom": { en: "Zoom to", kk: "Жақындату", ru: "Приблизить" },
    "act.remove": { en: "Remove", kk: "Алып тастау", ru: "Убрать" },
    "act.hide": { en: "Hide layer", kk: "Қабатты жасыру", ru: "Скрыть слой" },
    "act.show": { en: "Show layer", kk: "Қабатты көрсету", ru: "Показать слой" },
    "act.opacity": { en: "Opacity {pct}%", kk: "Мөлдірлік {pct}%", ru: "Прозрачность {pct}%" },
    "act.opacityPct": { en: "Opacity percent", kk: "Мөлдірлік, пайыз", ru: "Прозрачность, процент" },
    "act.typeValue": { en: "Type a value", kk: "Мәнді енгізіңіз", ru: "Введите значение" },
    "act.search": { en: "Search layer", kk: "Қабаттан іздеу", ru: "Поиск по слою" },
    "act.searchPlaceholder": { en: "Search by name", kk: "Атауы бойынша іздеу", ru: "Поиск по названию" },
    "search.sheets": { en: "Sheets", kk: "Парақтар", ru: "Листы" },
    "search.layers": { en: "Map layers", kk: "Карта қабаттары", ru: "Слои карты" },
    "tool.measure": { en: "Measure", kk: "Өлшеу", ru: "Измерить" },
    "tool.distance": { en: "Distance", kk: "Қашықтық", ru: "Расстояние" },
    "tool.area": { en: "Area", kk: "Аудан", ru: "Площадь" },
    "tool.profile": { en: "Profile", kk: "Бейін", ru: "Профиль" },
    "tool.compare": { en: "Compare", kk: "Салыстыру", ru: "Сравнить" },
    "compare.left": { en: "Left", kk: "Сол", ru: "Слева" },
    "compare.right": { en: "Right", kk: "Оң", ru: "Справа" },
    "compare.basemap": { en: "Basemap", kk: "Негізгі карта", ru: "Подложка" },
    "compare.slider": { en: "Compare divider", kk: "Салыстыру бөлгіші", ru: "Разделитель сравнения" },
    "tool.observations": { en: "Observations", kk: "Бақылаулар", ru: "Наблюдения" },
    "layer.observations": { en: "Observations", kk: "Бақылаулар", ru: "Наблюдения" },
    "obs.add": { en: "Add a place", kk: "Орын қосу", ru: "Добавить место" },
    "obs.step3": { en: "Observations", kk: "Бақылаулар", ru: "Наблюдения" },
    "obs.step4": { en: "Interpretation", kk: "Түсіндірме", ru: "Интерпретация" },
    "obs.placeName": { en: "Place name", kk: "Орын атауы", ru: "Название места" },
    "obs.type": { en: "Type", kk: "Түрі", ru: "Тип" },
    "obs.type.outcrop": { en: "Outcrop", kk: "Жыныс шығымы", ru: "Обнажение" },
    "obs.type.pit": { en: "Pit or quarry", kk: "Қарьер", ru: "Карьер" },
    "obs.type.ore": { en: "Ore", kk: "Кен", ru: "Руда" },
    "obs.type.waste": { en: "Waste rock", kk: "Бос жыныс", ru: "Вскрышная порода" },
    "obs.type.fault": { en: "Fault or structure", kk: "Жарылым немесе құрылым", ru: "Разлом или структура" },
    "obs.type.contact": { en: "Contact", kk: "Контакт", ru: "Контакт" },
    "obs.type.fold": { en: "Fold", kk: "Қатпар", ru: "Складка" },
    "obs.type.core": { en: "Core", kk: "Керн", ru: "Керн" },
    "obs.type.other": { en: "Other", kk: "Басқа", ru: "Другое" },
    "obs.location": { en: "Location", kk: "Орналасуы", ru: "Местоположение" },
    "obs.tapMap": { en: "Tap the map", kk: "Картадан нүкте таңдау", ru: "Указать на карте" },
    "obs.tapMapHint": { en: "Tap the map to set the location.", kk: "Орынды көрсету үшін картаны басыңыз.", ru: "Нажмите на карту, чтобы указать место." },
    "obs.lat": { en: "Latitude", kk: "Ендік", ru: "Широта" },
    "obs.lon": { en: "Longitude", kk: "Бойлық", ru: "Долгота" },
    "obs.locationFromPhoto": { en: "Location from a photo:", kk: "Орын фотосуреттен алынды:", ru: "Место взято из фотографии:" },
    "obs.locationFromMap": { en: "Location from the map:", kk: "Орын картадан алынды:", ru: "Место указано на карте:" },
    "obs.photos": { en: "Photos", kk: "Фотосуреттер", ru: "Фотографии" },
    "obs.videos": { en: "Videos", kk: "Бейнежазбалар", ru: "Видео" },
    "obs.needVideoSize": { en: "Each video must be 80 MB or smaller.", kk: "Әр бейнежазба 80 МБ немесе одан кіші болуы керек.", ru: "Каждое видео должно быть не больше 80 МБ." },
    "obs.maxVideos": { en: "Up to 2 videos.", kk: "Ең көбі 2 бейнежазба.", ru: "Не больше 2 видео." },
    "obs.videoType": { en: "Videos must be MP4, MOV or WebM.", kk: "Бейнежазба MP4, MOV немесе WebM болуы керек.", ru: "Видео должно быть MP4, MOV или WebM." },
    "obs.uploadingVideo": { en: "Uploading video {n} of {total}", kk: "Бейнежазба жүктелуде: {n} / {total}", ru: "Загрузка видео {n} из {total}" },
    "obs.uploadingPercent": { en: "Uploading {pct}%", kk: "Жүктелуде {pct}%", ru: "Загрузка {pct}%" },
    "obs.errVideo": { en: "Observation sent, but a video failed to upload.", kk: "Бақылау жіберілді, бірақ бейнежазба жүктелмеді.", ru: "Наблюдение отправлено, но видео не загрузилось." },
    "obs.retry": { en: "Retry", kk: "Қайталау", ru: "Повторить" },
    "obs.caption": { en: "Caption, optional", kk: "Жазба, міндетті емес", ru: "Подпись, необязательно" },
    "obs.captionsHint": { en: "Captions in full screen", kk: "Жазбалар толық экранда", ru: "Подписи в полном экране" },
    "obs.remove": { en: "Remove", kk: "Алып тастау", ru: "Убрать" },
    "obs.obs": { en: "What you see", kk: "Не көріп тұрсыз", ru: "Что видно" },
    "obs.interp": { en: "Interpretation (optional)", kk: "Түсіндірме (міндетті емес)", ru: "Интерпретация (необязательно)" },
    "obs.interpHint": { en: "Your reading of the place, not a field fact.", kk: "Бұл сіздің түсінігіңіз, далалық факт емес.", ru: "Это ваше толкование, а не полевой факт." },
    "obs.person": { en: "Your name", kk: "Атыңыз", ru: "Ваше имя" },
    "obs.contact": { en: "Contact (optional)", kk: "Байланыс (міндетті емес)", ru: "Контакт (необязательно)" },
    "obs.rights": { en: "I only upload what I am allowed to share.", kk: "Мен тек бөлісуге рұқсатым бар материалды жүктеймін.", ru: "Я загружаю только то, чем имею право делиться." },
    "obs.submit": { en: "Submit", kk: "Жіберу", ru: "Отправить" },
    "obs.next": { en: "Next", kk: "Келесі", ru: "Далее" },
    "obs.back": { en: "Back", kk: "Артқа", ru: "Назад" },
    "obs.thanks": { en: "Submitted. It will appear on the map after it is reviewed.", kk: "Жіберілді. Картада тексеруден кейін пайда болады.", ru: "Отправлено. На карте появится после проверки." },
    "obs.addedBy": { en: "Added by", kk: "Қосқан", ru: "Добавил(а)" },
    "obs.needPhoto": { en: "Add at least one photo.", kk: "Кемінде бір фото қосыңыз.", ru: "Добавьте хотя бы одну фотографию." },
    "obs.needLocation": { en: "Set a valid location.", kk: "Орынды дұрыс көрсетіңіз.", ru: "Укажите корректные координаты." },
    "obs.needName": { en: "Enter a place name.", kk: "Орын атауын енгізіңіз.", ru: "Введите название места." },
    "obs.needObs": { en: "Describe what you see.", kk: "Не көріп тұрғаныңызды сипаттаңыз.", ru: "Опишите, что видите." },
    "obs.needPerson": { en: "Enter your name.", kk: "Атыңызды енгізіңіз.", ru: "Введите ваше имя." },
    "obs.needRights": { en: "Please confirm that you may share this.", kk: "Бөлісуге құқығыңыз бар екенін растаңыз.", ru: "Подтвердите, что можете этим делиться." },
    "obs.needCheck": { en: "Please complete the verification check.", kk: "Тексеруді аяқтаңыз.", ru: "Пройдите проверку." },
    "obs.errSend": { en: "Could not send. Please try again.", kk: "Жіберу мүмкін болмады. Қайталап көріңіз.", ru: "Не удалось отправить. Попробуйте ещё раз." },
    "obs.autoTranslated": { en: "Auto-translated", kk: "Автоматты аударма", ru: "Автоперевод" },
    "obs.showOriginal": { en: "Show original", kk: "Түпнұсқаны көрсету", ru: "Показать оригинал" },
    "obs.showTranslation": { en: "Show translation", kk: "Аударманы көрсету", ru: "Показать перевод" },
    "obs.close": { en: "Close", kk: "Жабу", ru: "Закрыть" },
    "obs.share": { en: "Share", kk: "Бөлісу", ru: "Поделиться" },
    "tool.gps": { en: "GPS", kk: "GPS", ru: "GPS" },
    "gps.open": { en: "Saved points", kk: "Сақталған нүктелер", ru: "Сохранённые точки" },
    "gps.close": { en: "Close saved points", kk: "Сақталған нүктелерді жабу", ru: "Закрыть сохранённые точки" },
    "gps.note": { en: "Note", kk: "Ескертпе", ru: "Заметка" },
    "gps.log": { en: "Log point", kk: "Нүктені жазу", ru: "Сохранить точку" },
    "gps.waiting": { en: "Waiting for GPS…", kk: "GPS күтілуде…", ru: "Ожидание GPS…" },
    "gps.denied": { en: "Location unavailable", kk: "Орналасу қолжетімсіз", ru: "Геолокация недоступна" },
    "gps.csv": { en: "CSV", kk: "CSV", ru: "CSV" },
    "gps.geojson": { en: "GeoJSON", kk: "GeoJSON", ru: "GeoJSON" },
    "gps.delete": { en: "Delete point", kk: "Нүктені жою", ru: "Удалить точку" },
    "profile.min": { en: "Min", kk: "Мин", ru: "Мин" },
    "profile.max": { en: "Max", kk: "Макс", ru: "Макс" },
    "profile.ascent": { en: "Ascent", kk: "Көтерілу", ru: "Подъём" },
    "profile.close": { en: "Close profile", kk: "Бейінді жабу", ru: "Закрыть профиль" },
    "profile.fail": { en: "No elevation data", kk: "Биіктік деректері жоқ", ru: "Нет данных о высоте" },
    "profile.hint": { en: "Click two or more points on the map. The profile updates as you add them.", kk: "Картада екі немесе одан көп нүктені басыңыз. Биіктік профилі нүктелер қосылған сайын жаңартылады.", ru: "Нажмите на карте две или более точек. Профиль обновляется по мере их добавления." },
    "profile.loading": { en: "Loading elevation...", kk: "Биіктік жүктелуде...", ru: "Загрузка высот..." },
    "profile.download": { en: "Download", kk: "Жүктеу", ru: "Скачать" },
    "profile.png": { en: "PNG", kk: "PNG", ru: "PNG" },
    "profile.excel": { en: "Excel", kk: "Excel", ru: "Excel" },
    "profile.csv": { en: "CSV", kk: "CSV", ru: "CSV" },
    "profile.exportTitle": { en: "Elevation profile", kk: "Биіктік профилі", ru: "Профиль высот" },
    "profile.samples": { en: "Samples", kk: "Нүктелер", ru: "Точки" },
    "profile.summary": { en: "Summary", kk: "Қорытынды", ru: "Сводка" },
    "profile.totalLength": { en: "Total length", kk: "Жалпы ұзындық", ru: "Общая длина" },
    "profile.vertices": { en: "Line vertices", kk: "Сызық нүктелері", ru: "Вершины линии" },
    "profile.start": { en: "Start", kk: "Басы", ru: "Начало" },
    "profile.end": { en: "End", kk: "Соңы", ru: "Конец" },
    "profile.source": { en: "Source", kk: "Дереккөз", ru: "Источник" },
    "profile.needGeology": { en: "Turn on the geological map to colour the profile by unit.", kk: "Қиманы бірліктер бойынша бояу үшін геологиялық картаны қосыңыз.", ru: "Включите геологическую карту, чтобы раскрасить профиль по единицам." },
    "tool.grid": { en: "Grid", kk: "Тор", ru: "Сетка" },
    "tool.print": { en: "Print", kk: "Басып шығару", ru: "Печать" },
    "tool.sketch": { en: "Sketch", kk: "Сызу", ru: "Рисование" },
    "tool.colour": { en: "Colour", kk: "Түс", ru: "Цвет" },
    "tool.lineSolid": { en: "Solid", kk: "Тұтас", ru: "Сплошная" },
    "tool.lineDash": { en: "Dashed", kk: "Үзік", ru: "Пунктирная" },
    "tool.lineDot": { en: "Dotted", kk: "Нүкте", ru: "Точечная" },
    "sketch.tab.draw": { en: "Draw", kk: "Сурет салу", ru: "Рисование" },
    "sketch.tab.shapes": { en: "Shapes", kk: "Пішіндер", ru: "Фигуры" },
    "sketch.expand": { en: "Expand", kk: "Ашу", ru: "Развернуть" },
    "sketch.collapse": { en: "Collapse", kk: "Бүктеу", ru: "Свернуть" },
    "sketch.more": { en: "More", kk: "Тағы", ru: "Ещё" },
    "sketch.clearConfirm": { en: "Clear?", kk: "Тазалау?", ru: "Очистить?" },
    "sketch.bgNone": { en: "None", kk: "Жоқ", ru: "Нет" },
    "sketch.bgWhite": { en: "White", kk: "Ақ", ru: "Белый" },
    "sketch.bgDark": { en: "Dark", kk: "Қараңғы", ru: "Тёмный" },
    "sketch.bgTint": { en: "Tint", kk: "Реңк", ru: "Оттенок" },
    "sketch.patSolid": { en: "Solid", kk: "Тұтас", ru: "Сплошная" },
    "sketch.patDots": { en: "Dots", kk: "Нүкте", ru: "Точки" },
    "sketch.patHatch": { en: "Hatch", kk: "Штрих", ru: "Штрих" },
    "sketch.patCrosshatch": { en: "Grid", kk: "Торлы", ru: "Сетка" },
    "sketch.patBrick": { en: "Brick", kk: "Кірпіш", ru: "Кладка" },
    "sketch.symStrikeShort": { en: "Strike/dip", kk: "Жатыс", ru: "Залегание" },
    "sketch.symSample": { en: "Sample", kk: "Сынама", ru: "Проба" },
    "sketch.symOutcrop": { en: "Outcrop", kk: "Шығым", ru: "Обнажение" },
    "sketch.symWell": { en: "Well", kk: "Ұңғыма", ru: "Скважина" },
    "sketch.geoAnticlineShort": { en: "Anticline", kk: "Антикл.", ru: "Антикл." },
    "sketch.geoSynclineShort": { en: "Syncline", kk: "Синкл.", ru: "Синкл." },
    "sketch.geoInferredShort": { en: "Inferred", kk: "Болжам.", ru: "Предпол." },
    "tool.symbol": { en: "Symbols", kk: "Белгілер", ru: "Символы" },
    "tool.shapeType": { en: "Shape", kk: "Пішін", ru: "Фигура" },
    "tool.rectShort": { en: "Rect", kk: "Тіктөрт.", ru: "Прямоуг." },
    "tool.polygonShort": { en: "Poly", kk: "Көпбұр.", ru: "Многоуг." },
    "sketch.tab.text": { en: "Text", kk: "Мәтін", ru: "Текст" },
    "tool.text": { en: "Text", kk: "Мәтін", ru: "Текст" },
    "sketch.textFont": { en: "Font", kk: "Қаріп", ru: "Шрифт" },
    "sketch.fontSerif": { en: "Garamond", kk: "Garamond", ru: "Garamond" },
    "sketch.fontSans": { en: "Sans", kk: "Sans", ru: "Sans" },
    "sketch.textSize": { en: "Size", kk: "Өлшемі", ru: "Размер" },
    "sketch.textBold": { en: "Bold", kk: "Қалың", ru: "Жирный" },
    "sketch.textBg": { en: "Background", kk: "Фон", ru: "Фон" },
    "tool.select": { en: "Select", kk: "Таңдау", ru: "Выбрать" },
    "tool.hand": { en: "Move", kk: "Жылжыту", ru: "Перемещение" },
    "nav.tiltUp": { en: "Tilt up", kk: "Жоғары еңкейту", ru: "Наклонить вверх" },
    "nav.tiltDown": { en: "Tilt down", kk: "Төмен еңкейту", ru: "Наклонить вниз" },
    "nav.rotateLeft": { en: "Rotate left", kk: "Солға бұру", ru: "Повернуть влево" },
    "nav.rotateRight": { en: "Rotate right", kk: "Оңға бұру", ru: "Повернуть вправо" },
    "tool.shapes": { en: "Shapes", kk: "Пішіндер", ru: "Фигуры" },
    "tool.line": { en: "Line", kk: "Сызық", ru: "Линия" },
    "tool.arrow": { en: "Arrow", kk: "Көрсеткі", ru: "Стрелка" },
    "tool.rect": { en: "Rectangle", kk: "Тіктөртбұрыш", ru: "Прямоугольник" },
    "tool.ellipse": { en: "Ellipse", kk: "Эллипс", ru: "Эллипс" },
    "tool.polygon": { en: "Polygon", kk: "Көпбұрыш", ru: "Многоугольник" },
    "tool.fill": { en: "Fill", kk: "Бояу", ru: "Заливка" },
    "tool.redo": { en: "Redo", kk: "Қайталау", ru: "Повторить" },
    "tool.width": { en: "Width", kk: "Қалыңдық", ru: "Толщина" },
    "tool.eraserSize": { en: "Eraser size", kk: "Өшіргіш өлшемі", ru: "Размер ластика" },
    "tool.customColour": { en: "Custom colour", kk: "Басқа түс", ru: "Свой цвет" },
    "tool.lineStyle": { en: "Line style", kk: "Сызық түрі", ru: "Тип линии" },
    "sketch.geology": { en: "Geology", kk: "Геология", ru: "Геология" },
    "sketch.geoNone": { en: "None", kk: "Жоқ", ru: "Нет" },
    "sketch.geoFault": { en: "Fault", kk: "Жарылым", ru: "Разлом" },
    "sketch.geoThrust": { en: "Thrust", kk: "Надвиг", ru: "Надвиг" },
    "sketch.geoAnticline": { en: "Anticline", kk: "Антиклиналь", ru: "Антиклиналь" },
    "sketch.geoSyncline": { en: "Syncline", kk: "Синклиналь", ru: "Синклиналь" },
    "sketch.geoInferred": { en: "Inferred", kk: "Болжамды", ru: "Предполагаемый" },
    "sketch.geoConcealed": { en: "Concealed", kk: "Жасырын", ru: "Перекрытый" },
    "sketch.geoFlip": { en: "Flip", kk: "Аудару", ru: "Отразить" },
    "sketch.tab.symbols": { en: "Symbols", kk: "Белгілер", ru: "Символы" },
    "sketch.symbol": { en: "Symbol", kk: "Белгі", ru: "Символ" },
    "sketch.symStrike": { en: "Strike and dip", kk: "Созылу және құлау", ru: "Простирание и падение" },
    "sketch.symbolSize": { en: "Size", kk: "Өлшемі", ru: "Размер" },
    "sketch.strike": { en: "Strike", kk: "Созылу", ru: "Простирание" },
    "sketch.dip": { en: "Dip", kk: "Құлау", ru: "Падение" },
    "tool.delete": { en: "Delete", kk: "Жою", ru: "Удалить" },
    "tool.pencil": { en: "Pencil", kk: "Қарындаш", ru: "Карандаш" },
    "tool.bezier": { en: "Curve", kk: "Қисық", ru: "Кривая" },
    "tool.short.hand": { en: "Move", kk: "Жылжыту", ru: "Сдвиг" },
    "tool.short.select": { en: "Select", kk: "Таңдау", ru: "Выбор" },
    "tool.short.pencil": { en: "Draw", kk: "Сызу", ru: "Рисовать" },
    "tool.short.shape": { en: "Shape", kk: "Пішін", ru: "Фигуры" },
    "tool.short.symbol": { en: "Symbols", kk: "Белгілер", ru: "Символы" },
    "tool.short.bezier": { en: "Curve", kk: "Қисық", ru: "Кривая" },
    "tool.short.fill": { en: "Fill", kk: "Бояу", ru: "Заливка" },
    "tool.short.text": { en: "Text", kk: "Мәтін", ru: "Текст" },
    "tool.short.erase": { en: "Erase", kk: "Өшіру", ru: "Ластик" },
    "tool.eraser": { en: "Eraser", kk: "Өшіргіш", ru: "Ластик" },
    "tool.thin": { en: "Thin", kk: "Жіңішке", ru: "Тонкая" },
    "tool.thick": { en: "Thick", kk: "Жуан", ru: "Толстая" },
    "tool.undo": { en: "Undo", kk: "Қайтару", ru: "Отменить" },
    "tool.clear": { en: "Clear", kk: "Тазалау", ru: "Очистить" },
    "tool.done": { en: "Done", kk: "Дайын", ru: "Готово" },
    "tool.topview": { en: "Top view (D)", kk: "Үстіңгі көрініс (D)", ru: "Вид сверху (D)" },
    "tool.north": { en: "Reset north", kk: "Солтүстікті түзеу", ru: "Ориентировать на север" },
    "tool.3d": { en: "3D", kk: "3D", ru: "3D" },
    "color.black": { en: "Black", kk: "Қара", ru: "Чёрный" },
    "color.red": { en: "Red", kk: "Қызыл", ru: "Красный" },
    "color.blue": { en: "Blue", kk: "Көк", ru: "Синий" },
    "color.yellow": { en: "Yellow", kk: "Сары", ru: "Жёлтый" },
    "print.title": { en: "Print map", kk: "Картаны басып шығару", ru: "Печать карты" },
    "print.fieldTitle": { en: "Title", kk: "Атауы", ru: "Название" },
    "print.paper": { en: "Paper", kk: "Қағаз", ru: "Бумага" },
    "print.orient": { en: "Orientation", kk: "Бағдар", ru: "Ориентация" },
    "print.landscape": { en: "Landscape", kk: "Көлденең", ru: "Альбомная" },
    "print.portrait": { en: "Portrait", kk: "Тік", ru: "Книжная" },
    "print.north": { en: "North arrow", kk: "Солтүстік бағыты", ru: "Стрелка севера" },
    "print.grid": { en: "Grid", kk: "Тор", ru: "Сетка" },
    "print.scale": { en: "Scale bar", kk: "Масштаб сызғышы", ru: "Масштабная линейка" },
    "print.date": { en: "Date", kk: "Күні", ru: "Дата" },
    "print.attr": { en: "Attribution", kk: "Дереккөз", ru: "Атрибуция" },
    "print.cancel": { en: "Cancel", kk: "Болдырмау", ru: "Отмена" },
    "print.download": { en: "Download PDF", kk: "PDF жүктеу", ru: "Скачать PDF" },
    "print.format": { en: "Format", kk: "Пішім", ru: "Формат" },
    "print.downloadPng": { en: "Download PNG", kk: "PNG жүктеу", ru: "Скачать PNG" },
    "print.buildingPng": { en: "Building PNG…", kk: "PNG жиналуда…", ru: "Сборка PNG…" },
    "print.failPng": { en: "Could not create the PNG. Try again.", kk: "PNG жасау мүмкін болмады. Қайталап көріңіз.", ru: "Не удалось создать PNG. Попробуйте ещё раз." },
    "print.rendering": { en: "Rendering map…", kk: "Карта дайындалуда…", ru: "Подготовка карты…" },
    "print.building": { en: "Building PDF…", kk: "PDF жиналуда…", ru: "Сборка PDF…" },
    "print.loadingView": { en: "Loading view…", kk: "Көрініс жүктелуде…", ru: "Загрузка вида…" },
    "print.notReady": { en: "The map is not ready yet. Try again.", kk: "Карта әлі дайын емес. Қайталап көріңіз.", ru: "Карта ещё не готова. Попробуйте ещё раз." },
    "print.fail": { en: "Could not create the PDF. Try again.", kk: "PDF жасау мүмкін болмады. Қайталап көріңіз.", ru: "Не удалось создать PDF. Попробуйте ещё раз." },
    "print.satAttr": { en: "Satellite imagery", kk: "Спутниктік түсірілім", ru: "Спутниковые снимки" },
    "print.osmAttr": { en: "Basemap © OpenStreetMap contributors, OpenFreeMap", kk: "Негізгі карта © OpenStreetMap contributors, OpenFreeMap", ru: "Подложка © OpenStreetMap contributors, OpenFreeMap" },
    "donate.title": { en: "Donate maps", kk: "Карта ұсыну", ru: "Предложить карту" },
    "donate.lead": { en: "Share a map you have the right to contribute. We review every submission before anything is published.", kk: "Өзіңіз ұсынуға құқығыңыз бар картаны жіберіңіз. Әр ұсыныс жарияланбас бұрын қаралады.", ru: "Пришлите карту, которую вы вправе передать. Каждую заявку мы смотрим до публикации." },
    "donate.name": { en: "Name", kk: "Аты-жөні", ru: "Имя" },
    "donate.email": { en: "Email", kk: "Эл. пошта", ru: "Эл. почта" },
    "donate.mapTitle": { en: "Map title", kk: "Карта атауы", ru: "Название карты" },
    "donate.source": { en: "Source or year", kk: "Дереккөз немесе жыл", ru: "Источник или год" },
    "donate.note": { en: "Note", kk: "Ескертпе", ru: "Примечание" },
    "donate.optional": { en: "optional", kk: "міндетті емес", ru: "необязательно" },
    "donate.file": { en: "File", kk: "Файл", ru: "Файл" },
    "donate.hint": { en: "PDF, JPG, PNG, TIFF, KMZ, KML, GeoJSON, or ZIP. Up to 95 MB.", kk: "PDF, JPG, PNG, TIFF, KMZ, KML, GeoJSON немесе ZIP. Көлемі 95 МБ-қа дейін.", ru: "PDF, JPG, PNG, TIFF, KMZ, KML, GeoJSON или ZIP. До 95 МБ." },
    "donate.rights": { en: "I have the right to share this map", kk: "Бұл картаны бөлісуге құқығым бар", ru: "Я имею право передать эту карту" },
    "donate.cancel": { en: "Cancel", kk: "Болдырмау", ru: "Отмена" },
    "donate.send": { en: "Send", kk: "Жіберу", ru: "Отправить" },
    "donate.sending": { en: "Sending…", kk: "Жіберілуде…", ru: "Отправка…" },
    "donate.thanks": { en: "Thank you. Your map was received.", kk: "Рақмет. Картаңыз қабылданды.", ru: "Спасибо. Карта получена." },
    "donate.errUnavailable": { en: "Donations are temporarily unavailable.", kk: "Карта ұсыну уақытша қолжетімсіз.", ru: "Приём карт временно недоступен." },
    "donate.errTurnstile": { en: "Could not load the verification check. Refresh and try again.", kk: "Тексеру жүктелмеді. Бетті жаңартып, қайта көріңіз.", ru: "Не удалось загрузить проверку. Обновите страницу и попробуйте снова." },
    "donate.errFields": { en: "Please fill in your name, email, and the map title.", kk: "Аты-жөніңізді, поштаңызды және карта атауын толтырыңыз.", ru: "Укажите имя, эл. почту и название карты." },
    "donate.errEmail": { en: "Please enter a valid email address.", kk: "Жарамды эл. пошта мекенжайын енгізіңіз.", ru: "Введите корректный адрес эл. почты." },
    "donate.errRights": { en: "Please confirm that you have the right to share this map.", kk: "Бұл картаны бөлісуге құқығыңыз бар екенін растаңыз.", ru: "Подтвердите, что вы вправе передать эту карту." },
    "donate.errFile": { en: "Please choose a file.", kk: "Файлды таңдаңыз.", ru: "Выберите файл." },
    "donate.errType": { en: "That file type is not accepted.", kk: "Бұл файл түрі қабылданбайды.", ru: "Этот тип файла не принимается." },
    "donate.errSize": { en: "The file is larger than 95 MB.", kk: "Файл көлемі 95 МБ-тан асады.", ru: "Файл больше 95 МБ." },
    "donate.errCheck": { en: "Please complete the verification check.", kk: "Тексеруді аяқтаңыз.", ru: "Пройдите проверку." },
    "donate.errRate": { en: "Too many submissions. Please try again later.", kk: "Тым көп ұсыныс жіберілді. Кейінірек көріңіз.", ru: "Слишком много заявок. Попробуйте позже." },
    "donate.errSend": { en: "Could not send the file. Please try again.", kk: "Файлды жіберу мүмкін болмады. Қайталап көріңіз.", ru: "Не удалось отправить файл. Попробуйте ещё раз." },
    "rights.note": { en: "If you hold rights to a map and object to its use here, contact us and we will remove it.", kk: "Егер картаға құқығыңыз болса және оны мұнда көрсетуге қарсы болсаңыз, хабарласыңыз, оны алып тастаймыз.", ru: "Если вы обладаете правами на карту и возражаете против её показа здесь, напишите нам, и мы её уберём." },
    "kv.commodities": { en: "Commodities", kk: "Пайдалы қазбалар", ru: "Полезные ископаемые" },
    "kv.minor": { en: "Minor", kk: "Кіші", ru: "Второстепенные" },
    "kv.type": { en: "Type", kk: "Түрі", ru: "Тип" },
    "kv.size": { en: "Size", kk: "Мөлшері", ru: "Размер" },
    "kv.age": { en: "Age", kk: "Жасы", ru: "Возраст" },
    "kv.grade": { en: "Grade", kk: "Сапасы", ru: "Содержание" },
    "kv.slip": { en: "Slip type", kk: "Ығысу түрі", ru: "Тип смещения" },
    "kv.source": { en: "Source", kk: "Дереккөз", ru: "Источник" },
    "kv.depth": { en: "Depth", kk: "Тереңдік", ru: "Глубина" },
    "kv.date": { en: "Date", kk: "Күні", ru: "Дата" },
    "kv.location": { en: "Location", kk: "Орны", ru: "Местоположение" },
    "kv.rock": { en: "Rock", kk: "Жыныс", ru: "Порода" },
    "kv.id": { en: "ID", kk: "ID", ru: "ID" },
    "kv.status": { en: "Status", kk: "Мәртебесі", ru: "Статус" },
    "kv.operator": { en: "Operator", kk: "Оператор", ru: "Оператор" },
    "kv.capacity": { en: "Capacity", kk: "Қуаты", ru: "Мощность" },
    "kv.year": { en: "Year", kk: "Жылы", ru: "Год" },
    "kv.tract": { en: "Tract", kk: "Учаске", ru: "Тракт" },
    "kv.basin": { en: "Basin", kk: "Ойпат", ru: "Бассейн" },
    "kv.province": { en: "Province", kk: "Провинция", ru: "Провинция" },
    "kv.tps": { en: "Petroleum system", kk: "Мұнай-газ жүйесі", ru: "Нефтегазовая система" },
    "kv.oil": { en: "Mean oil (MMBO)", kk: "Орташа мұнай (MMBO)", ru: "Средн. нефть (MMBO)" },
    "kv.gas": { en: "Mean gas (BCFG)", kk: "Орташа газ (BCFG)", ru: "Средн. газ (BCFG)" },
    "kv.cu": { en: "Cu grade", kk: "Cu мөлшері", ru: "Содержание Cu" },
    "kv.tonnage": { en: "Tonnage", kk: "Тоннаж", ru: "Тоннаж" },
    "kv.commodity": { en: "Commodity", kk: "Пайдалы қазба", ru: "Полезное ископаемое" },
    "kv.group": { en: "Group", kk: "Топ", ru: "Группа" },
    "kv.zone": { en: "Zone", kk: "Аймақ", ru: "Зона" },
    "kv.code": { en: "Code", kk: "Код", ru: "Код" },
    "kv.area": { en: "Area", kk: "Ауданы", ru: "Площадь" },
    "kv.elevation": { en: "Elevation", kk: "Биіктік", ru: "Высота" },
    "glim.su": { en: "Unconsolidated sediments", kk: "Борпылдақ шөгінділер", ru: "Неконсолидированные отложения" },
    "glim.ss": { en: "Siliciclastic sedimentary rocks", kk: "Силицикластикалық шөгінді жыныстар", ru: "Силицикластические осадочные породы" },
    "glim.sm": { en: "Mixed sedimentary rocks", kk: "Аралас шөгінді жыныстар", ru: "Смешанные осадочные породы" },
    "glim.sc": { en: "Carbonate sedimentary rocks", kk: "Карбонатты шөгінді жыныстар", ru: "Карбонатные осадочные породы" },
    "glim.ev": { en: "Evaporites", kk: "Эвапориттер", ru: "Эвапориты" },
    "glim.vb": { en: "Basic volcanic rocks", kk: "Негізді вулкандық жыныстар", ru: "Основные вулканиты" },
    "glim.vi": { en: "Intermediate volcanic rocks", kk: "Орта құрамды вулкандық жыныстар", ru: "Средние вулканиты" },
    "glim.va": { en: "Acid volcanic rocks", kk: "Қышқыл вулкандық жыныстар", ru: "Кислые вулканиты" },
    "glim.py": { en: "Pyroclastics", kk: "Пирокластикалық жыныстар", ru: "Пирокластические породы" },
    "glim.pb": { en: "Basic plutonic rocks", kk: "Негізді плутондық жыныстар", ru: "Основные плутониты" },
    "glim.pi": { en: "Intermediate plutonic rocks", kk: "Орта құрамды плутондық жыныстар", ru: "Средние плутониты" },
    "glim.pa": { en: "Acid plutonic rocks", kk: "Қышқыл плутондық жыныстар", ru: "Кислые плутониты" },
    "glim.mt": { en: "Metamorphics", kk: "Метаморфтық жыныстар", ru: "Метаморфические породы" },
    "glim.wb": { en: "Water bodies", kk: "Су айдындары", ru: "Водные объекты" },
    "glim.ig": { en: "Ice and glaciers", kk: "Мұз бен мұздықтар", ru: "Лёд и ледники" },
    "glim.nd": { en: "No data", kk: "Дерек жоқ", ru: "Нет данных" },
    "kv.number": { en: "Number", kk: "Нөмірі", ru: "Номер" },
    "kv.issued": { en: "Issued", kk: "Берілген күні", ru: "Выдано" },
    "unit.km": { en: "km", kk: "км", ru: "км" },
    "unit.m": { en: "m", kk: "м", ru: "м" },
    "unit.ha": { en: "ha", kk: "га", ru: "га" },
    "unit.km2": { en: "km²", kk: "км²", ru: "км²" },
    "popup.earthquake": { en: "Earthquake", kk: "Жер сілкінісі", ru: "Землетрясение" },
    "popup.unnamedDeposit": { en: "Unnamed deposit", kk: "Атаусыз кен орны", ru: "Безымянное месторождение" },
    "popup.unnamedGlacier": { en: "Unnamed glacier", kk: "Атауы жоқ мұздық", ru: "Ледник без названия" },
    "layer.licenses": { en: "Active licenses", kk: "Қолданыстағы лицензиялар", ru: "Действующие лицензии" },
    "layer.openApply": { en: "Open to apply", kk: "Өтініш қабылдауға ашық", ru: "Открыто для заявок" },
    "layer.decBlocks": { en: "New blocks, 22 Dec 2026", kk: "Жаңа блоктар, 22 желтоқсан 2026", ru: "Новые блоки, 22 декабря 2026" },
    "layer.atAuction": { en: "At auction", kk: "Аукционда", ru: "На аукционе" },
    "layer.pugfn": { en: "PUGFN: oil, gas, uranium", kk: "PUGFN: мұнай, газ, уран", ru: "ПУГФН: нефть, газ, уран" },
    "legend200.open": { en: "Geological legend", kk: "Геологиялық легенда", ru: "Геологическая легенда" },
    "legend200.title": { en: "Geological legend", kk: "Геологиялық легенда", ru: "Геологическая легенда" },
    "legend200.strat": { en: "Stratigraphy", kk: "Стратиграфия", ru: "Стратиграфия" },
    "legend200.intr": { en: "Intrusives", kk: "Интрузивтер", ru: "Интрузивы" },
    "legend200.signs": { en: "Signs", kk: "Белгілер", ru: "Знаки" },
    "legend200.search": { en: "Index", kk: "Индекс", ru: "Индекс" },
    "legend200.close": { en: "Close", kk: "Жабу", ru: "Закрыть" },
    "layer.geo200": { en: "Geological maps 1:200k", kk: "Геологиялық карталар 1:200 000", ru: "Геологические карты 1:200 000" },
    "layer.geo500": { en: "Geological map 1:500k", kk: "Геологиялық карта 1:500 000", ru: "Геологическая карта 1:500 000" },
    "layer.geo200Sheets": { en: "{n} sheets", kk: "{n} парақ", ru: "{n} листов" },
    "layer.orocline": { en: "Kazakhstan orocline", kk: "Қазақстан ороклині", ru: "Казахстанский ороклин" },
    "layer.itm": { en: "Itmurundy zone", kk: "Итмурунды аймағы", ru: "Зона Итмурунды" },
    "layer.crustMoho": { en: "Moho depth (fused)", kk: "Мохо тереңдігі (біріктірілген)", ru: "Глубина Мохо (сводная)" },
    "layer.crustCov": { en: "Moho measurement coverage", kk: "Мохо өлшемдерінің қамтуы", ru: "Покрытие измерений Мохо" },
    "layer.crustSed": { en: "Sediment thickness (GST-1)", kk: "Шөгінді қалыңдығы (GST-1)", ru: "Мощность осадков (GST-1)" },
    "layer.crustVs": { en: "Crustal Vs velocity (CSEM)", kk: "Қыртыстық Vs жылдамдығы (CSEM)", ru: "Скорость Vs в коре (CSEM)" },
    "crust.mohoDepth": { en: "Moho depth (km)", kk: "Мохо тереңдігі (км)", ru: "Глубина Мохо (км)" },
    "crust.distToSeis": { en: "Distance to nearest seismic point (km)", kk: "Жақын сейсмикалық нүктеге дейін (км)", ru: "Расстояние до ближайшей сейсм. точки (км)" },
    "crust.sedThick": { en: "Sediment thickness / basement top (km)", kk: "Шөгінді қалыңдығы / іргетас беті (км)", ru: "Мощность осадков / кровля фундамента (км)" },
    "crust.vsAtDepth": { en: "Vs at {d} km depth (km/s)", kk: "{d} км тереңдіктегі Vs (км/с)", ru: "Vs на глубине {d} км (км/с)" },
    "crust.seiscrustPts": { en: "SeisCRUST Moho points (96)", kk: "SeisCRUST Мохо нүктелері (96)", ru: "Точки Мохо SeisCRUST (96)" },
    "crust.earsPts": { en: "EARS receiver functions (33)", kk: "EARS қабылдағыш функциялары (33)", ru: "Приемные функции EARS (33)" },
    "crust.depthLabel": { en: "Slice depth", kk: "Қима тереңдігі", ru: "Глубина среза" },
    "crust.csemNote": { en: "CSEM Europe 2019 (0.5 deg, west of 85E)", kk: "CSEM Europe 2019 (0.5°, 85°E батысы)", ru: "CSEM Europe 2019 (0.5°, западнее 85°E)" },
    "crust.columnTitle": { en: "Crust column", kk: "Қыртыс бағанасы", ru: "Колонка земной коры" },
    "crust.mohoShort": { en: "Moho", kk: "Мохо", ru: "Мохо" },
    "crust.sedShort": { en: "Sed", kk: "Шөгінді", ru: "Осадки" },
    "crust.depthAria": { en: "Depth (km)", kk: "Тереңдік (км)", ru: "Глубина (км)" },
    "crust.noCsemShort": { en: "no CSEM (>85°E)", kk: "CSEM жоқ (>85°E)", ru: "нет CSEM (>85°E)" },
    "crust.sedLabel": { en: "Sed.", kk: "Шөг.", ru: "Осад." },
    "crust.sedRow": { en: "Sediment thickness", kk: "Шөгінді қалыңдығы", ru: "Мощность осадков" },
    "crust.mohoRow": { en: "Fused Moho depth", kk: "Біріктірілген Мохо", ru: "Сводная глубина Мохо" },
    "crust.c1Row": { en: "CRUST1.0 background", kk: "CRUST1.0 фоны", ru: "Фон CRUST1.0" },
    "crust.nearRow": { en: "Nearest seismic point", kk: "Жақын сейсмикалық нүкте", ru: "Ближайшая сейсм. точка" },
    "crust.vsRow": { en: "Vs at {d} km", kk: "{d} км-дегі Vs", ru: "Vs на {d} км" },
    "crust.noCsemEast": { en: "No CSEM data east of 85E", kk: "85°E шығысында CSEM жоқ", ru: "Нет данных CSEM восточнее 85°E" },
    "crust.xsecBtn": { en: "Cross-section", kk: "Қима салу", ru: "Разрез коры" },
    "crust.xsecFinish": { en: "Finish", kk: "Аяқтау", ru: "Готово" },
    "crust.xsecHint": { en: "Click 2+ points on the map, double-click or press Finish", kk: "Картада 2+ нүктені басып, екі рет басыңыз немесе Аяқтау", ru: "Кликните 2+ точки на карте, двойной клик или Готово" },
    "crust.xsecTitle": { en: "Crust cross-section", kk: "Қыртыс қимасы", ru: "Разрез земной коры" },
    "crust.xsecHoverHint": { en: "Hover along the section to read values", kk: "Мәндерді көру үшін қима бойымен жүргізіңіз", ru: "Наведите на разрез для чтения значений" },
    "crust.xsecNoData": { en: "Draw the line across Kazakhstan to sample crust data.", kk: "Қыртыс деректерін алу үшін сызықты Қазақстан аумағынан жүргізіңіз.", ru: "Проведите линию через Казахстан, чтобы построить разрез." },
    "crust.aboutLayer": { en: "About this layer", kk: "Бұл қабат туралы", ru: "Об этом слое" },
    "crust.aboutTool": { en: "About this tool", kk: "Бұл құрал туралы", ru: "Об этом инструменте" },
    "crust.toolsLabel": { en: "Crust tools", kk: "Қыртыс құралдары", ru: "Инструменты коры" },
    "crust.tapName": { en: "Tap for crust column", kk: "Басып, қыртыс бағанасын көру", ru: "Нажмите, чтобы увидеть колонку коры" },
    "crust.aboutMoho": { en: "Depth to the Moho, the base of the Earth's crust. It starts from the global CRUST1.0 model (1 degree grid) and is pulled toward 129 seismic Moho measurements in Kazakhstan: 96 SeisCRUST points and 33 EARS receiver functions. Near those points the map follows the measurements, and far from them it returns to CRUST1.0.", kk: "Мохоға, яғни жер қыртысының табанына дейінгі тереңдік. Ол жаһандық CRUST1.0 моделінен (1° тор) басталып, Қазақстандағы 129 сейсмикалық Мохо өлшеміне қарай түзетіледі: 96 SeisCRUST нүктесі және 33 EARS қабылдағыш функциясы. Бұл нүктелерге жақын жерде карта өлшемдерге сүйенеді, ал алыс жерде CRUST1.0 мәніне қайтады.", ru: "Глубина до Мохо, подошвы земной коры. За основу взята глобальная модель CRUST1.0 (сетка 1°), которая подтягивается к 129 сейсмическим измерениям Мохо в Казахстане: 96 точек SeisCRUST и 33 приемные функции EARS. Рядом с этими точками карта следует измерениям, а вдали от них возвращается к CRUST1.0." },
    "crust.aboutCov": { en: "How far each place is from the nearest seismic Moho measurement (SeisCRUST or EARS). Teal means a measurement is close and the fused Moho is guided by real data. Red means the nearest measurement is far away, so the Moho there mostly follows CRUST1.0.", kk: "Әр нүктенің ең жақын сейсмикалық Мохо өлшеміне (SeisCRUST немесе EARS) дейінгі қашықтығы. Көгілдір түс өлшем жақын екенін және біріктірілген Мохо нақты деректерге сүйенетінін білдіреді. Қызыл түс ең жақын өлшем алыс екенін, сондықтан ол жердегі Мохо негізінен CRUST1.0-ге сүйенетінін білдіреді.", ru: "Расстояние от каждого места до ближайшего сейсмического измерения Мохо (SeisCRUST или EARS). Бирюзовый цвет означает, что измерение близко и сводная Мохо опирается на реальные данные. Красный означает, что ближайшее измерение далеко, поэтому Мохо там в основном следует CRUST1.0." },
    "crust.aboutSed": { en: "Thickness of sedimentary rocks above the basement, from the GST-1 global sediment thickness model (0.125 degree grid, about 14 km). Light colors are thin cover, dark red means thick sediments, up to about 20 km.", kk: "Іргетас үстіндегі шөгінді тау жыныстарының қалыңдығы, GST-1 жаһандық шөгінді қалыңдығы моделінен (0.125° тор, шамамен 14 км). Ашық түстер жұқа жабынды, қою қызыл қалың, шамамен 20 км-ге дейінгі шөгінділерді білдіреді.", ru: "Мощность осадочных пород над фундаментом по глобальной модели мощности осадков GST-1 (сетка 0.125°, около 14 км). Светлые цвета означают тонкий чехол, темно-красный означает мощные осадки, до примерно 20 км." },
    "crust.aboutVs": { en: "Shear-wave velocity (Vs) inside the crust and upper mantle at the depth chosen with the slice depth slider, from 0 to 80 km. Data: CSEM Europe 2019 (0.5 degree grid). Low Vs (red) is typical of sediments and hot or weak rock, high Vs (blue) of the mantle. The model covers only Kazakhstan west of 85E.", kk: "Қима тереңдігі жүгірткісімен таңдалған тереңдіктегі (0-ден 80 км-ге дейін) қыртыс пен жоғарғы мантиядағы көлденең толқын жылдамдығы (Vs). Дереккөз: CSEM Europe 2019 (0.5° тор). Төмен Vs (қызыл) шөгінділерге және ыстық не әлсіз жыныстарға, жоғары Vs (көк) мантияға тән. Модель Қазақстанның тек 85°E батысындағы бөлігін қамтиды.", ru: "Скорость поперечных волн (Vs) в коре и верхней мантии на глубине, выбранной ползунком глубины среза, от 0 до 80 км. Данные: CSEM Europe 2019 (сетка 0.5°). Низкая Vs (красный) характерна для осадков и горячих или слабых пород, высокая Vs (синий) для мантии. Модель покрывает только часть Казахстана западнее 85°E." },
    "crust.aboutTap": { en: "When any crust layer is on, tap the map to see the crust column at that point: sediment thickness, fused Moho depth, the CRUST1.0 Moho, the nearest seismic point, and Vs at the selected slice depth.", kk: "Қыртыс қабаттарының кез келгені қосулы болғанда, картаны басыңыз: сол нүктедегі қыртыс бағанасы, яғни шөгінді қалыңдығы, біріктірілген Мохо тереңдігі, CRUST1.0 Мохосы, жақын сейсмикалық нүкте және таңдалған қима тереңдігіндегі Vs көрсетіледі.", ru: "Когда включен любой слой коры, нажмите на карту, чтобы увидеть колонку коры в этой точке: мощность осадков, сводную глубину Мохо, Мохо по CRUST1.0, ближайшую сейсмическую точку и Vs на выбранной глубине среза." },
    "crust.aboutXsec": { en: "Turn on any crust layer, press Cross-section, and tap two or more points on the map. The section shows GST-1 sediments, the fused Moho (solid line) and CRUST1.0 (dashed line) with depth, plus seismic Moho points within 60 km of the line. Double-click or press Finish to end the line.", kk: "Кез келген қыртыс қабатын қосып, «Қима салу» түймесін басыңыз да, картада екі немесе одан көп нүктені белгілеңіз. Қимада GST-1 шөгінділері, біріктірілген Мохо (тұтас сызық) және CRUST1.0 (үзік сызық) тереңдік бойынша, сондай-ақ сызықтан 60 км шегіндегі сейсмикалық Мохо нүктелері көрсетіледі. Сызықты аяқтау үшін екі рет басыңыз немесе «Аяқтау» түймесін басыңыз.", ru: "Включите любой слой коры, нажмите «Разрез коры» и отметьте на карте две или больше точек. Разрез показывает осадки GST-1, сводную Мохо (сплошная линия) и CRUST1.0 (пунктир) по глубине, а также сейсмические точки Мохо в пределах 60 км от линии. Чтобы закончить линию, сделайте двойной клик или нажмите «Готово»." },
    "crust.outsideKz": { en: "Outside Kazakhstan", kk: "Қазақстаннан тыс", ru: "За пределами Казахстана" },
    "crust.faultsBtn": { en: "Faults on crust", kk: "Қыртыс үстіндегі жарылымдар", ru: "Разломы поверх коры" },
    "crust.faultsMajor": { en: "Major fault (Detailed faults)", kk: "Басты жарылым (Егжей-тегжейлі жарылымдар)", ru: "Главный разлом (Детальные разломы)" },
    "crust.faultsMajorShort": { en: "Major fault", kk: "Басты жарылым", ru: "Главный разлом" },
    "crust.faultsNamed": { en: "Named active fault (Active faults)", kk: "Атауы бар белсенді жарылым (Белсенді жарылымдар)", ru: "Активный разлом с названием (Активные разломы)" },
    "crust.xsecFaults": { en: "Surface fault crossings:", kk: "Беткі жарылым қиылыстары:", ru: "Поверхностные пересечения разломов:" },
    "crust.xsecNoFaults": { en: "none on this line", kk: "бұл сызықта жоқ", ru: "на этой линии нет" },
    "crust.xsecDepthAxis": { en: "Depth (km)", kk: "Тереңдік (км)", ru: "Глубина (км)" },
    "crust.xsecSedShort": { en: "Sediments (GST-1)", kk: "Шөгінділер (GST-1)", ru: "Осадки (GST-1)" },
    "crust.xsecCrustShort": { en: "Crust", kk: "Қыртыс", ru: "Кора" },
    "crust.xsecMantleShort": { en: "Mantle", kk: "Мантия", ru: "Мантия" },
    "crust.xsecMohoShort": { en: "Fused Moho", kk: "Біріктірілген Мохо", ru: "Сводная Мохо" },
    "crust.xsecC1Short": { en: "CRUST1.0", kk: "CRUST1.0", ru: "CRUST1.0" },
    "crust.xsecFaultPin": { en: "Surface fault crossing", kk: "Беткі жарылым қиылысы", ru: "Поверхностный разлом" },
    "crust.kzBorder": { en: "KZ border", kk: "ҚР шекарасы", ru: "Граница РК" },
    "tool.ar": { en: "Camera view", kk: "Камера көрінісі", ru: "Вид с камеры" },
    "ar.exit": { en: "Exit camera view", kk: "Камера көрінісінен шығу", ru: "Выйти из вида с камеры" },
    "ar.overlay": { en: "Overlay", kk: "Қабат", ru: "Слой" },
    "ar.align": { en: "Align", kk: "Туралау", ru: "Выравнивание" },
    "ar.closeAlign": { en: "Close Align", kk: "Туралауды жабу", ru: "Закрыть выравнивание" },
    "ar.reset": { en: "Reset", kk: "Қалпына келтіру", ru: "Сбросить" },
    "ar.moveLeft": { en: "Move overlay left", kk: "Қабатты солға жылжыту", ru: "Сдвинуть слой влево" },
    "ar.moveRight": { en: "Move overlay right", kk: "Қабатты оңға жылжыту", ru: "Сдвинуть слой вправо" },
    "ar.alignHint": { en: "Drag sideways on the view to line up the overlay", kk: "Қабатты сәйкестендіру үшін көріністі көлденең сырғытыңыз", ru: "Проведите в сторону по экрану, чтобы совместить слой" },
    "ar.locating": { en: "Locating...", kk: "Орын анықталуда...", ru: "Поиск GPS..." },
    "ar.httpsRequired": { en: "Camera requires HTTPS", kk: "Камера үшін HTTPS қажет", ru: "Для камеры нужен HTTPS" },
    "ar.cameraDenied": { en: "Camera access denied", kk: "Камераға рұқсат берілмеді", ru: "Доступ к камере запрещен" },
    "ar.cameraUnavailable": { en: "Camera unavailable", kk: "Камера қолжетімсіз", ru: "Камера недоступна" },
    "ar.gpsDenied": { en: "Location denied (using map center)", kk: "Орынға рұқсат жоқ (карта ортасы)", ru: "Нет доступа к GPS (центр карты)" },
    "ar.gpsUnavailable": { en: "GPS unavailable (using map center)", kk: "GPS қолжетімсіз (карта ортасы)", ru: "GPS недоступен (центр карты)" },
    "ar.motionDenied": { en: "Compass denied (use Align)", kk: "Компасқа рұқсат жоқ (Туралауды қолданыңыз)", ru: "Нет доступа к компасу (используйте Выравнивание)" },
    "ar.motionUnavailable": { en: "Compass unavailable (use Align)", kk: "Компас қолжетімсіз (Туралауды қолданыңыз)", ru: "Компас недоступен (используйте Выравнивание)" },
    "ar.crustHidden": { en: "Crust layers hidden", kk: "Қыртыс қабаттары жасырылды", ru: "Слои коры скрыты" },
    "ar.noSurface": { en: "Turn on a surface layer in Maps", kk: "Карталардан беткі қабатты қосыңыз", ru: "Включите поверхностный слой в Картах" },
    "layer.subsoil": { en: "Subsoil use", kk: "Жер қойнауын пайдалану", ru: "Недропользование" },
    "leg.granitoids": { en: "U-Pb dated granitoids", kk: "U-Pb жасы бар гранитоидтар", ru: "Гранитоиды с U-Pb датировками" },
    "leg.sandstones": { en: "U-Pb dated sandstones", kk: "U-Pb жасы бар құмтастар", ru: "Песчаники с U-Pb датировками" },
    "leg.microfossils": { en: "Microfossil sites", kk: "Микрофоссилий нүктелері", ru: "Точки микрофоссилий" },
    "lic.exploration": { en: "Exploration", kk: "Барлау", ru: "Разведка" },
    "lic.extraction": { en: "Extraction", kk: "Өндіру", ru: "Добыча" },
    "lic.explExtract": { en: "Exploration and extraction", kk: "Барлау және өндіру", ru: "Разведка и добыча" },
    "lic.explContract": { en: "Exploration contract", kk: "Барлау келісімшарты", ru: "Контракт на разведку" },
    "lic.extContract": { en: "Extraction contract", kk: "Өндіру келісімшарты", ru: "Контракт на добычу" },
    "lic.bothContract": { en: "Exploration and extraction contract", kk: "Барлау және өндіру келісімшарты", ru: "Контракт на разведку и добычу" },
    "lic.revoked": { en: "Revoked", kk: "Күші жойылған", ru: "Аннулирована" },
    "lic.official": { en: "Official registry", kk: "Ресми тізілім", ru: "Официальный реестр" },
    "lic.holder": { en: "Holder record", kk: "Иелік жазбасы", ru: "Запись владельца" },
    "lic.unknown": { en: "Unknown holder", kk: "Иесі белгісіз", ru: "Владелец не указан" },
    "lic.revokedNote": { en: "This license was revoked, so it is not an active right.", kk: "Бұл лицензияның күші жойылған, сондықтан ол қолданыстағы құқық емес.", ru: "Эта лицензия аннулирована и не является действующим правом." },
    "lic.notOpen": { en: "This land already has a license or contract, so it is not open to apply.", kk: "Бұл жерде лицензия немесе келісімшарт бар, сондықтан ол өтінішке ашық емес.", ru: "На этот участок уже есть лицензия или контракт, заявки не принимаются." },
    "process.how": { en: "How to apply", kk: "Қалай өтініш беруге болады", ru: "Как подать заявку" },
    "process.howBody": { en: "Apply on e-qazyna (EPN) with an EDS. First come, unless two or more applications arrive within 15 working days of publication, then auction by subscription bonus. Max 200 blocks. Subscription bonus 100 MRP = 432,500 KZT in 2026. Term 6 years + one extension up to 5. Minimum annual spend applies.", kk: "Өтінішті e-qazyna (ЭПН) арқылы ЭЦҚ-мен беріңіз. Бірінші келгенге беріледі; жарияланғаннан кейін 15 жұмыс күні ішінде екі немесе одан көп өтініш түссе, жазылу бонусы бойынша аукцион өтеді. Көбінесе 200 блок. Жазылу бонусы 100 АЕК = 2026 жылы 432 500 теңге. Мерзімі 6 жыл және бір рет 5 жылға дейін ұзарту. Жылдық ең төменгі шығын қолданылады.", ru: "Заявку подают на e-qazyna (ЭПН) с ЭЦП. Участок достаётся первому, если за 15 рабочих дней после публикации не поступило двух и более заявок; иначе проводится аукцион по подписному бонусу. Не более 200 блоков. Подписной бонус 100 МРП = 432 500 тенге в 2026 году. Срок 6 лет и одно продление до 5 лет. Действует минимальный годовой объём затрат." },
    "process.subsoilCode": { en: "Subsoil Code", kk: "Жер қойнауы туралы кодекс", ru: "Кодекс о недрах" },
    "process.taxCode": { en: "Tax Code", kk: "Салық кодексі", ru: "Налоговый кодекс" },
    "process.openFrom": { en: "Open to apply · from 6 Nov 2026", kk: "Өтінішке ашық · 6 қараша 2026 бастап", ru: "Открыто для заявок · с 6 ноября 2026" },
    "process.auctionHeld": { en: "Auction held", kk: "Аукцион өтті", ru: "Аукцион состоялся" },
    "process.auctionLive": { en: "Auction in progress", kk: "Аукцион жүріп жатыр", ru: "Идут торги" },
    "process.auctionAnnounced": { en: "Auction announced", kk: "Аукцион жарияланды", ru: "Торги объявлены" },
    "process.auctionObject": { en: "Auction object", kk: "Аукцион нысаны", ru: "Объект аукциона" },
    "process.auctionList": { en: "Auction list", kk: "Аукцион тізімі", ru: "Список аукционов" },
    "process.hcAuction": { en: "Oil and gas auction", kk: "Мұнай-газ аукционы", ru: "Аукцион по нефти и газу" },
    "process.hcNational": { en: "Oil and gas, national companies", kk: "Мұнай мен газ, ұлттық компаниялар", ru: "Нефть и газ, национальные компании" },
    "process.uranium": { en: "Uranium", kk: "Уран", ru: "Уран" },
    "process.announcement": { en: "Announcement", kk: "Хабарландыру", ru: "Объявление" },
    "process.applyVia": { en: "Apply via e-qazyna.", kk: "e-qazyna арқылы өтініш беріңіз.", ru: "Подайте заявку через e-qazyna." },
    "process.clusterNote": { en: "This cluster has {n} blocks.", kk: "Бұл кластерде {n} блок бар.", ru: "В этом кластере {n} блоков." },
    "process.notOpenTpi": { en: "Not open to apply yet.", kk: "Әзірге өтінім қабылданбайды.", ru: "Пока не открыт для заявок." },
    "process.officialMap": { en: "Official contracts map", kk: "Келісімшарттардың ресми картасы", ru: "Официальная карта контрактов" },
    "process.officialStatus": { en: "Official status: {st}", kk: "Ресми мәртебесі: {st}", ru: "Официальный статус: {st}" },
    "about.h1": { en: "About", kk: "Жоба туралы", ru: "О проекте" },
    "about.lead": { en: "kzgeology is a public geological map of Kazakhstan. It brings together published maps and official subsoil data so they can be read in one place, without a login.", kk: "kzgeology: Қазақстанның ашық геологиялық картасы. Мұнда жарияланған карталар мен жер қойнауын пайдаланудың ресми деректері бір жерге жинақталған, кіруді қажет етпейді.", ru: "kzgeology: открытая геологическая карта Казахстана. Здесь собраны опубликованные карты и официальные данные о недропользовании, чтобы их можно было смотреть в одном месте, без входа в систему." },
    "about.item487": { en: "Gosgeolkarta geological sheets at 1:200,000", kk: "Мемлекеттік геологиялық карта парақтары, 1:200 000", ru: "Листы Госгеолкарты, 1:200 000" },
    "about.item1967": { en: "Geological map of the Kazakh SSR at 1:1,500,000, with its fault and mineral-deposit layers", kk: "Қазақ КСР-інің геологиялық картасы, 1:1 500 000, жарылым және кен қабаттарымен", ru: "Геологическая карта Казахской ССР, 1:1 500 000, со слоями разломов и месторождений" },
    "about.itemStruct": { en: "Structural, mineral, and geoenvironmental layers", kk: "Құрылымдық, кендік және геоэкологиялық қабаттар", ru: "Структурные, минеральные и геоэкологические слои" },
    "about.itemSubsoil": { en: "Official subsoil-use and licence data", kk: "Жер қойнауын пайдалану мен лицензиялардың ресми деректері", ru: "Официальные данные о недропользовании и лицензиях" },
    "about.geologyLink": { en: "A short overview of the <a href=\"/geology/\">geology of Kazakhstan</a> is also on this site.", kk: "Бұл сайтта <a href=\"/kk/geology/\">Қазақстан геологиясы</a> туралы қысқаша шолу да бар.", ru: "На сайте также есть краткий обзор <a href=\"/ru/geology/\">геологии Казахстана</a>." },
    "about.loading": { en: "Loading.", kk: "Жүктелуде.", ru: "Загрузка." },
    "about.loadError": { en: "This page could not be loaded.", kk: "Бұл бетті жүктеу мүмкін болмады.", ru: "Не удалось загрузить страницу." },
    "about.support": { en: "Support the project", kk: "Жобаны қолдау", ru: "Поддержать проект" },
    "about.supportBody": { en: "The maps on kzgeology are open to view and print for everyone. Sponsors help cover hosting and bring new maps online.", kk: "kzgeology карталары баршаға көруге және басып шығаруға ашық. Демеушілер хостинг шығынын жабуға және жаңа карталар қосуға көмектеседі.", ru: "Карты на kzgeology открыты для просмотра и печати каждому. Спонсоры помогают покрывать расходы на хостинг и добавлять новые карты." },
    "about.sponsorCta": { en: "Become a sponsor", kk: "Демеуші болу", ru: "Стать спонсором" },
    "about.cap1967": { en: "Geological map of the Kazakh SSR and adjacent territories, 1:1,500,000. All-Union Aerogeological Trust, 1967.", kk: "Қазақ КСР-і мен іргелес аумақтардың геологиялық картасы, 1:1 500 000. Бүкілодақтық аэрогеологиялық трест, 1967.", ru: "Геологическая карта Казахской ССР и сопредельных территорий, 1:1 500 000. Всесоюзный аэрогеологический трест, 1967." },
    "about.imgAlt1967": { en: "Geological map of Kazakhstan, compiled in 1967 at a scale of 1:1,500,000.", kk: "Қазақстанның геологиялық картасы, 1967 жылы 1:1 500 000 масштабта жасалған.", ru: "Геологическая карта Казахстана, составлена в 1967 году в масштабе 1:1 500 000." },
    "made.h1": { en: "How it's made", kk: "Қалай жасалды", ru: "Как это сделано" },
    "made.body": { en: "The maps begin as printed sheets and published figures. Each sheet is georeferenced, then cut into tiles so that only the area in view is loaded. Vector layers are traced from those sources and drawn over the map.", kk: "Карталар баспа парақтар мен жарияланған суреттерден басталады. Әр парақ координаталанады, содан кейін тек көріністегі бөлігі жүктелетін тақтайшаларға бөлінеді. Векторлық қабаттар сол дереккөздерден сызылып, картаға түсіріледі.", ru: "Карты начинаются с печатных листов и опубликованных рисунков. Каждый лист привязывается к координатам и нарезается на тайлы, чтобы подгружалась только видимая область. Векторные слои снимаются с этих источников и наносятся на карту." },
    "made.cap": { en: "Index of the 502 geological sheets at 1:200,000 on this map.", kk: "Осы картадағы 1:200 000 масштабтағы 502 геологиялық парақтың көрсеткіші.", ru: "Указатель 502 геологических листов масштаба 1:200 000 на этой карте." },
    "made.imgAlt": { en: "Index of the 1:200,000 geological map sheets covering Kazakhstan.", kk: "Қазақстанды қамтитын 1:200 000 геологиялық карта парақтарының көрсеткіші.", ru: "Указатель листов геологической карты 1:200 000, покрывающих Казахстан." },
    "src.h1": { en: "Sources", kk: "Дереккөздер", ru: "Источники" },
    "src.lead": { en: "The layers on this map are drawn from the following published sources.", kk: "Осы картадағы қабаттар төмендегі жария дереккөздерден алынған.", ru: "Слои этой карты основаны на следующих опубликованных источниках." },
    "src.hRegional": { en: "Regional geological maps", kk: "Аймақтық геологиялық карталар", ru: "Региональные геологические карты" },
    "src.h200k": { en: "1:200,000 sheets", kk: "1:200 000 парақтары", ru: "Листы 1:200 000" },
    "src.hDeposits": { en: "Mineral deposits and faults", kk: "Кен орындары мен жарылымдар", ru: "Месторождения и разломы" },
    "src.hUsgs": { en: "USGS assessments", kk: "USGS бағалаулары", ru: "Оценки USGS" },
    "src.hGeophys": { en: "Active faults, seismicity and geophysics", kk: "Белсенді жарылымдар, сейсмика және геофизика", ru: "Активные разломы, сейсмичность и геофизика" },
    "src.hHydro": { en: "Hydrogeology and lithology", kk: "Гидрогеология және литология", ru: "Гидрогеология и литология" },
    "src.hPapers": { en: "Research papers", kk: "Ғылыми мақалалар", ru: "Научные статьи" },
    "src.hGlacial": { en: "Glaciers and glacial landforms", kk: "Мұздықтар және мұздық бедері", ru: "Ледники и ледниковый рельеф" },
    "src.hSubsoil": { en: "Subsoil use data", kk: "Жер қойнауын пайдалану деректері", ru: "Данные о недропользовании" },
    "src.hTerrain": { en: "Terrain", kk: "Беткі рельеф", ru: "Рельеф" },
    "src.usedHere": { en: "Used here for main tectonic structures, sedimentary cover structure, historic-geological sections, and the geoenvironmental maps.", kk: "Мұнда негізгі тектоникалық құрылымдар, шөгінді жамылғы құрылымы, тарихи-геологиялық қималар және геоэкологиялық карталар үшін пайдаланылған.", ru: "Здесь использованы для основных тектонических структур, строения осадочного чехла, историко-геологических разрезов и геоэкологических карт." },
    "src.sheetsCover": { en: "502 sheets covering Kazakhstan. Scans from", kk: "Қазақстанды қамтитын 502 парақ. Скандар:", ru: "502 листов, покрывающих Казахстан. Сканы:" },
    "src.and": { en: "and", kk: "және", ru: "и" },
    "src.detailedFaults": { en: "Detailed faults and mineral deposits, digitized from All-Union Aerogeological Trust, 1967 (cited above).", kk: "Егжей-тегжейлі жарылымдар мен кен орындары, Бүкілодақтық аэрогеологиялық трестің 1967 жылғы картасынан цифрланған (жоғарыда сілтеме берілген).", ru: "Детальные разломы и месторождения, оцифрованные с карты Всесоюзного аэрогеологического треста 1967 года (ссылка выше)." },
    "src.regionalFaults": { en: "Regional faults and ore occurrences: industry compilation.", kk: "Аймақтық жарылымдар мен кен білінімдері: салалық жинақ.", ru: "Региональные разломы и рудопроявления: отраслевая сводка." },
    "src.gemSa": { en: "The Active faults layer includes GEM traces and is therefore also offered under CC BY-SA 4.0.", kk: "«Белсенді жарылымдар» қабатында GEM сызықтары бар, сондықтан ол да CC BY-SA 4.0 бойынша ұсынылады.", ru: "Слой «Активные разломы» включает линии GEM и поэтому также распространяется на условиях CC BY-SA 4.0." },
    "src.comcatSnap": { en: "Events of magnitude 3.0 and greater in the Kazakhstan region, 1 January 1900 to 26 November 2026. Snapshot downloaded 27 November 2026.", kk: "Қазақстан өңіріндегі магнитудасы 3,0 және одан жоғары оқиғалар, 1900 жылғы 1 қаңтардан 2026 жылғы 26 қарашаға дейін. Көшірме 2026 жылғы 27 қарашада жүктелген.", ru: "События магнитудой 3,0 и выше в регионе Казахстана, с 1 января 1900 года по 26 ноября 2026 года. Снимок скачан 27 ноября 2026 года." },
    "src.wbNote": { en: "The map shows the 475-year return period (10% probability of exceedance in 50 years) from the open catalog files, not the later restricted GEM 2025 model.", kk: "Картада ашық каталог файлдарынан алынған 475 жылдық қайталану кезеңі көрсетілген (50 жылда 10% асу ықтималдығы), кейінгі шектеулі GEM 2025 моделі емес.", ru: "На карте показан период повторяемости 475 лет (вероятность превышения 10% за 50 лет) по открытым файлам каталога, а не более поздняя закрытая модель GEM 2025." },
    "src.notNav": { en: "Not for navigation.", kk: "Навигацияға арналмаған.", ru: "Не для навигации." },
    "src.subsoilPlatform": { en: "Unified Subsoil Use Platform (licences and subsoil use):", kk: "Жер қойнауын пайдаланудың бірыңғай платформасы (лицензиялар мен жер қойнауын пайдалану):", ru: "Единая платформа недропользования (лицензии и недропользование):" },
    "src.pugfnFrom": { en: "PUGFN (oil, gas, uranium), from the same platform:", kk: "PUGFN (мұнай, газ, уран), сол платформадан:", ru: "ПУГФН (нефть, газ, уран) с той же платформы:" },
    "src.contractsMap": { en: "contracts map", kk: "келісімшарттар картасы", ru: "карта контрактов" },
    "src.nedra": { en: "Geological maps listed on", kk: "Геологиялық карталар тізімі:", ru: "Геологические карты на" },
    "src.terrain": { en: "Kazakhstan 15 m bare-earth terrain: Google GEM-15 v1.1 (This dataset is produced by Google, CC BY 4.0), void-filled and border-blended with Copernicus DEM GLO-30 (ESA). Outside Kazakhstan and at global zooms: Mapzen / AWS Terrain Tiles via AWS Open Data (USGS SRTM, GMTED2010, NOAA ETOPO1).", kk: "Қазақстанның 15 м жер бедері: Google GEM-15 v1.1 (This dataset is produced by Google, CC BY 4.0), бос орындар мен шекаралар Copernicus DEM GLO-30 (ESA) деректерімен толықтырылған. Қазақстаннан тыс және жаһандық масштабта: AWS Open Data арқылы Mapzen / AWS Terrain Tiles (USGS SRTM, GMTED2010, NOAA ETOPO1).", ru: "Рельеф Казахстана 15 м: Google GEM-15 v1.1 (This dataset is produced by Google, CC BY 4.0) с заполнением пропусков и сшивкой границ по Copernicus DEM GLO-30 (ESA). За пределами Казахстана и на обзорных масштабах: Mapzen / AWS Terrain Tiles через AWS Open Data (USGS SRTM, GMTED2010, NOAA ETOPO1)." },
    "contrib.h1": { en: "Contribute", kk: "Үлес қосу", ru: "Участие" },
    "contrib.lead": { en: "You can add a map to this project, or ask for one to be taken down.", kk: "Жобаға карта қоса аласыз немесе картаны алып тастауды сұрай аласыз.", ru: "Вы можете добавить карту в проект или попросить убрать её." },
    "contrib.hIndiv": { en: "Individuals", kk: "Жеке адамдар", ru: "Частные лица" },
    "contrib.indiv": { en: "If you have the right to share a map, submit it with the Donate maps form. Each submission is reviewed before it is added.", kk: "Картаны бөлісуге құқығыңыз болса, оны «Карта ұсыну» формасы арқылы жіберіңіз. Әр ұсыныс қосылмас бұрын қаралады.", ru: "Если вы вправе передать карту, отправьте её через форму «Предложить карту». Каждая заявка рассматривается до включения." },
    "contrib.hInst": { en: "Institutions", kk: "Мекемелер", ru: "Организации" },
    "contrib.inst": { en: "Mining companies, geological surveys, and other institutions may contribute maps or datasets. Work that is included will be credited. Use the same form and name the institution in the note.", kk: "Кен компаниялары, геологиялық қызметтер және басқа мекемелер карта немесе деректер жиынын ұсына алады. Қабылданған жұмысқа сілтеме беріледі. Сол форманы пайдаланып, ескертпеде мекеме атауын көрсетіңіз.", ru: "Горные компании, геологические службы и другие организации могут передавать карты и наборы данных. Включённые материалы будут указаны с атрибуцией. Используйте ту же форму и назовите организацию в примечании." },
    "contrib.hCopy": { en: "Copyright", kk: "Авторлық құқық", ru: "Авторские права" },
    "contrib.copy": { en: "If you hold rights in a map or dataset on this site and believe it should not be shown, please write through the form. It will be removed on request.", kk: "Егер осы сайттағы картаға немесе деректер жиынына құқығыңыз болса және оны көрсетуге болмайды деп санасаңыз, форма арқылы жазыңыз. Өтініш бойынша алып тасталады.", ru: "Если вы обладаете правами на карту или набор данных на этом сайте и считаете, что их не следует показывать, напишите через форму. По просьбе материал будет удалён." },
    "code.h1": { en: "Open source", kk: "Ашық код", ru: "Исходный код" },
    "code.lead": { en: "The code that runs this site is public. The map data are hosted separately.", kk: "Осы сайтты басқаратын код ашық. Карта деректері бөлек сақталады.", ru: "Код, на котором работает сайт, открыт. Данные карт хранятся отдельно." },
    "code.cta": { en: "View the code on GitHub", kk: "Кодты GitHub-та қарау", ru: "Смотреть код на GitHub" },
    "authors.h1": { en: "Authors", kk: "Авторлар", ru: "Авторы" },
    "authors.thanks": { en: "Many thanks to contributors:", kk: "Үлес қосқандарға көп рақмет:", ru: "Большое спасибо участникам:" },
    "authors.others": { en: "and others.", kk: "және басқалар.", ru: "и другим." },
    "note.activeFaults": { en: "Dashed lines are inferred or uncertain traces. The layer includes GEM traces and is offered under CC BY-SA 4.0.", kk: "Үзік сызықтар: болжанған немесе сенімсіз трассалар. Қабатта GEM сызықтары бар, ол CC BY-SA 4.0 бойынша ұсынылады.", ru: "Пунктир: предполагаемые или неуверенные линии. Слой включает трассы GEM и распространяется на условиях CC BY-SA 4.0." },
    "note.quakes": { en: "Circle size shows magnitude. USGS ComCat snapshot, 27 November 2026.", kk: "Шеңбер мөлшері магнитуданы көрсетеді. USGS ComCat көшірмесі, 27 қараша 2026.", ru: "Размер кружка показывает магнитуду. Снимок USGS ComCat, 27 ноября 2026 года." },
    "ramp.pga": { en: "Peak ground acceleration, 475-year return period", kk: "Жер бетінің ең жоғары үдеуі, 475 жылдық қайталану кезеңі", ru: "Пиковое ускорение грунта, период повторяемости 475 лет" },
    "ramp.emag": { en: "Magnetic anomaly, upward continued to 4 km", kk: "Магниттік аномалия, 4 км-ге көтеріліп жалғастырылған", ru: "Магнитная аномалия, пересчитанная на высоту 4 км" },
    "dir.N": { en: "N", kk: "С", ru: "С" },
    "dir.S": { en: "S", kk: "О", ru: "Ю" },
    "dir.E": { en: "E", kk: "Ш", ru: "В" },
    "dir.W": { en: "W", kk: "Б", ru: "З" },
    "sketch.tab.layers": { en: "Layers", kk: "Қабаттар", ru: "Слои" },
    "sketch.layer": { en: "Layer", kk: "Қабат", ru: "Слой" },
    "sketch.layerShow": { en: "Show layer", kk: "Қабатты көрсету", ru: "Показать слой" },
    "sketch.layerHide": { en: "Hide layer", kk: "Қабатты жасыру", ru: "Скрыть слой" },
    "sketch.layerRename": { en: "Rename layer", kk: "Қабатты қайта атау", ru: "Переименовать слой" },
    "sketch.layerDelete": { en: "Delete layer", kk: "Қабатты жою", ru: "Удалить слой" },
    "sketch.layerDeleteLast": { en: "Keep at least one layer", kk: "Кемінде бір қабат қалсын", ru: "Нужен хотя бы один слой" },
    "sketch.layerDeleteConfirm": { en: "Delete?", kk: "Жою керек пе?", ru: "Удалить?" },
    "sketch.layerAdd": { en: "New layer", kk: "Жаңа қабат", ru: "Новый слой" },
    "sketch.layerMoveUp": { en: "Move up", kk: "Жоғары жылжыту", ru: "Переместить вверх" },
    "sketch.layerMoveDown": { en: "Move down", kk: "Төмен жылжыту", ru: "Переместить вниз" },
    "sketch.layerOpacity": { en: "Opacity", kk: "Мөлдірлік", ru: "Непрозрачность" },
    "sketch.fill": { en: "Fill", kk: "Бояу", ru: "Заливка" },
    "sketch.fillNone": { en: "No fill", kk: "Бояусыз", ru: "Без заливки" },
    "sketch.tab.export": { en: "Export", kk: "Экспорт", ru: "Экспорт" },
    "sketch.export.geojson": { en: "Export GeoJSON", kk: "GeoJSON экспорттау", ru: "Экспорт GeoJSON" },
    "sketch.export.kml": { en: "Export KML", kk: "KML экспорттау", ru: "Экспорт KML" },
    "sketch.import": { en: "Import", kk: "Импорт", ru: "Импорт" },
    "sketch.onlyVisible": { en: "Only visible layers", kk: "Тек көрінетін қабаттар", ru: "Только видимые слои" },
    "sketch.importCount": { en: "Imported {n} features", kk: "{n} нысан импортталды", ru: "Импортировано объектов: {n}" },
    "sketch.importError": { en: "Could not import file", kk: "Файлды импорттау мүмкін болмады", ru: "Не удалось импортировать файл" },
    "sketch.exportEmpty": { en: "Nothing to export", kk: "Экспорттауға ештеңе жоқ", ru: "Нечего экспортировать" },
    "tool.offline": { en: "Offline", kk: "Офлайн", ru: "Офлайн" },
    "offline.title": { en: "Offline", kk: "Офлайн", ru: "Офлайн" },
    "offline.save": { en: "Save this area", kk: "Осы аймақты сақтау", ru: "Сохранить эту область" },
    "offline.clear": { en: "Clear offline data", kk: "Офлайн деректерді өшіру", ru: "Удалить офлайн-данные" }
  };

  var current = 'en';
  var listeners = [];

  function normalize(v) {
    v = String(v || '').toLowerCase().replace('_', '-');
    if (v === 'kz') v = 'kk';
    var short = v.split('-')[0];
    return LANGS[short] ? short : null;
  }

  function t(key, vars) {
    var row = STR[key];
    var s = (row && (row[current] || row.en)) || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.split('{' + k + '}').join(String(vars[k]));
      });
    }
    return s;
  }

  function pick(obj, field) {
    if (!obj) return '';
    var langField = field + '_' + current;
    if (current !== 'en' && obj[langField]) return obj[langField];
    var alt = current !== 'en' ? obj['name_' + current] : null;
    if (field === 'title' && current !== 'en' && obj['name_' + current]) return obj['name_' + current];
    return obj[field] || obj.name || '';
  }

  var LEG_TR = {
    "Au+Ag deposits": { kk: "Au+Ag кен орындары", ru: "Месторождения Au+Ag" },
    "Cu deposits": { kk: "Cu кен орындары", ru: "Месторождения Cu" },
    "Pb+Zn+Ba deposits": { kk: "Pb+Zn+Ba кен орындары", ru: "Месторождения Pb+Zn+Ba" },
    "Non-metallic (phosphate, fluorite, aluminium, alunite, diamond or strontium) deposits": {
      kk: "Бейметалл кен орындары (фосфорит, флюорит, алюминий, алунит, алмас, стронций)",
      ru: "Неметаллические месторождения (фосфориты, флюорит, алюминий, алунит, алмазы, стронций)"
    },
    "Fe+Mn deposits": { kk: "Fe+Mn кен орындары", ru: "Месторождения Fe+Mn" },
    "U deposits": { kk: "U кен орындары", ru: "Месторождения U" },
    "Mo deposits": { kk: "Mo кен орындары", ru: "Месторождения Mo" },
    "W deposits": { kk: "W кен орындары", ru: "Месторождения W" },
    "Ta+Nb+REE+Be+Zr+Li deposits": { kk: "Ta+Nb+REE+Be+Zr+Li кен орындары", ru: "Месторождения Ta+Nb+REE+Be+Zr+Li" },
    "Ni+Co deposits": { kk: "Ni+Co кен орындары", ru: "Месторождения Ni+Co" },
    "Sn deposits": { kk: "Sn кен орындары", ru: "Месторождения Sn" },
    "Ti deposits": { kk: "Ti кен орындары", ru: "Месторождения Ti" },
    "Sb+Hg+As deposits": { kk: "Sb+Hg+As кен орындары", ru: "Месторождения Sb+Hg+As" },
    "Cr deposits": { kk: "Cr кен орындары", ru: "Месторождения Cr" },
    "V deposits": { kk: "V кен орындары", ru: "Месторождения V" },
    "Industrial": { kk: "Өнеркәсіптік минералдар", ru: "Индустриальные минералы" },
    "Other": { kk: "Басқа", ru: "Прочие" },
    "Major fault, proven": { kk: "Ірі жарылым, анықталған", ru: "Крупный разлом, установленный" },
    "Major fault, covered by young sediments (geophysical data)": {
      kk: "Ірі жарылым, жас шөгінділермен жабылған (геофизика деректері)",
      ru: "Крупный разлом, перекрытый молодыми отложениями (геофизические данные)"
    },
    "Other fault, proven": { kk: "Басқа жарылым, анықталған", ru: "Прочий разлом, установленный" },
    "Other fault, inferred": { kk: "Басқа жарылым, болжамды", ru: "Прочий разлом, предполагаемый" },
    "Other fault, covered by young sediments (geophysical data)": {
      kk: "Басқа жарылым, жас шөгінділермен жабылған (геофизика деректері)",
      ru: "Прочий разлом, перекрытый молодыми отложениями (геофизические данные)"
    },
    "Strike-slip fault, proven": { kk: "Ығыспа жарылым, анықталған", ru: "Сдвиговый разлом, установленный" }
  };

  var OCR_FIXES = [
    ["Lower Carbiniferous", "Lower Carboniferous"],
    ["(Q.hz)", "(Q2hz)"],
    ["(N,m)", "(N1m)"],
    ["(N;s)", "(N1s)"],
    ["(N,?)", "(N1?)"],
    ["(D,-Dzef)", "(D1-D2ef)"],
    ["(Q,b)", "(Q1b)"],
    ["(P12)", "(P2 1-2)"],
    ["(D,2v-D3)", "(D2gv-D3)"],
    ["(D2v-fm)", "(D2gv-fm)"],
    ["(D2v-f)", "(D2gv-f)"],
    ["(D2v-f) Middle", "(D2gv-f). Middle"],
    ["Middle Devonian (?) (D,?)", "Middle Devonian (?) (D2?)"],
    ["(D2ef-2v)", "(D2ef-gv)"],
    ["(N2-Q,)", "(N2-Q1)"],
    ["(C,t2)", "(C1t2)"],
    ["(C,t,)", "(C1t1)"],
    ["(Kzk-st)", "(K2k-st)"],
    ["(K,?)", "(K1?)"],
    ["(+O)", "(C-O)"],
    ["(C 3-O?)", "(C3-O?)"],
    ["(C 3-O2)", "(C3-O2)"],
    ["(C 3-O,)", "(C3-O1)"],
    ["(C 2-O)", "(C2-O)"],
    ["(C 2-O2)", "(C2-O2)"],
    ["(C 2-O,)", "(C2-O1)"],
    ["(C 2-O,?)", "(C2-O1?)"],
    ["(C,-O2)", "(C1-O2)"],
    ["(C -O2)", "(C-O2)"],
    ["(C,V2-3)", "(C1v2-3)"],
    ["(C,V1-2)", "(C1v1-2)"],
    ["(C,V1)", "(C1v1)"],
    ["(C,V3-s)", "(C1v3-s)"],
    ["(C,V2-s)", "(C1v2-s)"],
    ["Upper Ordovician (?) (O,?)", "Upper Ordovician (?) (O3?)"],
    ["(C,t2-V2)", "(C1t2-v2)"],
    ["(C;t2-V2?)", "(C1t2-v2?)"],
    ["(C;t2-V;)", "(C1t2-v1)"],
    ["(C,t-v)", "(C1t-v)"],
    ["(C,t-v?)", "(C1t-v?)"],
    ["(C,t-V 2)", "(C1t-v2)"],
    ["(lower part C,t-s')", "(lower part C1t-s1)"],
    ["Lower Devonian (?) (D,?)", "Lower Devonian (?) (D1?)"],
    ["(Dip)", "(D1p)"],
    ["Middle Carboniferous (?) (C,?)", "Middle Carboniferous (?) (C2?)"],
    ["(N;?)", "(N1?)"],
    ["(P 3+N,)", "(P3+N1)"],
    ["(P 3-N,)", "(P3-N1)"],
    ["(P3-Ni)", "(P3-N1)"],
    ["(P3-N\u2019)", "(P3-N1)"],
    ["(P3-N')", "(P3-N1)"],
    ["(C,s?)", "(C1s?)"],
    ["(N,?p)", "(N2p)"],
    ["(D,2v 2)", "(D2gv2)"],
    ["(PR,?)", "(PR1?)"],
    ["(N?-3)", "(N1 2-3)"],
    ["Middle Ordovician (?) (O,?)", "Middle Ordovician (?) (O2?)"],
    ["(Cs-P)", "(C3-P)"],
    ["(C3-Pi)", "(C3-P1)"],
    ["(C2-P,)", "(C2-P1)"],
    ["(C,-P2)", "(C1-P2)"],
    ["(C,-P,)", "(C1-P1)"],
    ["(C,-P,?)", "(C1-P1?)"],
    ["Upper Carboniferous (?) (C?)", "Upper Carboniferous (?) (C3?)"],
    ["Kungurian (P,k) Badam (P?bd) and Shurabsai (P?sr) formations", "Kungurian (P1k), Badam (P1bd) and Shurabsai (P1sr) formations"],
    ["(Os-S,)", "(O3-S1)"],
    ["(O2-S,)", "(O2-S1)"],
    ["Middle Riphean (?) (R,?)", "Middle Riphean (?) (R2?)"],
    ["Lower Ordovician (?) (O,?)", "Lower Ordovician (?) (O1?)"],
    ["(V-C,?)", "(V-C1?)"],
    ["(V?-C,?)", "(V?-C1?)"],
    ["Upper Silurian (?) (S,?)", "Upper Silurian (?) (S2?)"],
    ["(Szld-p)", "(S2ld-p)"],
    ["(S,?bd)", "(S2bd)"],
    ["Lower Cambrian (?) (C,?)", "Lower Cambrian (?) (C1?)"],
    ["(Cv-b,)", "(C1v-b1)"],
    ["(Ct-m,)", "(C1t-m1)"],
    ["(Cs-b)", "(C1s-b)"],
    ["(Cv2-b)", "(C1v2-b)"],
    ["(Cv-m)", "(C1v-m)"],
    ["(Cv-b)", "(C1v-b)"],
    ["(Ct-b)", "(C1t-b)"],
    ["(K, d+P1)", "(K2d+P1)"],
    ["(S-D,)", "(S-D1)"],
    ["(S-D,?)", "(S-D1?)"],
    ["Upper Silurian - Upper Devonian (S-D3)", "Upper Silurian - Upper Devonian (S2-D3)"],
    ["(S2-D,)", "(S2-D1)"],
    ["(S2p-D,)", "(S2p-D1)"],
    ["(S2p-D,l)", "(S2p-D1l)"],
    ["(S2-D,l)", "(S2-D1l)"],
    ["(S,-Ds)", "(S1-D3)"],
    ["(S,-D3?)", "(S1-D3?)"],
    ["(S,-D2)", "(S1-D2)"],
    ["Lower Silurian - Middle Devonian (?) (S,-D,?)", "Lower Silurian - Middle Devonian (?) (S1-D2?)"],
    ["(S,-D,)", "(S1-D1)"],
    ["Lower Carboniferous (?) (C,?)", "Lower Carboniferous (?) (C1?)"],
    ["Bajocian (J,b)", "Bajocian (J2b)"],
    ["(C 2?)", "(C2?)"],
    ["(Ol?)", "(O2l?)"],
    ["(S;l3)", "(S1l3)"],
    ["Asselian (P,a). Oyasai Formations (Plos)", "Asselian (P1a). Oyasai Formation (P1os)"],
    ["(P,-T3)", "(P1-T3)"],
    ["(P,-T2)", "(P1-T2)"],
    ["Bashkirian (?) (C,b?)", "Bashkirian (?) (C2b?)"],
    ["Lower Moscovian (C2-m,) Lower Moscovian (?) (C2-m,?)", "Lower Moscovian (C2m1). Lower Moscovian (?) (C2m1?)"],
    ["Toarcian- Bajocian", "Toarcian - Bajocian"]
  ];

  function cleanLegendLabel(s) {
    if (!s || (s.indexOf('(') < 0 && s.indexOf('Carbiniferous') < 0 && s.indexOf('Toarcian-') < 0)) return s;
    for (var i = 0; i < OCR_FIXES.length; i++) {
      if (s.indexOf(OCR_FIXES[i][0]) >= 0) s = s.split(OCR_FIXES[i][0]).join(OCR_FIXES[i][1]);
    }
    return s;
  }

  var GEO1967_TR = null;
  var geo1967Loading = false;

  function ensureGeo1967(lang) {
    if (lang !== 'kk' && lang !== 'ru') return;
    if (GEO1967_TR || geo1967Loading || typeof fetch !== 'function') return;
    geo1967Loading = true;
    fetch('/geo1967-i18n.json?v=1')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        geo1967Loading = false;
        if (!d) return;
        GEO1967_TR = d;
        if (current === 'kk' || current === 'ru') {
          listeners.forEach(function (fn) { try { fn(current); } catch (e) {} });
        }
      })
      .catch(function () { geo1967Loading = false; });
  }

  function pickLegend(entry) {
    if (!entry) return '';
    if (current !== 'en' && entry['l_' + current]) return cleanLegendLabel(entry['l_' + current]);
    var raw = entry.l || entry.label || '';
    if (current !== 'en' && LEG_TR[raw] && LEG_TR[raw][current]) return LEG_TR[raw][current];
    var cleaned = cleanLegendLabel(raw);
    if (current !== 'en') {
      if (GEO1967_TR && GEO1967_TR[cleaned] && GEO1967_TR[cleaned][current]) return GEO1967_TR[cleaned][current];
      ensureGeo1967(current);
    }
    return cleaned;
  }

  function apply(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var attr = el.getAttribute('data-i18n-attr');
      var val = t(key);
      if (attr) el.setAttribute(attr, val);
      else el.textContent = val;
    });
    root.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    root.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    root.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });
  }

  var SPA_PAGES = { '/': 1, '/about': 1, '/about/made': 1, '/about/geology': 1, '/about/maps': 1, '/sources': 1, '/contribute': 1, '/open-source': 1, '/authors': 1 };
  var LANG_PATH = /^\/(ru|kk)(?=\/|$)/;

  function publicSite() {
    return !!(global.ATLAS_SITE && global.ATLAS_SITE.mode === 'public');
  }

  function barePath(p) {
    p = String(p || '/').replace(LANG_PATH, '') || '/';
    if (p.length > 1) p = p.replace(/\/+$/, '');
    return p || '/';
  }

  // The public site has real language URLs (/ru/, /kk/). Elsewhere the language stays in ?lang=.
  function writeParam(lang) {
    try {
      var u = new URL(location.href);
      if (publicSite() && SPA_PAGES[barePath(u.pathname)]) {
        var rest = u.pathname.replace(LANG_PATH, '') || '/';
        u.pathname = (lang === 'en' ? '' : '/' + lang) + rest;
        u.searchParams.delete('lang');
      } else {
        u.searchParams.set('lang', lang);
      }
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }

  function syncSwitch() {
    document.querySelectorAll('.lang-switch [data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === current));
    });
  }

  function setLang(lang, opts) {
    lang = normalize(lang) || 'en';
    current = lang;
    try { localStorage.setItem(STORAGE, lang); } catch (e) {}
    document.documentElement.lang = lang === 'kk' ? 'kk' : lang;
    if (!opts || opts.updateUrl !== false) writeParam(lang);
    apply(document);
    syncSwitch();
    var north = document.querySelector('#map-north text');
    if (north) north.textContent = t('dir.N');
    ensureGeo1967(lang);
    listeners.forEach(function (fn) { try { fn(lang); } catch (e) {} });
  }

  function detect() {
    try {
      var pm = LANG_PATH.exec(location.pathname);
      if (pm && publicSite()) return { lang: pm[1], persist: true, url: false };
    } catch (e) {}
    try {
      var q = new URLSearchParams(location.search).get('lang');
      var fromQ = normalize(q);
      if (fromQ) return { lang: fromQ, persist: true, url: true };
    } catch (e) {}
    try {
      var stored = normalize(localStorage.getItem(STORAGE));
      if (stored) return { lang: stored, persist: false, url: false };
    } catch (e) {}
    try {
      var nav = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
      for (var i = 0; i < nav.length; i++) {
        var n = normalize(nav[i]);
        if (n === 'ru' || n === 'kk') return { lang: n, persist: true, url: true };
      }
    } catch (e) {}
    return { lang: 'en', persist: true, url: false };
  }

  function onChange(fn) { listeners.push(fn); }

  function placeNav() {
    var menu = document.getElementById('site-nav');
    var bar = document.querySelector('.topbar');
    var donate = document.getElementById('donate-btn');
    var play = document.getElementById('play-btn');
    var toggle = document.getElementById('nav-toggle');
    var lang = bar && bar.querySelector('.lang-switch');
    var logout = document.getElementById('logout-btn') || document.querySelector('a[href="/__auth/logout"]');
    if (!menu || !donate || !play || !bar) return;
    var phone = window.matchMedia && window.matchMedia('(max-width:700px)').matches;
    if (phone) {
      if (donate.parentNode !== menu) menu.appendChild(donate);
      if (logout && logout.parentNode !== menu) menu.appendChild(logout);
      if (lang && lang.parentNode !== menu) menu.appendChild(lang);
    } else {
      menu.classList.remove('open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      if (donate.parentNode !== bar || donate.nextElementSibling !== play) bar.insertBefore(donate, play);
      if (logout && logout.parentNode) bar.insertBefore(logout, toggle || menu);
      if (lang && lang.parentNode !== bar) bar.appendChild(lang);
    }
  }

  function initNav() {
    var toggle = document.getElementById('nav-toggle');
    var nav = document.getElementById('site-nav');
    placeNav();
    if (window.matchMedia) {
      var mq = window.matchMedia('(max-width:700px)');
      if (mq.addEventListener) mq.addEventListener('change', placeNav);
      else if (mq.addListener) mq.addListener(placeNav);
    }
    if (toggle && nav) {
      function close() {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
      toggle.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = !nav.classList.contains('open');
        nav.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
      });
      document.addEventListener('click', function (e) {
        if (!nav.contains(e.target) && e.target !== toggle) close();
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }
    document.querySelectorAll('.lang-switch [data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });
  }

  var found = detect();
  current = found.lang;
  try { if (found.persist) localStorage.setItem(STORAGE, current); } catch (e) {}
  document.documentElement.lang = current === 'kk' ? 'kk' : current;
  ensureGeo1967(current);
  if (found.url) writeParam(current);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { apply(document); syncSwitch(); initNav(); });
  } else {
    apply(document); syncSwitch(); initNav();
  }

  global.atlasI18n = { t: t, pick: pick, pickLegend: pickLegend, lang: function () { return current; }, setLang: setLang, apply: apply, onChange: onChange, STR: STR };
})(window);

