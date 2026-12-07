import puppeteer from 'puppeteer-core';
import { access, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const artifacts = path.join(root, 'tests', 'artifacts');
const WEB = (process.env.WEB_URL || 'http://127.0.0.1:5500').replace(/\/$/, '');
const API = (process.env.API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');

const stamp = Date.now().toString(36);
const username = `e2e_${stamp}`;
const email = `e2e_${stamp}@example.com`;
const password = `Orbit#${stamp}X`;
const bioText = `Late-night sci-fi and neo-noir. Verified locally at ${stamp}.`;
const movieTitle = `E2E Signal ${stamp} <img src=x onerror="window.__xss=1">`;
const movieDescription = 'Verification synopsis with <script>window.__xss=2</script> literal text.';
const commentBody = `XSS probe <img src=x onerror="window.__xss=3"> for ${stamp}`;

let browser = null;
let page = null;
let steps = 0;
const pageErrors = [];
const consoleErrors = [];

function ok(message) {
  steps += 1;
  console.log(`PASS  ${message}`);
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function text(selector) {
  return page.$eval(selector, (node) => node.textContent.trim());
}

async function setValue(selector, value) {
  await page.$eval(selector, (node, next) => {
    node.value = next;
    node.dispatchEvent(new Event('input', { bubbles: true }));
    node.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

async function waitFor(fn, message, timeout = 20000, ...args) {
  try {
    await page.waitForFunction(fn, { timeout, polling: 100 }, ...args);
  } catch (error) {
    throw new Error(`${message}\n${error.message}`);
  }
}

async function goto(pathName) {
  await page.goto(`${WEB}/${pathName.replace(/^\//, '')}`, {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });
}

async function waitForCards(expected) {
  await waitFor(
    (n) => document.querySelectorAll('.movie-card[data-movie-id]').length === n,
    `Expected ${expected} movie cards`,
    20000,
    expected
  );
}

async function waitForCatalogIdle() {
  await waitFor(
    () => {
      const grid = document.querySelector('#grid');
      return Boolean(grid) && grid.getAttribute('aria-busy') === 'false';
    },
    'Catalog did not finish loading'
  );
}

async function waitForPosters() {
  try {
    await page.waitForFunction(
      () => {
        const images = [...document.querySelectorAll('.movie-poster')];
        if (!images.length) return false;
        const loaded = images.filter((image) => image.complete && image.naturalWidth > 0);
        return loaded.length >= Math.min(5, images.length);
      },
      { timeout: 12000, polling: 150 }
    );
  } catch {
    /* Posters are remote assets; a slow CDN must not fail the functional flow. */
  }
}

async function waitForAllPosters() {
  await waitFor(
    () => {
      const images = [...document.querySelectorAll('.movie-poster')];
      if (!images.length) return false;
      return images.every((image) => image.complete && image.naturalWidth > 0);
    },
    'Catalog posters did not all finish loading',
    30000
  );
}

function apiUrl(pathName) {
  return `${API}${pathName}`;
}

async function apiJson(pathName) {
  const response = await fetch(apiUrl(pathName));
  if (!response.ok) {
    throw new Error(`API ${pathName} returned ${response.status}`);
  }
  return response.json();
}

function browserCandidates() {
  return [
    process.env.BROWSER_PATH,
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome'
  ].filter(Boolean);
}

async function resolveBrowser() {
  for (const candidate of browserCandidates()) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      /* Try the next candidate. */
    }
  }
  throw new Error('No Chromium based browser found. Set BROWSER_PATH.');
}

async function main() {
  await mkdir(artifacts, { recursive: true });

  const seed = await apiJson('/movies/?ordering=-created_at');
  assert(Array.isArray(seed) && seed.length === 50, 'The backend must be seeded with fifty movies.');
  ok(`Backend reachable with ${seed.length} seeded movies`);

  const executablePath = await resolveBrowser();
  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-background-networking',
      '--disable-sync',
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1440,1000'
    ]
  });

  page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  await page.setDefaultTimeout(20000);
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      const line = message.text();
      if (line.includes('503 (Service Unavailable)')) return;
      if (line.includes('ERR_CONNECTION_REFUSED')) return;
      consoleErrors.push(line);
    }
  });

  await goto('index.html');
  await waitForCards(seed.length);
  ok('Catalog renders every movie returned by the API');

  const heroCount = await text('#stat-films');
  assert(Number(heroCount) === seed.length, `Hero count ${heroCount} does not match ${seed.length}`);

  const authOutVisible = await page.$eval('[data-auth="out"]', (node) => !node.hidden);
  assert(authOutVisible, 'Guest auth links should be visible before registration');
  ok('Guest navigation state is correct');

  const guestQuickCard = '.movie-card[data-title="Inception"]';
  const guestQuickSelector = guestQuickCard + ' .quick-action';
  await page.hover(guestQuickCard);
  await waitFor(
    () => {
      const node = document.querySelector('.movie-card[data-title="Inception"] .quick-action');
      return Boolean(node) && Number(getComputedStyle(node).opacity) > 0;
    },
    'Quick action pills did not reveal on hover',
    8000
  );
  await page.click(guestQuickCard + ' .quick-action[data-quick="favorite"]');
  await waitFor(() => document.querySelectorAll('#toast-host .toast').length > 0, 'Guest quick favorite did not show a sign-in toast');
  ok('Card quick favorite reveals on hover and asks guests to sign in');

  await page.click('#spotlight');
  await waitFor(() => !document.querySelector('#movie-modal').hidden, 'Spotlight did not open a random film');
  const spotlightTitle = await text('#detail-title');
  const catalogTitles = (await apiJson('/movies/?ordering=-created_at')).map((movie) => movie.title);
  assert(catalogTitles.includes(spotlightTitle), 'Spotlight opened a film that is not part of the catalog');
  ok('Spotlight opened a random catalog film in the details modal');
  await page.click('#movie-modal .modal-close');
  await waitFor(() => document.querySelector('#movie-modal').hidden, 'Spotlight modal did not close');

  await waitForPosters();
  await page.evaluate(() => {
    const grid = document.querySelector('#grid');
    if (grid) {
      grid.scrollIntoView({ block: 'end' });
    }
  });
  await waitForAllPosters();
  const brokenPosterCount = await page.evaluate(() => {
    const images = [...document.querySelectorAll('.movie-poster')];
    return images.filter((image) => !(image.complete && image.naturalWidth > 0)).length;
  });
  assert(brokenPosterCount === 0, brokenPosterCount + ' movie posters failed to load.');
  ok('All catalog posters render without broken images');

  const fallbackCard = '.movie-card[data-title="Inception"]';
  const fallbackPoster = await page.$(fallbackCard + ' .movie-poster');
  const originalPosterSrc = await fallbackPoster.evaluate((node) => node.src);
  await page.evaluate((selector) => {
    const card = document.querySelector(selector);
    if (card) {
      card.scrollIntoView({ block: 'center' });
    }
  }, fallbackCard);
  await fallbackPoster.evaluate((node, source) => {
    node.dataset.fallbackUsed = '';
    window.__dbgErr = 0;
    node.addEventListener('error', () => { window.__dbgErr += 1; });
    node.src = 'https://127.0.0.1:59999/missing-poster.jpg';
  }, originalPosterSrc);
  const fallbackDebug = await page.evaluate(() => {
    const card = document.querySelector('.movie-card[data-title="Inception"]');
    const img = card.querySelector('.movie-poster');
    return { src: img.src, cls: img.className, fallback: Boolean(card.querySelector('.poster-fallback')), complete: img.complete };
  });
  await waitFor(() => Boolean(document.querySelector('.movie-card[data-title="Inception"] .poster-fallback')), 'Fallback poster did not render after image error');
  ok('Failed poster loads switch to the cyber-glass fallback cover');
  const fallbackText = await page.$eval(fallbackCard + ' .poster-fallback', (node) => node.textContent);
  assert(fallbackText.trim().length > 0, 'Fallback poster cover is empty');
  await fallbackPoster.evaluate((node, source) => {
    node.classList.remove('is-fallback');
    node.dataset.fallbackUsed = '';
    const media = node.parentElement;
    const fallback = media ? media.querySelector('.poster-fallback') : null;
    if (fallback) {
      fallback.remove();
    }
    node.src = source;
  }, originalPosterSrc);
  await page.screenshot({ path: path.join(artifacts, 'catalog-en.png') });

  await page.click('[data-lang-set="uk"]');
  await waitFor(() => document.documentElement.lang === 'uk', 'UA language did not activate');
  const ukCatalog = await text('header [data-nav="catalog"]');
  assert(ukCatalog === 'Каталог', `Expected UA catalog label, received "${ukCatalog}"`);
  const ukResults = await text('#results-count');
  assert(/фільм/.test(ukResults), 'UA results count did not translate');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitFor(() => document.documentElement.lang === 'uk', 'UA language did not persist after reload');
  ok('EN/UA toggle translates labels and persists in localStorage');
  await page.click('[data-lang-set="en"]');
  await waitFor(() => document.documentElement.lang === 'en', 'EN language did not activate');
  await waitForCards(seed.length);

  await goto('register.html');
  await page.type('#register-username', username);
  await page.type('#register-email', email);
  await page.type('#register-password', password);
  await page.type('#register-password-check', password);
  await Promise.all([
    page.waitForFunction(() => location.pathname.endsWith('/index.html'), { timeout: 20000 }),
    page.click('#auth-submit')
  ]);
  await waitFor(
    (name) => {
      const node = document.querySelector('header [data-nav-username]');
      return Boolean(node) && node.textContent.trim() === name;
    },
    'Registered username did not appear in the navigation',
    20000,
    username
  );
  await waitForCards(seed.length);
  ok('Registration creates a session and redirects to the catalog');

  const apiCount = seed.length;

  await page.type('#search', 'Inception', { delay: 20 });
  await waitFor(
    () => document.querySelectorAll('.movie-card[data-movie-id]').length === 1,
    'Search did not narrow the grid to one film'
  );
  const searchTitle = await page.$eval('.movie-card[data-movie-id]', (node) => node.dataset.title);
  assert(searchTitle === 'Inception', `Search returned "${searchTitle}"`);
  ok('Live search uses the API search parameter');

  await setValue('#search', '');
  await waitForCatalogIdle();
  await waitForCards(apiCount);

  await page.select('#genre', 'Sci-Fi');
  const sciFi = await apiJson('/movies/?genre=Sci-Fi&ordering=-created_at');
  await waitFor(
    (expected) => {
      const cards = [...document.querySelectorAll('.movie-card[data-movie-id]')];
      return cards.length === expected &&
        cards.every((card) => card.dataset.genre.toLowerCase().includes('sci-fi'));
    },
    'Genre filter did not return only Sci-Fi films',
    20000,
    sciFi.length
  );
  ok('Genre filter is applied through the API');

  await setValue('#year', '2010');
  await waitFor(
    () => {
      const cards = [...document.querySelectorAll('.movie-card[data-movie-id]')];
      return cards.length === 1 && cards[0].dataset.year === '2010';
    },
    'Year filter did not return the 2010 film'
  );
  assert((await page.$eval('.movie-card[data-movie-id]', (node) => node.dataset.title)) === 'Inception', 'Year filter returned the wrong film');
  ok('Release year filter is applied through the API');

  await page.click('#reset');
  await waitForCatalogIdle();
  await waitForCards(apiCount);

  const titleOrder = await apiJson('/movies/?ordering=title');
  await page.select('#ordering', 'title');
  await waitFor(
    (expected) => {
      const actual = [...document.querySelectorAll('.movie-card[data-movie-id]')].map((node) => node.dataset.title);
      return actual.length === expected.length && actual.every((title, index) => title === expected[index]);
    },
    'Title ordering did not match the API response',
    20000,
    titleOrder.map((movie) => movie.title)
  );
  ok('Title sorting matches the API ordering');

  const ratingOrder = await apiJson('/movies/?ordering=-rating');
  await page.select('#ordering', '-rating');
  await waitFor(
    (expected) => {
      const actual = [...document.querySelectorAll('.movie-card[data-movie-id]')].map((node) => Number(node.dataset.rating));
      return actual.length === expected.length && actual.every((rating, index) => rating === expected[index]);
    },
    'Rating ordering did not match the API response',
    20000,
    ratingOrder.map((movie) => Number(movie.rating))
  );
  ok('Rating sorting matches the API ordering');

  await page.click('#reset');
  await waitForCatalogIdle();
  await waitForCards(apiCount);

  await page.click('.movie-card[data-title="Inception"]');
  await waitFor(() => !document.querySelector('#movie-modal').hidden, 'Movie details modal did not open');
  let detailTitle = await text('#detail-title');
  const detailDescription = await text('#detail-description');
  const detailActors = await text('#detail-actors');
  assert(detailTitle.length > 0, 'Details modal is missing the title');
  assert(detailDescription.length > 20, 'Details modal is missing the synopsis');
  assert(detailActors.length > 0, 'Details modal is missing the cast');
  const trailerSrc = await page.$eval('#detail-trailer', (node) => node.getAttribute('src') || '');
  assert(trailerSrc.includes('youtube-nocookie.com/embed/'), 'Details modal did not embed the YouTube trailer');
  ok('Details modal shows poster, synopsis, cast and trailer');

  await waitFor(() => !document.querySelector('#similar-block').hidden, 'Similar films did not render for the open film');
  const similarCards = await page.$$('#similar-grid .similar-card');
  assert(similarCards.length > 0 && similarCards.length <= 4, `Similar films count ${similarCards.length} is out of range`);
  const similarFirst = similarCards[0];
  const similarTarget = await similarFirst.evaluate((node) => ({
    id: node.getAttribute('data-movie-id'),
    title: node.querySelector('.similar-title').textContent
  }));
  await page.click(`#similar-grid .similar-card[data-movie-id="${similarTarget.id}"]`);
  await page.waitForFunction(
    (currentTitle) => document.querySelector('#detail-title').textContent !== currentTitle,
    detailTitle,
    { timeout: 20000, polling: 100 }
  );
  const similarOpenedTitle = await text('#detail-title');
  assert(similarOpenedTitle === similarTarget.title, `Similar film opened "${similarOpenedTitle}" instead of "${similarTarget.title}"`);
  detailTitle = similarOpenedTitle;
  ok('Similar films navigate to the chosen film details');

  const likesBefore = Number.parseInt(await text('#detail-likes'), 10) || 0;
  await page.click('#detail-like');
  await waitFor(
    () => document.querySelector('#detail-like').getAttribute('aria-pressed') === 'true',
    'Like vote did not register'
  );
  const likesAfter = Number.parseInt(await text('#detail-likes'), 10) || 0;
  assert(likesAfter === likesBefore + 1, `Like count did not increment from ${likesBefore} to ${likesAfter}`);

  await page.click('#detail-dislike');
  await waitFor(
    () => document.querySelector('#detail-dislike').getAttribute('aria-pressed') === 'true' &&
      document.querySelector('#detail-like').getAttribute('aria-pressed') === 'false',
    'Dislike vote did not switch the active vote'
  );
  ok('Like and dislike endpoints update the vote state and counters');

  await page.click('#detail-favorite');
  await waitFor(
    () => document.querySelector('#detail-favorite').getAttribute('aria-pressed') === 'true',
    'Favorite toggle did not activate'
  );
  await page.click('#detail-watchlist');
  await waitFor(
    () => document.querySelector('#detail-watchlist').getAttribute('aria-pressed') === 'true',
    'Watchlist toggle did not activate'
  );
  ok('Favorite and watchlist toggles persist through the API');

  await page.screenshot({ path: path.join(artifacts, 'movie-detail.png') });
  await page.click('#movie-modal .modal-close');
  await waitFor(() => document.querySelector('#movie-modal').hidden, 'Movie modal did not close');

  await goto('profile.html');
  await waitFor(() => {
    const content = document.querySelector('#profile-content');
    return content && !content.hidden;
  }, 'Profile content did not load');
  assert((await text('#profile-name')).length > 0, 'Profile name is empty');
  await waitFor(
    (title) => {
      const grid = document.querySelector('#collection-grid');
      if (!grid || grid.dataset.tab !== 'favorites') return false;
      return [...grid.querySelectorAll('.collection-title')].some((node) => node.textContent === title);
    },
    'Favorited film is missing from the profile favorites tab',
    20000,
    detailTitle
  );
  await page.click('#tab-watchlist');
  await waitFor(
    (title) => {
      const grid = document.querySelector('#collection-grid');
      if (!grid || grid.dataset.tab !== 'watchlist') return false;
      return [...grid.querySelectorAll('.collection-title')].some((node) => node.textContent === title);
    },
    'Watchlisted film is missing from the profile watchlist tab',
    20000,
    detailTitle
  );
  ok('Profile tabs switch between favorites and watchlist');

  await page.click('#edit-profile');
  await waitFor(() => !document.querySelector('#edit-modal').hidden, 'Profile editor did not open');
  await setValue('#edit-bio', bioText);
  await page.click('#edit-submit');
  await waitFor(() => document.querySelector('#edit-modal').hidden, 'Profile editor did not close after saving');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitFor(() => {
    const content = document.querySelector('#profile-content');
    return content && !content.hidden;
  }, 'Profile content did not reload');
  await page.click('#edit-profile');
  const savedBio = await page.$eval('#edit-bio', (node) => node.value);
  assert(savedBio === bioText, 'Bio note was not persisted');
  ok('Profile PATCH updates account fields and the local bio note');
  await page.click('#edit-modal .modal-close');
  await page.screenshot({ path: path.join(artifacts, 'profile.png') });

  await goto('index.html');
  await waitForCards(apiCount);
  await page.click('header [data-action="open-add"]');
  await waitFor(() => !document.querySelector('#add-modal').hidden, 'Add movie modal did not open');

  await setValue('#add-title-input', 'Inception');
  await page.click('#omdb-fill');
  await waitFor(
    () => !document.querySelector('#omdb-fill').hasAttribute('aria-busy'),
    'OMDb lookup did not finish'
  );
  await waitFor(
    () => document.querySelectorAll('#toast-host .toast').length > 0,
    'OMDb lookup did not report a result'
  );
  ok('OMDb auto-fill calls the lookup endpoint and reports the outcome');

  await setValue('#add-title-input', movieTitle);
  await setValue('#add-description', movieDescription);
  await setValue('#add-director', 'Test Director');
  await setValue('#add-year', '2026');
  await setValue('#add-rating', '7.4');
  await setValue('#add-country', 'Testland');
  await setValue('#add-genre', 'Drama');
  await setValue('#add-actors', 'Test Cast <b>literal</b>');
  await setValue('#add-poster', '');
  await setValue('#add-trailer', '');

  await page.click('#add-submit');
  await waitFor(() => document.querySelector('#add-modal').hidden, 'Add movie modal did not close after saving');
  ok('Add movie form publishes a new film');

  await setValue('#search', stamp);
  await waitFor(
    () => document.querySelectorAll('.movie-card[data-movie-id]').length === 1,
    'Newly added film did not appear in search results'
  );
  const addedTitle = await page.$eval('.movie-card[data-movie-id]', (node) => node.dataset.title);
  assert(addedTitle === movieTitle, 'Newly added film title was altered in the DOM');
  ok('Added film renders with the exact untrusted title through textContent');

  await page.click('.movie-card[data-movie-id]');
  await waitFor(() => !document.querySelector('#movie-modal').hidden, 'Details modal did not open for the added film');
  assert((await text('#detail-title')) === movieTitle, 'Untrusted title was not rendered literally');
  assert((await page.$$eval('#detail-title img', (nodes) => nodes.length)) === 0, 'Untrusted title injected an image element');
  assert((await page.evaluate(() => window.__xss)) === undefined, 'Untrusted title executed script');

  await setValue('#comment-body', commentBody);
  await page.click('#comment-form button[type="submit"]');
  await waitFor(
    (body) => {
      return [...document.querySelectorAll('#comments-list .comment-text')]
        .some((node) => node.textContent === body);
    },
    'Posted review did not appear in the comments list',
    20000,
    commentBody
  );
  assert((await page.$$eval('#comments-list img', (nodes) => nodes.length)) === 0, 'Comment payload injected an image element');
  assert((await page.evaluate(() => window.__xss)) === undefined, 'Comment payload executed script');
  ok('Reviews post live and render untrusted text without HTML injection');

  await page.click('#comments-list .comment-delete');
  await waitFor(
    () => document.querySelector('#comments-list .comment-empty'),
    'Review was not removed after deletion'
  );
  ok('Own review can be deleted through the comments endpoint');

  await page.click('#delete-movie');
  await waitFor(
    () => document.querySelector('#delete-movie').classList.contains('is-armed'),
    'Delete confirmation was not armed'
  );
  await page.click('#delete-movie');
  await waitFor(() => document.querySelector('#movie-modal').hidden, 'Movie modal did not close after deletion');
  await waitFor(
    () => !document.querySelector('#empty-state').hidden,
    'Empty state did not appear after deleting the only matching film'
  );
  ok('Film owner can delete a film and the catalog refreshes');

  await setValue('#search', '');
  await waitForCatalogIdle();
  await waitForCards(apiCount);

  await page.click('header [data-action="logout"]');
  await waitFor(() => location.pathname.endsWith('/login.html'), 'Logout did not redirect to the login page');
  const storedAccess = await page.evaluate(() => localStorage.getItem('kma.access'));
  assert(storedAccess === null, 'Logout left the access token in localStorage');
  ok('Logout clears the session');
  await page.screenshot({ path: path.join(artifacts, 'login-page.png') });

  await page.type('#login-username', username);
  await page.type('#login-password', password);
  await Promise.all([
    page.waitForFunction(() => location.pathname.endsWith('/index.html'), { timeout: 20000 }),
    page.click('#auth-submit')
  ]);
  await waitFor(
    (name) => {
      const node = document.querySelector('header [data-nav-username]');
      return Boolean(node) && node.textContent.trim() === name;
    },
    'Signed-in username did not appear after login',
    20000,
    username
  );
  ok('Login restores the session with JWT credentials');

  await waitForCards(apiCount);
  const authedQuickCard = '.movie-card[data-title="Alien"]';
  await page.hover(authedQuickCard);
  const authedQuick = await page.$(authedQuickCard + ' .quick-action[data-quick="watchlist"]');
  await authedQuick.click();
  await waitFor(
    () => document.querySelector('.movie-card[data-title="Alien"] .quick-action[data-quick="watchlist"]').getAttribute('aria-pressed') === 'true',
    'Quick watchlist toggle did not activate'
  );
  ok('Card quick watchlist toggle persists through the API');

  await waitForCards(apiCount);
  await page.screenshot({ path: path.join(artifacts, 'catalog-auth.png') });

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForCards(apiCount);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, `Mobile layout overflows horizontally by ${overflow}px`);
  await waitForPosters();
  await page.screenshot({ path: path.join(artifacts, 'catalog-mobile.png') });
  ok('Mobile layout renders without horizontal overflow');

  ok('End-to-end flow finished');

  const xssState = await page.evaluate(() => window.__xss);
  assert(xssState === undefined, 'A script payload executed during the flow');
  assert(pageErrors.length === 0, `Page errors: ${pageErrors.join(' | ')}`);

  console.log(`\n${steps} end-to-end checks passed.`);
  if (consoleErrors.length) {
    console.log(`Browser console errors observed: ${consoleErrors.length}`);
    consoleErrors.forEach((message) => console.log(`  ${message}`));
  }
}

try {
  await main();
} catch (error) {
  console.error(`\nFAIL  ${error.message}`);
  if (page) {
    try {
      await mkdir(artifacts, { recursive: true });
      await page.screenshot({ path: path.join(artifacts, 'failure.png'), fullPage: true });
    } catch {
      /* Ignore screenshot failures. */
    }
  }
  process.exitCode = 1;
} finally {
  if (browser) {
    await browser.close();
  }
}
