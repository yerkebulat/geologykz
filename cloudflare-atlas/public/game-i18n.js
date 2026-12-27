/* Shared i18n for /game, /strata, and /driller. Syncs with main atlas localStorage key. */
(function (global) {
  'use strict';

  var STORAGE = 'kzgeology-lang';
  var STR = {
    'hub.title': { en: 'Play · kzgeology', kk: 'Ойындар · kzgeology', ru: 'Игры · kzgeology' },
    'hub.h1': { en: 'Play', kk: 'Ойындар', ru: 'Игры' },
    'hub.back': { en: 'Back to atlas', kk: 'Атласқа оралу', ru: 'К атласу' },
    'hub.games': { en: 'Games', kk: 'Ойындар', ru: 'Игры' },
    'hub.strataName': { en: 'Strata', kk: 'Страта', ru: 'Страта' },
    'hub.strataTag': { en: 'Stack the rocks', kk: 'Тау жыныстарын қалау', ru: 'Собери пласты' },
    'hub.drillerName': { en: 'Core Driller', kk: 'Бұрғылау', ru: 'Колонковый бур' },
    'hub.drillerTag': { en: 'Dig the strata', kk: 'Қабаттарды бұрғылаңыз', ru: 'Бурите сквозь пласты' },

    'strata.title': { en: 'Strata · kzgeology', kk: 'Страта · kzgeology', ru: 'Страта · kzgeology' },
    'strata.h1': { en: 'Strata', kk: 'Страта', ru: 'Страта' },
    'strata.desc': { en: 'Stack the rocks of Kazakhstan.', kk: 'Қазақстан тау жыныстарын қалаңыз.', ru: 'Соберите пласты Казахстана.' },
    'strata.hint': { en: 'Keys, or tap and swipe', kk: 'Пернелер немесе түрту мен сырғыту', ru: 'Клавиши или касания и свайпы' },
    'strata.deadTitle': { en: 'Run over', kk: 'Ойын аяқталды', ru: 'Игра окончена' },
    'strata.deadHint': { en: 'Press a key or tap', kk: 'Пернені басыңыз немесе түртіңіз', ru: 'Нажмите клавишу или экран' },
    'strata.hold': { en: 'Hold', kk: 'Ұстау', ru: 'Запас' },
    'strata.rot': { en: 'Rot', kk: 'Бұру', ru: 'Пов' },
    'strata.drop': { en: 'Drop', kk: 'Түсіру', ru: 'Сброс' },

    'driller.title': { en: 'Core Driller · kzgeology', kk: 'Бұрғылау · kzgeology', ru: 'Колонковый бур · kzgeology' },
    'driller.h1': { en: 'Core Driller', kk: 'Бұрғылау', ru: 'Колонковый бур' },
    'driller.desc': {
      en: 'Steer left and right. The drill does the rest. Last about a minute. Watch for water and cave-ins.',
      kk: 'Солға және оңға бұрылыңыз. Бұрғы өзі төмен түседі. Шамамен бір минут шыдаңыз. Су мен опырылудан сақтаныңыз.',
      ru: 'Рулите влево и вправо. Бур идет сам. Продержитесь около минуты. Остерегайтесь воды и обвалов.'
    },
    'driller.hint': {
      en: 'Arrows or A D. On a phone, hold the left or right side.',
      kk: 'Көрсеткілер немесе A D. Телефонда сол не оң жақты басып тұрыңыз.',
      ru: 'Стрелки или A D. На телефоне удерживайте левый или правый край.'
    },
    'driller.legFuel': { en: 'refuel', kk: 'отын', ru: 'топливо' },
    'driller.legDanger': { en: 'danger', kk: 'қауіп', ru: 'опасность' },
    'driller.legOre': { en: 'ore', kk: 'кен', ru: 'руда' },
    'driller.deadTitle': { en: 'Dive over', kk: 'Бұрғылау аяқталды', ru: 'Бурение окончено' },
    'driller.deadHint': { en: 'Play again', kk: 'Қайта ойнау', ru: 'Играть снова' },
    'driller.deeper': { en: 'Deeper beds wait below.', kk: 'Төменде тереңірек қабаттар күтіп тұр.', ru: 'Глубже ждут новые пласты.' },
    'driller.newRecord': { en: 'New depth record.', kk: 'Жаңа тереңдік рекорды.', ru: 'Новый рекорд глубины.' },

    'hud.score': { en: 'Score', kk: 'Ұпай', ru: 'Счет' },
    'hud.best': { en: 'Best', kk: 'Рекорд', ru: 'Рекорд' },
    'hud.today': { en: 'Today', kk: 'Бүгін', ru: 'Сегодня' },
    'hud.lv': { en: 'Lv', kk: 'Дең', ru: 'Ур' },
    'hud.lines': { en: 'Lines', kk: 'Жол', ru: 'Линии' },
    'hud.depth': { en: 'Depth', kk: 'Тереңдік', ru: 'Глубина' },
    'hud.fuel': { en: 'Fuel', kk: 'Отын', ru: 'Топливо' },
    'unit.m': { en: 'm', kk: 'м', ru: 'м' },

    'btn.play': { en: 'Play', kk: 'Ойнау', ru: 'Играть' },
    'btn.daily': { en: 'Daily', kk: 'Күндік', ru: 'Дневной' },
    'btn.collection': { en: 'Collection', kk: 'Жинақ', ru: 'Коллекция' },
    'btn.back': { en: 'Back', kk: 'Артқа', ru: 'Назад' },
    'btn.music': { en: 'Music', kk: 'Музыка', ru: 'Музыка' },
    'btn.musicOff': { en: 'Music off', kk: 'Музыка өшірулі', ru: 'Музыка выкл' },
    'btn.sfx': { en: 'SFX', kk: 'Дыбыс', ru: 'Звуки' },
    'btn.sfxOff': { en: 'SFX off', kk: 'Дыбыс өшірулі', ru: 'Звуки выкл' },
    'btn.restart': { en: 'Restart', kk: 'Қайта бастау', ru: 'Заново' },
    'btn.menu': { en: 'Menu', kk: 'Мәзір', ru: 'Меню' },
    'cards.notFound': { en: 'Not found yet.', kk: 'Әлі табылған жоқ.', ru: 'Пока не найдено.' }
  };

  var ERAS = {
    Quaternary: { en: 'Quaternary', kk: 'Төрттік', ru: 'Четвертичный' },
    Neogene: { en: 'Neogene', kk: 'Неоген', ru: 'Неоген' },
    Paleogene: { en: 'Paleogene', kk: 'Палеоген', ru: 'Палеоген' },
    Cretaceous: { en: 'Cretaceous', kk: 'Бор', ru: 'Мел' },
    Jurassic: { en: 'Jurassic', kk: 'Юра', ru: 'Юра' },
    Triassic: { en: 'Triassic', kk: 'Триас', ru: 'Триас' },
    Permian: { en: 'Permian', kk: 'Пермь', ru: 'Пермь' },
    Carboniferous: { en: 'Carboniferous', kk: 'Карбон', ru: 'Карбон' },
    Devonian: { en: 'Devonian', kk: 'Девон', ru: 'Девон' },
    Silurian: { en: 'Silurian', kk: 'Силур', ru: 'Силур' },
    Ordovician: { en: 'Ordovician', kk: 'Ордовик', ru: 'Ордовик' },
    Cambrian: { en: 'Cambrian', kk: 'Кембрий', ru: 'Кембрий' },
    Precambrian: { en: 'Precambrian', kk: 'Кембрийге дейінгі', ru: 'Докембрий' }
  };

  var CARDS = {
    T: {
      title: { en: 'Malachite', kk: 'Малахит', ru: 'Малахит' },
      fact: {
        en: 'Zhezkazgan copper, sandstone hosted.',
        kk: 'Жезқазған мысы, құмтаста шоғырланған.',
        ru: 'Жезказганская медь, приурочена к песчаникам.'
      }
    },
    I: {
      title: { en: 'Azurite', kk: 'Азурит', ru: 'Азурит' },
      fact: {
        en: 'Copper carbonate, often beside malachite.',
        kk: 'Мыс карбонаты, көбіне малахитпен бірге кездеседі.',
        ru: 'Карбонат меди, часто встречается рядом с малахитом.'
      }
    },
    S: {
      title: { en: 'Hematite', kk: 'Гематит', ru: 'Гематит' },
      fact: {
        en: 'Iron oxide, metallic to earthy lustre.',
        kk: 'Темір оксиді, металдықтан топырақты жылтырға дейін.',
        ru: 'Оксид железа, от металлического до землистого блеска.'
      }
    },
    O: {
      title: { en: 'Sulphur', kk: 'Күкірт', ru: 'Сера' },
      fact: {
        en: 'Native sulphur in volcanic and evaporite beds.',
        kk: 'Жанартаулық және эвапориттік қабаттардағы саф күкірт.',
        ru: 'Самородная сера в вулканических и эвапоритовых толщах.'
      }
    },
    L: {
      title: { en: 'Quartz', kk: 'Кварц', ru: 'Кварц' },
      fact: {
        en: 'Common vein mineral in the Kazakh uplands.',
        kk: 'Сарыарқада кең таралған желілік минерал.',
        ru: 'Распространенный жильный минерал Казахского мелкосопочника.'
      }
    },
    J: {
      title: { en: 'Galena', kk: 'Галенит', ru: 'Галенит' },
      fact: {
        en: 'Lead sulphide, Ridder-Sokolny type.',
        kk: 'Қорғасын сульфиді, Риддер-Сокольный типі.',
        ru: 'Сульфид свинца, тип Риддер-Сокольный.'
      }
    },
    Z: {
      title: { en: 'Chromite', kk: 'Хромит', ru: 'Хромит' },
      fact: {
        en: 'Kempirsai chromite in ultramafic rock.',
        kk: 'Ультранегізді жыныстардағы Кемпірсай хромиті.',
        ru: 'Кемпирсайский хромит в ультраосновных породах.'
      }
    },
    Au: {
      title: { en: 'Gold', kk: 'Алтын', ru: 'Золото' },
      fact: {
        en: 'Bakyrchik-type gold in sulphide shale.',
        kk: 'Сульфидті тақтатастардағы Бақыршық типіндегі алтын.',
        ru: 'Золото бакырчикского типа в сульфидных сланцах.'
      }
    },
    U: {
      title: { en: 'Uranium', kk: 'Уран', ru: 'Уран' },
      fact: {
        en: 'Roll-front uranium, Chu-Sarysu.',
        kk: 'Шу-Сарысу бассейніндегі ролл-фронтты уран.',
        ru: 'Ролл-фронтовый уран Чу-Сарысуйского бассейна.'
      }
    },
    W: {
      title: { en: 'Tungsten', kk: 'Вольфрам', ru: 'Вольфрам' },
      fact: {
        en: 'Akchatau-type tungsten in greisen.',
        kk: 'Грейзендердегі Ақшатау типіндегі вольфрам.',
        ru: 'Вольфрам акшатауского типа в грейзенах.'
      }
    },
    F: {
      title: { en: 'Fault', kk: 'Жарылым', ru: 'Разлом' },
      fact: {
        en: 'A break that offsets the beds.',
        kk: 'Қабаттарды ығыстыратын жарылыс.',
        ru: 'Разрыв, смещающий пласты.'
      }
    }
  };

  var UPGRADES = {
    tank: { en: 'Bigger tank', kk: 'Үлкен бак', ru: 'Большой бак' },
    drill: { en: 'Faster drill', kk: 'Жылдам бұрғы', ru: 'Быстрый бур' },
    magnet: { en: 'Magnet', kk: 'Магнит', ru: 'Магнит' },
    siphon: { en: 'Siphon', kk: 'Сифон', ru: 'Сифон' },
    warn: { en: 'Early warning', kk: 'Ерте ескерту', ru: 'Ранний сигнал' },
    pump: { en: 'Deep pump', kk: 'Терең сорғы', ru: 'Глубокий насос' }
  };

  var current = 'en';
  var listeners = [];

  function normalize(code) {
    if (!code) return null;
    var c = String(code).toLowerCase().slice(0, 2);
    if (c === 'kz') c = 'kk';
    return (c === 'en' || c === 'kk' || c === 'ru') ? c : null;
  }

  function detect() {
    try {
      var q = normalize(new URLSearchParams(location.search).get('lang'));
      if (q) return { lang: q, persist: true };
    } catch (e) {}
    try {
      var s = normalize(localStorage.getItem(STORAGE));
      if (s) return { lang: s, persist: false };
    } catch (e) {}
    try {
      var nav = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
      for (var i = 0; i < nav.length; i++) {
        var n = normalize(nav[i]);
        if (n === 'ru' || n === 'kk') return { lang: n, persist: true };
      }
    } catch (e) {}
    return { lang: 'en', persist: false };
  }

  function t(key) {
    var row = STR[key];
    if (!row) return key;
    return row[current] || row.en || key;
  }

  function era(name) {
    var row = ERAS[name];
    return row ? (row[current] || row.en) : name;
  }

  function cardTitle(id, fallback) {
    var row = CARDS[id];
    return row ? (row.title[current] || row.title.en) : (fallback || id);
  }

  function cardFact(id, fallback) {
    var row = CARDS[id];
    return row ? (row.fact[current] || row.fact.en) : (fallback || '');
  }

  function upgradeName(id, fallback) {
    var row = UPGRADES[id];
    return row ? (row[current] || row.en) : (fallback || id);
  }

  function syncSwitch() {
    document.querySelectorAll('.game-lang [data-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === current));
    });
  }

  function apply() {
    var titleKey = document.documentElement.getAttribute('data-i18n-title');
    if (titleKey) document.title = t(titleKey);
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    syncSwitch();
  }

  function setLang(lang) {
    lang = normalize(lang) || 'en';
    current = lang;
    try { localStorage.setItem(STORAGE, lang); } catch (e) {}
    document.documentElement.lang = lang;
    apply();
    listeners.forEach(function (fn) { try { fn(lang); } catch (e) {} });
  }

  function onChange(fn) { listeners.push(fn); }

  function init() {
    apply();
    document.querySelectorAll('.game-lang [data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });
  }

  var found = detect();
  current = found.lang;
  try { if (found.persist) localStorage.setItem(STORAGE, current); } catch (e) {}
  document.documentElement.lang = current;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.gameI18n = {
    lang: function () { return current; },
    setLang: setLang,
    t: t,
    era: era,
    cardTitle: cardTitle,
    cardFact: cardFact,
    upgradeName: upgradeName,
    apply: apply,
    onChange: onChange
  };
})(window);
