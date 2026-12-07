(function () {
  'use strict';

  const API_BASE = 'http://127.0.0.1:8000/api';
  const FALLBACK_POSTER = 'images/default-poster.jpg';
  const SUPPORTED_LANGS = ['en', 'uk'];

  const KEYS = {
    access: 'kma.access',
    refresh: 'kma.refresh',
    user: 'kma.user',
    lang: 'kma.lang',
    flash: 'kma.flash',
    bio: 'kma.bio'
  };

  const DICT = {
    en: {
      'a11y.skip': 'Skip to content',
      'a11y.language': 'Language',
      'a11y.main': 'Main',
      'a11y.filters': 'Catalog filters',
      'nav.catalog': 'Catalog',
      'nav.add': 'Add film',
      'nav.profile': 'Profile',
      'nav.login': 'Sign in',
      'nav.register': 'Create account',
      'nav.logout': 'Sign out',
      'footer.note': 'A cyber-glass cinema interface for the KMA Films API.',
      'footer.api': 'Backend API',

      'index.kicker': 'DEEP SPACE CINEMA',
      'index.title': 'Your orbit through cinema',
      'index.subtitle': 'A curated signal from the outer rim: cult classics, new releases and everything worth a late-night screening.',
      'index.stat.films': 'films in orbit',
      'index.stat.genres': 'genres charted',
      'index.live': 'Live signal',
      'index.liveAria': 'Catalog is connected to the live API',
      'index.spotlight': 'Spotlight',
      'index.spotlightAria': 'Spotlight a random film',

      'filters.search': 'Search titles, directors, cast',
      'filters.searchAria': 'Search the catalog',
      'filters.genre': 'All genres',
      'filters.year': 'Release year',
      'filters.yearAria': 'Filter by release year',
      'filters.sort': 'Sort',
      'filters.sortAria': 'Sort the catalog',
      'filters.sort.newest': 'Recently added',
      'filters.sort.rating': 'Top rated',
      'filters.sort.year': 'Newest releases',
      'filters.sort.title': 'Title A-Z',
      'filters.reset': 'Reset',
      'filters.results': '{count} films',
      'filters.scanning': 'Scanning the archive...',

      'genre.action': 'Action',
      'genre.adventure': 'Adventure',
      'genre.animation': 'Animation',
      'genre.comedy': 'Comedy',
      'genre.crime': 'Crime',
      'genre.documentary': 'Documentary',
      'genre.drama': 'Drama',
      'genre.family': 'Family',
      'genre.fantasy': 'Fantasy',
      'genre.history': 'History',
      'genre.horror': 'Horror',
      'genre.mystery': 'Mystery',
      'genre.romance': 'Romance',
      'genre.sci-fi': 'Sci-Fi',
      'genre.thriller': 'Thriller',
      'genre.war': 'War',
      'genre.western': 'Western',
      'genre.music': 'Music',

      'card.open': 'Open details for {title}',
      'card.like': 'Like',
      'card.dislike': 'Dislike',
      'card.favorite': 'Favorite',
      'card.watchlist': 'Watchlist',
      'card.delete': 'Delete film',
      'card.deleteConfirm': 'Confirm delete',
      'card.deleted': 'Film deleted.',

      'catalog.details': 'Open details',
      'catalog.empty.title': 'No signal found',
      'catalog.empty.hint': 'Adjust the filters or contribute the first film.',
      'catalog.error.title': 'The archive is offline',
      'catalog.retry': 'Retry',

      'movie.close': 'Close',
      'movie.director': 'Director',
      'movie.cast': 'Cast',
      'movie.synopsis': 'Synopsis',
      'movie.trailer': 'Trailer',
      'movie.trailerTitle': 'YouTube trailer preview',
      'movie.noTrailer': 'No trailer available.',
      'movie.noSynopsis': 'No synopsis has been filed yet.',
      'movie.unknown': 'Unknown',
      'movie.like': 'Like',
      'movie.dislike': 'Dislike',
      'movie.favorite': 'Favorite',
      'movie.watchlist': 'Watchlist',
      'movie.vote.liked': 'Like recorded.',
      'movie.vote.disliked': 'Dislike recorded.',
      'movie.vote.likes': '{count} likes',
      'movie.vote.dislikes': '{count} dislikes',
      'movie.favorite.added': 'Added to favorites.',
      'movie.favorite.removed': 'Removed from favorites.',
      'movie.watchlist.added': 'Added to watchlist.',
      'movie.watchlist.removed': 'Removed from watchlist.',
      'movie.similar': 'Similar films',

      'comments.title': 'Reviews',
      'comments.placeholder': 'Share your take on this film',
      'comments.submit': 'Post review',
      'comments.login': 'Sign in to write a review.',
      'comments.empty': 'No reviews yet. Start the conversation.',
      'comments.count': '{count} reviews',
      'comments.required': 'Write at least 2 characters.',
      'comments.posted': 'Review posted.',
      'comments.deleted': 'Review deleted.',
      'comments.delete': 'Delete',
      'comments.you': 'You',

      'add.title': 'Add a film',
      'add.kicker': 'ARCHIVE INTAKE',
      'add.subtitle': 'Contribute a title to the archive.',
      'add.field.title': 'Title',
      'add.field.description': 'Synopsis',
      'add.field.director': 'Director',
      'add.field.year': 'Year',
      'add.field.rating': 'Rating (0-10)',
      'add.field.country': 'Country',
      'add.field.genre': 'Genres',
      'add.field.actors': 'Cast',
      'add.genrePlaceholder': 'Sci-Fi, Drama',
      'add.field.poster': 'Poster URL',
      'add.field.trailer': 'Trailer URL',
      'add.autofill': 'Auto-fill from OMDb',
      'add.autofillHint': 'Type a title, then pull matching metadata from OMDb.',
      'add.save': 'Publish film',
      'add.cancel': 'Cancel',
      'add.required': 'Title, year and rating are required.',
      'add.range': 'Year must be 1888-2100 and rating 0-10.',
      'add.failed': 'The film could not be published.',
      'add.added': 'Film published.',
      'add.omdb.empty': 'Enter a title before the lookup.',
      'add.omdb.disabled': 'OMDb is not configured on the API.',
      'add.omdb.notFound': 'No OMDb match for that title.',
      'add.omdb.filled': 'Details loaded from OMDb.',
      'add.omdb.error': 'OMDb lookup failed.',

      'auth.login.kicker': 'AUTHENTICATION',
      'auth.login.title': 'Welcome back',
      'auth.login.subtitle': 'Sign in to sync favorites, watchlist and reviews across the archive.',
      'auth.register.kicker': 'NEW CREW',
      'auth.register.title': 'Join the crew',
      'auth.register.subtitle': 'Create an account and build your own cinema orbit.',
      'auth.username': 'Username',
      'auth.password': 'Password',
      'auth.passwordHint': 'Use at least 8 characters, not only digits.',
      'auth.passwordConfirm': 'Confirm password',
      'auth.email': 'Email',
      'auth.login.submit': 'Sign in',
      'auth.register.submit': 'Create account',
      'auth.login.noAccount': 'New to KMA Films?',
      'auth.login.create': 'Create an account',
      'auth.register.hasAccount': 'Already have an account?',
      'auth.register.signIn': 'Sign in',
      'auth.loading': 'Connecting...',
      'auth.error.generic': 'Something went wrong. Try again.',
      'auth.error.required': 'Fill in every required field.',
      'auth.error.network': 'The API is unreachable. Start the backend on port 8000.',
      'auth.invalid': 'Invalid username or password.',
      'auth.passwordMismatch': 'Passwords do not match.',
      'auth.emailExists': 'A user with this email already exists.',
      'auth.usernameExists': 'That username is already taken.',
      'auth.passwordShort': 'The password is too short.',
      'auth.passwordCommon': 'The password is too common.',
      'auth.passwordNumeric': 'The password cannot be entirely numeric.',
      'auth.passwordSimilar': 'The password is too similar to the username.',
      'auth.registered': 'Account created. Welcome aboard.',
      'auth.loggedIn': 'Signed in.',
      'auth.loggedOut': 'Signed out.',
      'auth.required': 'Sign in to continue.',
      'auth.sessionExpired': 'Session expired. Sign in again.',

      'profile.kicker': 'MEMBER PROFILE',
      'profile.title': 'Your profile',
      'profile.memberSince': 'Member since {date}',
      'profile.handle': '@{username}',
      'profile.bio.empty': 'No bio filed yet. Add a short note about your cinema taste.',
      'profile.stat.favorites': 'Favorites',
      'profile.stat.watchlist': 'Watchlist',
      'profile.stat.comments': 'Reviews',
      'profile.tab.favorites': 'Favorites',
      'profile.tab.watchlist': 'Watchlist',
      'profile.empty.favorites': 'No favorites yet. Open a film and tap the heart.',
      'profile.empty.favoritesHint': 'Films you heart in the catalog appear here.',
      'profile.empty.watchlist': 'Your watchlist is empty. Save films for later.',
      'profile.empty.watchlistHint': 'Films you save for later appear here.',
      'profile.error.title': 'Profile signal lost',
      'profile.error.hint': 'The profile could not be loaded. Check the API and try again.',
      'profile.retry': 'Retry',
      'profile.edit': 'Edit profile',
      'profile.edit.title': 'Edit profile',
      'profile.edit.subtitle': 'Update your public details.',
      'profile.field.firstName': 'Display name',
      'profile.field.lastName': 'Last name',
      'profile.field.email': 'Email',
      'profile.field.bio': 'Bio note',
      'profile.bio.hint': 'The API has no bio column, so this note is stored on this device.',
      'profile.save': 'Save changes',
      'profile.cancel': 'Cancel',
      'profile.saved': 'Profile updated.',
      'profile.saveFailed': 'Profile could not be updated.',
      'profile.remove': 'Remove',
      'profile.view': 'View film',
      'profile.removed.favorite': 'Removed from favorites.',
      'profile.removed.watchlist': 'Removed from watchlist.',
      'profile.loading': 'Loading profile...',
      'profile.stats.favorites': '{count} favorites',
      'profile.stats.watchlist': '{count} watchlist',
      'profile.stats.comments': '{count} reviews',

      'toast.dismiss': 'Dismiss notification',
      'errors.network': 'The API is unreachable. Start the backend on port 8000.',
      'errors.unauthorized': 'Sign in to continue.',
      'errors.forbidden': 'You do not have permission for this action.',
      'errors.notFound': 'The requested item was not found.',
      'errors.generic': 'Something went wrong. Try again.',
      'errors.badRequest': 'The request was rejected. Check the values.',

      'time.justNow': 'just now',
      'time.minutes': '{n} min ago',
      'time.hours': '{n} h ago',
      'time.days': '{n} d ago'
    },
    uk: {
      'a11y.skip': 'Перейти до вмісту',
      'a11y.language': 'Мова',
      'a11y.main': 'Головна',
      'a11y.filters': 'Фільтри каталогу',
      'nav.catalog': 'Каталог',
      'nav.add': 'Додати фільм',
      'nav.profile': 'Профіль',
      'nav.login': 'Вхід',
      'nav.register': 'Реєстрація',
      'nav.logout': 'Вийти',
      'footer.note': 'Кіноінтерфейс у стилі кіберскла для KMA Films API.',
      'footer.api': 'API бекенду',

      'index.kicker': 'КІНО ГЛИБОКОГО КОСМОСУ',
      'index.title': 'Твоя орбіта в кіно',
      'index.subtitle': 'Дібраний сигнал із зовнішнього рубежу: культові стрічки, нові релізи та все, що варте нічного сеансу.',
      'index.stat.films': 'фільмів на орбіті',
      'index.stat.genres': 'жанрів на мапі',
      'index.live': 'Живий сигнал',
      'index.liveAria': 'Каталог підключено до живого API',
      'index.spotlight': 'Випадковий',
      'index.spotlightAria': 'Підсвітити випадковий фільм',

      'filters.search': 'Пошук за назвою, режисером, акторами',
      'filters.searchAria': 'Пошук у каталозі',
      'filters.genre': 'Усі жанри',
      'filters.year': 'Рік випуску',
      'filters.yearAria': 'Фільтрувати за роком випуску',
      'filters.sort': 'Сортування',
      'filters.sortAria': 'Сортувати каталог',
      'filters.sort.newest': 'Нещодавно додані',
      'filters.sort.rating': 'Найвищий рейтинг',
      'filters.sort.year': 'Нові релізи',
      'filters.sort.title': 'Назва А-Я',
      'filters.reset': 'Скинути',
      'filters.results': '{count} фільмів',
      'filters.scanning': 'Скануємо архів...',

      'genre.action': 'Екшн',
      'genre.adventure': 'Пригоди',
      'genre.animation': 'Анімація',
      'genre.comedy': 'Комедія',
      'genre.crime': 'Кримінал',
      'genre.documentary': 'Документальний',
      'genre.drama': 'Драма',
      'genre.family': 'Сімейний',
      'genre.fantasy': 'Фентезі',
      'genre.history': 'Історичний',
      'genre.horror': 'Жахи',
      'genre.mystery': 'Детектив',
      'genre.romance': 'Романтика',
      'genre.sci-fi': 'Фантастика',
      'genre.thriller': 'Трилер',
      'genre.war': 'Воєнний',
      'genre.western': 'Вестерн',
      'genre.music': 'Музичний',

      'card.open': 'Відкрити деталі: {title}',
      'card.like': 'Вподобати',
      'card.dislike': 'Не подобається',
      'card.favorite': 'Обране',
      'card.watchlist': 'Дивитися пізніше',
      'card.delete': 'Видалити фільм',
      'card.deleteConfirm': 'Підтвердити видалення',
      'card.deleted': 'Фільм видалено.',

      'catalog.details': 'Детальніше',
      'catalog.empty.title': 'Сигнал не знайдено',
      'catalog.empty.hint': 'Зміни фільтри або додай перший фільм.',
      'catalog.error.title': 'Архів недоступний',
      'catalog.retry': 'Повторити',

      'movie.close': 'Закрити',
      'movie.director': 'Режисер',
      'movie.cast': 'У ролях',
      'movie.synopsis': 'Синопсис',
      'movie.trailer': 'Трейлер',
      'movie.trailerTitle': 'Попередній перегляд трейлера на YouTube',
      'movie.noTrailer': 'Трейлер відсутній.',
      'movie.noSynopsis': 'Опис ще не додано.',
      'movie.unknown': 'Невідомо',
      'movie.like': 'Вподобати',
      'movie.dislike': 'Не подобається',
      'movie.favorite': 'Обране',
      'movie.watchlist': 'Дивитися пізніше',
      'movie.vote.liked': 'Вподобання збережено.',
      'movie.vote.disliked': 'Негативну оцінку збережено.',
      'movie.vote.likes': '{count} вподобань',
      'movie.vote.dislikes': '{count} негативних',
      'movie.favorite.added': 'Додано до обраного.',
      'movie.favorite.removed': 'Видалено з обраного.',
      'movie.watchlist.added': 'Додано до списку перегляду.',
      'movie.watchlist.removed': 'Видалено зі списку перегляду.',
      'movie.similar': 'Схожі фільми',

      'comments.title': 'Рецензії',
      'comments.placeholder': 'Поділись думкою про фільм',
      'comments.submit': 'Опублікувати',
      'comments.login': 'Увійди, щоб написати рецензію.',
      'comments.empty': 'Рецензій ще немає. Почни розмову.',
      'comments.count': '{count} рецензій',
      'comments.required': 'Напиши щонайменше 2 символи.',
      'comments.posted': 'Рецензію опубліковано.',
      'comments.deleted': 'Рецензію видалено.',
      'comments.delete': 'Видалити',
      'comments.you': 'Ти',

      'add.title': 'Додати фільм',
      'add.kicker': 'ПРИЙМАЛЬНЯ АРХІВУ',
      'add.subtitle': 'Додай нову стрічку до архіву.',
      'add.field.title': 'Назва',
      'add.field.description': 'Опис',
      'add.field.director': 'Режисер',
      'add.field.year': 'Рік',
      'add.field.rating': 'Рейтинг (0-10)',
      'add.field.country': 'Країна',
      'add.field.genre': 'Жанри',
      'add.field.actors': 'Актори',
      'add.genrePlaceholder': 'Фантастика, Драма',
      'add.field.poster': 'URL постера',
      'add.field.trailer': 'URL трейлера',
      'add.autofill': 'Автозаповнити з OMDb',
      'add.autofillHint': 'Введи назву, а потім підтягни метадані з OMDb.',
      'add.save': 'Опублікувати',
      'add.cancel': 'Скасувати',
      'add.required': 'Назва, рік і рейтинг обовʼязкові.',
      'add.range': 'Рік має бути 1888-2100, а рейтинг 0-10.',
      'add.failed': 'Не вдалося опублікувати фільм.',
      'add.added': 'Фільм опубліковано.',
      'add.omdb.empty': 'Введи назву перед пошуком.',
      'add.omdb.disabled': 'OMDb не налаштований на API.',
      'add.omdb.notFound': 'OMDb не знайшов такий фільм.',
      'add.omdb.filled': 'Дані завантажено з OMDb.',
      'add.omdb.error': 'Не вдалося отримати дані з OMDb.',

      'auth.login.kicker': 'АВТЕНТИФІКАЦІЯ',
      'auth.login.title': 'З поверненням',
      'auth.login.subtitle': 'Увійди, щоб синхронізувати обране, список перегляду та рецензії.',
      'auth.register.kicker': 'НОВИЙ ЕКІПАЖ',
      'auth.register.title': 'Приєднуйся до екіпажу',
      'auth.register.subtitle': 'Створи акаунт і збудуй власну кіноорбіту.',
      'auth.username': 'Логін',
      'auth.password': 'Пароль',
      'auth.passwordHint': 'Щонайменше 8 символів, не лише цифри.',
      'auth.passwordConfirm': 'Підтверди пароль',
      'auth.email': 'Електронна пошта',
      'auth.login.submit': 'Увійти',
      'auth.register.submit': 'Зареєструватися',
      'auth.login.noAccount': 'Уперше в KMA Films?',
      'auth.login.create': 'Створити акаунт',
      'auth.register.hasAccount': 'Уже маєш акаунт?',
      'auth.register.signIn': 'Увійти',
      'auth.loading': 'Підключення...',
      'auth.error.generic': 'Щось пішло не так. Спробуй ще раз.',
      'auth.error.required': 'Заповни всі обовʼязкові поля.',
      'auth.error.network': 'API недоступний. Запусти бекенд на порту 8000.',
      'auth.invalid': 'Невірний логін або пароль.',
      'auth.passwordMismatch': 'Паролі не збігаються.',
      'auth.emailExists': 'Користувач із такою поштою вже існує.',
      'auth.usernameExists': 'Цей логін уже зайнятий.',
      'auth.passwordShort': 'Пароль занадто короткий.',
      'auth.passwordCommon': 'Пароль занадто поширений.',
      'auth.passwordNumeric': 'Пароль не може складатися лише з цифр.',
      'auth.passwordSimilar': 'Пароль занадто схожий на логін.',
      'auth.registered': 'Акаунт створено. Вітаємо на борту.',
      'auth.loggedIn': 'Вхід виконано.',
      'auth.loggedOut': 'Ви вийшли.',
      'auth.required': 'Увійди, щоб продовжити.',
      'auth.sessionExpired': 'Сесія завершилася. Увійди знову.',

      'profile.kicker': 'ПРОФІЛЬ УЧАСНИКА',
      'profile.title': 'Твій профіль',
      'profile.memberSince': 'Учасник з {date}',
      'profile.handle': '@{username}',
      'profile.bio.empty': 'Біо ще немає. Додай коротку нотатку про свій кіносмак.',
      'profile.stat.favorites': 'Обране',
      'profile.stat.watchlist': 'Дивитися пізніше',
      'profile.stat.comments': 'Рецензії',
      'profile.tab.favorites': 'Обране',
      'profile.tab.watchlist': 'Дивитися пізніше',
      'profile.empty.favorites': 'Обраного ще немає. Відкрий фільм і натисни серце.',
      'profile.empty.favoritesHint': 'Фільми, які ти вподобав у каталозі, зʼявляться тут.',
      'profile.empty.watchlist': 'Список перегляду порожній. Зберігай фільми на потім.',
      'profile.empty.watchlistHint': 'Фільми, збережені на потім, зʼявляться тут.',
      'profile.error.title': 'Сигнал профілю втрачено',
      'profile.error.hint': 'Не вдалося завантажити профіль. Перевір API і спробуй ще раз.',
      'profile.retry': 'Повторити',
      'profile.edit': 'Редагувати профіль',
      'profile.edit.title': 'Редагувати профіль',
      'profile.edit.subtitle': 'Онови свої публічні дані.',
      'profile.field.firstName': 'Імʼя',
      'profile.field.lastName': 'Прізвище',
      'profile.field.email': 'Пошта',
      'profile.field.bio': 'Нотатка про себе',
      'profile.bio.hint': 'В API немає поля біо, тому нотатка зберігається на цьому пристрої.',
      'profile.save': 'Зберегти',
      'profile.cancel': 'Скасувати',
      'profile.saved': 'Профіль оновлено.',
      'profile.saveFailed': 'Не вдалося оновити профіль.',
      'profile.remove': 'Видалити',
      'profile.view': 'Переглянути',
      'profile.removed.favorite': 'Видалено з обраного.',
      'profile.removed.watchlist': 'Видалено зі списку перегляду.',
      'profile.loading': 'Завантажуємо профіль...',
      'profile.stats.favorites': '{count} в обраному',
      'profile.stats.watchlist': '{count} у списку',
      'profile.stats.comments': '{count} рецензій',

      'toast.dismiss': 'Закрити сповіщення',
      'errors.network': 'API недоступний. Запусти бекенд на порту 8000.',
      'errors.unauthorized': 'Увійди, щоб продовжити.',
      'errors.forbidden': 'Немає дозволу на цю дію.',
      'errors.notFound': 'Запитуваний елемент не знайдено.',
      'errors.generic': 'Щось пішло не так. Спробуй ще раз.',
      'errors.badRequest': 'Запит відхилено. Перевір значення.',

      'time.justNow': 'щойно',
      'time.minutes': '{n} хв тому',
      'time.hours': '{n} год тому',
      'time.days': '{n} дн тому'
    }
  };

  const storage = {
    get(key) {
      try {
        return window.localStorage.getItem(key);
      } catch (error) {
        return null;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch (error) {
        /* Storage can be unavailable in private mode. */
      }
    },
    remove(key) {
      try {
        window.localStorage.removeItem(key);
      } catch (error) {
        /* Ignore blocked storage. */
      }
    }
  };

  let lang = storage.get(KEYS.lang);
  if (!SUPPORTED_LANGS.includes(lang)) {
    lang = 'en';
  }

  function t(key, vars) {
    const bundle = DICT[lang] || DICT.en;
    let value = bundle[key];
    if (value === undefined) {
      value = DICT.en[key] !== undefined ? DICT.en[key] : key;
    }
    if (vars) {
      Object.keys(vars).forEach(function (name) {
        value = value.split('{' + name + '}').join(String(vars[name]));
      });
    }
    return value;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function safeUrl(value) {
    if (typeof value !== 'string' || !value.trim()) {
      return '';
    }
    try {
      const url = new URL(value.trim(), window.location.href);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        return url.href;
      }
    } catch (error) {
      return '';
    }
    return '';
  }

  function youtubeId(value) {
    const raw = safeUrl(value);
    if (!raw) {
      return '';
    }
    let parsed;
    try {
      parsed = new URL(raw);
    } catch (error) {
      return '';
    }
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    let id = '';
    if (host === 'youtu.be') {
      id = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (
      host === 'youtube.com' ||
      host === 'youtube-nocookie.com' ||
      host.endsWith('.youtube.com')
    ) {
      if (parsed.pathname === '/watch') {
        id = parsed.searchParams.get('v') || '';
      } else {
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (['embed', 'shorts', 'v'].indexOf(parts[0]) !== -1) {
          id = parts[1] || '';
        }
      }
    }
    return /^[A-Za-z0-9_-]{6,32}$/.test(id) ? id : '';
  }

  function posterUrl(movie) {
    return safeUrl(movie && movie.poster_url) || FALLBACK_POSTER;
  }

  function genreFallbackLabel(genre) {
    const key = 'genre.' + String(genre || '').trim().toLowerCase().replace(/\s+/g, '-');
    const label = t(key);
    return label === key ? String(genre || '') : label;
  }

  function buildPosterFallback(movie) {
    const cover = el('div', 'poster-fallback');
    const badge = el('span', 'poster-fallback-badge', genreFallbackLabel(movie ? movie.genre : ''));
    const year = el('span', 'poster-fallback-year', movie && movie.year ? String(movie.year) : '');
    const title = el('h4', 'poster-fallback-title', movie ? movie.title : '');
    cover.append(badge, year, title);
    return cover;
  }

  function setPoster(img, movie) {
    if (img.dataset.fallbackBound !== '1') {
      img.dataset.fallbackBound = '1';
      img.addEventListener('error', function () {
        if (img.dataset.fallbackUsed === '1') {
          return;
        }
        img.dataset.fallbackUsed = '1';
        img.classList.add('is-fallback');
        const media = img.parentElement;
        if (media) {
          const existing = media.querySelector('.poster-fallback');
          if (existing) {
            existing.remove();
          }
          media.insertBefore(buildPosterFallback(movie), img);
        }
      });
    }
    img.dataset.fallbackUsed = '';
    const url = safeUrl(movie ? movie.poster_url : '') || '';
    img.classList.toggle('is-fallback', !url);
    const media = img.parentElement;
    if (media) {
      const existing = media.querySelector('.poster-fallback');
      if (existing) {
        existing.remove();
      }
    }
    if (url) {
      img.src = url;
    } else if (media) {
      media.insertBefore(buildPosterFallback(movie), img);
    }
  }

  function pluralUk(n, forms) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms.one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms.few;
    return forms.many;
  }

  function countLabel(n, kind) {
    const value = Number(n) || 0;
    if (lang === 'uk') {
      const forms = kind === 'reviews'
        ? { one: value + ' рецензія', few: value + ' рецензії', many: value + ' рецензій' }
        : { one: value + ' фільм', few: value + ' фільми', many: value + ' фільмів' };
      return pluralUk(value, forms);
    }
    if (kind === 'reviews') {
      return value + (value === 1 ? ' review' : ' reviews');
    }
    return value + (value === 1 ? ' film' : ' films');
  }

  function timeAgo(iso) {
    if (!iso) {
      return '';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    const diff = Date.now() - date.getTime();
    const minutes = Math.round(diff / 60000);
    if (minutes < 1) return t('time.justNow');
    if (minutes < 60) return t('time.minutes', { n: minutes });
    const hours = Math.round(minutes / 60);
    if (hours < 24) return t('time.hours', { n: hours });
    const days = Math.round(hours / 24);
    if (days < 30) return t('time.days', { n: days });
    try {
      return new Intl.DateTimeFormat(lang === 'uk' ? 'uk-UA' : 'en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(date);
    } catch (error) {
      return date.toISOString().slice(0, 10);
    }
  }

  function formatDate(iso) {
    if (!iso) {
      return '';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    try {
      return new Intl.DateTimeFormat(lang === 'uk' ? 'uk-UA' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(date);
    } catch (error) {
      return date.toISOString().slice(0, 10);
    }
  }

  function applyI18n(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach(function (node) {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(function (node) {
      node.setAttribute('placeholder', t(node.getAttribute('data-i18n-placeholder')));
    });
    scope.querySelectorAll('[data-i18n-aria]').forEach(function (node) {
      node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria')));
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(function (node) {
      node.setAttribute('title', t(node.getAttribute('data-i18n-title')));
    });
    scope.querySelectorAll('[data-lang-set]').forEach(function (node) {
      const active = node.getAttribute('data-lang-set') === lang;
      node.classList.toggle('is-active', active);
      node.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    document.documentElement.lang = lang;
  }

  function setLang(next) {
    if (!SUPPORTED_LANGS.includes(next) || next === lang) {
      return;
    }
    lang = next;
    storage.set(KEYS.lang, lang);
    applyI18n(document);
    document.dispatchEvent(new CustomEvent('kma:lang', { detail: { lang: lang } }));
  }

  const session = {
    getAccess: function () {
      return storage.get(KEYS.access) || '';
    },
    getRefresh: function () {
      return storage.get(KEYS.refresh) || '';
    },
    getUser: function () {
      const raw = storage.get(KEYS.user);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (error) {
        return null;
      }
    },
    setTokens: function (tokens) {
      if (tokens && tokens.access) storage.set(KEYS.access, tokens.access);
      if (tokens && tokens.refresh) storage.set(KEYS.refresh, tokens.refresh);
    },
    setUser: function (user) {
      if (user) {
        storage.set(KEYS.user, JSON.stringify(user));
      }
    },
    set: function (data) {
      if (data && data.access) storage.set(KEYS.access, data.access);
      if (data && data.refresh) storage.set(KEYS.refresh, data.refresh);
      if (data && data.user) storage.set(KEYS.user, JSON.stringify(data.user));
    },
    clear: function () {
      storage.remove(KEYS.access);
      storage.remove(KEYS.refresh);
      storage.remove(KEYS.user);
    }
  };

  function firstError(value) {
    if (Array.isArray(value) && value.length) {
      return String(value[0]);
    }
    if (typeof value === 'string') {
      return value;
    }
    return '';
  }

  function authErrorMessage(data, status) {
    if (status === 401) {
      return t('auth.invalid');
    }
    if (data && typeof data === 'object') {
      if (data.password_check) return t('auth.passwordMismatch');
      if (data.email) {
        const message = firstError(data.email);
        return /already exists/i.test(message) ? t('auth.emailExists') : message || t('auth.error.generic');
      }
      if (data.username) {
        const message = firstError(data.username);
        return /already exists/i.test(message) ? t('auth.usernameExists') : message || t('auth.error.generic');
      }
      if (data.password) {
        const message = firstError(data.password);
        if (/too short/i.test(message)) return t('auth.passwordShort');
        if (/too common/i.test(message)) return t('auth.passwordCommon');
        if (/entirely numeric/i.test(message)) return t('auth.passwordNumeric');
        if (/too similar/i.test(message)) return t('auth.passwordSimilar');
        return message || t('auth.error.generic');
      }
      if (data.detail) return String(data.detail);
      if (data.message) return String(data.message);
      if (data.non_field_errors) return firstError(data.non_field_errors) || t('auth.error.generic');
      const keys = Object.keys(data);
      if (keys.length) {
        const message = firstError(data[keys[0]]);
        if (message) return message;
      }
    }
    if (status === 0) return t('auth.error.network');
    return t('auth.error.generic');
  }

  function errorMessage(data, status) {
    if (data && typeof data === 'object') {
      if (data.detail) return String(data.detail);
      if (data.message) return String(data.message);
      const keys = Object.keys(data);
      for (let i = 0; i < keys.length; i += 1) {
        const message = firstError(data[keys[i]]);
        if (message) return message;
      }
    }
    if (status === 0) return t('errors.network');
    if (status === 401) return t('errors.unauthorized');
    if (status === 403) return t('errors.forbidden');
    if (status === 404) return t('errors.notFound');
    if (status === 400) return t('errors.badRequest');
    return t('errors.generic');
  }

  class ApiError extends Error {
    constructor(message, status, data) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.data = data;
    }
  }

  let refreshPromise = null;

  function refreshAccess() {
    if (refreshPromise) {
      return refreshPromise;
    }
    const refresh = session.getRefresh();
    if (!refresh) {
      return Promise.resolve(false);
    }
    refreshPromise = fetch(API_BASE + '/token/refresh/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ refresh: refresh })
    })
      .then(function (response) {
        if (!response.ok) return false;
        return response.json().then(function (data) {
          if (data && data.access) {
            session.setTokens({ access: data.access, refresh: data.refresh || refresh });
            return true;
          }
          return false;
        });
      })
      .catch(function () {
        return false;
      })
      .finally(function () {
        refreshPromise = null;
      });
    return refreshPromise;
  }

  async function api(path, options) {
    const config = options || {};
    const method = config.method || 'GET';
    const useAuth = config.auth !== false;
    const headers = { Accept: 'application/json' };
    if (config.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const access = session.getAccess();
    if (useAuth && access) {
      headers.Authorization = 'Bearer ' + access;
    }
    let response;
    try {
      response = await fetch(API_BASE + path, {
        method: method,
        headers: headers,
        body: config.body !== undefined ? JSON.stringify(config.body) : undefined
      });
    } catch (error) {
      throw new ApiError(t('errors.network'), 0, null);
    }

    if (response.status === 401 && useAuth && config.retry !== false) {
      const refreshed = await refreshAccess();
      if (refreshed) {
        return api(path, Object.assign({}, config, { retry: false }));
      }
      session.clear();
    }

    if (response.status === 204) {
      return null;
    }

    const contentType = response.headers.get('content-type') || '';
    let data = null;
    if (contentType.indexOf('application/json') !== -1) {
      data = await response.json().catch(function () {
        return null;
      });
    }

    if (!response.ok) {
      throw new ApiError(errorMessage(data, response.status), response.status, data);
    }
    return data;
  }

  function flash(key, type) {
    storage.set(KEYS.flash, JSON.stringify({ key: key, type: type || 'info' }));
  }

  function consumeFlash() {
    const raw = storage.get(KEYS.flash);
    if (!raw) {
      return;
    }
    storage.remove(KEYS.flash);
    try {
      const payload = JSON.parse(raw);
      if (payload && payload.key) {
        toast(t(payload.key), payload.type || 'info');
      }
    } catch (error) {
      /* Ignore malformed flash payloads. */
    }
  }

  function toastHost() {
    let host = document.getElementById('toast-host');
    if (!host) {
      host = el('div', 'toast-host');
      host.id = 'toast-host';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    return host;
  }

  function toast(message, type, timeout) {
    if (!message) {
      return;
    }
    const host = toastHost();
    while (host.children.length >= 3) {
      host.firstElementChild.remove();
    }
    const item = el('div', 'toast toast-' + (type || 'info'));
    const dot = el('span', 'toast-dot');
    dot.setAttribute('aria-hidden', 'true');
    const text = el('span', 'toast-text', message);
    const close = el('button', 'toast-close', '\u00d7');
    close.type = 'button';
    close.setAttribute('aria-label', t('toast.dismiss'));
    close.addEventListener('click', function () {
      dismiss();
    });
    item.append(dot, text, close);
    host.appendChild(item);
    let removed = false;
    function dismiss() {
      if (removed) return;
      removed = true;
      item.classList.remove('is-visible');
      window.setTimeout(function () {
        item.remove();
      }, 240);
    }
    window.requestAnimationFrame(function () {
      item.classList.add('is-visible');
    });
    window.setTimeout(dismiss, timeout || 4200);
  }

  function updateNavUser() {
    const user = session.getUser();
    document.querySelectorAll('[data-nav-username]').forEach(function (node) {
      node.textContent = user && user.username ? user.username : '';
    });
  }

  function initNav(active) {
    const authed = Boolean(session.getAccess());
    document.querySelectorAll('[data-auth]').forEach(function (node) {
      const wanted = node.getAttribute('data-auth');
      node.hidden = wanted === 'in' ? !authed : authed;
    });
    document.querySelectorAll('[data-nav]').forEach(function (node) {
      const isActive = node.getAttribute('data-nav') === active;
      node.classList.toggle('is-active', isActive);
      if (isActive) {
        node.setAttribute('aria-current', 'page');
      } else {
        node.removeAttribute('aria-current');
      }
    });
    updateNavUser();
    document.querySelectorAll('[data-action="logout"]').forEach(function (button) {
      if (button.dataset.bound === '1') return;
      button.dataset.bound = '1';
      button.addEventListener('click', function () {
        logout();
      });
    });
  }

  async function hydrateUser() {
    if (!session.getAccess()) {
      return null;
    }
    try {
      const user = await api('/users/profile/');
      session.setUser(user);
      updateNavUser();
      document.querySelectorAll('[data-auth="in"]').forEach(function (node) {
        node.hidden = false;
      });
      document.dispatchEvent(new CustomEvent('kma:user', { detail: { user: user } }));
      return user;
    } catch (error) {
      if (error.status === 401) {
        session.clear();
        initNav(document.body ? document.body.getAttribute('data-page') : '');
        document.dispatchEvent(new CustomEvent('kma:user', { detail: { user: null } }));
      }
      return null;
    }
  }

  async function logout() {
    const refresh = session.getRefresh();
    if (refresh) {
      try {
        await api('/auth/logout/', { method: 'POST', body: { refresh: refresh } });
      } catch (error) {
        /* The local session is cleared even if the API call fails. */
      }
    }
    session.clear();
    flash('auth.loggedOut', 'success');
    window.location.href = 'login.html';
  }

  function requireAuth(next) {
    if (session.getAccess()) {
      return true;
    }
    const target = next || 'index.html';
    window.location.replace('login.html?next=' + encodeURIComponent(target));
    return false;
  }

  function safeNext(value) {
    if (!value) {
      return 'index.html';
    }
    const decoded = String(value);
    if (!/^(index|profile)\.html(\?[A-Za-z0-9%._~=&-]*)?$/.test(decoded)) {
      return 'index.html';
    }
    return decoded;
  }

  function bioKey(user) {
    return KEYS.bio + '.' + (user && user.id ? user.id : 'local');
  }

  function readBio(user) {
    return storage.get(bioKey(user)) || '';
  }

  function writeBio(user, value) {
    storage.set(bioKey(user), String(value || ''));
  }

  function bindLanguage() {
    document.querySelectorAll('[data-lang-set]').forEach(function (button) {
      if (button.dataset.bound === '1') return;
      button.dataset.bound = '1';
      button.addEventListener('click', function () {
        setLang(button.getAttribute('data-lang-set'));
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyI18n(document);
    bindLanguage();
    initNav(document.body ? document.body.getAttribute('data-page') || '' : '');
    consumeFlash();
    hydrateUser();
  });

  window.KMA = {
    API_BASE: API_BASE,
    FALLBACK_POSTER: FALLBACK_POSTER,
    ApiError: ApiError,
    t: t,
    lang: function () {
      return lang;
    },
    setLang: setLang,
    applyI18n: applyI18n,
    el: el,
    api: api,
    session: session,
    toast: toast,
    flash: flash,
    initNav: initNav,
    hydrateUser: hydrateUser,
    logout: logout,
    requireAuth: requireAuth,
    safeNext: safeNext,
    authErrorMessage: authErrorMessage,
    safeUrl: safeUrl,
    youtubeId: youtubeId,
    posterUrl: posterUrl,
    setPoster: setPoster,
    timeAgo: timeAgo,
    formatDate: formatDate,
    filmsCount: function (n) {
      return countLabel(n, 'films');
    },
    reviewsCount: function (n) {
      return countLabel(n, 'reviews');
    },
    readBio: readBio,
    writeBio: writeBio
  };
})();
