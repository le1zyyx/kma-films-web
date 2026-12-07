(function () {
  'use strict';

  const K = window.KMA;
  const api = K.api;
  const session = K.session;
  const t = K.t;
  const el = K.el;

  const GENRE_KEYS = [
    'action', 'adventure', 'animation', 'comedy', 'crime', 'documentary',
    'drama', 'family', 'fantasy', 'history', 'horror', 'mystery',
    'romance', 'sci-fi', 'thriller', 'war', 'western', 'music'
  ];

  const ORDERINGS = ['-created_at', '-rating', '-year', 'title'];

  const state = {
    movies: [],
    filters: { search: '', genre: '', year: '', ordering: '-created_at' },
    favorites: new Set(),
    watchlist: new Set(),
    collectionsLoaded: false,
    collectionsPromise: null,
    activeMovie: null,
    activeComments: [],
    user: session.getUser(),
    loadedOnce: false,
    loading: false,
    seq: 0,
    deleteArmed: false,
    deleteTimer: null,
    commentPending: false
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const args = arguments;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        fn.apply(null, args);
      }, wait);
    };
  }

  function genreLabel(genre) {
    const key = 'genre.' + String(genre).trim().toLowerCase().replace(/\s+/g, '-');
    const label = t(key);
    return label === key ? genre : label;
  }

  function splitGenres(value) {
    return String(value || '')
      .split(',')
      .map(function (item) { return item.trim(); })
      .filter(Boolean);
  }

  function ratingText(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(1) : '0.0';
  }

  function resultsLabel() {
    return K.filmsCount(state.movies.length);
  }

  function guardAuth() {
    if (session.getAccess()) {
      return true;
    }
    K.flash('auth.required', 'info');
    const next = 'index.html' + window.location.search;
    window.location.href = 'login.html?next=' + encodeURIComponent(next);
    return false;
  }

  function readFiltersFromUrl() {
    const params = new URLSearchParams(window.location.search);
    state.filters.search = params.get('search') || '';
    state.filters.genre = params.get('genre') || '';
    state.filters.year = params.get('year') || '';
    const ordering = params.get('ordering');
    state.filters.ordering = ORDERINGS.indexOf(ordering) !== -1 ? ordering : '-created_at';
  }

  function syncFiltersToInputs() {
    if (byId('search')) byId('search').value = state.filters.search;
    if (byId('genre')) byId('genre').value = state.filters.genre;
    if (byId('year')) byId('year').value = state.filters.year;
    if (byId('ordering')) byId('ordering').value = state.filters.ordering;
  }

  function updateUrl() {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    ['search', 'genre', 'year'].forEach(function (key) {
      if (state.filters[key]) {
        params.set(key, state.filters[key]);
      } else {
        params.delete(key);
      }
    });
    if (state.filters.ordering && state.filters.ordering !== '-created_at') {
      params.set('ordering', state.filters.ordering);
    } else {
      params.delete('ordering');
    }
    window.history.replaceState({}, '', url.pathname + (params.toString() ? '?' + params.toString() : ''));
  }

  function skeletonCard() {
    const card = el('div', 'movie-card skeleton-card');
    card.setAttribute('aria-hidden', 'true');
    const media = el('div', 'movie-media skeleton-block');
    const body = el('div', 'movie-body');
    body.append(
      el('div', 'skeleton-line wide'),
      el('div', 'skeleton-line'),
      el('div', 'skeleton-line short')
    );
    card.append(media, body);
    return card;
  }

  function showSkeletons() {
    const grid = byId('grid');
    grid.replaceChildren();
    for (let i = 0; i < 8; i += 1) {
      grid.appendChild(skeletonCard());
    }
  }

  function setLoading(isLoading) {
    state.loading = isLoading;
    const grid = byId('grid');
    if (!grid) return;
    grid.classList.toggle('is-loading', isLoading);
    grid.setAttribute('aria-busy', isLoading ? 'true' : 'false');
    if (isLoading && !state.loadedOnce) {
      showSkeletons();
      byId('results-count').textContent = t('filters.scanning');
    }
  }

  function updateStats() {
    const genres = new Set();
    state.movies.forEach(function (movie) {
      splitGenres(movie.genre).forEach(function (genre) {
        genres.add(genre.toLowerCase());
      });
    });
    if (byId('stat-films')) byId('stat-films').textContent = String(state.movies.length);
    if (byId('stat-genres')) byId('stat-genres').textContent = String(genres.size);
  }

  function makeCard(movie) {
    const card = el('article', 'movie-card');
    card.dataset.movieId = movie.id;
    card.dataset.title = movie.title;
    card.dataset.year = movie.year;
    card.dataset.rating = movie.rating;
    card.dataset.genre = movie.genre || '';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', t('card.open', { title: movie.title }));

    const media = el('div', 'movie-media');
    const img = el('img', 'movie-poster');
    img.alt = movie.title;
    img.loading = 'lazy';
    img.decoding = 'async';
    K.setPoster(img, movie);

    const badge = el('span', 'rating-badge', ratingText(movie.rating));
    badge.setAttribute('aria-hidden', 'true');
    const hint = el('span', 'movie-open', t('catalog.details'));

    const quickActions = el('div', 'quick-actions');
    const favoriteAction = el('button', 'quick-action', state.favorites.has(movie.id) ? '\u2713' : '\u2665');
    favoriteAction.type = 'button';
    favoriteAction.setAttribute('data-quick', 'favorite');
    favoriteAction.setAttribute('data-movie-id', String(movie.id));
    favoriteAction.setAttribute('aria-label', t('movie.favorite'));
    favoriteAction.setAttribute('aria-pressed', state.favorites.has(movie.id) ? 'true' : 'false');
    favoriteAction.addEventListener('click', function (event) {
      event.stopPropagation();
      quickToggle('favorites', movie, favoriteAction);
    });
    const watchlistAction = el('button', 'quick-action', state.watchlist.has(movie.id) ? '\u2713' : '+');
    watchlistAction.type = 'button';
    watchlistAction.setAttribute('data-quick', 'watchlist');
    watchlistAction.setAttribute('data-movie-id', String(movie.id));
    watchlistAction.setAttribute('aria-label', t('movie.watchlist'));
    watchlistAction.setAttribute('aria-pressed', state.watchlist.has(movie.id) ? 'true' : 'false');
    watchlistAction.addEventListener('click', function (event) {
      event.stopPropagation();
      quickToggle('watchlist', movie, watchlistAction);
    });
    quickActions.append(favoriteAction, watchlistAction);

    media.append(quickActions, img, badge, hint);

    const body = el('div', 'movie-body');
    const head = el('div', 'movie-head');
    head.append(
      el('h3', 'movie-title', movie.title),
      el('span', 'movie-year', movie.year || t('movie.unknown'))
    );

    const sub = el('p', 'movie-sub', movie.director || t('movie.unknown'));
    const tags = el('div', 'tag-row');
    splitGenres(movie.genre).slice(0, 3).forEach(function (genre) {
      tags.appendChild(el('span', 'tag', genreLabel(genre)));
    });

    body.append(head, sub, tags);
    card.append(media, body);

    function open() {
      openDetails(movie);
    }
    card.addEventListener('click', open);
    card.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
    return card;
  }

  function renderMovies() {
    const grid = byId('grid');
    if (!grid) return;
    grid.replaceChildren();
    state.movies.forEach(function (movie) {
      grid.appendChild(makeCard(movie));
    });
    grid.dataset.count = String(state.movies.length);

    const empty = byId('empty-state');
    const error = byId('error-state');
    if (error) error.hidden = true;
    if (empty) empty.hidden = state.movies.length > 0;
    if (byId('results-count')) byId('results-count').textContent = resultsLabel();
    updateStats();
  }

  function renderError(error) {
    const grid = byId('grid');
    grid.replaceChildren();
    grid.dataset.count = '0';
    if (byId('empty-state')) byId('empty-state').hidden = true;
    if (byId('results-count')) byId('results-count').textContent = K.filmsCount(0);
    const box = byId('error-state');
    if (box) {
      box.hidden = false;
      const message = byId('error-message');
      if (message) message.textContent = error && error.message ? error.message : t('errors.network');
    }
    state.loadedOnce = true;
  }

  async function loadMovies() {
    const seq = state.seq + 1;
    state.seq = seq;
    setLoading(true);

    const params = new URLSearchParams();
    if (state.filters.search) params.set('search', state.filters.search);
    if (state.filters.genre) params.set('genre', state.filters.genre);
    if (state.filters.year) params.set('year', state.filters.year);
    params.set('ordering', state.filters.ordering || '-created_at');

    try {
      const data = await api('/movies/?' + params.toString(), { auth: false });
      if (seq !== state.seq) return;
      state.movies = Array.isArray(data) ? data : [];
      state.loadedOnce = true;
      renderMovies();
    } catch (error) {
      if (seq !== state.seq) return;
      renderError(error);
    } finally {
      if (seq === state.seq) setLoading(false);
    }
  }

  function resetFilters() {
    state.filters = { search: '', genre: '', year: '', ordering: '-created_at' };
    syncFiltersToInputs();
    updateUrl();
    loadMovies();
  }

  function bindFilters() {
    readFiltersFromUrl();
    syncFiltersToInputs();

    const search = byId('search');
    if (search) {
      search.addEventListener('input', debounce(function () {
        state.filters.search = search.value.trim();
        updateUrl();
        loadMovies();
      }, 320));
    }

    const genre = byId('genre');
    if (genre) {
      genre.addEventListener('change', function () {
        state.filters.genre = genre.value;
        updateUrl();
        loadMovies();
      });
    }

    const year = byId('year');
    if (year) {
      year.addEventListener('input', debounce(function () {
        const value = year.value.trim();
        if (value && (!/^\d{4}$/.test(value) || Number(value) < 1888 || Number(value) > 2100)) {
          year.setAttribute('aria-invalid', 'true');
          return;
        }
        year.removeAttribute('aria-invalid');
        state.filters.year = value;
        updateUrl();
        loadMovies();
      }, 420));
    }

    const ordering = byId('ordering');
    if (ordering) {
      ordering.addEventListener('change', function () {
        state.filters.ordering = ORDERINGS.indexOf(ordering.value) !== -1 ? ordering.value : '-created_at';
        updateUrl();
        loadMovies();
      });
    }

    const reset = byId('reset');
    if (reset) reset.addEventListener('click', resetFilters);
    const emptyReset = byId('empty-reset');
    if (emptyReset) emptyReset.addEventListener('click', resetFilters);
    const retry = byId('retry');
    if (retry) retry.addEventListener('click', loadMovies);
  }

  function openModal(id) {
    const modal = byId(id);
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    window.setTimeout(function () {
      const focusable = modal.querySelector('input:not([disabled]), textarea:not([disabled]), button:not([disabled])');
      if (focusable) focusable.focus();
    }, 40);
  }

  function closeModal(id) {
    const modal = byId(id);
    if (!modal) return;
    modal.hidden = true;
    if (id === 'movie-modal') {
      stopTrailer();
    }
    const stillOpen = document.querySelector('.modal:not([hidden])');
    if (!stillOpen) {
      document.body.classList.remove('modal-open');
    }
  }

  function bindModals() {
    document.querySelectorAll('[data-close]').forEach(function (node) {
      node.addEventListener('click', function () {
        closeModal(node.getAttribute('data-close'));
      });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      const open = document.querySelector('.modal:not([hidden])');
      if (open) {
        closeModal(open.id);
      }
    });
  }

  function stopTrailer() {
    const frame = byId('detail-trailer');
    if (frame) {
      frame.removeAttribute('src');
    }
  }

  function updateVoteSummary() {
    const movie = state.activeMovie;
    if (!movie) return;
    if (byId('detail-likes')) {
      byId('detail-likes').textContent = t('movie.vote.likes', { count: Number(movie.likes_count) || 0 });
    }
    if (byId('detail-dislikes')) {
      byId('detail-dislikes').textContent = t('movie.vote.dislikes', { count: Number(movie.dislikes_count) || 0 });
    }
    if (byId('detail-like')) {
      byId('detail-like').setAttribute('aria-pressed', movie.user_vote === 1 ? 'true' : 'false');
    }
    if (byId('detail-dislike')) {
      byId('detail-dislike').setAttribute('aria-pressed', movie.user_vote === -1 ? 'true' : 'false');
    }
  }

  function updateDetailActions() {
    const movie = state.activeMovie;
    if (!movie) return;
    updateVoteSummary();
    if (byId('detail-favorite')) {
      byId('detail-favorite').setAttribute('aria-pressed', state.favorites.has(movie.id) ? 'true' : 'false');
    }
    if (byId('detail-watchlist')) {
      byId('detail-watchlist').setAttribute('aria-pressed', state.watchlist.has(movie.id) ? 'true' : 'false');
    }
    const owner = byId('movie-owner-actions');
    if (owner) {
      const isOwner = Boolean(state.user && movie.creator && state.user.id === movie.creator);
      owner.hidden = !isOwner;
    }
    const authed = Boolean(session.getAccess());
    const form = byId('comment-form');
    const login = byId('comment-login');
    if (form) form.hidden = !authed;
    if (login) login.hidden = authed;
  }

  function fillDetail(movie) {
    if (!movie) return;
    const title = byId('detail-title');
    if (title) title.textContent = movie.title;

    const poster = byId('detail-poster');
    if (poster) {
      poster.alt = movie.title;
      K.setPoster(poster, movie);
    }

    if (byId('detail-rating')) byId('detail-rating').textContent = ratingText(movie.rating);
    if (byId('detail-genres')) {
      byId('detail-genres').textContent = splitGenres(movie.genre).map(genreLabel).join(' / ');
    }
    if (byId('detail-year')) byId('detail-year').textContent = movie.year || t('movie.unknown');
    if (byId('detail-country')) byId('detail-country').textContent = movie.country || '';
    if (byId('detail-director')) byId('detail-director').textContent = movie.director || t('movie.unknown');
    if (byId('detail-description')) {
      byId('detail-description').textContent = movie.description || t('movie.noSynopsis');
    }
    if (byId('detail-actors')) {
      byId('detail-actors').textContent = movie.actors || t('movie.unknown');
    }

    const trailerBlock = byId('trailer-block');
    const frame = byId('detail-trailer');
    const videoId = K.youtubeId(movie.trailer_url);
    if (trailerBlock && frame) {
      if (videoId) {
        frame.src = 'https://www.youtube-nocookie.com/embed/' + videoId + '?rel=0&modestbranding=1';
        trailerBlock.hidden = false;
      } else {
        frame.removeAttribute('src');
        trailerBlock.hidden = true;
      }
    }

    updateDetailActions();
    resetDeleteButton();
  }

  async function openDetails(movie) {
    state.activeMovie = movie;
    state.activeComments = [];
    fillDetail(movie);
    renderComments();
    renderSimilar();
    openModal('movie-modal');
    if (session.getAccess() && !state.collectionsLoaded) {
      loadCollections();
    }
    loadComments(movie.id);
  }

  function renderSimilar() {
    const block = byId('similar-block');
    const grid = byId('similar-grid');
    if (!block || !grid) {
      return;
    }
    const movie = state.activeMovie;
    const picks = [];
    if (movie) {
      const wanted = new Set(
        splitGenres(movie.genre).map(function (genre) { return genre.trim().toLowerCase(); }).filter(Boolean)
      );
      state.movies.forEach(function (candidate) {
        if (candidate.id === movie.id) {
          return;
        }
        const shared = splitGenres(candidate.genre).some(function (genre) {
          return wanted.has(genre.trim().toLowerCase());
        });
        if (shared) {
          picks.push(candidate);
        }
      });
    }
    const items = picks.slice(0, 4);
    grid.replaceChildren();
    items.forEach(function (candidate) {
      const row = el('button', 'similar-card');
      row.type = 'button';
      row.setAttribute('data-movie-id', String(candidate.id));
      const title = el('span', 'similar-title', candidate.title);
      const meta = el('span', 'similar-meta', String(candidate.year || '') + ' · ' + genreLabel(splitGenres(candidate.genre)[0] || candidate.genre));
      const body = el('div', 'similar-body');
      body.append(title, meta);
      row.append(body);
      row.addEventListener('click', function () {
        openDetails(candidate);
      });
      grid.appendChild(row);
    });
    block.hidden = !items.length;
  }

  function resetDeleteButton() {
    const button = byId('delete-movie');
    if (!button) return;
    state.deleteArmed = false;
    if (state.deleteTimer) {
      window.clearTimeout(state.deleteTimer);
      state.deleteTimer = null;
    }
    button.disabled = false;
    button.classList.remove('is-armed');
    button.textContent = t('card.delete');
  }

  function armDelete() {
    const button = byId('delete-movie');
    if (!button) return;
    state.deleteArmed = true;
    button.classList.add('is-armed');
    button.textContent = t('card.deleteConfirm');
    state.deleteTimer = window.setTimeout(resetDeleteButton, 4000);
  }

  async function deleteMovie() {
    const movie = state.activeMovie;
    if (!movie) return;
    if (!state.deleteArmed) {
      armDelete();
      return;
    }
    const button = byId('delete-movie');
    if (button) button.disabled = true;
    try {
      await api('/movies/' + movie.id + '/', { method: 'DELETE' });
      closeModal('movie-modal');
      state.movies = state.movies.filter(function (item) { return item.id !== movie.id; });
      state.activeMovie = null;
      renderMovies();
      K.toast(t('card.deleted'), 'success');
    } catch (error) {
      K.toast(error.message, 'error');
      resetDeleteButton();
    }
  }

  async function vote(value) {
    const movie = state.activeMovie;
    if (!movie || !guardAuth()) return;
    const path = '/movies/' + movie.id + (value > 0 ? '/like/' : '/dislike/');
    try {
      const data = await api(path, { method: 'POST', body: {} });
      movie.user_vote = data.user_vote;
      movie.likes_count = data.likes_count;
      movie.dislikes_count = data.dislikes_count;
      const card = document.querySelector('.movie-card[data-movie-id="' + movie.id + '"]');
      if (card) {
        card.dataset.userVote = String(data.user_vote);
      }
      updateVoteSummary();
      K.toast(t(value > 0 ? 'movie.vote.liked' : 'movie.vote.disliked'), 'success');
    } catch (error) {
      K.toast(error.message, 'error');
    }
  }

  async function applyCollectionChange(kind, movie, button) {
    const isFavorite = kind === 'favorites';
    const set = isFavorite ? state.favorites : state.watchlist;
    const base = isFavorite ? '/users/favorites/' : '/users/watchlist/';
    const active = set.has(movie.id);
    try {
      if (active) {
        await api(base + movie.id + '/', { method: 'DELETE' });
        set.delete(movie.id);
      } else {
        await api(base, { method: 'POST', body: { movie_id: movie.id } });
        set.add(movie.id);
      }
      if (button) {
        const saved = set.has(movie.id);
        button.setAttribute('aria-pressed', saved ? 'true' : 'false');
        button.textContent = kind === 'favorites' ? (saved ? '\u2713' : '\u2665') : (saved ? '\u2713' : '+');
      }
      updateDetailActions();
      K.toast(t(active ? (isFavorite ? 'movie.favorite.removed' : 'movie.watchlist.removed') : (isFavorite ? 'movie.favorite.added' : 'movie.watchlist.added')), 'success');
    } catch (error) {
      K.toast(error.message, 'error');
    }
  }

  async function toggleCollection(kind, movie) {
    if (!movie || !guardAuth()) return;
    if (!state.collectionsLoaded) {
      await loadCollections();
    }
    await applyCollectionChange(kind, movie);
  }

  async function quickToggle(kind, movie, button) {
    if (!movie) return;
    if (!session.getAccess()) {
      K.toast(t('auth.required'), 'info');
      return;
    }
    await applyCollectionChange(kind, movie, button);
  }

  async function loadCollections() {
    if (!session.getAccess()) {
      state.collectionsLoaded = true;
      return;
    }
    if (state.collectionsPromise) {
      return state.collectionsPromise;
    }
    state.collectionsPromise = (async function () {
      try {
        const results = await Promise.all([
          api('/users/favorites/'),
          api('/users/watchlist/')
        ]);
        const favorites = results[0] || [];
        const watchlist = results[1] || [];
        state.favorites = new Set(favorites.map(function (item) { return item.movie && item.movie.id; }).filter(Boolean));
        state.watchlist = new Set(watchlist.map(function (item) { return item.movie && item.movie.id; }).filter(Boolean));
        updateDetailActions();
      } catch (error) {
        if (error.status !== 401) {
          K.toast(error.message, 'error');
        }
      } finally {
        state.collectionsLoaded = true;
        state.collectionsPromise = null;
      }
    })();
    return state.collectionsPromise;
  }

  function commentNode(comment) {
    const row = el('div', 'comment');
    const username = comment.author_username || t('movie.unknown');
    const avatar = el('div', 'comment-avatar', username.charAt(0).toUpperCase());
    avatar.setAttribute('aria-hidden', 'true');

    const body = el('div', 'comment-body');
    const head = el('div', 'comment-head');
    head.append(
      el('strong', 'comment-author', username),
      el('time', 'comment-time', K.timeAgo(comment.created_at))
    );
    if (comment.created_at) {
      const time = head.querySelector('time');
      if (time) time.dateTime = comment.created_at;
    }

    body.append(head, el('p', 'comment-text', comment.body));

    if (state.user && comment.author === state.user.id) {
      const remove = el('button', 'comment-delete', t('comments.delete'));
      remove.type = 'button';
      remove.dataset.commentId = comment.id;
      body.appendChild(remove);
    }

    row.append(avatar, body);
    return row;
  }

  function renderComments() {
    const list = byId('comments-list');
    if (!list) return;
    list.replaceChildren();
    if (byId('comments-count')) {
      byId('comments-count').textContent = K.reviewsCount(state.activeComments.length);
    }
    if (!state.activeComments.length) {
      list.appendChild(el('p', 'comment-empty', t('comments.empty')));
      return;
    }
    state.activeComments.forEach(function (comment) {
      list.appendChild(commentNode(comment));
    });
  }

  async function loadComments(movieId) {
    const list = byId('comments-list');
    if (list) list.classList.add('is-loading');
    try {
      const data = await api('/movies/' + movieId + '/comments/', { auth: false });
      if (!state.activeMovie || state.activeMovie.id !== movieId) return;
      state.activeComments = Array.isArray(data) ? data : [];
      renderComments();
    } catch (error) {
      if (byId('comments-list')) {
        byId('comments-list').replaceChildren(el('p', 'comment-empty', error.message));
      }
    } finally {
      if (list) list.classList.remove('is-loading');
    }
  }

  async function submitComment(event) {
    event.preventDefault();
    const movie = state.activeMovie;
    const input = byId('comment-body');
    const errorBox = byId('comment-error');
    const button = byId('comment-form') ? byId('comment-form').querySelector('button[type="submit"]') : null;
    if (!movie || !input) return;
    if (!guardAuth()) return;

    const body = input.value.trim();
    if (body.length < 2) {
      if (errorBox) errorBox.textContent = t('comments.required');
      return;
    }
    if (errorBox) errorBox.textContent = '';
    state.commentPending = true;
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    }
    try {
      const comment = await api('/movies/' + movie.id + '/comments/', {
        method: 'POST',
        body: { body: body }
      });
      state.activeComments.push(comment);
      renderComments();
      input.value = '';
      K.toast(t('comments.posted'), 'success');
    } catch (error) {
      if (errorBox) errorBox.textContent = error.message;
      K.toast(error.message, 'error');
    } finally {
      state.commentPending = false;
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
      }
    }
  }

  async function deleteComment(commentId) {
    if (!commentId) return;
    try {
      await api('/comments/' + commentId + '/', { method: 'DELETE' });
      state.activeComments = state.activeComments.filter(function (item) {
        return item.id !== commentId;
      });
      renderComments();
      K.toast(t('comments.deleted'), 'success');
    } catch (error) {
      K.toast(error.message, 'error');
    }
  }

  function syncAuthUi() {
    state.user = session.getUser();
    if (!state.activeMovie) {
      K.initNav('catalog');
      return;
    }
    updateDetailActions();
    renderComments();
    K.initNav('catalog');
  }

  function bindDetail() {
    if (byId('detail-like')) {
      byId('detail-like').addEventListener('click', function () { vote(1); });
    }
    if (byId('detail-dislike')) {
      byId('detail-dislike').addEventListener('click', function () { vote(-1); });
    }
    if (byId('detail-favorite')) {
      byId('detail-favorite').addEventListener('click', function () {
        toggleCollection('favorites', state.activeMovie);
      });
    }
    if (byId('detail-watchlist')) {
      byId('detail-watchlist').addEventListener('click', function () {
        toggleCollection('watchlist', state.activeMovie);
      });
    }
    if (byId('comment-form')) {
      byId('comment-form').addEventListener('submit', submitComment);
    }
    if (byId('comments-list')) {
      byId('comments-list').addEventListener('click', function (event) {
        const button = event.target.closest('[data-comment-id]');
        if (button) {
          deleteComment(Number(button.getAttribute('data-comment-id')));
        }
      });
    }
    if (byId('delete-movie')) {
      byId('delete-movie').addEventListener('click', deleteMovie);
    }
  }

  function addFormPayload(form) {
    const data = new FormData(form);
    const text = function (name) {
      const value = data.get(name);
      return value === null ? '' : String(value).trim();
    };
    const payload = {
      title: text('title'),
      description: text('description'),
      director: text('director'),
      country: text('country'),
      genre: text('genre'),
      actors: text('actors'),
      poster_url: text('poster_url'),
      trailer_url: text('trailer_url')
    };
    return payload;
  }

  async function submitAdd(event) {
    event.preventDefault();
    if (!guardAuth()) return;
    const form = event.target;
    const errorBox = byId('add-error');
    const button = byId('add-submit');
    if (errorBox) errorBox.textContent = '';

    const payload = addFormPayload(form);
    const yearRaw = String(new FormData(form).get('year') || '').trim();
    const ratingRaw = String(new FormData(form).get('rating') || '').trim();
    const year = Number(yearRaw);
    const rating = Number(ratingRaw);
    payload.year = year;
    payload.rating = rating;

    if (!payload.title || !yearRaw || !ratingRaw) {
      if (errorBox) errorBox.textContent = t('add.required');
      return;
    }
    if (!Number.isInteger(year) || year < 1888 || year > 2100 || !Number.isFinite(rating) || rating < 0 || rating > 10) {
      if (errorBox) errorBox.textContent = t('add.range');
      return;
    }

    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    }
    try {
      await api('/movies/', { method: 'POST', body: payload });
      form.reset();
      closeModal('add-modal');
      K.toast(t('add.added'), 'success');
      await loadMovies();
    } catch (error) {
      if (errorBox) errorBox.textContent = error.message;
      K.toast(error.message, 'error');
    } finally {
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
      }
    }
  }

  async function autoFill() {
    const titleInput = byId('add-title-input');
    const button = byId('omdb-fill');
    const form = byId('add-form');
    const errorBox = byId('add-error');
    if (!titleInput || !form) return;
    const title = titleInput.value.trim();
    if (!title) {
      K.toast(t('add.omdb.empty'), 'info');
      return;
    }
    if (errorBox) errorBox.textContent = '';
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    }
    try {
      const data = await api('/movies/lookup/?title=' + encodeURIComponent(title), { auth: false });
      const mapping = ['description', 'director', 'actors', 'genre', 'country', 'poster_url', 'year', 'rating'];
      mapping.forEach(function (name) {
        const field = form.elements.namedItem(name);
        if (!field) return;
        const value = data[name];
        if (value === undefined || value === null || value === '' || value === 0) return;
        if (!String(field.value || '').trim()) {
          field.value = String(value);
        }
      });
      K.toast(t('add.omdb.filled'), 'success');
    } catch (error) {
      if (error.status === 503) {
        K.toast(t('add.omdb.disabled'), 'error');
      } else if (error.status === 404) {
        K.toast(t('add.omdb.notFound'), 'error');
      } else {
        K.toast(error.message || t('add.omdb.error'), 'error');
      }
    } finally {
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
      }
    }
  }

  function bindAdd() {
    document.querySelectorAll('[data-action="open-add"]').forEach(function (button) {
      button.addEventListener('click', function () {
        if (!guardAuth()) return;
        openModal('add-modal');
      });
    });
    if (byId('add-form')) {
      byId('add-form').addEventListener('submit', submitAdd);
    }
    if (byId('omdb-fill')) {
      byId('omdb-fill').addEventListener('click', autoFill);
    }
  }

  async function openDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const id = Number(params.get('movie'));
    if (!Number.isInteger(id) || id <= 0) return;
    try {
      const movie = await api('/movies/' + id + '/', { auth: false });
      openDetails(movie);
    } catch (error) {
      /* A missing deep link should not disturb the catalog. */
    }
  }

  function bindLanguage() {
    document.addEventListener('kma:lang', function () {
      if (state.loadedOnce) {
        renderMovies();
      }
      if (state.activeMovie) {
        fillDetail(state.activeMovie);
        renderComments();
        renderSimilar();
      }
    });
    document.addEventListener('kma:user', function (event) {
      state.user = event.detail && event.detail.user ? event.detail.user : session.getUser();
      syncAuthUi();
    });
  }

  function bindSpotlight() {
    const button = byId('spotlight');
    if (!button) {
      return;
    }
    button.addEventListener('click', function () {
      if (!state.movies.length) {
        K.toast(t('catalog.error.title'), 'info');
        return;
      }
      const pool = state.movies.slice();
      const pick = pool[Math.floor(Math.random() * pool.length)];
      openDetails(pick);
    });
  }

  function init() {
    if (!byId('grid')) return;
    bindFilters();
    bindModals();
    bindAdd();
    bindDetail();
    bindLanguage();
    bindSpotlight();
    state.user = session.getUser();
    if (session.getAccess()) {
      loadCollections();
    }
    loadMovies().then(openDeepLink);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
