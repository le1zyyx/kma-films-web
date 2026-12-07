(function () {
  'use strict';

  const K = window.KMA;
  const API = K.api;
  const session = K.session;

  if (!K.requireAuth('profile.html')) {
    return;
  }

  const state = {
    profile: null,
    favorites: [],
    watchlist: [],
    activeTab: 'favorites',
    loaded: false
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function openModal(id) {
    const modal = byId(id);
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    window.setTimeout(function () {
      const field = modal.querySelector('input, textarea, button');
      if (field) field.focus();
    }, 40);
  }

  function closeModal(id) {
    const modal = byId(id);
    if (!modal) return;
    modal.hidden = true;
    if (!document.querySelector('.modal:not([hidden])')) {
      document.body.classList.remove('modal-open');
    }
  }

  function displayName(profile) {
    const full = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
    return full || profile.username || '';
  }

  function setText(id, value) {
    const node = byId(id);
    if (node) node.textContent = value === undefined || value === null ? '' : String(value);
  }

  function renderProfile() {
    const profile = state.profile;
    if (!profile) return;
    const name = displayName(profile);
    setText('profile-name', name);
    setText('profile-handle', K.t('profile.handle', { username: profile.username }));
    setText('profile-email', profile.email || '');
    setText('profile-meta', K.t('profile.memberSince', { date: K.formatDate(profile.date_joined) }));

    const avatar = byId('profile-avatar');
    if (avatar) avatar.textContent = (name || profile.username || '?').charAt(0).toUpperCase();

    const bio = K.readBio(profile);
    const bioNode = byId('profile-bio');
    if (bioNode) {
      bioNode.textContent = bio || K.t('profile.bio.empty');
      bioNode.classList.toggle('is-empty', !bio);
    }
  }

  function renderStats() {
    setText('stat-favorites', state.favorites.length);
    setText('stat-watchlist', state.watchlist.length);
    setText('stat-comments', state.profile ? state.profile.comments_count || 0 : 0);
    setText('tab-favorites-count', state.favorites.length);
    setText('tab-watchlist-count', state.watchlist.length);
  }

  function ratingText(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(1) : '0.0';
  }

  function collectionCard(movie, kind) {
    const card = document.createElement('article');
    card.className = 'collection-card';
    card.dataset.movieId = movie.id;

    const media = K.el('div', 'collection-media');
    const img = K.el('img', 'collection-poster');
    img.alt = movie.title;
    img.loading = 'lazy';
    img.decoding = 'async';
    K.setPoster(img, movie);
    const badge = K.el('span', 'rating-badge', ratingText(movie.rating));
    badge.setAttribute('aria-hidden', 'true');
    media.append(img, badge);

    const body = K.el('div', 'collection-body');
    body.appendChild(K.el('h3', 'collection-title', movie.title));
    const meta = [movie.year || K.t('movie.unknown'), movie.director || '']
      .filter(Boolean)
      .join(' · ');
    body.appendChild(K.el('p', 'collection-meta', meta));

    const actions = K.el('div', 'collection-actions');
    const view = K.el('a', 'btn ghost small', K.t('profile.view'));
    view.href = 'index.html?movie=' + encodeURIComponent(movie.id);
    const remove = K.el('button', 'btn danger ghost small', K.t('profile.remove'));
    remove.type = 'button';
    remove.addEventListener('click', function () {
      removeEntry(kind, movie);
    });
    actions.append(view, remove);
    body.appendChild(actions);

    card.append(media, body);
    return card;
  }

  function renderCollection() {
    const grid = byId('collection-grid');
    const empty = byId('collection-empty');
    const panel = byId('collection-panel');
    if (!grid || !empty) return;

    const isFavorites = state.activeTab === 'favorites';
    const items = isFavorites ? state.favorites : state.watchlist;
    grid.replaceChildren();
    grid.dataset.tab = state.activeTab;
    grid.dataset.count = String(items.length);

    if (panel) {
      panel.setAttribute('aria-labelledby', isFavorites ? 'tab-favorites' : 'tab-watchlist');
    }

    if (!items.length) {
      empty.hidden = false;
      setText('collection-empty-title', K.t(isFavorites ? 'profile.empty.favorites' : 'profile.empty.watchlist'));
      setText('collection-empty-hint', K.t(isFavorites ? 'profile.empty.favoritesHint' : 'profile.empty.watchlistHint'));
      grid.hidden = true;
      return;
    }

    empty.hidden = true;
    grid.hidden = false;
    items.forEach(function (movie) {
      grid.appendChild(collectionCard(movie, state.activeTab));
    });
    grid.classList.remove('is-entering');
    void grid.offsetWidth;
    grid.classList.add('is-entering');
  }

  function renderTabs() {
    document.querySelectorAll('[data-tab]').forEach(function (button) {
      const active = button.getAttribute('data-tab') === state.activeTab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.tabIndex = active ? 0 : -1;
    });
  }

  function render() {
    renderProfile();
    renderStats();
    renderTabs();
    renderCollection();
  }

  function showLoading() {
    if (byId('profile-loading')) byId('profile-loading').hidden = false;
    if (byId('profile-content')) byId('profile-content').hidden = true;
    if (byId('profile-error')) byId('profile-error').hidden = true;
  }

  function showContent() {
    if (byId('profile-loading')) byId('profile-loading').hidden = true;
    if (byId('profile-content')) byId('profile-content').hidden = false;
    if (byId('profile-error')) byId('profile-error').hidden = true;
  }

  function showError() {
    if (byId('profile-loading')) byId('profile-loading').hidden = true;
    if (byId('profile-content')) byId('profile-content').hidden = true;
    if (byId('profile-error')) byId('profile-error').hidden = false;
  }

  async function load() {
    showLoading();
    try {
      const results = await Promise.all([
        API('/users/profile/'),
        API('/users/favorites/'),
        API('/users/watchlist/')
      ]);
      state.profile = results[0];
      state.favorites = (results[1] || []).map(function (item) { return item.movie; }).filter(Boolean);
      state.watchlist = (results[2] || []).map(function (item) { return item.movie; }).filter(Boolean);
      state.loaded = true;
      session.setUser(state.profile);
      K.initNav('profile');
      render();
      showContent();
    } catch (error) {
      if (error.status === 401) {
        session.clear();
        K.flash('auth.sessionExpired', 'error');
        window.location.replace('login.html?next=profile.html');
        return;
      }
      showError();
    }
  }

  async function removeEntry(kind, movie) {
    const base = kind === 'favorites' ? '/users/favorites/' : '/users/watchlist/';
    try {
      await API(base + movie.id + '/', { method: 'DELETE' });
      if (kind === 'favorites') {
        state.favorites = state.favorites.filter(function (item) { return item.id !== movie.id; });
      } else {
        state.watchlist = state.watchlist.filter(function (item) { return item.id !== movie.id; });
      }
      renderStats();
      renderCollection();
      K.toast(K.t(kind === 'favorites' ? 'profile.removed.favorite' : 'profile.removed.watchlist'), 'success');
    } catch (error) {
      K.toast(error.message, 'error');
    }
  }

  function switchTab(tab) {
    if (tab !== 'favorites' && tab !== 'watchlist') return;
    if (state.activeTab === tab) return;
    state.activeTab = tab;
    renderTabs();
    renderCollection();
  }

  function openEdit() {
    const profile = state.profile;
    if (!profile) return;
    const firstName = byId('edit-first-name');
    const lastName = byId('edit-last-name');
    const email = byId('edit-email');
    const bio = byId('edit-bio');
    const errorBox = byId('edit-error');
    if (firstName) firstName.value = profile.first_name || '';
    if (lastName) lastName.value = profile.last_name || '';
    if (email) email.value = profile.email || '';
    if (bio) bio.value = K.readBio(profile);
    if (errorBox) errorBox.textContent = '';
    openModal('edit-modal');
  }

  async function saveProfile(event) {
    event.preventDefault();
    const profile = state.profile;
    if (!profile) return;
    const errorBox = byId('edit-error');
    const submit = byId('edit-submit');
    if (errorBox) errorBox.textContent = '';
    const payload = {
      first_name: byId('edit-first-name') ? byId('edit-first-name').value.trim() : '',
      last_name: byId('edit-last-name') ? byId('edit-last-name').value.trim() : '',
      email: byId('edit-email') ? byId('edit-email').value.trim() : ''
    };
    const bio = byId('edit-bio') ? byId('edit-bio').value.trim() : '';

    if (submit) {
      submit.disabled = true;
      submit.setAttribute('aria-busy', 'true');
    }
    try {
      const updated = await API('/users/profile/', { method: 'PATCH', body: payload });
      state.profile = updated;
      session.setUser(updated);
      K.writeBio(updated, bio);
      renderProfile();
      renderStats();
      closeModal('edit-modal');
      K.toast(K.t('profile.saved'), 'success');
    } catch (error) {
      if (errorBox) errorBox.textContent = error.message;
      K.toast(error.message || K.t('profile.saveFailed'), 'error');
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.removeAttribute('aria-busy');
      }
    }
  }

  function bind() {
    document.querySelectorAll('[data-tab]').forEach(function (button) {
      button.addEventListener('click', function () {
        switchTab(button.getAttribute('data-tab'));
      });
      button.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          switchTab(state.activeTab === 'favorites' ? 'watchlist' : 'favorites');
          const active = document.querySelector('[data-tab].is-active');
          if (active) active.focus();
        }
      });
    });

    if (byId('edit-profile')) byId('edit-profile').addEventListener('click', openEdit);
    if (byId('edit-form')) byId('edit-form').addEventListener('submit', saveProfile);
    if (byId('profile-retry')) byId('profile-retry').addEventListener('click', load);

    document.querySelectorAll('[data-close]').forEach(function (node) {
      node.addEventListener('click', function () {
        closeModal(node.getAttribute('data-close'));
      });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        const open = document.querySelector('.modal:not([hidden])');
        if (open) closeModal(open.id);
      }
    });

    document.addEventListener('kma:lang', function () {
      if (state.loaded) {
        render();
      }
    });
  }

  bind();
  load();
})();
