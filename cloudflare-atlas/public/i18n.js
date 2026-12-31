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
    "obs.step1": { en: "Name, type and location", kk: "Атауы, түрі және орны", ru: "Название, тип и место" },
    "obs.step2": { en: "Photos", kk: "Фотосуреттер", ru: "Фотографии" },
    "obs.step3": { en: "Observations", kk: "Бақылаулар", ru: "Наблюдения" },
    "obs.step4": { en: "Interpretation", kk: "Түсіндірме", ru: "Интерпретация" },
    "obs.step5": { en: "About you", kk: "Сіз туралы", ru: "О вас" },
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
    "layer.digitized200k": { en: "Digitized geology 1:200k (beta)", kk: "Цифрланған геология 1:200 000 (бета)", ru: "Оцифрованная геология 1:200 000 (бета)" },
    "layer.digitized200kFaults": { en: "Digitized faults 1:200k (beta)", kk: "Цифрланған жарылымдар 1:200 000 (бета)", ru: "Оцифрованные разломы 1:200 000 (бета)" },
    "digitized200k.age": { en: "Age", kk: "Жасы", ru: "Возраст" },
    "digitized200k.suite": { en: "Suite", kk: "Свита", ru: "Свита" },
    "digitized200k.sheet": { en: "Sheet", kk: "Парақ", ru: "Лист" },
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

  // Display-only cleanup of the 1:1.5M geological map. Source data and translation keys stay unchanged.
  // GEO1967_DISPLAY_START
  var GEO1967_DISPLAY = {
    "Upper Cretaceous / Upper Cretaceous (lower part)": {
      "en": "Upper Cretaceous, including lower part",
      "ru": "Верхний мел, включая нижнюю часть",
      "kk": "Жоғарғы бор, төменгі бөлігін қоса",
      "before": {
        "ru": "Верхний мел / Верхний мел (нижняя часть)",
        "kk": "Жоғарғы бор / Жоғарғы бор (төменгі бөлігі)"
      }
    },
    "Upper Eocene / Middle - Upper Eocene": {
      "en": "Middle - Upper Eocene",
      "ru": "Средний - верхний эоцен",
      "kk": "Ортаңғы - жоғарғы эоцен",
      "before": {
        "ru": "Верхний эоцен / Средний - верхний эоцен",
        "kk": "Жоғарғы эоцен / Ортаңғы - жоғарғы эоцен"
      }
    },
    "Miocene. Miocene (?) (N1?)": {
      "en": "Miocene (N1?)",
      "ru": "Миоцен (N1?)",
      "kk": "Миоцен (N1?)",
      "before": {
        "ru": "Миоцен. Миоцен (?) (N1?)",
        "kk": "Миоцен. Миоцен (?) (N1?)"
      },
      "raw": [
        "Miocene. Miocene (?) (N,?)"
      ],
      "previous": {
        "en": "Miocene, partly uncertain (N1?)",
        "ru": "Миоцен, возраст частично под вопросом (N1?)",
        "kk": "Миоцен, жасы ішінара күмәнді (N1?)"
      }
    },
    "Lower - Middle Devonian. Pragian and Eifelian (Dp+ef). Lower Devonian - Eifelian (D1-D2ef)": {
      "en": "Lower - Middle Devonian: Pragian and Eifelian (Dp+ef); Lower Devonian - Eifelian (D1-D2ef)",
      "ru": "Нижний - средний девон: Пражский и Эйфельский ярусы (Dp+ef); нижний девон - Эйфельский ярус (D1-D2ef)",
      "kk": "Төменгі - ортаңғы девон: Прага және Эйфель жікқабаттары (Dp+ef); төменгі девон - Эйфель жікқабаты (D1-D2ef)",
      "before": {
        "ru": "Нижний - средний девон. Пражский ярус и Эйфельский ярус (Dp+ef). Нижний девон - Эйфельский ярус (D1-D2ef)",
        "kk": "Төменгі - ортаңғы девон. Прага жікқабаты және Эйфель жікқабаты (Dp+ef). Төменгі девон - Эйфель жікқабаты (D1-D2ef)"
      },
      "raw": [
        "Lower - Middle Devonian. Pragian and Eifelian (Dp+ef). Lower Devonian - Eifelian (D,-Dzef)"
      ]
    },
    "Lower - Middle Eocene. Lower and Middle Eocene (P2 1-2)": {
      "en": "Lower - Middle Eocene (P2 1-2)",
      "ru": "Нижний - средний эоцен (P2 1-2)",
      "kk": "Төменгі - ортаңғы эоцен (P2 1-2)",
      "before": {
        "ru": "Нижний - средний эоцен. Нижний и средний эоцен (P2 1-2)",
        "kk": "Төменгі - ортаңғы эоцен. Төменгі және ортаңғы эоцен (P2 1-2)"
      },
      "raw": [
        "Lower - Middle Eocene. Lower and Middle Eocene (P12)"
      ]
    },
    "Middle - Upper Devonian. Givetian - Upper Devonian (D2gv-D3). Givetian - Famennian (D2gv-fm). Givetian - Frasnian (D2gv-f) Middle Devonian. Middle Devonian (?) (D2?). Eifelian - Givetian (D2ef-gv)": {
      "en": "Middle - Upper Devonian: Givetian - Frasnian (D2gv-f); Givetian - Famennian (D2gv-fm); Givetian - Upper Devonian (D2gv-D3). Middle Devonian (D2?); Eifelian - Givetian (D2ef-gv)",
      "ru": "Средний - верхний девон: Живетский ярус - Франский ярус (D2gv-f); Живетский ярус - Фаменский ярус (D2gv-fm); Живетский ярус - верхний девон (D2gv-D3). Средний девон (D2?); Эйфельский ярус - Живетский ярус (D2ef-gv)",
      "kk": "Ортаңғы - жоғарғы девон: Живет жікқабаты - Фран жікқабаты (D2gv-f); Живет жікқабаты - Фамен жікқабаты (D2gv-fm); Живет жікқабаты - жоғарғы девон (D2gv-D3). Ортаңғы девон (D2?); Эйфель жікқабаты - Живет жікқабаты (D2ef-gv)",
      "before": {
        "ru": "Средний - верхний девон. Живетский ярус - Верхний девон (D2gv-D3). Живетский ярус - Фаменский ярус (D2gv-fm). Живетский ярус - Франский ярус (D2gv-f) Средний девон. Средний девон (?) (D2?). Эйфельский ярус - Живетский ярус (D2ef-gv)",
        "kk": "Ортаңғы - жоғарғы девон. Живет жікқабаты - Жоғарғы девон (D2gv-D3). Живет жікқабаты - Фамен жікқабаты (D2gv-fm). Живет жікқабаты - Фран жікқабаты (D2gv-f) Ортаңғы девон. Ортаңғы девон (?) (D2?). Эйфель жікқабаты - Живет жікқабаты (D2ef-gv)"
      },
      "raw": [
        "Middle - Upper Devonian. Givetian - Upper Devonian (D,2v-D3). Givetian - Famennian (D2v-fm). Givetian - Frasnian (D2v-f) Middle Devonian. Middle Devonian (?) (D,?). Eifelian - Givetian (D2ef-2v)"
      ],
      "previous": {
        "en": "Middle - Upper Devonian: from Givetian to Frasnian (D2gv-f), Famennian (D2gv-fm) or Upper Devonian (D2gv-D3); Middle Devonian, partly uncertain (D2?); Eifelian - Givetian (D2ef-gv)",
        "ru": "Средний - верхний девон: от Живетского яруса до Франского яруса (D2gv-f), Фаменского яруса (D2gv-fm) или верхнего девона (D2gv-D3); средний девон, возраст частично под вопросом (D2?); Эйфельский ярус - Живетский ярус (D2ef-gv)",
        "kk": "Ортаңғы - жоғарғы девон: Живет жікқабатынан Фран жікқабатына (D2gv-f), Фамен жікқабатына (D2gv-fm) немесе жоғарғы девонға (D2gv-D3) дейін; ортаңғы девон, жасы ішінара күмәнді (D2?); Эйфель жікқабаты - Живет жікқабаты (D2ef-gv)"
      }
    },
    "Tournaisian. Upper Tournaisian (C1t2). Lower Tournaisian (C1t1)": {
      "en": "Lower Tournaisian (C1t1); Upper Tournaisian (C1t2)",
      "ru": "Нижний турне (C1t1); верхний турне (C1t2)",
      "kk": "Төменгі турне (C1t1); жоғарғы турне (C1t2)",
      "before": {
        "ru": "Турнейский ярус. Верхний турне (C1t2). Нижний турне (C1t1)",
        "kk": "Турне жікқабаты. Жоғарғы турне (C1t2). Төменгі турне (C1t1)"
      },
      "raw": [
        "Tournaisian. Upper Tournaisian (C,t2). Lower Tournaisian (C,t,)"
      ],
      "previous": {
        "en": "Tournaisian, lower and upper parts (C1t1, C1t2)",
        "ru": "Турнейский ярус, нижняя и верхняя части (C1t1, C1t2)",
        "kk": "Турне жікқабаты, төменгі және жоғарғы бөліктері (C1t1, C1t2)"
      }
    },
    "Lower Cretaceous. Lower Cretaceous (?) (K1?) / Lower Cretaceous (lower part)": {
      "en": "Lower Cretaceous (K1?); Lower Cretaceous, lower part",
      "ru": "Нижний мел (K1?); нижний мел, нижняя часть",
      "kk": "Төменгі бор (K1?); төменгі бор, төменгі бөлігі",
      "before": {
        "ru": "Нижний мел. Нижний мел (?) (K1?) / Нижний мел (нижняя часть)",
        "kk": "Төменгі бор. Төменгі бор (?) (K1?) / Төменгі бор (төменгі бөлігі)"
      },
      "raw": [
        "Lower Cretaceous. Lower Cretaceous (?) (K,?) / Lower Cretaceous (lower part)"
      ],
      "previous": {
        "en": "Lower Cretaceous, including lower part; partly uncertain (K1?)",
        "ru": "Нижний мел, включая нижнюю часть; возраст частично под вопросом (K1?)",
        "kk": "Төменгі бор, төменгі бөлігін қоса; жасы ішінара күмәнді (K1?)"
      }
    },
    "Cambrian - Ordovician. Cambrian and Ordovician (C-O). Upper Cambrian - Ordovician (?) (C3-O?). Upper Cambrian - Middle Ordovician (C3-O2). Upper Cambrian - Lower Ordovician (C3-O1). Middle Cambrian - Ordovician (C2-O). Middle Cambrian - Middle Ordovician (C2-O2). Middle Cambrian - Lower Ordovician (C2-O1). Middle Cambrian - Lower Ordovician (?) (C2-O1?). Lower Cambrian - Middle Ordovician (C1-O2). Cambrian - Middle Ordovician (C-O2)": {
      "en": "Cambrian - Ordovician (C-O); Cambrian - Middle Ordovician (C-O2); Lower Cambrian - Middle Ordovician (C1-O2); Middle Cambrian - Lower Ordovician (C2-O1, C2-O1?); Middle Cambrian - Middle Ordovician (C2-O2); Middle Cambrian - Ordovician (C2-O); Upper Cambrian - Lower Ordovician (C3-O1); Upper Cambrian - Middle Ordovician (C3-O2); Upper Cambrian - Ordovician (C3-O?)",
      "ru": "Кембрий - ордовик (C-O); кембрий - средний ордовик (C-O2); нижний кембрий - средний ордовик (C1-O2); средний кембрий - нижний ордовик (C2-O1, C2-O1?); средний кембрий - средний ордовик (C2-O2); средний кембрий - ордовик (C2-O); верхний кембрий - нижний ордовик (C3-O1); верхний кембрий - средний ордовик (C3-O2); верхний кембрий - ордовик (C3-O?)",
      "kk": "Кембрий - ордовик (C-O); кембрий - ортаңғы ордовик (C-O2); төменгі кембрий - ортаңғы ордовик (C1-O2); ортаңғы кембрий - төменгі ордовик (C2-O1, C2-O1?); ортаңғы кембрий - ортаңғы ордовик (C2-O2); ортаңғы кембрий - ордовик (C2-O); жоғарғы кембрий - төменгі ордовик (C3-O1); жоғарғы кембрий - ортаңғы ордовик (C3-O2); жоғарғы кембрий - ордовик (C3-O?)",
      "before": {
        "ru": "Кембрий - Ордовик. Кембрий и Ордовик (C-O). Верхний кембрий - Ордовик (?) (C3-O?). Верхний кембрий - Средний ордовик (C3-O2). Верхний кембрий - Нижний ордовик (C3-O1). Средний кембрий - Ордовик (C2-O). Средний кембрий - Средний ордовик (C2-O2). Средний кембрий - Нижний ордовик (C2-O1). Средний кембрий - Нижний ордовик (?) (C2-O1?). Нижний кембрий - Средний ордовик (C1-O2). Кембрий - Средний ордовик (C-O2)",
        "kk": "Кембрий - Ордовик. Кембрий және Ордовик (C-O). Жоғарғы кембрий - Ордовик (?) (C3-O?). Жоғарғы кембрий - Ортаңғы ордовик (C3-O2). Жоғарғы кембрий - Төменгі ордовик (C3-O1). Ортаңғы кембрий - Ордовик (C2-O). Ортаңғы кембрий - Ортаңғы ордовик (C2-O2). Ортаңғы кембрий - Төменгі ордовик (C2-O1). Ортаңғы кембрий - Төменгі ордовик (?) (C2-O1?). Төменгі кембрий - Ортаңғы ордовик (C1-O2). Кембрий - Ортаңғы ордовик (C-O2)"
      },
      "raw": [
        "Cambrian - Ordovician. Cambrian and Ordovician (+O). Upper Cambrian - Ordovician (?) (C 3-O?). Upper Cambrian - Middle Ordovician (C 3-O2). Upper Cambrian - Lower Ordovician (C 3-O,). Middle Cambrian - Ordovician (C 2-O). Middle Cambrian - Middle Ordovician (C 2-O2). Middle Cambrian - Lower Ordovician (C 2-O,). Middle Cambrian - Lower Ordovician (?) (C 2-O,?). Lower Cambrian - Middle Ordovician (C,-O2). Cambrian - Middle Ordovician (C -O2)"
      ],
      "previous": {
        "en": "Cambrian - Ordovician (C-O); from Lower Cambrian to Middle Ordovician (C1-O2); from Cambrian to Middle Ordovician (C-O2); from Middle Cambrian to Lower Ordovician (C2-O1; uncertain C2-O1?), Middle Ordovician (C2-O2) or Ordovician (C2-O); from Upper Cambrian to Lower Ordovician (C3-O1), Middle Ordovician (C3-O2) or Ordovician (?) (C3-O?)",
        "ru": "Кембрий - ордовик (C-O); от нижнего кембрия до среднего ордовика (C1-O2); от кембрия до среднего ордовика (C-O2); от среднего кембрия до нижнего ордовика (C2-O1; под вопросом C2-O1?), среднего ордовика (C2-O2) или ордовика (C2-O); от верхнего кембрия до нижнего ордовика (C3-O1), среднего ордовика (C3-O2) или ордовика (?) (C3-O?)",
        "kk": "Кембрий - ордовик (C-O); төменгі кембрийден ортаңғы ордовикке дейін (C1-O2); кембрийден ортаңғы ордовикке дейін (C-O2); ортаңғы кембрийден төменгі ордовикке (C2-O1; күмәнді C2-O1?), ортаңғы ордовикке (C2-O2) немесе ордовикке (C2-O) дейін. Жоғарғы кембрийден төменгі ордовикке (C3-O1), ортаңғы ордовикке (C3-O2) немесе ордовикке (?) (C3-O?) дейін"
      }
    },
    "Visean. Middle - Upper Visean (C1v2-3). Lower - Middle Visean (C1v1-2). Lower Visean (C1v1)": {
      "en": "Lower Visean (C1v1); Lower - Middle Visean (C1v1-2); Middle - Upper Visean (C1v2-3)",
      "ru": "Нижний визе (C1v1); нижний - средний визе (C1v1-2); средний - верхний визе (C1v2-3)",
      "kk": "Төменгі визе (C1v1); төменгі - ортаңғы визе (C1v1-2); ортаңғы - жоғарғы визе (C1v2-3)",
      "before": {
        "ru": "Визейский ярус. Средний - верхний визе (C1v2-3). Нижний - средний визе (C1v1-2). Нижний визе (C1v1)",
        "kk": "Визе жікқабаты. Ортаңғы - жоғарғы визе (C1v2-3). Төменгі - ортаңғы визе (C1v1-2). Төменгі визе (C1v1)"
      },
      "raw": [
        "Visean. Middle - Upper Visean (C,V2-3). Lower - Middle Visean (C,V1-2). Lower Visean (C,V1)"
      ],
      "previous": {
        "en": "Visean, lower to upper parts (C1v1, C1v1-2, C1v2-3)",
        "ru": "Визейский ярус, от нижней до верхней части (C1v1, C1v1-2, C1v2-3)",
        "kk": "Визе жікқабаты, төменгі бөлігінен жоғарғы бөлігіне дейін (C1v1, C1v1-2, C1v2-3)"
      }
    },
    "Upper Oligocene. Upper Oligocene (?) (P3?)": {
      "en": "Upper Oligocene (P3?)",
      "ru": "Верхний олигоцен (P3?)",
      "kk": "Жоғарғы олигоцен (P3?)",
      "before": {
        "ru": "Верхний олигоцен. Верхний олигоцен (?) (P3?)",
        "kk": "Жоғарғы олигоцен. Жоғарғы олигоцен (?) (P3?)"
      },
      "previous": {
        "en": "Upper Oligocene, partly uncertain (P3?)",
        "ru": "Верхний олигоцен, возраст частично под вопросом (P3?)",
        "kk": "Жоғарғы олигоцен, жасы ішінара күмәнді (P3?)"
      }
    },
    "Middle - Upper Ordovician. Middle - Upper Ordovician (?) (O2-3?)": {
      "en": "Middle - Upper Ordovician (O2-3?)",
      "ru": "Средний - верхний ордовик (O2-3?)",
      "kk": "Ортаңғы - жоғарғы ордовик (O2-3?)",
      "before": {
        "ru": "Средний - верхний ордовик. Средний - верхний ордовик (?) (O2-3?)",
        "kk": "Ортаңғы - жоғарғы ордовик. Ортаңғы - жоғарғы ордовик (?) (O2-3?)"
      },
      "previous": {
        "en": "Middle - Upper Ordovician, partly uncertain (O2-3?)",
        "ru": "Средний - верхний ордовик, возраст частично под вопросом (O2-3?)",
        "kk": "Ортаңғы - жоғарғы ордовик, жасы ішінара күмәнді (O2-3?)"
      }
    },
    "Visean - Serpukhovian. Upper Visean - Serpukhovian (C1v3-s). Middle Visean - Serpukhovian (C1v2-s)": {
      "en": "Middle Visean - Serpukhovian (C1v2-s); Upper Visean - Serpukhovian (C1v3-s)",
      "ru": "Средний визе - Серпуховский ярус (C1v2-s); верхний визе - Серпуховский ярус (C1v3-s)",
      "kk": "Ортаңғы визе - Серпухов жікқабаты (C1v2-s); жоғарғы визе - Серпухов жікқабаты (C1v3-s)",
      "before": {
        "ru": "Визейский ярус - Серпуховский ярус. Верхний визе - Серпуховский ярус (C1v3-s). Средний визе - Серпуховский ярус (C1v2-s)",
        "kk": "Визе жікқабаты - Серпухов жікқабаты. Жоғарғы визе - Серпухов жікқабаты (C1v3-s). Ортаңғы визе - Серпухов жікқабаты (C1v2-s)"
      },
      "raw": [
        "Visean - Serpukhovian. Upper Visean - Serpukhovian (C,V3-s). Middle Visean - Serpukhovian (C,V2-s)"
      ],
      "previous": {
        "en": "Visean - Serpukhovian, including ranges starting at Middle Visean (C1v2-s) and Upper Visean (C1v3-s)",
        "ru": "Визейский ярус - Серпуховский ярус, включая интервалы от среднего визе (C1v2-s) и от верхнего визе (C1v3-s)",
        "kk": "Визе жікқабаты - Серпухов жікқабаты, ортаңғы визеден (C1v2-s) және жоғарғы визеден (C1v3-s) басталатын аралықтарды қоса"
      }
    },
    "Upper Ordovician. Upper Ordovician (?) (O3?)": {
      "en": "Upper Ordovician (O3?)",
      "ru": "Верхний ордовик (O3?)",
      "kk": "Жоғарғы ордовик (O3?)",
      "before": {
        "ru": "Верхний ордовик. Верхний ордовик (?) (O3?)",
        "kk": "Жоғарғы ордовик. Жоғарғы ордовик (?) (O3?)"
      },
      "raw": [
        "Upper Ordovician. Upper Ordovician (?) (O,?)"
      ],
      "previous": {
        "en": "Upper Ordovician, partly uncertain (O3?)",
        "ru": "Верхний ордовик, возраст частично под вопросом (O3?)",
        "kk": "Жоғарғы ордовик, жасы ішінара күмәнді (O3?)"
      }
    },
    "Tournaisian and Visean. Upper Tournaisian - Middle Visean (C1t2-v2). Upper Tournaisian - Middle Visean (?) (C1t2-v2?). Upper Tournaisian - Lower Visean (C1t2-v1). Tournaisian - Visean (C1t-v). Tournaisian - Visean (?) (C1t-v?). Tournaisian - Middle Visean (C1t-v2). Tournaisian - Lower Visean (C1t-v). Tournaisian - Serpukhovian (lower part C1t-s1)": {
      "en": "Tournaisian - Visean (C1t-v, C1t-v?); Tournaisian - Lower Visean (C1t-v); Tournaisian - Middle Visean (C1t-v2); Tournaisian - Lower Serpukhovian (C1t-s1); Upper Tournaisian - Lower Visean (C1t2-v1); Upper Tournaisian - Middle Visean (C1t2-v2, C1t2-v2?)",
      "ru": "Турнейский ярус - Визейский ярус (C1t-v, C1t-v?); Турнейский ярус - нижний визе (C1t-v); Турнейский ярус - средний визе (C1t-v2); Турнейский ярус - нижний серпуховский ярус (C1t-s1); верхний турне - нижний визе (C1t2-v1); верхний турне - средний визе (C1t2-v2, C1t2-v2?)",
      "kk": "Турне жікқабаты - Визе жікқабаты (C1t-v, C1t-v?); Турне жікқабаты - төменгі визе (C1t-v); Турне жікқабаты - ортаңғы визе (C1t-v2); Турне жікқабаты - төменгі серпухов жікқабаты (C1t-s1); жоғарғы турне - төменгі визе (C1t2-v1); жоғарғы турне - ортаңғы визе (C1t2-v2, C1t2-v2?)",
      "before": {
        "ru": "Турнейский ярус и Визейский ярус. Верхний турне - Средний визе (C1t2-v2). Верхний турне - Средний визе (?) (C1t2-v2?). Верхний турне - Нижний визе (C1t2-v1). Турнейский ярус - Визейский ярус (C1t-v). Турнейский ярус - Визейский ярус (?) (C1t-v?). Турнейский ярус - Средний визе (C1t-v2). Турнейский ярус - Нижний визе (C1t-v). Турнейский ярус - Серпуховский ярус (нижняя часть C1t-s1)",
        "kk": "Турне жікқабаты және Визе жікқабаты. Жоғарғы турне - Ортаңғы визе (C1t2-v2). Жоғарғы турне - Ортаңғы визе (?) (C1t2-v2?). Жоғарғы турне - Төменгі визе (C1t2-v1). Турне жікқабаты - Визе жікқабаты (C1t-v). Турне жікқабаты - Визе жікқабаты (?) (C1t-v?). Турне жікқабаты - Ортаңғы визе (C1t-v2). Турне жікқабаты - Төменгі визе (C1t-v). Турне жікқабаты - Серпухов жікқабаты (төменгі бөлігі C1t-s1)"
      },
      "raw": [
        "Tournaisian and Visean. Upper Tournaisian - Middle Visean (C,t2-V2). Upper Tournaisian - Middle Visean (?) (C;t2-V2?). Upper Tournaisian - Lower Visean (C;t2-V;). Tournaisian - Visean (C,t-v). Tournaisian - Visean (?) (C,t-v?). Tournaisian - Middle Visean (C,t-V 2). Tournaisian - Lower Visean (C,t-v). Tournaisian - Serpukhovian (lower part C,t-s')"
      ],
      "previous": {
        "en": "Tournaisian - Visean (C1t-v; uncertain C1t-v?); from Tournaisian to Lower Visean (C1t-v), Middle Visean (C1t-v2) or lower Serpukhovian (C1t-s1); from Upper Tournaisian to Lower Visean (C1t2-v1) or Middle Visean (C1t2-v2; uncertain C1t2-v2?)",
        "ru": "Турнейский ярус - Визейский ярус (C1t-v; под вопросом C1t-v?); от турнейского яруса до нижнего визе (C1t-v), среднего визе (C1t-v2) или нижней части серпуховского яруса (C1t-s1); от верхнего турне до нижнего визе (C1t2-v1) или среднего визе (C1t2-v2; под вопросом C1t2-v2?)",
        "kk": "Турне жікқабаты - Визе жікқабаты (C1t-v; күмәнді C1t-v?); Турне жікқабатынан төменгі визеге (C1t-v), ортаңғы визеге (C1t-v2) немесе Серпухов жікқабатының төменгі бөлігіне (C1t-s1) дейін. Жоғарғы турнеден төменгі визеге (C1t2-v1) немесе ортаңғы визеге (C1t2-v2; күмәнді C1t2-v2?) дейін"
      }
    },
    "Lower Devonian. Lower Devonian (?) (D1?). Pragian (D1p)": {
      "en": "Lower Devonian (D1?); Pragian (D1p)",
      "ru": "Нижний девон (D1?); Пражский ярус (D1p)",
      "kk": "Төменгі девон (D1?); Прага жікқабаты (D1p)",
      "before": {
        "ru": "Нижний девон. Нижний девон (?) (D1?). Пражский ярус (D1p)",
        "kk": "Төменгі девон. Төменгі девон (?) (D1?). Прага жікқабаты (D1p)"
      },
      "raw": [
        "Lower Devonian. Lower Devonian (?) (D,?). Pragian (Dip)"
      ],
      "previous": {
        "en": "Lower Devonian, partly uncertain (D1?); Pragian (D1p)",
        "ru": "Нижний девон, возраст частично под вопросом (D1?); Пражский ярус (D1p)",
        "kk": "Төменгі девон, жасы ішінара күмәнді (D1?); Прага жікқабаты (D1p)"
      }
    },
    "Middle Carboniferous. Middle Carboniferous (?) (C2?)": {
      "en": "Middle Carboniferous (C2?)",
      "ru": "Средний карбон (C2?)",
      "kk": "Ортаңғы карбон (C2?)",
      "before": {
        "ru": "Средний карбон. Средний карбон (?) (C2?)",
        "kk": "Ортаңғы карбон. Ортаңғы карбон (?) (C2?)"
      },
      "raw": [
        "Middle Carboniferous. Middle Carboniferous (?) (C,?)"
      ],
      "previous": {
        "en": "Middle Carboniferous, partly uncertain (C2?)",
        "ru": "Средний карбон, возраст частично под вопросом (C2?)",
        "kk": "Ортаңғы карбон, жасы ішінара күмәнді (C2?)"
      }
    },
    "Lower Miocene. Lower Miocene (?) (N1?)": {
      "en": "Lower Miocene (N1?)",
      "ru": "Нижний миоцен (N1?)",
      "kk": "Төменгі миоцен (N1?)",
      "before": {
        "ru": "Нижний миоцен. Нижний миоцен (?) (N1?)",
        "kk": "Төменгі миоцен. Төменгі миоцен (?) (N1?)"
      },
      "raw": [
        "Lower Miocene. Lower Miocene (?) (N;?)"
      ],
      "previous": {
        "en": "Lower Miocene, partly uncertain (N1?)",
        "ru": "Нижний миоцен, возраст частично под вопросом (N1?)",
        "kk": "Төменгі миоцен, жасы ішінара күмәнді (N1?)"
      }
    },
    "Paleocene - Eocene. Paleocene and Eocene (P1+2)": {
      "en": "Paleocene - Eocene (P1+2)",
      "ru": "Палеоцен - эоцен (P1+2)",
      "kk": "Палеоцен - эоцен (P1+2)",
      "before": {
        "ru": "Палеоцен - Эоцен. Палеоцен и Эоцен (P1+2)",
        "kk": "Палеоцен - Эоцен. Палеоцен және Эоцен (P1+2)"
      }
    },
    "Eocene - Miocene. Oligocene and Miocene (P3+N1) Oligocene - Miocene (P3-N1). Upper Oligocene - Miocene (P3-N1). Oligocene - Lower Miocene (P3-N1). Upper Oligocene - Lower Miocene (P3-N1). Upper Oligocene - Upper Miocene (P3-N1)": {
      "en": "Eocene - Miocene: Oligocene and Miocene (P3+N1); Oligocene - Miocene (P3-N1); Upper Oligocene - Miocene (P3-N1); Oligocene - Lower Miocene (P3-N1); Upper Oligocene - Lower Miocene (P3-N1); Upper Oligocene - Upper Miocene (P3-N1)",
      "ru": "Эоцен - миоцен: Олигоцен и миоцен (P3+N1); олигоцен - миоцен (P3-N1); верхний олигоцен - миоцен (P3-N1); олигоцен - нижний миоцен (P3-N1); верхний олигоцен - нижний миоцен (P3-N1); верхний олигоцен - верхний миоцен (P3-N1)",
      "kk": "Эоцен - миоцен: Олигоцен және миоцен (P3+N1); олигоцен - миоцен (P3-N1); жоғарғы олигоцен - миоцен (P3-N1); олигоцен - төменгі миоцен (P3-N1); жоғарғы олигоцен - төменгі миоцен (P3-N1); жоғарғы олигоцен - жоғарғы миоцен (P3-N1)",
      "before": {
        "ru": "Эоцен - Миоцен. Олигоцен и Миоцен (P3+N1) Олигоцен - Миоцен (P3-N1). Верхний олигоцен - Миоцен (P3-N1). Олигоцен - Нижний миоцен (P3-N1). Верхний олигоцен - Нижний миоцен (P3-N1). Верхний олигоцен - Верхний миоцен (P3-N1)",
        "kk": "Эоцен - Миоцен. Олигоцен және Миоцен (P3+N1) Олигоцен - Миоцен (P3-N1). Жоғарғы олигоцен - Миоцен (P3-N1). Олигоцен - Төменгі миоцен (P3-N1). Жоғарғы олигоцен - Төменгі миоцен (P3-N1). Жоғарғы олигоцен - Жоғарғы миоцен (P3-N1)"
      },
      "raw": [
        "Eocene - Miocene. Oligocene and Miocene (P 3+N,) Oligocene - Miocene (P 3-N,). Upper Oligocene - Miocene (P3-Ni). Oligocene - Lower Miocene (P3-N’). Upper Oligocene - Lower Miocene (P3-N’). Upper Oligocene - Upper Miocene (P3-N')"
      ],
      "previous": {
        "en": "Eocene - Miocene; Oligocene and Miocene (P3+N1); from Oligocene to Lower Miocene or Miocene (P3-N1); from Upper Oligocene to Lower Miocene, Upper Miocene or Miocene (P3-N1)",
        "ru": "Эоцен - миоцен; олигоцен и миоцен (P3+N1); от олигоцена до нижнего миоцена или миоцена (P3-N1); от верхнего олигоцена до нижнего миоцена, верхнего миоцена или миоцена (P3-N1)",
        "kk": "Эоцен - миоцен; олигоцен және миоцен (P3+N1); олигоценнен төменгі миоценге немесе миоценге дейін (P3-N1); жоғарғы олигоценнен төменгі миоценге, жоғарғы миоценге немесе миоценге дейін (P3-N1)"
      }
    },
    "Serpukhovian. Serpukhovian (?) (C1s?)": {
      "en": "Serpukhovian (C1s?)",
      "ru": "Серпуховский ярус (C1s?)",
      "kk": "Серпухов жікқабаты (C1s?)",
      "before": {
        "ru": "Серпуховский ярус. Серпуховский ярус (?) (C1s?)",
        "kk": "Серпухов жікқабаты. Серпухов жікқабаты (?) (C1s?)"
      },
      "raw": [
        "Serpukhovian. Serpukhovian (?) (C,s?)"
      ],
      "previous": {
        "en": "Serpukhovian, partly uncertain (C1s?)",
        "ru": "Серпуховский ярус, возраст частично под вопросом (C1s?)",
        "kk": "Серпухов жікқабаты, жасы ішінара күмәнді (C1s?)"
      }
    },
    "Devonian - Carboniferous (undivided ranges, D-C)": {
      "en": "Devonian - Carboniferous, undivided ranges (D-C)",
      "ru": "Девон - карбон (нерасчлененные, D-C)",
      "kk": "Девон - карбон (бөлінбеген, D-C)",
      "before": {
        "ru": "Девон - карбон (нерасчлененные, D-C)",
        "kk": "Девон - карбон (бөлінбеген, D-C)"
      }
    },
    "Middle - Upper Carboniferous. Middle - Upper Carboniferous (?) (C2-3?). Middle Carboniferous - Upper Carboniferous (?) (C2-C3?)": {
      "en": "Middle - Upper Carboniferous (C2-3?, C2-C3?)",
      "ru": "Средний - верхний карбон (C2-3?, C2-C3?)",
      "kk": "Ортаңғы - жоғарғы карбон (C2-3?, C2-C3?)",
      "before": {
        "ru": "Средний - верхний карбон. Средний - верхний карбон (?) (C2-3?). Средний карбон - Верхний карбон (?) (C2-C3?)",
        "kk": "Ортаңғы - жоғарғы карбон. Ортаңғы - жоғарғы карбон (?) (C2-3?). Ортаңғы карбон - Жоғарғы карбон (?) (C2-C3?)"
      },
      "previous": {
        "en": "Middle - Upper Carboniferous, partly uncertain (C2-3?, C2-C3?)",
        "ru": "Средний - верхний карбон, возраст частично под вопросом (C2-3?, C2-C3?)",
        "kk": "Ортаңғы - жоғарғы карбон, жасы ішінара күмәнді (C2-3?, C2-C3?)"
      }
    },
    "Upper Permian. Upper Permian (?) (P2?)": {
      "en": "Upper Permian (P2?)",
      "ru": "Верхняя пермь (P2?)",
      "kk": "Жоғарғы пермь (P2?)",
      "before": {
        "ru": "Верхняя пермь. Верхняя пермь (?) (P2?)",
        "kk": "Жоғарғы пермь. Жоғарғы пермь (?) (P2?)"
      },
      "previous": {
        "en": "Upper Permian, partly uncertain (P2?)",
        "ru": "Верхняя пермь, возраст частично под вопросом (P2?)",
        "kk": "Жоғарғы пермь, жасы ішінара күмәнді (P2?)"
      }
    },
    "Middle Devonian. Middle Devonian (?). Eifelian - Givetian": {
      "en": "Middle Devonian (?); Eifelian - Givetian",
      "ru": "Средний девон (?); Эйфельский ярус - Живетский ярус",
      "kk": "Ортаңғы девон (?); Эйфель жікқабаты - Живет жікқабаты",
      "before": {
        "ru": "Средний девон. Средний девон (?). Эйфельский ярус - Живетский ярус",
        "kk": "Ортаңғы девон. Ортаңғы девон (?). Эйфель жікқабаты - Живет жікқабаты"
      },
      "previous": {
        "en": "Middle Devonian, partly uncertain; Eifelian - Givetian",
        "ru": "Средний девон, возраст частично под вопросом; Эйфельский ярус - Живетский ярус",
        "kk": "Ортаңғы девон, жасы ішінара күмәнді; Эйфель жікқабаты - Живет жікқабаты"
      }
    },
    "Givetian. Upper Givetian (D2gv2)": {
      "en": "Upper Givetian (D2gv2)",
      "ru": "Верхний живет (D2gv2)",
      "kk": "Жоғарғы живет (D2gv2)",
      "before": {
        "ru": "Живетский ярус. Верхний живет (D2gv2)",
        "kk": "Живет жікқабаты. Жоғарғы живет (D2gv2)"
      },
      "raw": [
        "Givetian. Upper Givetian (D,2v 2)"
      ],
      "previous": {
        "en": "Givetian, including upper part (D2gv2)",
        "ru": "Живетский ярус, включая верхнюю часть (D2gv2)",
        "kk": "Живет жікқабаты, жоғарғы бөлігін қоса (D2gv2)"
      }
    },
    "Lower Proterozoic (undivided). Lower Proterozoic (?) (PR1?)": {
      "en": "Lower Proterozoic, undivided (PR1?)",
      "ru": "Нижний протерозой, нерасчлененный (PR1?)",
      "kk": "Төменгі протерозой, бөлінбеген (PR1?)",
      "before": {
        "ru": "Нижний протерозой (нерасчлененные). Нижний протерозой (?) (PR1?)",
        "kk": "Төменгі протерозой (бөлінбеген). Төменгі протерозой (?) (PR1?)"
      },
      "raw": [
        "Lower Proterozoic (undivided). Lower Proterozoic (?) (PR,?)"
      ],
      "previous": {
        "en": "Lower Proterozoic (undivided), partly uncertain (PR1?)",
        "ru": "Нижний протерозой (нерасчлененные), возраст частично под вопросом (PR1?)",
        "kk": "Төменгі протерозой (бөлінбеген), жасы ішінара күмәнді (PR1?)"
      }
    },
    "Middle Ordovician. Middle Ordovician (?) (O2?)": {
      "en": "Middle Ordovician (O2?)",
      "ru": "Средний ордовик (O2?)",
      "kk": "Ортаңғы ордовик (O2?)",
      "before": {
        "ru": "Средний ордовик. Средний ордовик (?) (O2?)",
        "kk": "Ортаңғы ордовик. Ортаңғы ордовик (?) (O2?)"
      },
      "raw": [
        "Middle Ordovician. Middle Ordovician (?) (O,?)"
      ],
      "previous": {
        "en": "Middle Ordovician, partly uncertain (O2?)",
        "ru": "Средний ордовик, возраст частично под вопросом (O2?)",
        "kk": "Ортаңғы ордовик, жасы ішінара күмәнді (O2?)"
      }
    },
    "Carboniferous - Permian (?). Upper Carboniferous - Permian (C3-P). Upper Carboniferous - Lower Permian (C3-P1). Middle Carboniferous - Lower Permian (C2-P1). Lower Carboniferous - Upper Permian (C1-P2). Lower Carboniferous - Lower Permian (C1-P1). Lower Carboniferous - Lower Permian (?) (C1-P1?)": {
      "en": "Carboniferous - Permian (?): Lower Carboniferous - Lower Permian (C1-P1, C1-P1?); Lower Carboniferous - Upper Permian (C1-P2); Middle Carboniferous - Lower Permian (C2-P1); Upper Carboniferous - Lower Permian (C3-P1); Upper Carboniferous - Permian (C3-P)",
      "ru": "Карбон - пермь (?): Нижний карбон - нижняя пермь (C1-P1, C1-P1?); нижний карбон - верхняя пермь (C1-P2); средний карбон - нижняя пермь (C2-P1); верхний карбон - нижняя пермь (C3-P1); верхний карбон - пермь (C3-P)",
      "kk": "Карбон - пермь (?): Төменгі карбон - төменгі пермь (C1-P1, C1-P1?); төменгі карбон - жоғарғы пермь (C1-P2); ортаңғы карбон - төменгі пермь (C2-P1); жоғарғы карбон - төменгі пермь (C3-P1); жоғарғы карбон - пермь (C3-P)",
      "before": {
        "ru": "Карбон - Пермь (?). Верхний карбон - Пермь (C3-P). Верхний карбон - Нижняя пермь (C3-P1). Средний карбон - Нижняя пермь (C2-P1). Нижний карбон - Верхняя пермь (C1-P2). Нижний карбон - Нижняя пермь (C1-P1). Нижний карбон - Нижняя пермь (?) (C1-P1?)",
        "kk": "Карбон - Пермь (?). Жоғарғы карбон - Пермь (C3-P). Жоғарғы карбон - Төменгі пермь (C3-P1). Ортаңғы карбон - Төменгі пермь (C2-P1). Төменгі карбон - Жоғарғы пермь (C1-P2). Төменгі карбон - Төменгі пермь (C1-P1). Төменгі карбон - Төменгі пермь (?) (C1-P1?)"
      },
      "raw": [
        "Carboniferous - Permian (?). Upper Carboniferous - Permian (Cs-P). Upper Carboniferous - Lower Permian (C3-Pi). Middle Carboniferous - Lower Permian (C2-P,). Lower Carboniferous - Upper Permian (C,-P2). Lower Carboniferous - Lower Permian (C,-P,). Lower Carboniferous - Lower Permian (?) (C,-P,?)"
      ],
      "previous": {
        "en": "Carboniferous - Permian (?); from Lower Carboniferous to Lower Permian (C1-P1; uncertain C1-P1?) or Upper Permian (C1-P2); Middle Carboniferous - Lower Permian (C2-P1); from Upper Carboniferous to Lower Permian (C3-P1) or Permian (C3-P)",
        "ru": "Карбон - пермь (?); от нижнего карбона до нижней перми (C1-P1; под вопросом C1-P1?) или верхней перми (C1-P2); средний карбон - нижняя пермь (C2-P1); от верхнего карбона до нижней перми (C3-P1) или перми (C3-P)",
        "kk": "Карбон - пермь (?); төменгі карбоннан төменгі пермьге (C1-P1; күмәнді C1-P1?) немесе жоғарғы пермьге (C1-P2) дейін; ортаңғы карбон - төменгі пермь (C2-P1); жоғарғы карбоннан төменгі пермьге (C3-P1) немесе пермьге (C3-P) дейін"
      }
    },
    "Upper Carboniferous. Upper Carboniferous (?) (C3?)": {
      "en": "Upper Carboniferous (C3?)",
      "ru": "Верхний карбон (C3?)",
      "kk": "Жоғарғы карбон (C3?)",
      "before": {
        "ru": "Верхний карбон. Верхний карбон (?) (C3?)",
        "kk": "Жоғарғы карбон. Жоғарғы карбон (?) (C3?)"
      },
      "raw": [
        "Upper Carboniferous. Upper Carboniferous (?) (C?)"
      ],
      "previous": {
        "en": "Upper Carboniferous, partly uncertain (C3?)",
        "ru": "Верхний карбон, возраст частично под вопросом (C3?)",
        "kk": "Жоғарғы карбон, жасы ішінара күмәнді (C3?)"
      }
    },
    "Vendian. Vendian (?) (V?)": {
      "en": "Vendian (V?)",
      "ru": "Венд (V?)",
      "kk": "Венд (V?)",
      "before": {
        "ru": "Венд. Венд (?) (V?)",
        "kk": "Венд. Венд (?) (V?)"
      },
      "previous": {
        "en": "Vendian, partly uncertain (V?)",
        "ru": "Венд, возраст частично под вопросом (V?)",
        "kk": "Венд, жасы ішінара күмәнді (V?)"
      }
    },
    "Upper Riphean (undivided). Upper Riphean (?) (R3?)": {
      "en": "Upper Riphean, undivided (R3?)",
      "ru": "Верхний рифей, нерасчлененный (R3?)",
      "kk": "Жоғарғы рифей, бөлінбеген (R3?)",
      "before": {
        "ru": "Верхний рифей (нерасчлененные). Верхний рифей (?) (R3?)",
        "kk": "Жоғарғы рифей (бөлінбеген). Жоғарғы рифей (?) (R3?)"
      },
      "previous": {
        "en": "Upper Riphean (undivided), partly uncertain (R3?)",
        "ru": "Верхний рифей (нерасчлененные), возраст частично под вопросом (R3?)",
        "kk": "Жоғарғы рифей (бөлінбеген), жасы ішінара күмәнді (R3?)"
      }
    },
    "Ordovician - Lower Silurian. Upper Ordovician - Lower Silurian (O3-S1). Middle Ordovician - Lower Silurian (O2-S1)": {
      "en": "Middle Ordovician - Lower Silurian (O2-S1); Upper Ordovician - Lower Silurian (O3-S1)",
      "ru": "Средний ордовик - нижний силур (O2-S1); верхний ордовик - нижний силур (O3-S1)",
      "kk": "Ортаңғы ордовик - төменгі силур (O2-S1); жоғарғы ордовик - төменгі силур (O3-S1)",
      "before": {
        "ru": "Ордовик - Нижний силур. Верхний ордовик - Нижний силур (O3-S1). Средний ордовик - Нижний силур (O2-S1)",
        "kk": "Ордовик - Төменгі силур. Жоғарғы ордовик - Төменгі силур (O3-S1). Ортаңғы ордовик - Төменгі силур (O2-S1)"
      },
      "raw": [
        "Ordovician - Lower Silurian. Upper Ordovician - Lower Silurian (Os-S,). Middle Ordovician - Lower Silurian (O2-S,)"
      ],
      "previous": {
        "en": "Ordovician - Lower Silurian; also starting in Middle Ordovician (O2-S1) or Upper Ordovician (O3-S1)",
        "ru": "Ордовик - нижний силур; также начиная со среднего ордовика (O2-S1) или верхнего ордовика (O3-S1)",
        "kk": "Ордовик - төменгі силур; сондай-ақ ортаңғы ордовиктен (O2-S1) немесе жоғарғы ордовиктен (O3-S1) басталады"
      }
    },
    "Middle Riphean. Middle Riphean (?) (R2?). Middle Riphean, lower part (R2). Middle Riphean, middle part (R2). Middle Riphean, upper part (R2)": {
      "en": "Middle Riphean, lower to upper parts (R2, R2?)",
      "ru": "Средний рифей, от нижней до верхней части (R2, R2?)",
      "kk": "Ортаңғы рифей, төменгі бөлігінен жоғарғы бөлігіне дейін (R2, R2?)",
      "before": {
        "ru": "Средний рифей. Средний рифей (?) (R2?). Средний рифей, нижняя часть (R2). Средний рифей, средняя часть (R2). Средний рифей, верхняя часть (R2)",
        "kk": "Ортаңғы рифей. Ортаңғы рифей (?) (R2?). Ортаңғы рифей, төменгі бөлігі (R2). Ортаңғы рифей, ортаңғы бөлігі (R2). Ортаңғы рифей, жоғарғы бөлігі (R2)"
      },
      "raw": [
        "Middle Riphean. Middle Riphean (?) (R,?). Middle Riphean, lower part (R2). Middle Riphean, middle part (R2). Middle Riphean, upper part (R2)"
      ],
      "previous": {
        "en": "Middle Riphean, lower to upper parts (R2); partly uncertain (R2?)",
        "ru": "Средний рифей, от нижней до верхней части (R2); возраст частично под вопросом (R2?)",
        "kk": "Ортаңғы рифей, төменгі бөлігінен жоғарғы бөлігіне дейін (R2); жасы ішінара күмәнді (R2?)"
      }
    },
    "Silurian (undivided). Silurian (?) (S?)": {
      "en": "Silurian, undivided (S?)",
      "ru": "Силур, нерасчлененный (S?)",
      "kk": "Силур, бөлінбеген (S?)",
      "before": {
        "ru": "Силур (нерасчлененные). Силур (?) (S?)",
        "kk": "Силур (бөлінбеген). Силур (?) (S?)"
      },
      "previous": {
        "en": "Silurian (undivided), partly uncertain (S?)",
        "ru": "Силур (нерасчлененные), возраст частично под вопросом (S?)",
        "kk": "Силур (бөлінбеген), жасы ішінара күмәнді (S?)"
      }
    },
    "Archean (undivided). Archean (?) (AR?)": {
      "en": "Archean, undivided (AR?)",
      "ru": "Архей, нерасчлененный (AR?)",
      "kk": "Архей, бөлінбеген (AR?)",
      "before": {
        "ru": "Архей (нерасчлененные). Архей (?) (AR?)",
        "kk": "Архей (бөлінбеген). Архей (?) (AR?)"
      },
      "previous": {
        "en": "Archean (undivided), partly uncertain (AR?)",
        "ru": "Архей (нерасчлененные), возраст частично под вопросом (AR?)",
        "kk": "Архей (бөлінбеген), жасы ішінара күмәнді (AR?)"
      }
    },
    "Lower Ordovician. Lower Ordovician (?) (O1?)": {
      "en": "Lower Ordovician (O1?)",
      "ru": "Нижний ордовик (O1?)",
      "kk": "Төменгі ордовик (O1?)",
      "before": {
        "ru": "Нижний ордовик. Нижний ордовик (?) (O1?)",
        "kk": "Төменгі ордовик. Төменгі ордовик (?) (O1?)"
      },
      "raw": [
        "Lower Ordovician. Lower Ordovician (?) (O,?)"
      ],
      "previous": {
        "en": "Lower Ordovician, partly uncertain (O1?)",
        "ru": "Нижний ордовик, возраст частично под вопросом (O1?)",
        "kk": "Төменгі ордовик, жасы ішінара күмәнді (O1?)"
      }
    },
    "Middle - Upper Riphean. Middle - Upper Riphean (?) (R2-3?)": {
      "en": "Middle - Upper Riphean (R2-3?)",
      "ru": "Средний - верхний рифей (R2-3?)",
      "kk": "Ортаңғы - жоғарғы рифей (R2-3?)",
      "before": {
        "ru": "Средний - верхний рифей. Средний - верхний рифей (?) (R2-3?)",
        "kk": "Ортаңғы - жоғарғы рифей. Ортаңғы - жоғарғы рифей (?) (R2-3?)"
      },
      "previous": {
        "en": "Middle - Upper Riphean, partly uncertain (R2-3?)",
        "ru": "Средний - верхний рифей, возраст частично под вопросом (R2-3?)",
        "kk": "Ортаңғы - жоғарғы рифей, жасы ішінара күмәнді (R2-3?)"
      }
    },
    "Vendian - Cambrian. Vendian - Lower Cambrian (V-C). Vendian - Lower Cambrian (?) (V-C1?). Vendian (?) - Lower Cambrian (?) (V?-C1?)": {
      "en": "Vendian - Lower Cambrian (V-C, V-C1?); Vendian (?) - Lower Cambrian (?) (V?-C1?)",
      "ru": "Венд - нижний кембрий (V-C, V-C1?); венд (?) - нижний кембрий (?) (V?-C1?)",
      "kk": "Венд - төменгі кембрий (V-C, V-C1?); венд (?) - төменгі кембрий (?) (V?-C1?)",
      "before": {
        "ru": "Венд - Кембрий. Венд - Нижний кембрий (V-C). Венд - Нижний кембрий (?) (V-C1?). Венд (?) - Нижний кембрий (?) (V?-C1?)",
        "kk": "Венд - Кембрий. Венд - Төменгі кембрий (V-C). Венд - Төменгі кембрий (?) (V-C1?). Венд (?) - Төменгі кембрий (?) (V?-C1?)"
      },
      "raw": [
        "Vendian - Cambrian. Vendian - Lower Cambrian (V-C). Vendian - Lower Cambrian (?) (V-C,?). Vendian (?) - Lower Cambrian (?) (V?-C,?)"
      ],
      "previous": {
        "en": "Vendian - Cambrian; Vendian - Lower Cambrian (V-C; uncertain V-C1?); Vendian (?) - Lower Cambrian (?) (V?-C1?)",
        "ru": "Венд - кембрий; венд - нижний кембрий (V-C; под вопросом V-C1?); венд (?) - нижний кембрий (?) (V?-C1?)",
        "kk": "Венд - кембрий; венд - төменгі кембрий (V-C; күмәнді V-C1?); венд (?) - төменгі кембрий (?) (V?-C1?)"
      }
    },
    "Upper Silurian. Upper Silurian (?) (S2?). Ludlowian - Pridolian (S2ld-p). Bedel Formation (S2bd)": {
      "en": "Upper Silurian (S2?); Ludlowian - Pridolian (S2ld-p); Bedel Formation (S2bd)",
      "ru": "Верхний силур (S2?); Лудловский ярус - Пржидольский ярус (S2ld-p); бедельская свита (S2bd)",
      "kk": "Жоғарғы силур (S2?); Лудлов жікқабаты - Пржидол жікқабаты (S2ld-p); Бедел свитасы (S2bd)",
      "before": {
        "ru": "Верхний силур. Верхний силур (?) (S2?). Лудловский ярус - Пржидольский ярус (S2ld-p). бедельская свита (S2bd)",
        "kk": "Жоғарғы силур. Жоғарғы силур (?) (S2?). Лудлов жікқабаты - Пржидол жікқабаты (S2ld-p). Бедел свитасы (S2bd)"
      },
      "raw": [
        "Upper Silurian. Upper Silurian (?) (S,?). Ludlowian - Pridolian (Szld-p). Bedel Formation (S,?bd)"
      ],
      "previous": {
        "en": "Upper Silurian, partly uncertain (S2?); Ludlowian - Pridolian (S2ld-p); Bedel Formation (S2bd)",
        "ru": "Верхний силур, возраст частично под вопросом (S2?); Лудловский ярус - Пржидольский ярус (S2ld-p); бедельская свита (S2bd)",
        "kk": "Жоғарғы силур, жасы ішінара күмәнді (S2?); Лудлов жікқабаты - Пржидол жікқабаты (S2ld-p); Бедел свитасы (S2bd)"
      }
    },
    "Middle - Upper Jurassic. Middle - Upper Jurassic (J2-3?). Aalenian-Callovian (Ja-k). Bathonian-Callovian (Jbt-k)": {
      "en": "Middle - Upper Jurassic (J2-3?); Aalenian - Callovian (Ja-k); Bathonian - Callovian (Jbt-k)",
      "ru": "Средняя - верхняя юра (J2-3?); Аален - келловей (Ja-k); Бат - келловей (Jbt-k)",
      "kk": "Ортаңғы - жоғарғы юра (J2-3?); Аален - келловей (Ja-k); Бат - келловей (Jbt-k)",
      "before": {
        "ru": "Средняя - верхняя юра. Средняя - верхняя юра (J2-3?). Аален - келловей (Ja-k). Бат - келловей (Jbt-k)",
        "kk": "Ортаңғы - жоғарғы юра. Ортаңғы - жоғарғы юра (J2-3?). Аален - келловей (Ja-k). Бат - келловей (Jbt-k)"
      },
      "previous": {
        "en": "Middle - Upper Jurassic, partly uncertain (J2-3?); Aalenian - Callovian (Ja-k); Bathonian - Callovian (Jbt-k)",
        "ru": "Средняя - верхняя юра, возраст частично под вопросом (J2-3?); Аален - келловей (Ja-k); Бат - келловей (Jbt-k)",
        "kk": "Ортаңғы - жоғарғы юра, жасы ішінара күмәнді (J2-3?); Аален - келловей (Ja-k); Бат - келловей (Jbt-k)"
      }
    },
    "Lower Cambrian. Lower Cambrian (?) (C1?)": {
      "en": "Lower Cambrian (C1?)",
      "ru": "Нижний кембрий (C1?)",
      "kk": "Төменгі кембрий (C1?)",
      "before": {
        "ru": "Нижний кембрий. Нижний кембрий (?) (C1?)",
        "kk": "Төменгі кембрий. Төменгі кембрий (?) (C1?)"
      },
      "raw": [
        "Lower Cambrian. Lower Cambrian (?) (C,?)"
      ],
      "previous": {
        "en": "Lower Cambrian, partly uncertain (C1?)",
        "ru": "Нижний кембрий, возраст частично под вопросом (C1?)",
        "kk": "Төменгі кембрий, жасы ішінара күмәнді (C1?)"
      }
    },
    "Lower - Middle Carboniferous. Lower - Middle Carboniferous (?) (C1-2?). Serpukhovian - Bashkirian (C1s-b). Middle Visean - Bashkirian (C1v2-b). Visean - Moscovian (C1v-m). Visean - Bashkirian (C1v-b). Visean - Lower Bashkirian (C1v-b1). Tournaisian - Lower Moscovian (C1t-m1). Tournaisian - Bashkirian (C1t-b)": {
      "en": "Lower - Middle Carboniferous (C1-2?); Tournaisian - Bashkirian (C1t-b); Tournaisian - Lower Moscovian (C1t-m1); Visean - Lower Bashkirian (C1v-b1); Visean - Bashkirian (C1v-b); Visean - Moscovian (C1v-m); Middle Visean - Bashkirian (C1v2-b); Serpukhovian - Bashkirian (C1s-b)",
      "ru": "Нижний - средний карбон (C1-2?); Турнейский ярус - Башкирский ярус (C1t-b); Турнейский ярус - нижний московский ярус (C1t-m1); Визейский ярус - нижний башкир (C1v-b1); Визейский ярус - Башкирский ярус (C1v-b); Визейский ярус - Московский ярус (C1v-m); средний визе - Башкирский ярус (C1v2-b); Серпуховский ярус - Башкирский ярус (C1s-b)",
      "kk": "Төменгі - ортаңғы карбон (C1-2?); Турне жікқабаты - Башқұрт жікқабаты (C1t-b); Турне жікқабаты - төменгі мәскеу жікқабаты (C1t-m1); Визе жікқабаты - төменгі башқұрт (C1v-b1); Визе жікқабаты - Башқұрт жікқабаты (C1v-b); Визе жікқабаты - Мәскеу жікқабаты (C1v-m); ортаңғы визе - Башқұрт жікқабаты (C1v2-b); Серпухов жікқабаты - Башқұрт жікқабаты (C1s-b)",
      "before": {
        "ru": "Нижний - средний карбон. Нижний - средний карбон (?) (C1-2?). Серпуховский ярус - Башкирский ярус (C1s-b). Средний визе - Башкирский ярус (C1v2-b). Визейский ярус - Московский ярус (C1v-m). Визейский ярус - Башкирский ярус (C1v-b). Визейский ярус - Нижний башкир (C1v-b1). Турнейский ярус - Нижний московский ярус (C1t-m1). Турнейский ярус - Башкирский ярус (C1t-b)",
        "kk": "Төменгі - ортаңғы карбон. Төменгі - ортаңғы карбон (?) (C1-2?). Серпухов жікқабаты - Башқұрт жікқабаты (C1s-b). Ортаңғы визе - Башқұрт жікқабаты (C1v2-b). Визе жікқабаты - Мәскеу жікқабаты (C1v-m). Визе жікқабаты - Башқұрт жікқабаты (C1v-b). Визе жікқабаты - Төменгі башқұрт (C1v-b1). Турне жікқабаты - Төменгі мәскеу жікқабаты (C1t-m1). Турне жікқабаты - Башқұрт жікқабаты (C1t-b)"
      },
      "raw": [
        "Lower - Middle Carboniferous. Lower - Middle Carboniferous (?) (C1-2?). Serpukhovian - Bashkirian (Cs-b). Middle Visean - Bashkirian (Cv2-b). Visean - Moscovian (Cv-m). Visean - Bashkirian (Cv-b). Visean - Lower Bashkirian (Cv-b,). Tournaisian - Lower Moscovian (Ct-m,). Tournaisian - Bashkirian (Ct-b)"
      ],
      "previous": {
        "en": "Lower - Middle Carboniferous, partly uncertain (C1-2?); from Tournaisian to Bashkirian (C1t-b) or Lower Moscovian (C1t-m1); from Visean to Lower Bashkirian (C1v-b1), Bashkirian (C1v-b) or Moscovian (C1v-m); Middle Visean - Bashkirian (C1v2-b); Serpukhovian - Bashkirian (C1s-b)",
        "ru": "Нижний - средний карбон, возраст частично под вопросом (C1-2?); от Турнейского яруса до Башкирского яруса (C1t-b) или нижнего Московского яруса (C1t-m1); от Визейского яруса до нижнего башкира (C1v-b1), Башкирского яруса (C1v-b) или Московского яруса (C1v-m); средний визе - Башкирский ярус (C1v2-b); Серпуховский ярус - Башкирский ярус (C1s-b)",
        "kk": "Төменгі - ортаңғы карбон, жасы ішінара күмәнді (C1-2?); Турне жікқабатынан Башқұрт жікқабатына (C1t-b) немесе төменгі Мәскеу жікқабатына (C1t-m1) дейін. Визе жікқабатынан төменгі башқұртқа (C1v-b1), Башқұрт жікқабатына (C1v-b) немесе Мәскеу жікқабатына (C1v-m) дейін. Ортаңғы визе - Башқұрт жікқабаты (C1v2-b); Серпухов жікқабаты - Башқұрт жікқабаты (C1s-b)"
      }
    },
    "Silurian - Devonian. Silurian - Lower Devonian (S-D1). Silurian - Lower Devonian (?) (S-D1?). Silurian - Middle Devonian (S-D2). Silurian - Middle Devonian (?) (S-D2?). Upper Silurian - Upper Devonian (S2-D3). Upper Silurian - Middle Devonian (S2-D2). Upper Silurian - Eifelian (S2-D2ef). Upper Silurian - Lower Devonian (S2-D1). Pridolian - Lower Devonian (S2p-D1). Pridolian - Lochkovian (S2p-D1l). Upper Silurian - Lochkovian (S2-D1l). Lower Silurian - Upper Devonian (S1-D3). Lower Silurian - Upper Devonian (?) (S1-D3?). Lower Silurian - Middle Devonian (S1-D2). Lower Silurian - Middle Devonian (?) (S1-D2?). Lower Silurian - Lower Devonian (S1-D1)": {
      "en": "Silurian - Lower Devonian (S-D1, S-D1?); Silurian - Middle Devonian (S-D2, S-D2?); Lower Silurian - Lower Devonian (S1-D1); Lower Silurian - Middle Devonian (S1-D2, S1-D2?); Lower Silurian - Upper Devonian (S1-D3, S1-D3?); Upper Silurian - Lochkovian (S2-D1l); Upper Silurian - Lower Devonian (S2-D1); Upper Silurian - Eifelian (S2-D2ef); Upper Silurian - Middle Devonian (S2-D2); Upper Silurian - Upper Devonian (S2-D3); Pridolian - Lochkovian (S2p-D1l); Pridolian - Lower Devonian (S2p-D1)",
      "ru": "Силур - нижний девон (S-D1, S-D1?); силур - средний девон (S-D2, S-D2?); нижний силур - нижний девон (S1-D1); нижний силур - средний девон (S1-D2, S1-D2?); нижний силур - верхний девон (S1-D3, S1-D3?); верхний силур - Лохковский ярус (S2-D1l); верхний силур - нижний девон (S2-D1); верхний силур - Эйфельский ярус (S2-D2ef); верхний силур - средний девон (S2-D2); верхний силур - верхний девон (S2-D3); Пржидольский ярус - Лохковский ярус (S2p-D1l); Пржидольский ярус - нижний девон (S2p-D1)",
      "kk": "Силур - төменгі девон (S-D1, S-D1?); силур - ортаңғы девон (S-D2, S-D2?); төменгі силур - төменгі девон (S1-D1); төменгі силур - ортаңғы девон (S1-D2, S1-D2?); төменгі силур - жоғарғы девон (S1-D3, S1-D3?); жоғарғы силур - Лохков жікқабаты (S2-D1l); жоғарғы силур - төменгі девон (S2-D1); жоғарғы силур - Эйфель жікқабаты (S2-D2ef); жоғарғы силур - ортаңғы девон (S2-D2); жоғарғы силур - жоғарғы девон (S2-D3); Пржидол жікқабаты - Лохков жікқабаты (S2p-D1l); Пржидол жікқабаты - төменгі девон (S2p-D1)",
      "before": {
        "ru": "Силур - Девон. Силур - Нижний девон (S-D1). Силур - Нижний девон (?) (S-D1?). Силур - Средний девон (S-D2). Силур - Средний девон (?) (S-D2?). Верхний силур - Верхний девон (S2-D3). Верхний силур - Средний девон (S2-D2). Верхний силур - Эйфельский ярус (S2-D2ef). Верхний силур - Нижний девон (S2-D1). Пржидольский ярус - Нижний девон (S2p-D1). Пржидольский ярус - Лохковский ярус (S2p-D1l). Верхний силур - Лохковский ярус (S2-D1l). Нижний силур - Верхний девон (S1-D3). Нижний силур - Верхний девон (?) (S1-D3?). Нижний силур - Средний девон (S1-D2). Нижний силур - Средний девон (?) (S1-D2?). Нижний силур - Нижний девон (S1-D1)",
        "kk": "Силур - Девон. Силур - Төменгі девон (S-D1). Силур - Төменгі девон (?) (S-D1?). Силур - Ортаңғы девон (S-D2). Силур - Ортаңғы девон (?) (S-D2?). Жоғарғы силур - Жоғарғы девон (S2-D3). Жоғарғы силур - Ортаңғы девон (S2-D2). Жоғарғы силур - Эйфель жікқабаты (S2-D2ef). Жоғарғы силур - Төменгі девон (S2-D1). Пржидол жікқабаты - Төменгі девон (S2p-D1). Пржидол жікқабаты - Лохков жікқабаты (S2p-D1l). Жоғарғы силур - Лохков жікқабаты (S2-D1l). Төменгі силур - Жоғарғы девон (S1-D3). Төменгі силур - Жоғарғы девон (?) (S1-D3?). Төменгі силур - Ортаңғы девон (S1-D2). Төменгі силур - Ортаңғы девон (?) (S1-D2?). Төменгі силур - Төменгі девон (S1-D1)"
      },
      "raw": [
        "Silurian - Devonian. Silurian - Lower Devonian (S-D,). Silurian - Lower Devonian (?) (S-D,?). Silurian - Middle Devonian (S-D2). Silurian - Middle Devonian (?) (S-D2?). Upper Silurian - Upper Devonian (S-D3). Upper Silurian - Middle Devonian (S2-D2). Upper Silurian - Eifelian (S2-D2ef). Upper Silurian - Lower Devonian (S2-D,). Pridolian - Lower Devonian (S2p-D,). Pridolian - Lochkovian (S2p-D,l). Upper Silurian - Lochkovian (S2-D,l). Lower Silurian - Upper Devonian (S,-Ds). Lower Silurian - Upper Devonian (?) (S,-D3?). Lower Silurian - Middle Devonian (S,-D2). Lower Silurian - Middle Devonian (?) (S,-D,?). Lower Silurian - Lower Devonian (S,-D,)"
      ],
      "previous": {
        "en": "Silurian - Devonian. From Silurian to Lower Devonian (S-D1; uncertain S-D1?) or Middle Devonian (S-D2; uncertain S-D2?); from Lower Silurian to Lower Devonian (S1-D1), Middle Devonian (S1-D2; uncertain S1-D2?) or Upper Devonian (S1-D3; uncertain S1-D3?); from Upper Silurian to Lochkovian (S2-D1l), Lower Devonian (S2-D1), Eifelian (S2-D2ef), Middle Devonian (S2-D2) or Upper Devonian (S2-D3); from Pridolian to Lochkovian (S2p-D1l) or Lower Devonian (S2p-D1)",
        "ru": "Силур - девон. От силура до нижнего девона (S-D1; под вопросом S-D1?) или среднего девона (S-D2; под вопросом S-D2?); от нижнего силура до нижнего девона (S1-D1), среднего девона (S1-D2; под вопросом S1-D2?) или верхнего девона (S1-D3; под вопросом S1-D3?); от верхнего силура до Лохковского яруса (S2-D1l), нижнего девона (S2-D1), Эйфельского яруса (S2-D2ef), среднего девона (S2-D2) или верхнего девона (S2-D3); от Пржидольского яруса до Лохковского яруса (S2p-D1l) или нижнего девона (S2p-D1)",
        "kk": "Силур - девон. Силурдан төменгі девонға (S-D1; күмәнді S-D1?) немесе ортаңғы девонға (S-D2; күмәнді S-D2?) дейін. Төменгі силурдан төменгі девонға (S1-D1), ортаңғы девонға (S1-D2; күмәнді S1-D2?) немесе жоғарғы девонға (S1-D3; күмәнді S1-D3?) дейін. Жоғарғы силурдан Лохков жікқабатына (S2-D1l), төменгі девонға (S2-D1), Эйфель жікқабатына (S2-D2ef), ортаңғы девонға (S2-D2) немесе жоғарғы девонға (S2-D3) дейін. Пржидол жікқабатынан Лохков жікқабатына (S2p-D1l) немесе төменгі девонға (S2p-D1) дейін"
      }
    },
    "Lower - Middle Cambrian. Lower - Middle Cambrian (?) (C1-2?)": {
      "en": "Lower - Middle Cambrian (C1-2?)",
      "ru": "Нижний - средний кембрий (C1-2?)",
      "kk": "Төменгі - ортаңғы кембрий (C1-2?)",
      "before": {
        "ru": "Нижний - средний кембрий. Нижний - средний кембрий (?) (C1-2?)",
        "kk": "Төменгі - ортаңғы кембрий. Төменгі - ортаңғы кембрий (?) (C1-2?)"
      },
      "previous": {
        "en": "Lower - Middle Cambrian, partly uncertain (C1-2?)",
        "ru": "Нижний - средний кембрий, возраст частично под вопросом (C1-2?)",
        "kk": "Төменгі - ортаңғы кембрий, жасы ішінара күмәнді (C1-2?)"
      }
    },
    "Triassic (undivided). Triassic (?) (T?) Lower - Upper Triassic (T1-3)": {
      "en": "Triassic, undivided (T?); Lower - Upper Triassic (T1-3)",
      "ru": "Триас, нерасчлененный (T?); нижний - верхний триас (T1-3)",
      "kk": "Триас, бөлінбеген (T?); төменгі - жоғарғы триас (T1-3)",
      "before": {
        "ru": "Триас (нерасчлененные). Триас (?) (T?) Нижний - верхний триас (T1-3)",
        "kk": "Триас (бөлінбеген). Триас (?) (T?) Төменгі - жоғарғы триас (T1-3)"
      },
      "previous": {
        "en": "Triassic (undivided), partly uncertain (T?); Lower - Upper Triassic (T1-3)",
        "ru": "Триас (нерасчлененный), возраст частично под вопросом (T?); нижний - верхний триас (T1-3)",
        "kk": "Триас (бөлінбеген), жасы ішінара күмәнді (T?); төменгі - жоғарғы триас (T1-3)"
      }
    },
    "Lower Carboniferous. Lower Carboniferous (?) (C1?)": {
      "en": "Lower Carboniferous (C1?)",
      "ru": "Нижний карбон (C1?)",
      "kk": "Төменгі карбон (C1?)",
      "before": {
        "ru": "Нижний карбон. Нижний карбон (?) (C1?)",
        "kk": "Төменгі карбон. Төменгі карбон (?) (C1?)"
      },
      "raw": [
        "Lower Carbiniferous. Lower Carbiniferous (?) (C,?)"
      ],
      "previous": {
        "en": "Lower Carboniferous, partly uncertain (C1?)",
        "ru": "Нижний карбон, возраст частично под вопросом (C1?)",
        "kk": "Төменгі карбон, жасы ішінара күмәнді (C1?)"
      }
    },
    "Middle Jurassic. Bajocian (J2b). Bajocian (?) (J2b?)": {
      "en": "Middle Jurassic: Bajocian (J2b, J2b?)",
      "ru": "Средняя юра: Байос (J2b, J2b?)",
      "kk": "Ортаңғы юра: Байос (J2b, J2b?)",
      "before": {
        "ru": "Средняя юра. Байос (J2b). Байос (?) (J2b?)",
        "kk": "Ортаңғы юра. Байос (J2b). Байос (?) (J2b?)"
      },
      "raw": [
        "Middle Jurassic. Bajocian (J,b). Bajocian (?) (J2b?)"
      ],
      "previous": {
        "en": "Middle Jurassic: Bajocian (J2b; uncertain J2b?)",
        "ru": "Средняя юра: Байос (J2b; под вопросом J2b?)",
        "kk": "Ортаңғы юра: Байос (J2b; күмәнді J2b?)"
      }
    },
    "Cambrian (undivided). Cambrian (?) (C?)": {
      "en": "Cambrian, undivided (C?)",
      "ru": "Кембрий, нерасчлененный (C?)",
      "kk": "Кембрий, бөлінбеген (C?)",
      "before": {
        "ru": "Кембрий (нерасчлененные). Кембрий (?) (C?)",
        "kk": "Кембрий (бөлінбеген). Кембрий (?) (C?)"
      },
      "previous": {
        "en": "Cambrian (undivided), partly uncertain (C?)",
        "ru": "Кембрий (нерасчлененные), возраст частично под вопросом (C?)",
        "kk": "Кембрий (бөлінбеген), жасы ішінара күмәнді (C?)"
      }
    },
    "Riphean (?) (lower part undivided) / Upper Riphean (upper part)": {
      "en": "Lower part: undivided Riphean (?); upper part: Upper Riphean",
      "ru": "Нижняя часть: нерасчлененный рифей (?); верхняя часть: верхний рифей",
      "kk": "Төменгі бөлігі: бөлінбеген рифей (?); жоғарғы бөлігі: жоғарғы рифей",
      "before": {
        "ru": "Рифей (?) (нижняя часть нерасчлененная) / Верхний рифей (верхняя часть)",
        "kk": "Рифей (?) (төменгі бөлігі бөлінбеген) / Жоғарғы рифей (жоғарғы бөлігі)"
      }
    },
    "Upper Triassic (upper part - T3)": {
      "en": "Upper Triassic, upper part (T3)",
      "ru": "Верхний триас, верхняя часть (T3)",
      "kk": "Жоғарғы триас, жоғарғы бөлігі (T3)",
      "before": {
        "ru": "Верхний триас (верхняя часть - T3)",
        "kk": "Жоғарғы триас (жоғарғы бөлігі - T3)"
      }
    },
    "Middle Cambrian. Middle Cambrian (?) (C2?)": {
      "en": "Middle Cambrian (C2?)",
      "ru": "Средний кембрий (C2?)",
      "kk": "Ортаңғы кембрий (C2?)",
      "before": {
        "ru": "Средний кембрий. Средний кембрий (?) (C2?)",
        "kk": "Ортаңғы кембрий. Ортаңғы кембрий (?) (C2?)"
      },
      "raw": [
        "Middle Cambrian. Middle Cambrian (?) (C 2?)"
      ],
      "previous": {
        "en": "Middle Cambrian, partly uncertain (C2?)",
        "ru": "Средний кембрий, возраст частично под вопросом (C2?)",
        "kk": "Ортаңғы кембрий, жасы ішінара күмәнді (C2?)"
      }
    },
    "Llanvirnian. Llanvirnian (?) (O2l?)": {
      "en": "Llanvirnian (O2l?)",
      "ru": "Лланвирнский ярус (O2l?)",
      "kk": "Лланвирн жікқабаты (O2l?)",
      "before": {
        "ru": "Лланвирнский ярус. Лланвирнский ярус (?) (O2l?)",
        "kk": "Лланвирн жікқабаты. Лланвирн жікқабаты (?) (O2l?)"
      },
      "raw": [
        "Llanvirnian. Llanvirnian (?) (Ol?)"
      ],
      "previous": {
        "en": "Llanvirnian, partly uncertain (O2l?)",
        "ru": "Лланвирнский ярус, возраст частично под вопросом (O2l?)",
        "kk": "Лланвирн жікқабаты, жасы ішінара күмәнді (O2l?)"
      }
    },
    "Llandoverian. Upper Llandoverian (S1l3)": {
      "en": "Upper Llandoverian (S1l3)",
      "ru": "Верхний лландовери (S1l3)",
      "kk": "Жоғарғы лландовери (S1l3)",
      "before": {
        "ru": "Лландоверийский ярус. Верхний лландовери (S1l3)",
        "kk": "Лландовери жікқабаты. Жоғарғы лландовери (S1l3)"
      },
      "raw": [
        "Llandoverian. Upper Llandoverian (S;l3)"
      ],
      "previous": {
        "en": "Llandoverian, including upper part (S1l3)",
        "ru": "Лландоверийский ярус, включая верхнюю часть (S1l3)",
        "kk": "Лландовери жікқабаты, жоғарғы бөлігін қоса (S1l3)"
      }
    },
    "Upper Permian (lower part). Upper Permian (lower part) (?) (P2?)": {
      "en": "Upper Permian, lower part (P2?)",
      "ru": "Верхняя пермь, нижняя часть (P2?)",
      "kk": "Жоғарғы пермь, төменгі бөлігі (P2?)",
      "before": {
        "ru": "Верхняя пермь (нижняя часть). Верхняя пермь (нижняя часть) (?) (P2?)",
        "kk": "Жоғарғы пермь (төменгі бөлігі). Жоғарғы пермь (төменгі бөлігі) (?) (P2?)"
      },
      "previous": {
        "en": "Upper Permian (lower part), partly uncertain (P2?)",
        "ru": "Верхняя пермь (нижняя часть), возраст частично под вопросом (P2?)",
        "kk": "Жоғарғы пермь (төменгі бөлігі), жасы ішінара күмәнді (P2?)"
      }
    },
    "Upper Triassic - Upper Jurassic. Upper Triassic - Middle Jurassic (T3-J2). Upper Triassic - Lower Jurassic (T3-J)": {
      "en": "Upper Triassic - Upper Jurassic: Upper Triassic - Lower Jurassic (T3-J); Upper Triassic - Middle Jurassic (T3-J2)",
      "ru": "Верхний триас - верхняя юра: Верхний триас - нижняя юра (T3-J); верхний триас - средняя юра (T3-J2)",
      "kk": "Жоғарғы триас - жоғарғы юра: Жоғарғы триас - төменгі юра (T3-J); жоғарғы триас - ортаңғы юра (T3-J2)",
      "before": {
        "ru": "Верхний триас - Верхняя юра. Верхний триас - Средняя юра (T3-J2). Верхний триас - Нижняя юра (T3-J)",
        "kk": "Жоғарғы триас - Жоғарғы юра. Жоғарғы триас - Ортаңғы юра (T3-J2). Жоғарғы триас - Төменгі юра (T3-J)"
      },
      "previous": {
        "en": "From Upper Triassic to Lower Jurassic (T3-J), Middle Jurassic (T3-J2) or Upper Jurassic",
        "ru": "От верхнего триаса до нижней юры (T3-J), средней юры (T3-J2) или верхней юры",
        "kk": "Жоғарғы триастан төменгі юраға (T3-J), ортаңғы юраға (T3-J2) немесе жоғарғы юраға дейін"
      }
    },
    "Paleogene (undivided). Paleogene (?) (P?)": {
      "en": "Paleogene, undivided (P?)",
      "ru": "Палеоген, нерасчлененный (P?)",
      "kk": "Палеоген, бөлінбеген (P?)",
      "before": {
        "ru": "Палеоген (нерасчлененные). Палеоген (?) (P?)",
        "kk": "Палеоген (бөлінбеген). Палеоген (?) (P?)"
      },
      "previous": {
        "en": "Paleogene (undivided), partly uncertain (P?)",
        "ru": "Палеоген (нерасчлененные), возраст частично под вопросом (P?)",
        "kk": "Палеоген (бөлінбеген), жасы ішінара күмәнді (P?)"
      }
    },
    "Upper Permian - Lower Triassic. Lower Permian - Upper Triassic (P1-T3). Lower Permian - Middle Triassic (P1-T2)": {
      "en": "Upper Permian - Lower Triassic: Lower Permian - Middle Triassic (P1-T2); Lower Permian - Upper Triassic (P1-T3)",
      "ru": "Верхняя пермь - нижний триас: Нижняя пермь - средний триас (P1-T2); нижняя пермь - верхний триас (P1-T3)",
      "kk": "Жоғарғы пермь - төменгі триас: Төменгі пермь - ортаңғы триас (P1-T2); төменгі пермь - жоғарғы триас (P1-T3)",
      "before": {
        "ru": "Верхняя пермь - Нижний триас. Нижняя пермь - Верхний триас (P1-T3). Нижняя пермь - Средний триас (P1-T2)",
        "kk": "Жоғарғы пермь - Төменгі триас. Төменгі пермь - Жоғарғы триас (P1-T3). Төменгі пермь - Ортаңғы триас (P1-T2)"
      },
      "raw": [
        "Upper Permian - Lower Triassic. Lower Permian - Upper Triassic (P,-T3). Lower Permian - Middle Triassic (P,-T2)"
      ],
      "previous": {
        "en": "Upper Permian - Lower Triassic; from Lower Permian to Middle Triassic (P1-T2) or Upper Triassic (P1-T3)",
        "ru": "Верхняя пермь - нижний триас; от нижней перми до среднего триаса (P1-T2) или верхнего триаса (P1-T3)",
        "kk": "Жоғарғы пермь - төменгі триас; төменгі пермьнен ортаңғы триасқа (P1-T2) немесе жоғарғы триасқа (P1-T3) дейін"
      }
    },
    "Bashkirian. Bashkirian (?) (C2b?)": {
      "en": "Bashkirian (C2b?)",
      "ru": "Башкирский ярус (C2b?)",
      "kk": "Башқұрт жікқабаты (C2b?)",
      "before": {
        "ru": "Башкирский ярус. Башкирский ярус (?) (C2b?)",
        "kk": "Башқұрт жікқабаты. Башқұрт жікқабаты (?) (C2b?)"
      },
      "raw": [
        "Bashkirian. Bashkirian (?) (C,b?)"
      ],
      "previous": {
        "en": "Bashkirian, partly uncertain (C2b?)",
        "ru": "Башкирский ярус, возраст частично под вопросом (C2b?)",
        "kk": "Башқұрт жікқабаты, жасы ішінара күмәнді (C2b?)"
      }
    },
    "Moscovian. Lower Moscovian (C2m1). Lower Moscovian (?) (C2m1?)": {
      "en": "Lower Moscovian (C2m1, C2m1?)",
      "ru": "Нижний московский ярус (C2m1, C2m1?)",
      "kk": "Төменгі мәскеу жікқабаты (C2m1, C2m1?)",
      "before": {
        "ru": "Московский ярус. Нижний московский ярус (C2m1). Нижний московский ярус (?) (C2m1?)",
        "kk": "Мәскеу жікқабаты. Төменгі мәскеу жікқабаты (C2m1). Төменгі мәскеу жікқабаты (?) (C2m1?)"
      },
      "raw": [
        "Moscovian. Lower Moscovian (C2-m,) Lower Moscovian (?) (C2-m,?)"
      ],
      "previous": {
        "en": "Moscovian, including Lower Moscovian (C2m1; uncertain C2m1?)",
        "ru": "Московский ярус, включая нижнюю часть (C2m1; под вопросом C2m1?)",
        "kk": "Мәскеу жікқабаты, төменгі бөлігін қоса (C2m1; күмәнді C2m1?)"
      }
    },
    "Lower - Middle Jurassic. Toarcian - Bajocian (Jt-b). Hettangian-Aalenian (Jg-a). Hettangian-Aalenian (?) (Jg-a?)": {
      "en": "Lower - Middle Jurassic: Toarcian - Bajocian (Jt-b); Hettangian - Aalenian (Jg-a, Jg-a?)",
      "ru": "Нижняя - средняя юра: Тоар - Байос (Jt-b); Геттанг - аален (Jg-a, Jg-a?)",
      "kk": "Төменгі - ортаңғы юра: Тоар - Байос (Jt-b); Геттанг - аален (Jg-a, Jg-a?)",
      "before": {
        "ru": "Нижняя - средняя юра. Тоар - Байос (Jt-b). Геттанг - аален (Jg-a). Геттанг - аален (?) (Jg-a?)",
        "kk": "Төменгі - ортаңғы юра. Тоар - Байос (Jt-b). Геттанг - аален (Jg-a). Геттанг - аален (?) (Jg-a?)"
      },
      "raw": [
        "Lower - Middle Jurassic. Toarcian- Bajocian (Jt-b). Hettangian-Aalenian (Jg-a). Hettangian-Aalenian (?) (Jg-a?)"
      ],
      "previous": {
        "en": "Lower - Middle Jurassic: Toarcian - Bajocian (Jt-b); Hettangian - Aalenian (Jg-a; uncertain Jg-a?)",
        "ru": "Нижняя - средняя юра: Тоар - Байос (Jt-b); Геттанг - аален (Jg-a; под вопросом Jg-a?)",
        "kk": "Төменгі - ортаңғы юра: Тоар - Байос (Jt-b); Геттанг - аален (Jg-a; күмәнді Jg-a?)"
      }
    }
  };
  // GEO1967_DISPLAY_END

  function findGeo1967Display(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    var key = cleanLegendLabel(raw);
    return Object.prototype.hasOwnProperty.call(GEO1967_DISPLAY, key) ? GEO1967_DISPLAY[key] : null;
  }

  // Previously logged GPS points contain a snapshot, sometimes cut off at 120 characters.
  function savedGeo1967Unit(unit) {
    if (typeof unit !== 'string' || !unit) return unit;
    var sep = unit.indexOf(' \u00B7 ');
    if (sep < 0) return unit;
    var title = unit.slice(0, sep);
    var titles = {
      en: 'Geological map 1:1.5M',
      ru: 'Геологическая карта 1:1 500 000',
      kk: 'Геологиялық карта 1:1 500 000'
    };
    var lang = ['en', 'ru', 'kk'].filter(function (l) { return titles[l] === title; })[0];
    if (!lang) return unit;
    var label = unit.slice(sep + 3);
    var matches = [];
    Object.keys(GEO1967_DISPLAY).forEach(function (key) {
      var e = GEO1967_DISPLAY[key];
      var old = lang === 'en' ? key : e.before[lang];
      var next = e[lang];
      var versions = [old, next];
      if (e.previous && e.previous[lang]) versions.push(e.previous[lang]);
      var hit = versions.some(function (v) {
        return label === v || (unit.length === 120 && v.indexOf(label) === 0);
      });
      if (hit && matches.indexOf(next) < 0) matches.push(next);
    });
    return matches.length === 1 ? (title + ' \u00B7 ' + matches[0]).slice(0, 120) : unit;
  }

  function pickLegend(entry) {
    if (!entry) return '';
    var display = findGeo1967Display(entry.l || entry.label || '');
    if (display && !(current !== 'en' && entry['l_' + current])) return display[current] || display.en;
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

  global.atlasI18n = { t: t, pick: pick, pickLegend: pickLegend, savedGeoUnit: savedGeo1967Unit, lang: function () { return current; }, setLang: setLang, apply: apply, onChange: onChange, STR: STR };
})(window);

