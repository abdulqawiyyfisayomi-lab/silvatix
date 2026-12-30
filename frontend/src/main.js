import { artists, eventSamples, genres } from './data/events.js';
import { artistPortraitOverrides } from './data/artist-images.js';
import { providedConcerts } from './data/concerts.js';
import { supabase } from './lib/supabase.js';
import './styles.css';

const app = document.querySelector('#app');
const siteRoot = new URL(import.meta.env.BASE_URL, document.baseURI).pathname;
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const apiUrl = (path) => `${apiBaseUrl}${path}`;
const state = { user: null, loading: true, signupComplete: sessionStorage.getItem('silvatix:signup-complete') === 'true', favorites: { events: [], artists: [] }, liveEvents: [], search: '', genre: 'All events', artistSearch: '', artistGenre: 'All genres', artistOrigin: 'All origins', toastTimer: 0 };
let sliderTimer = 0;
let homeCarouselTimer = 0;
let spotlightTimer = 0;
let artistImageObserver;
const homeCarouselImages = Array.from({ length: 6 }, (_, index) => `${siteRoot}home-images/concert-${index + 1}.jpg`);
const artistPortraits = new Map();
const artistPortraitRequests = new Map();
const wikipediaTitles = { Dave: 'Dave (rapper)', Rema: 'Rema (musician)', 'Seyi Vibez': 'Seyi Vibez', BNXN: 'BNXN', 'Mr Eazi': 'Mr Eazi', 'Fireboy DML': 'Fireboy DML', 'Yemi Alade': 'Yemi Alade', 'Adekunle Gold': 'Adekunle Gold', 'Kizz Daniel': 'Kizz Daniel', 'Ayra Starr': 'Ayra Starr', Coldplay: 'Coldplay' };

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const money = (value) => escapeHtml(value);
const route = () => {
  const pathname = window.location.pathname.startsWith(siteRoot)
    ? `/${window.location.pathname.slice(siteRoot.length)}`
    : window.location.pathname;
  const page = pathname.replace(/\/$/, '') || '/';
  const pages = {
    '/index.html': '/', '/home.html': '/home', '/events.html': '/events',
    '/artists.html': '/artists', '/genres.html': '/genres',
    '/how-it-works.html': '/how-it-works', '/login.html': '/login',
    '/signup.html': '/signup', '/payment.html': '/payment',
    '/account.html': '/account', '/admin.html': '/admin',
    '/forgot-password.html': '/forgot-password', '/reset-password.html': '/auth/reset-password',
  };
  if (page === '/event.html') {
    const eventId = new URLSearchParams(window.location.search).get('id');
    return eventId ? `/events/${eventId}` : '/events';
  }
  return pages[page] || page;
};
const pageUrl = (path) => {
  const url = new URL(path, window.location.href);
  let pathname = url.pathname;
  let page = pathname;
  if (pathname === '/' || pathname === '/home' || pathname === '/home.html') page = '/home.html';
  else if (pathname === '/events' || pathname === '/events.html') page = '/events.html';
  else if (pathname.startsWith('/events/')) {
    url.searchParams.set('id', decodeURIComponent(pathname.slice('/events/'.length)));
    page = '/event.html';
  } else if (pathname.startsWith('/artists/')) {
    url.searchParams.set('artist', decodeURIComponent(pathname.slice('/artists/'.length)));
    page = '/artists.html';
  } else if (pathname === '/auth/reset-password') page = '/reset-password.html';
  else if (!pathname.endsWith('.html')) page = `${pathname}.html`;
  return `${siteRoot}${page.replace(/^\//, '')}${url.search}${url.hash}`;
};
const navigate = (path, replace = false) => {
  const destination = pageUrl(path);
  if (replace) history.replaceState({}, '', destination);
  else history.pushState({}, '', destination);
  render();
  window.scrollTo(0, 0);
};
const allEvents = () => [...providedConcerts, ...state.liveEvents, ...eventSamples];
const eventById = (id) => allEvents().find((event) => event.id === id);
const liveEventFromRow = (row) => {
  const date = new Date(row.starts_at);
  const currency = row.currency || 'GBP';
  const fractionDigits = new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  const price = new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(row.price_minor / (10 ** fractionDigits));
  return {
    id: row.id, artist: row.artist, title: row.title, city: row.city, country: row.country,
    venue: row.venue, date: date.toLocaleDateString('en-GB', { month: 'short', day: '2-digit' }).toUpperCase(),
    dateValue: date.toISOString().slice(0, 10), fullDate: date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    genre: row.genre, price, image: row.image_url, color: 'green', ticketUrl: row.ticket_url, isSample: false,
    description: row.description, startsAt: row.starts_at, status: row.status,
  };
};

async function refreshLiveEvents() {
  if (!supabase) return;
  const { data, error } = await supabase.from('events').select('*').eq('status', 'published').order('starts_at');
  if (!error && Array.isArray(data)) state.liveEvents = data.map(liveEventFromRow);
}
const storageKey = () => `silvatix:favorites:${state.user?.id || 'guest'}`;

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || '{}');
    state.favorites = { events: Array.isArray(saved.events) ? saved.events : [], artists: Array.isArray(saved.artists) ? saved.artists : [] };
  } catch {
    state.favorites = { events: [], artists: [] };
  }
}

function saveFavorites() {
  if (state.user) localStorage.setItem(storageKey(), JSON.stringify(state.favorites));
}

function notify(message) {
  const toast = document.querySelector('.toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('toast-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => toast.classList.remove('toast-visible'), 2600);
}

function header() {
  const currentPath = route();
  const navLink = (path, label) => {
    const active = path === '/' ? currentPath === '/' || currentPath === '/home' : path === '/events' || path === '/artists' ? currentPath === path || currentPath.startsWith(`${path}/`) : currentPath === path;
    const href = path === '/' ? '/home.html' : `${path}.html`;
    return `<a href="${href}" data-nav${active ? ' class="active" aria-current="page"' : ''}>${label}</a>`;
  };
  return `<header class="site-header"><div class="header-inner">
    <a class="wordmark" href="/" data-nav aria-label="SILVATIX home">SILVA<span>TIX</span><b>.</b></a>
    <nav class="main-nav" aria-label="Main navigation">${navLink('/', 'Home')}${navLink('/events', 'Discover')}${navLink('/artists', 'Artists')}${navLink('/genres', 'Genres')}${navLink('/how-it-works', 'How it works')}</nav>
    <div class="header-actions"><a class="header-signup" href="/signup.html" data-nav>Create account ↗</a><a class="header-login" href="${state.user ? '/account' : '/login.html'}" data-nav>${state.user ? 'My account' : 'Sign in'} ↗</a></div>
  </div></header>`;
}

function artistMarkup(artist) {
  return `<button class="artist-tile" data-artist-search="${escapeHtml(artist.name)}" data-artist-profile="${artistSlug(artist.name)}" aria-label="View ${escapeHtml(artist.name)} artist profile">
    <span class="artist-art ${escapeHtml(artist.tint)}">${escapeHtml(artist.initials)}<span aria-hidden="true">↗</span></span>
    <span class="artist-name">${escapeHtml(artist.name)}</span><span class="artist-genre">${escapeHtml(artist.genre)}</span><span class="artist-origin">${escapeHtml(artist.origin)}</span>
  </button>`;
}

function artistSlug(name) {
  return name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function artistGenres() {
  return [...new Set(artists.flatMap((artist) => artist.genre.split(/\s*·\s*/).map((genre) => genre.trim())))].sort((a, b) => a.localeCompare(b));
}

function filteredArtists() {
  const query = state.artistSearch.trim().toLowerCase();
  return artists.filter((artist) => {
    const matchesQuery = !query || `${artist.name} ${artist.genre} ${artist.origin}`.toLowerCase().includes(query);
    const matchesGenre = state.artistGenre === 'All genres' || artist.genre.split(/\s*·\s*/).includes(state.artistGenre);
    const matchesOrigin = state.artistOrigin === 'All origins' || artist.origin === state.artistOrigin;
    return matchesQuery && matchesGenre && matchesOrigin;
  });
}

function artistResultsMarkup() {
  const results = filteredArtists();
  return results.length ? results.map(artistMarkup).join('') : '<div class="artist-directory-empty"><strong>No artists match those filters.</strong><span>Try another name, genre, or country.</span></div>';
}

function artistDirectoryPage() {
  const origins = [...new Set(artists.map((artist) => artist.origin))].sort((a, b) => a.localeCompare(b));
  return `${header()}<main class="artist-directory-page"><div class="eyebrow"><span class="eyebrow-line"></span>Find your next favourite</div><div class="artist-directory-heading"><div><h1>Meet the <span>artists.</span></h1><p>Search ${artists.length} artists by name, genre, or country.</p></div><span class="artist-directory-count" id="artist-directory-count">${filteredArtists().length} artists</span></div><div class="artist-directory-filters"><label class="artist-directory-search"><span aria-hidden="true">⌕</span><input id="artist-directory-search" type="search" value="${escapeHtml(state.artistSearch)}" placeholder="Search artists" aria-label="Search artists"></label><label>Genre<select id="artist-genre-filter"><option>All genres</option>${artistGenres().map((genre) => `<option${state.artistGenre === genre ? ' selected' : ''}>${escapeHtml(genre)}</option>`).join('')}</select></label><label>Country<select id="artist-origin-filter"><option>All origins</option>${origins.map((origin) => `<option${state.artistOrigin === origin ? ' selected' : ''}>${escapeHtml(origin)}</option>`).join('')}</select></label></div><div class="artist-directory-grid" id="artist-directory-grid">${artistResultsMarkup()}</div></main>${footerMarkup()}<div class="toast" role="status"></div>`;
}

function updateArtistDirectory() {
  const grid = document.querySelector('#artist-directory-grid');
  const count = document.querySelector('#artist-directory-count');
  if (!grid || !count) return;
  const results = filteredArtists();
  count.textContent = `${results.length} ${results.length === 1 ? 'artist' : 'artists'}`;
  grid.innerHTML = artistResultsMarkup();
  loadArtistImages();
}

function artistProfilePage(slug) {
  const artist = artists.find((item) => artistSlug(item.name) === slug);
  if (!artist) return notFound();
  const matchingEvents = allEvents().filter((event) => event.artist.split(/\s*(?:&|,)\s*/).some((name) => name.trim().toLowerCase() === artist.name.toLowerCase()));
  const followed = state.favorites.artists.includes(artist.name);
  const bio = artist.bio || `Browse ${artist.genre} listings from ${artist.origin}. Follow ${artist.name} to keep new SILVATIX listings easy to find.`;
  return `${header()}<main class="artist-profile-page"><a class="back-home" href="/artists.html" data-nav>← All artists</a><section class="artist-profile-hero"><div class="artist-profile-image"><img data-artist-photo="${escapeHtml(artist.name)}" alt="${escapeHtml(artist.name)}" loading="eager"><span>${escapeHtml(artist.initials)}</span></div><div class="artist-profile-copy"><p class="eyebrow"><span class="eyebrow-line"></span>${escapeHtml(artist.genre)}</p><h1>${escapeHtml(artist.name)}<span>.</span></h1><p class="artist-profile-origin">${escapeHtml(artist.origin)}</p><p class="artist-profile-bio">${escapeHtml(bio)}</p><button class="button button-lime" data-follow-artist="${escapeHtml(artist.name)}">${followed ? 'Following artist' : 'Follow artist'}</button></div></section><section class="artist-profile-events"><div class="section-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>On the calendar</div><h2>Upcoming <span>shows.</span></h2></div><span class="section-aside">Preview listings</span></div>${matchingEvents.length ? `<div class="event-grid">${matchingEvents.map((event) => eventMarkup(event)).join('')}</div>` : `<div class="artist-profile-empty"><strong>No sample listings yet.</strong><span>Check back as SILVATIX adds upcoming shows for ${escapeHtml(artist.name)}.</span><a href="/events.html" data-nav>Browse all events →</a></div>`}</section></main>${footerMarkup()}<div class="toast" role="status"></div>`;
}

function requestArtistPortrait(name) {
  if (artistPortraitOverrides[name]) {
    const portrait = artistPortraitOverrides[name];
    return Promise.resolve(portrait.startsWith('/') ? `${siteRoot}${portrait.replace(/^\//, '')}` : portrait);
  }
  if (artistPortraits.has(name)) return Promise.resolve(artistPortraits.get(name));
  if (artistPortraitRequests.has(name)) return artistPortraitRequests.get(name);
  const title = wikipediaTitles[name] || name;
  const request = fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers: { Accept: 'application/json' } })
    .then((response) => response.ok ? response.json() : null)
    .then(async (summary) => {
      if (summary?.thumbnail?.source) return summary.thumbnail.source;
      const params = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: `"${title}" filetype:bitmap`, gsrnamespace: '6', gsrlimit: '8', prop: 'imageinfo', iiprop: 'url', iiurlwidth: '480', format: 'json', origin: '*' });
      const commonsResponse = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`);
      if (!commonsResponse.ok) return null;
      const commons = await commonsResponse.json();
      const pages = Object.values(commons?.query?.pages || {});
      const expected = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const match = pages.find((page) => page.title.toLowerCase().replace(/[^a-z0-9]/g, '').includes(expected)) || pages[0];
      const url = match?.imageinfo?.[0]?.thumburl || match?.imageinfo?.[0]?.url || null;
      if (url) artistPortraits.set(name, url);
      return url;
    })
    .catch(() => null);
  artistPortraitRequests.set(name, request);
  return request;
}

function loadArtistImages() {
  if (!artistImageObserver && 'IntersectionObserver' in window) {
    artistImageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        const tile = entry.target;
        const image = tile.querySelector('.artist-photo');
        const art = tile.querySelector('.artist-art');
        const name = tile.dataset.artistSearch;
        requestArtistPortrait(name).then((url) => {
          if (!url || !image?.isConnected) return;
          image.onload = () => art?.classList.add('has-image');
          image.onerror = () => image.remove();
          image.src = url;
        });
      });
    }, { rootMargin: '240px' });
  }
  document.querySelectorAll('.artist-tile').forEach((tile) => {
    const name = tile.dataset.artistSearch;
    const art = tile.querySelector('.artist-art');
    if (!name || !art || art.querySelector('img')) return;
    const image = document.createElement('img');
    image.className = 'artist-photo';
    image.alt = name;
    image.loading = 'lazy';
    art.append(image);
    if (artistImageObserver) artistImageObserver.observe(tile);
    else requestArtistPortrait(name).then((url) => {
      if (!url || !image.isConnected) return;
      image.onload = () => art.classList.add('has-image');
      image.onerror = () => image.remove();
      image.src = url;
    });
  });
  document.querySelectorAll('[data-artist-photo]').forEach((image) => {
    if (image.dataset.loaded) return;
    image.dataset.loaded = 'true';
    requestArtistPortrait(image.dataset.artistPhoto).then((url) => {
      if (!url || !image.isConnected) return;
      image.onload = () => image.classList.add('loaded');
      image.onerror = () => image.remove();
      image.src = url;
    });
  });
}

function eventMarkup(event, compact = false) {
  const saved = state.favorites.events.includes(event.id);
  const photoArtist = event.artist.split(/\s*(?:&|,)\s*/).map((name) => name.trim()).find((name) => artists.some((artist) => artist.name.toLowerCase() === name.toLowerCase())) || event.artist;
  const portrait = artistPortraitOverrides[photoArtist];
  const eventImage = portrait ? (portrait.startsWith('/') ? `${siteRoot}${portrait.replace(/^\//, '')}` : portrait) : (event.image ? (event.isSample ? `https://images.unsplash.com/${event.image}?auto=format&fit=crop&w=900&q=85` : event.image) : 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=900&q=85');
  return `<article class="event-card ${compact ? 'event-card-compact' : ''}">
    <a class="event-poster" href="/events/${encodeURIComponent(event.id)}" data-nav aria-label="View ${escapeHtml(event.artist)} ${event.isSample ? 'sample event' : 'event'}"><img class="event-poster-image" src="${escapeHtml(eventImage)}" alt="" loading="lazy"><img class="event-artist-photo" data-artist-photo="${escapeHtml(photoArtist)}" alt="${escapeHtml(event.artist)}" loading="lazy">
      <span class="poster-date">${escapeHtml(event.date)}</span><span class="poster-arrow">↗</span><span class="poster-art ${escapeHtml(event.color)}">${escapeHtml(event.artist.split(' ').map((word) => word[0]).join(''))}</span>
    </a>
    <div class="event-card-copy"><div class="card-overline"><span>${escapeHtml(event.genre)}</span><span class="sample-label ${event.isSample ? '' : 'live-label'}">${event.isSample ? 'SAMPLE' : event.isProvided ? 'LISTED' : 'LIVE'}</span></div>
      <a class="event-title-button" href="/events/${encodeURIComponent(event.id)}" data-nav><h3>${escapeHtml(event.artist)}</h3><span>${escapeHtml(event.title)}</span></a>
      <div class="card-location">${escapeHtml(event.venue)} · ${escapeHtml(event.city)}</div>
      <div class="event-price-row"><span>${event.price.toLowerCase().startsWith('from') ? 'Tickets' : 'Ticket info'} <strong>${money(event.price)}</strong></span><button class="save-button ${saved ? 'saved' : ''}" data-save-event="${event.id}" aria-label="${saved ? 'Remove' : 'Save'} ${escapeHtml(event.artist)}">${saved ? '♥' : '♡'}</button><a class="card-arrow" href="/events/${encodeURIComponent(event.id)}" data-nav aria-label="View event">→</a></div>
    </div>
  </article>`;
}

function homePage(includeBrowseSections = true) {
  const featuredArtist = artists[Math.floor(Math.random() * artists.length)];
  const filtered = eventSamples.filter((event) => {
    const matchesGenre = state.genre === 'All events' || event.genre === state.genre;
    const query = state.search.trim().toLowerCase();
    const matchesSearch = !query || `${event.artist} ${event.title} ${event.city} ${event.venue} ${event.country} ${event.genre}`.toLowerCase().includes(query);
    return matchesGenre && matchesSearch;
  });
  const nigerianCount = artists.filter((artist) => artist.origin === 'Nigeria').length;
  const slides = Math.ceil(artists.length / 12);
  return `${header()}<main>
    <section class="hero-section" id="home"><div class="hero-backdrop" data-home-carousel aria-hidden="true"></div><div class="hero-inner">
      <div class="hero-copy"><div class="eyebrow"><span class="eyebrow-line"></span>The world, on stage</div><h1>Go where<br>the <span>music</span> is.</h1><p>Find the shows worth travelling for. Discover live music from your city to everywhere.</p>
        <form class="hero-search" id="hero-search" role="search"><span aria-hidden="true">⌕</span><input name="search" value="${escapeHtml(state.search)}" placeholder="Artist, event or city" aria-label="Search by artist, event or city"><button aria-label="Find events">→</button></form>
        <div class="search-suggestions"><span>Try:</span>${['Afrobeats', 'London', 'Live music'].map((term) => `<button data-search-term="${term}">${term}</button>`).join('')}</div>
      </div>
      <a class="hero-feature" id="artist-spotlight" data-spotlight-name="${escapeHtml(featuredArtist.name)}" href="/events?q=${encodeURIComponent(featuredArtist.name)}" data-nav aria-label="View ${escapeHtml(featuredArtist.name)} artist">
        <img class="spotlight-photo" data-artist-photo="${escapeHtml(featuredArtist.name)}" alt="${escapeHtml(featuredArtist.name)}" loading="eager">
        <span class="feature-topline"><span>Artist spotlight</span><span class="feature-count">${artists.length} artists</span></span>
        <span class="feature-title" data-spotlight-name-text>${escapeHtml(featuredArtist.name)}</span>
        <span class="feature-name" data-spotlight-genre>${escapeHtml(featuredArtist.genre)}</span>
        <span class="feature-bottom"><span data-spotlight-origin>${escapeHtml(featuredArtist.origin)}</span><span>Explore shows →</span></span>
      </a>
    </div><div class="hero-bottom"><div class="hero-bottom-inner"><span>Discover. Book. Experience.</span><span class="hero-scroll">Scroll to explore ↓</span><span>Live music, worldwide ◉</span></div></div></section>
    <div class="sample-notice"><span class="notice-pulse"></span>${providedConcerts.length + state.liveEvents.length ? `${providedConcerts.length + state.liveEvents.length} concert listing${providedConcerts.length + state.liveEvents.length === 1 ? '' : 's'} on Discover · Check organiser details before booking.` : 'No approved live concerts yet · Verified listings will appear on Discover.'}</div>
${includeBrowseSections ? `
    <section class="content-section events-section" id="events"><div class="section-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>Your next night out</div><h2>Find your <span>live.</span></h2></div><a class="all-link" href="/events" data-nav>Explore all shows ↗</a></div>
      <div class="event-tools"><div class="filter-list" role="group" aria-label="Filter by genre"><button class="genre-filter ${state.genre === 'All events' ? 'active' : ''}" data-genre="All events">All events <span>${eventSamples.length}</span></button>${genres.slice(0, 5).map((genre) => `<button class="genre-filter ${state.genre === genre.name ? 'active' : ''}" data-genre="${escapeHtml(genre.name)}">${escapeHtml(genre.name)}</button>`).join('')}</div><div class="result-count">${filtered.length} sample ${filtered.length === 1 ? 'show' : 'shows'}</div></div>
      ${filtered.length ? `<div class="event-grid">${filtered.slice(0, 3).map((event) => eventMarkup(event)).join('')}</div>` : `<div class="empty-state"><strong>No shows match that search.</strong><span>Try another artist, city, or genre.</span><button data-clear-search>Clear filters</button></div>`}
      <div class="section-bottom-link"><a class="all-link" href="/events" data-nav>View all sample shows →</a></div>
    </section>
    <section class="marquee-band" aria-label="SILVATIX tagline"><div>YOUR CITY ✳ YOUR SOUND ✳ YOUR PEOPLE ✳ YOUR CITY ✳ YOUR SOUND ✳ YOUR PEOPLE ✳</div></section>
    <section class="content-section artists-section" id="artists"><div class="section-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>Nigeria to the world</div><h2>Artists you <span>love.</span></h2></div><p class="section-aside">${artists.length} featured musicians, including ${nigerianCount} from Nigeria. Select an artist to find sample listings.</p></div>
      <div class="artist-slideshow" role="region" aria-roledescription="carousel" aria-label="Featured musicians"><div class="artist-grid" id="artist-grid">${artists.slice(0, 12).map(artistMarkup).join('')}</div><div class="artist-slide-controls"><button class="artist-slide-arrow" data-slide="-1" aria-label="Previous musicians">‹</button><div class="artist-slide-dots">${Array.from({ length: slides }, (_, index) => `<button class="artist-slide-dot ${index === 0 ? 'active' : ''}" data-slide-to="${index}" aria-label="Show musician group ${index + 1}"></button>`).join('')}</div><span class="artist-slide-count" id="artist-slide-count">01 / ${String(slides).padStart(2, '0')}</span><button class="artist-slide-arrow" data-slide="1" aria-label="Next musicians">›</button></div></div>
    </section>
    <section class="genre-section" id="genres"><div class="genre-inner"><div class="section-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>Find your frequency</div><h2>Pick a <span>feeling.</span></h2></div><p class="section-aside">One tap to your kind of night.</p></div><div class="genre-grid">${genres.map((genre) => `<button class="genre-card ${escapeHtml(genre.className)}" data-genre="${escapeHtml(genre.name)}"><span class="genre-symbol">${escapeHtml(genre.icon)}</span><span>${escapeHtml(genre.name)}</span><span>↗</span></button>`).join('')}</div></div></section>
    <section class="content-section upcoming-section" id="upcoming"><div class="section-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>Put it in the diary</div><h2>Coming <span>up.</span></h2></div><div class="calendar-note">◷ A little something for later</div></div><div class="upcoming-list">${eventSamples.slice(0, 5).map((event, index) => `<a class="upcoming-row" href="/events/${event.id}" data-nav><span class="upcoming-no">0${index + 1}</span><span class="upcoming-date">${escapeHtml(event.date)}</span><span class="upcoming-avatar ${escapeHtml(event.color)}">${escapeHtml(event.artist.split(' ').map((word) => word[0]).join(''))}</span><span class="upcoming-artist">${escapeHtml(event.artist)}<small>${escapeHtml(event.genre)}</small></span><span class="upcoming-venue">${escapeHtml(event.city)}<small>${escapeHtml(event.venue)}</small></span><span class="upcoming-price">From ${money(event.price)}</span><span class="upcoming-arrow">↗</span></a>`).join('')}</div></section>
    ` : ''}
    <section class="newsletter-section" id="about"><div class="newsletter-art" aria-hidden="true">♫<span>✳</span></div><div class="newsletter-copy"><div class="eyebrow"><span class="eyebrow-line"></span>Stay in the loop</div><h2>Good shows.<br><span>Good timing.</span></h2><p>Be first to hear when SILVATIX opens its doors.</p></div><form class="newsletter-form" id="newsletter-form"><label for="newsletter-email">Your email address</label><div class="newsletter-input"><input id="newsletter-email" type="email" required placeholder="you@example.com"><button type="submit">Keep me posted →</button></div><small>Preview only. No email is collected or sent yet.</small></form></section>
  </main><footer class="site-footer"><div class="footer-top"><a class="wordmark" href="/" data-nav>SILVA<span>TIX</span><b>.</b></a><span class="footer-tagline">Discover. Book. Experience.</span><a href="#home">Back to top ↑</a></div><div class="footer-bottom"><span>Made for the moments that stay with you.</span><span>© ${new Date().getFullYear()} SILVATIX · Sample marketplace preview</span><span>Built for everywhere ◉</span></div></footer><div class="toast" role="status"></div>`;
}

function authPage(mode) {
  const copy = {
    login: ['Welcome back.', 'Sign in to see your saved shows and ticket account.'],
    signup: ['Find your people.', 'Create an account to save artists and events.'],
    forgot: ['Reset your password.', 'We’ll send a secure reset link to your email.'],
    reset: ['Choose a new password.', 'Use at least 10 characters for your new password.'],
  }[mode] || ['Welcome back.', 'Sign in to your SILVATIX account.'];
  const configured = Boolean(supabase);
  const showEmail = ['login', 'signup', 'forgot'].includes(mode);
  const showPassword = ['login', 'signup', 'reset'].includes(mode);
  return `<main class="auth-shell"><a class="back-home" href="/" data-nav>← SILVATIX home</a><section class="auth-card"><a class="wordmark" href="/" data-nav>SILVA<span>TIX</span><b>.</b></a><p class="eyebrow"><span class="eyebrow-line"></span>Your SILVATIX account</p><h1>${copy[0]}</h1><p class="auth-description">${copy[1]}</p>
    ${!configured ? '<div class="auth-alert error" role="alert">Supabase is not configured. Add the SILVATIX URL and publishable key to the project .env file, then restart the app.</div>' : ''}
    <div class="auth-feedback"></div><form class="auth-form" id="auth-form" data-mode="${mode}">
      ${mode === 'signup' ? '<label>Full name<input name="name" autocomplete="name" required maxlength="100" placeholder="Your name"></label>' : ''}
      ${showEmail ? '<label>Email address<span class="input-wrap"><input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"></span></label>' : ''}
      ${showPassword ? `<label>${mode === 'reset' ? 'New password' : 'Password'}<span class="input-wrap"><input name="password" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" required minlength="10" maxlength="128" placeholder="At least 10 characters"></span></label>` : ''}
      ${['signup', 'reset'].includes(mode) ? '<label>Confirm password<input name="confirmPassword" type="password" autocomplete="new-password" required minlength="10" maxlength="128" placeholder="Enter it again"></label>' : ''}
      <button class="auth-submit" type="submit" ${configured ? '' : 'disabled'}>${mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : mode === 'reset' ? 'Update password' : 'Sign in'} →</button>
    </form><div class="auth-links">${mode === 'login' ? '<a href="/forgot-password" data-nav>Forgot password?</a><span>New here? <a href="/signup.html" data-nav>Create an account</a></span>' : ''}${mode === 'signup' ? '<span>Already have an account? <a href="/login.html" data-nav>Sign in</a></span>' : ''}${mode === 'forgot' ? '<span>Remembered it? <a href="/login.html" data-nav>Back to sign in</a></span>' : ''}${mode === 'reset' ? '<a href="/login.html" data-nav>Continue to sign in</a>' : ''}</div>
  </section></main>`;
}

function accountPage() {
  if (state.loading) return '<main class="auth-shell"><section class="auth-card"><h1>Loading your account…</h1></section></main>';
  if (!state.user) return '<main class="auth-shell"><section class="auth-card"><h1>Sign in to continue.</h1><a class="button button-lime" href="/login.html" data-nav>Sign in →</a></section></main>';
  const followed = artists.filter((artist) => state.favorites.artists.includes(artist.name));
  return `<main class="account-shell"><header class="account-header"><div><p class="eyebrow"><span class="eyebrow-line"></span>Your space</p><h1>Good to see you<span>.</span></h1><p>${escapeHtml(state.user.email)}</p></div><div class="account-header-actions"><a class="signout-button" href="/admin" data-nav id="admin-link" hidden>Admin console</a><button class="signout-button" id="signout">↗ Sign out</button></div></header>
    <div class="account-layout"><nav class="account-nav" aria-label="Account sections"><button class="account-tab active" data-account-tab="tickets">▣ My tickets</button><button class="account-tab" data-account-tab="saved">♡ Saved events</button><button class="account-tab" data-account-tab="artists">♫ Artists I follow</button><button class="account-tab" data-account-tab="list-event">＋ List an event</button><button class="account-tab" data-account-tab="profile">◎ Profile</button></nav><section class="account-panel" id="account-panel"></section></div>
    <p class="sample-disclaimer">Ticket history and downloads appear after ticket purchasing is connected.</p></main>`;
}

function accountPanel(tab = 'tickets') {
  const panel = document.querySelector('#account-panel');
  if (!panel) return;
  document.querySelectorAll('[data-account-tab]').forEach((button) => button.classList.toggle('active', button.dataset.accountTab === tab));
  if (tab === 'tickets') panel.innerHTML = `<div class="panel-heading"><div><h2>My orders</h2><p>Review Paystack payment status and ticket order history.</p></div></div><div class="account-orders" data-my-ticket-orders><p>Loading your orders…</p></div>`;
  if (tab === 'saved') panel.innerHTML = `<div class="panel-heading"><div><h2>Saved events</h2><p>Keep the shows you’re considering close by.</p></div></div>${state.favorites.events.length ? `<div class="saved-list">${state.favorites.events.map((id) => eventById(id)).filter(Boolean).map((event) => `<article class="saved-row"><span class="saved-date">${escapeHtml(event.date)}</span><div><strong>${escapeHtml(event.artist)}</strong><small>${escapeHtml(event.venue)} · ${escapeHtml(event.city)}</small></div><a href="/events/${event.id}" data-nav>View event →</a><button data-save-event="${event.id}" aria-label="Remove saved event">Remove</button></article>`).join('')}</div>` : '<div class="ticket-empty"><h3>No saved events yet</h3><p>Save an event and it will appear here.</p><a href="/events" data-nav class="button button-lime">Browse events →</a></div>'}`;
  if (tab === 'artists') panel.innerHTML = `<div class="panel-heading"><div><h2>Artists I follow</h2><p>Find new dates from musicians you love.</p></div></div>${followed.length ? `<div class="followed-list">${followed.map((artist) => `<article><span>${escapeHtml(artist.initials)}</span><strong>${escapeHtml(artist.name)}</strong><button data-follow-artist="${escapeHtml(artist.name)}">Following · remove</button></article>`).join('')}</div>` : '<div class="ticket-empty"><h3>Your lineup starts here</h3><p>Open an event and follow an artist to start your list.</p><a href="/events" data-nav class="button button-lime">Find musicians →</a></div>'}`;
  if (tab === 'profile') panel.innerHTML = `<div class="panel-heading"><div><h2>Your profile</h2><p>Manage the details on your SILVATIX account.</p></div></div><form class="profile-form" id="profile-form"><label>Full name<input name="name" required maxlength="100" value="${escapeHtml(state.user.user_metadata?.full_name || '')}"></label><label>Email address<input type="email" value="${escapeHtml(state.user.email || '')}" disabled></label><small>Email changes will be added in a later account update.</small><button class="button button-lime">Save profile →</button><p class="profile-notice" role="status"></p></form>`;
  if (tab === 'list-event') panel.innerHTML = `<div class="panel-heading"><div><h2>Submit an event</h2><p>Share a real show, set its ticket price and confirmed quantity. SILVATIX reviews each listing before it appears publicly.</p></div></div><form class="event-submit-form" id="event-submit-form"><label>Artist<input name="artist" required maxlength="120" placeholder="Artist or headliner"></label><label>Event name<input name="title" required maxlength="160" placeholder="e.g. Live in London"></label><label>Genre<input name="genre" required maxlength="60" placeholder="Afrobeats, R&B, Hip-hop…"></label><label>Venue<input name="venue" required maxlength="160"></label><label>City<input name="city" required maxlength="100"></label><label>Country<input name="country" required maxlength="100"></label><label>Date<input name="date" type="date" required></label><label>Start time<input name="time" type="time" required></label><label>Ticket price<input name="price" type="number" min="0.01" step="0.01" required></label><label>Tickets available<input name="quantity" type="number" min="1" max="1000000" step="1" required></label><label>Currency<select name="currency" required><option value="GBP">GBP · British pound</option><option value="NGN">NGN · Nigerian naira</option><option value="USD">USD · US dollar</option><option value="EUR">EUR · euro</option><option value="CAD">CAD · Canadian dollar</option><option value="AUD">AUD · Australian dollar</option></select></label><label class="event-submit-wide">Official ticket link<input name="ticketUrl" type="url" required placeholder="https://tickets.example.com/…"><small>Buyers will continue to the organiser’s secure checkout.</small></label><label class="event-submit-wide">Poster image URL <span>optional</span><input name="imageUrl" type="url" placeholder="https://…"></label><label class="event-submit-wide">Event details <span>optional</span><textarea name="description" rows="4" maxlength="4000" placeholder="Doors, support acts, age rules, accessibility…"></textarea></label><div class="event-submit-feedback" role="status"></div><button class="button button-lime" type="submit">Send for review →</button></form>`;
}

async function loadMyTicketOrders() {
  const container = document.querySelector('[data-my-ticket-orders]');
  if (!container || !state.user || !supabase) return;
  const { data: orders, error } = await supabase.from('ticket_orders')
    .select('id,event_id,quantity,amount_minor,currency,status,created_at')
    .eq('user_id', state.user.id).order('created_at', { ascending: false });
  if (!container.isConnected) return;
  if (error) {
    container.innerHTML = '<p class="account-orders-empty">Could not load your orders right now.</p>';
    return;
  }
  if (!orders?.length) {
    container.innerHTML = '<div class="ticket-empty"><h3>No orders yet</h3><p>Your Paystack checkout orders will appear here.</p><a href="/events.html" data-nav class="button button-lime">Discover events →</a></div>';
    return;
  }
  container.innerHTML = `<div class="account-order-list">${orders.map((order) => {
    const event = eventById(order.event_id);
    const status = order.status.replaceAll('_', ' ');
    return `<article class="account-order"><div><span>${escapeHtml(status)}</span><h3>${escapeHtml(event?.artist || 'SILVATIX event')}</h3><p>${escapeHtml(event?.title || 'Ticket order')} · ${order.quantity} ${order.quantity === 1 ? 'ticket' : 'tickets'}</p><small>Order ${escapeHtml(order.id.slice(0, 8).toUpperCase())}</small></div><strong>${formatMinor(order.amount_minor, order.currency)}</strong></article>`;
  }).join('')}</div>`;
}

function eventsPage() {
  const params = new URLSearchParams(location.search);
  const query = params.get('q') || state.search;
  const list = [...providedConcerts, ...state.liveEvents].sort((a, b) => a.dateValue.localeCompare(b.dateValue)).filter((event) => `${event.artist} ${event.title} ${event.city} ${event.country} ${event.genre}`.toLowerCase().includes(query.toLowerCase()));
  const filtered = list.filter((event) => state.genre === 'All events' || event.genre === state.genre);
  const listingCount = providedConcerts.length + state.liveEvents.length;
  return `${header()}<main class="events-page"><div class="section-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>${listingCount ? `${listingCount} upcoming concert listings` : 'Upcoming live events'}</div><h1>Find your <span>live.</span></h1></div><p class="section-aside">Concert details and ticket notes are from your supplied table. Check with organisers before booking.</p></div><form class="hero-search" id="events-search"><span>⌕</span><input name="search" value="${escapeHtml(query)}" placeholder="Artist, event or city"><button>Search →</button></form><div class="event-tools"><div class="filter-list"><button class="genre-filter ${state.genre === 'All events' ? 'active' : ''}" data-genre="All events">All events</button>${genres.map((genre) => `<button class="genre-filter ${state.genre === genre.name ? 'active' : ''}" data-genre="${escapeHtml(genre.name)}">${escapeHtml(genre.name)}</button>`).join('')}</div></div>${filtered.length ? `<div class="event-grid">${filtered.map((event) => eventMarkup(event)).join('')}</div>` : `<div class="empty-state"><strong>${listingCount ? 'No concerts match your search.' : 'No concerts listed yet.'}</strong><span>${listingCount ? 'Try another artist, city, or genre.' : 'Add real upcoming concerts to populate Discover.'}</span></div>`}<div class="events-submit-cta"><span>Hosting a show?</span><a href="${state.user ? '/account' : '/signup.html'}" data-nav>${state.user ? 'Submit an event for review' : 'Create an account to list an event'} →</a></div></main><div class="toast" role="status"></div>`;
}

function footerMarkup() {
  const template = document.createElement('template');
  template.innerHTML = homePage();
  return template.content.querySelector('.site-footer')?.outerHTML || '';
}

function sectionPage(sectionId) {
  const template = document.createElement('template');
  template.innerHTML = homePage();
  const section = template.content.querySelector(`#${sectionId}`);
  return `${header()}<main class="nav-section-page">${section?.outerHTML || ''}</main>${footerMarkup()}<div class="toast" role="status"></div>`;
}

function howItWorksPage() {
  return `${header()}<main class="how-page"><div class="eyebrow"><span class="eyebrow-line"></span>From discovery to the encore</div><h1>Make a night <span>of it.</span></h1><p class="how-intro">SILVATIX helps you find live music worth showing up for, wherever you are.</p><div class="how-steps"><article><span>01</span><h2>Find your sound</h2><p>Browse approved live shows by artist, genre, or city. Sample previews are clearly labelled.</p><a href="/events" data-nav>Explore events →</a></article><article><span>02</span><h2>Share a show</h2><p>Organisers can submit event details and an official ticket link for review.</p><a href="/signup.html" data-nav>List an event →</a></article><article><span>03</span><h2>Get your tickets</h2><p>Open the official organiser ticket page to check availability and complete your purchase.</p><a href="/events" data-nav>See the listings →</a></article></div><p class="how-note">SILVATIX starts Paystack checkout for published events with available ticket tiers. Orders show as paid only after the server confirms payment with Paystack.</p></main>${footerMarkup()}<div class="toast" role="status"></div>`;
}

function eventPage(id) {
  const event = eventById(decodeURIComponent(id));
  if (!event) return notFound();
  const following = state.favorites.artists.includes(event.artist);
  const saved = state.favorites.events.includes(event.id);
  const poster = event.image ? (event.isSample ? `https://images.unsplash.com/${event.image}?auto=format&fit=crop&w=1200&q=85` : event.image) : 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=85';
  const liveAction = event.isSample
    ? '<p class="event-detail-note">This is a sample preview. Dates and prices are illustrative.</p><button class="button button-muted" disabled>Sample listing · no tickets</button>'
    : event.isProvided
      ? `<p class="event-detail-note">Ticket notes from the concert table: ${escapeHtml(event.ticketInfo)} Confirm current availability and price with the organiser before travelling.</p><button class="button button-muted" disabled>Ticket link not provided</button>`
      : '<p class="event-detail-note">Choose a ticket tier to see the confirmed price and availability.</p><div class="ticket-checkout" data-ticket-checkout></div>';
  return `${header()}<main class="event-detail-shell"><a class="back-home" href="/events" data-nav>← All events</a><section class="event-detail"><div class="event-detail-art ${escapeHtml(event.color)}">${poster ? `<img class="event-detail-poster" src="${escapeHtml(poster)}" alt="${escapeHtml(event.artist)} event poster">` : ''}<span>${escapeHtml(event.artist.split(' ').map((word) => word[0]).join(''))}</span></div><div class="event-detail-copy"><p class="eyebrow"><span class="eyebrow-line"></span>${escapeHtml(event.genre)} · ${event.isSample ? 'Sample preview' : event.isProvided ? 'From your concert table' : 'Approved event'}</p><h1>${escapeHtml(event.artist)}<br><span>${escapeHtml(event.title)}</span></h1><p class="event-detail-meta">${escapeHtml(event.fullDate)}<br>${escapeHtml(event.venue)}, ${escapeHtml(event.city)}, ${escapeHtml(event.country)}</p><p class="event-detail-price">${money(event.price)}</p>${event.description ? `<p class="event-detail-description">${escapeHtml(event.description)}</p>` : ''}<div class="event-detail-actions">${liveAction}<button class="button button-muted" data-save-event="${event.id}">${saved ? '♥ Saved event' : '♡ Save event'}</button><button class="button button-muted" data-follow-artist="${escapeHtml(event.artist)}">${following ? 'Following artist' : 'Follow artist'}</button></div></div></section></main><div class="toast" role="status"></div>`;
}

function formatMinor(amount, currency) {
  const digits = new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount / (10 ** digits));
}

async function loadEventCheckout(event) {
  const container = document.querySelector('[data-ticket-checkout]');
  if (!container || !supabase) return;
  const { data: tiers, error } = await supabase.from('ticket_types')
    .select('id,name,price_minor,currency,quantity_total,quantity_reserved,quantity_sold')
    .eq('event_id', event.id).eq('status', 'active');
  if (!container.isConnected) return;
  if (error) {
    container.innerHTML = '<p class="event-detail-note">Ticket options are temporarily unavailable.</p>';
    return;
  }
  const available = (tiers || []).map((tier) => ({ ...tier, remaining: tier.quantity_total - tier.quantity_reserved - tier.quantity_sold }))
    .filter((tier) => tier.remaining > 0);
  if (!available.length) {
    container.innerHTML = event.ticketUrl
      ? `<p class="event-detail-note">SILVATIX checkout has no ticket inventory configured for this event yet.</p><a class="button button-muted" href="${escapeHtml(event.ticketUrl)}" target="_blank" rel="noopener noreferrer">Open official ticket information ↗</a>`
      : '<p class="event-detail-note">Tickets are not on sale yet.</p>';
    return;
  }
  container.innerHTML = `<form class="ticket-checkout-form" id="ticket-checkout-form"><label>Ticket type<select name="ticketTypeId">${available.map((tier) => `<option value="${escapeHtml(tier.id)}" data-remaining="${tier.remaining}" data-price="${tier.price_minor}" data-currency="${escapeHtml(tier.currency)}">${escapeHtml(tier.name)} · ${formatMinor(tier.price_minor, tier.currency)} (${tier.remaining} left)</option>`).join('')}</select></label><label>Quantity<select name="quantity">${Array.from({ length: Math.min(8, available[0].remaining) }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select></label><p class="checkout-total" data-checkout-total></p><p class="checkout-feedback" data-checkout-feedback role="status"></p><button class="button button-lime" type="submit">Continue to Paystack →</button>${state.user ? '' : '<a class="checkout-signin" href="/login.html" data-nav>Sign in is required to buy tickets.</a>'}</form>`;
  const tierSelect = container.querySelector('[name="ticketTypeId"]');
  const quantitySelect = container.querySelector('[name="quantity"]');
  const total = container.querySelector('[data-checkout-total]');
  const updateTotal = () => {
    const tier = tierSelect.selectedOptions[0];
    total.textContent = `Total: ${formatMinor(Number(tier.dataset.price) * Number(quantitySelect.value), tier.dataset.currency)} · Paystack checkout opens next.`;
  };
  tierSelect?.addEventListener('change', () => {
    const limit = Math.min(8, Number(tierSelect.selectedOptions[0]?.dataset.remaining || 0));
    quantitySelect.innerHTML = Array.from({ length: limit }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
    updateTotal();
  });
  quantitySelect?.addEventListener('change', updateTotal);
  updateTotal();
}

async function paymentReturnPage() {
  const reference = new URLSearchParams(location.search).get('reference');
  const base = `${header()}<main class="payment-return"><p class="eyebrow"><span class="eyebrow-line"></span>PAYSTACK CHECKOUT</p><h1>Checking your <span>payment.</span></h1><div class="payment-result" data-payment-result aria-live="polite">Verifying your order securely…</div><a class="button button-muted" href="/account.html" data-nav>My account</a><a class="button button-lime" href="/events.html" data-nav>Back to events</a></main><div class="toast" role="status"></div>`;
  if (!reference || !state.user || !supabase) return base.replace('Verifying your order securely…', 'Sign in to see your order status. If you just paid, your order will be confirmed by Paystack when verification completes.');
  return base;
}

async function refreshPaymentStatus() {
  const result = document.querySelector('[data-payment-result]');
  const reference = new URLSearchParams(location.search).get('reference');
  if (!apiBaseUrl) {
    if (result) result.textContent = 'Online checkout will be available after the SILVATIX API is deployed.';
    return;
  }
  if (!result || !reference || !supabase) return;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    result.textContent = 'Sign in to view this order. If you just paid, Paystack will verify it when you return.';
    return;
  }
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(apiUrl(`/api/payments/${encodeURIComponent(reference)}`), { headers: { Authorization: `Bearer ${session.access_token}` } });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error || 'Could not load the order.');
      if (order.status === 'paid') {
        result.textContent = 'Payment confirmed. Your ticket order is complete.';
        result.classList.add('payment-success');
        return;
      }
      if (['failed', 'expired', 'cancelled'].includes(order.status)) {
        result.textContent = `This order is ${order.status}. Start a new checkout from the event page if you still want tickets.`;
        return;
      }
      result.textContent = 'Paystack is still confirming the payment. You can refresh this page in a moment.';
    } catch (error) {
      result.textContent = error.message || 'Could not load the order status.';
      return;
    }
    if (attempt < 3) await new Promise((resolve) => window.setTimeout(resolve, 1200));
  }
}

function adminPage() {
  if (state.loading) return '<main class="auth-shell"><section class="auth-card"><h1>Checking your account…</h1></section></main>';
  if (!state.user) return '<main class="auth-shell"><section class="auth-card"><h1>Sign in to continue.</h1><a class="button button-lime" href="/login.html?returnTo=%2Fadmin" data-nav>Sign in →</a></section></main>';
  return `${header()}<main class="admin-shell"><a class="back-home" href="/account" data-nav>← Your account</a><section class="admin-panel"><span class="admin-icon">◈</span><p class="eyebrow"><span class="eyebrow-line"></span>SILVATIX ADMIN</p><h1>Checking access…</h1><p>Verifying your role with Supabase.</p></section></main>`;
}

function notFound() {
  return `<main class="not-found"><a class="wordmark" href="/" data-nav>SILVA<span>TIX</span><b>.</b></a><p>404 — Nothing playing here.</p><h1>Wrong <span>stage.</span></h1><a class="button button-lime" href="/" data-nav>Back to SILVATIX →</a></main>`;
}

async function render() {
  window.clearInterval(sliderTimer);
  window.clearInterval(homeCarouselTimer);
  window.clearInterval(spotlightTimer);
  const path = route();
  if (path === '/' || path === '/home') app.innerHTML = homePage(false);
  else if (path === '/events') app.innerHTML = eventsPage();
  else if (path === '/artists' && new URLSearchParams(location.search).get('artist')) app.innerHTML = artistProfilePage(new URLSearchParams(location.search).get('artist'));
  else if (path === '/artists') app.innerHTML = artistDirectoryPage();
  else if (path.startsWith('/artists/')) app.innerHTML = artistProfilePage(path.slice('/artists/'.length));
  else if (path === '/genres') app.innerHTML = sectionPage('genres');
  else if (path === '/how-it-works') app.innerHTML = howItWorksPage();
  else if (path === '/payment') app.innerHTML = await paymentReturnPage();
  else if (path.startsWith('/events/')) app.innerHTML = eventPage(path.slice('/events/'.length));
  else if (['/login', '/signup', '/forgot-password', '/auth/reset-password'].includes(path)) {
    const mode = ({ '/login': 'login', '/signup': 'signup', '/forgot-password': 'forgot', '/auth/reset-password': 'reset' })[path];
    if (state.user && mode !== 'reset') { navigate('/account', true); return; }
    app.innerHTML = authPage(mode);
  } else if (path === '/account') app.innerHTML = accountPage();
  else if (path === '/admin') app.innerHTML = adminPage();
  else app.innerHTML = notFound();
  if (state.user || state.signupComplete) app.querySelector('.header-signup')?.remove();
  if (path === '/account' && state.user) {
    const selectedAccountTab = document.querySelector('[data-account-tab].active')?.dataset.accountTab || 'tickets';
    accountPanel(selectedAccountTab);
    if (selectedAccountTab === 'tickets') await loadMyTicketOrders();
    supabase?.rpc('is_silvatix_admin').then(({ data, error }) => {
      const adminLink = document.querySelector('#admin-link');
      if (adminLink && !error) adminLink.hidden = !data;
    });
  }
  if (path.startsWith('/events/')) {
    const event = eventById(decodeURIComponent(path.slice('/events/'.length)));
    if (event && !event.isSample && !event.isProvided) await loadEventCheckout(event);
  }
  if (path === '/payment') await refreshPaymentStatus();
  if (path === '/admin' && state.user) {
    const panel = document.querySelector('.admin-panel');
    const { data, error } = supabase ? await supabase.rpc('is_silvatix_admin') : { data: false, error: new Error('Supabase unavailable') };
    if (error || !data) {
      if (panel) panel.innerHTML = '<span class="admin-icon">◈</span><p class="eyebrow"><span class="eyebrow-line"></span>SILVATIX ADMIN</p><h1>Admin access required<span>.</span></h1><p>This account does not have the SILVATIX admin role.</p>';
    } else if (panel) {
      const { data: pending, error: pendingError } = await supabase.from('events').select('*').eq('status', 'pending_review').order('created_at');
      const reviewItems = pendingError ? `<p class="admin-notice">Could not load event submissions: ${escapeHtml(pendingError.message)}</p>` : (pending || []).map((row) => `<article class="admin-event-row"><div><span>${escapeHtml(row.artist)} · ${escapeHtml(row.genre)}</span><h2>${escapeHtml(row.title)}</h2><p>${escapeHtml(row.venue)} · ${escapeHtml(row.city)}, ${escapeHtml(row.country)} · ${escapeHtml(new Date(row.starts_at).toLocaleString())}</p><a href="${escapeHtml(row.ticket_url)}" target="_blank" rel="noopener noreferrer">Open submitted ticket link ↗</a></div><div class="admin-event-actions"><button class="button button-lime" data-review-event="${row.id}" data-review-status="published">Approve</button><button class="button button-muted" data-review-event="${row.id}" data-review-status="rejected">Reject</button></div></article>`).join('') || '<div class="ticket-empty"><h3>No event submissions</h3><p>New organiser submissions will appear here.</p></div>';
      panel.innerHTML = `<span class="admin-icon">◈</span><p class="eyebrow"><span class="eyebrow-line"></span>SILVATIX ADMIN</p><h1>Event review<span>.</span></h1><p>Signed in as ${escapeHtml(state.user.email)}. Check event details and ticket links before approving a listing.</p><div class="admin-event-list">${reviewItems}</div>`;
    }
  }
  loadArtistImages();
  if (path === '/' || path === '/home') {
    startHomeCarousel();
    startArtistSpotlight();
  }
  if ((path === '/' || path === '/artists') && artists.length > 12) startArtistSlider();
}

function shuffleItems(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function shuffleHomeImages() {
  return shuffleItems(homeCarouselImages);
}

function startHomeCarousel() {
  const backdrop = document.querySelector('[data-home-carousel]');
  if (!backdrop || homeCarouselImages.length < 2) return;
  let slides = shuffleHomeImages();
  let index = 0;
  let current = slides[index];
  const show = (image) => backdrop.style.setProperty('--home-slide-image', `url("${image}")`);
  show(current);
  homeCarouselTimer = window.setInterval(() => {
    if (document.hidden) return;
    if (index >= slides.length - 1) {
      slides = shuffleHomeImages();
      if (slides[0] === current) [slides[0], slides[1]] = [slides[1], slides[0]];
      index = 0;
    } else index += 1;
    current = slides[index];
    backdrop.classList.add('hero-backdrop-fading');
    window.setTimeout(() => {
      show(current);
      backdrop.classList.remove('hero-backdrop-fading');
    }, 300);
  }, 6000);
}

function startArtistSpotlight() {
  const card = document.querySelector('#artist-spotlight');
  const image = card?.querySelector('.spotlight-photo');
  if (!card || !image || artists.length < 2) return;
  let currentName = card.dataset.spotlightName;
  let slides = shuffleItems(artists.filter((artist) => artist.name !== currentName));
  let index = 0;
  const showArtist = (artist) => {
    currentName = artist.name;
    card.dataset.spotlightName = artist.name;
    card.href = `/events?q=${encodeURIComponent(artist.name)}`;
    card.setAttribute('aria-label', `View ${artist.name} events`);
    card.querySelector('[data-spotlight-name-text]').textContent = artist.name;
    card.querySelector('[data-spotlight-genre]').textContent = artist.genre;
    card.querySelector('[data-spotlight-origin]').textContent = artist.origin;
    image.alt = artist.name;
    image.dataset.artistPhoto = artist.name;
    image.classList.remove('loaded');
    requestArtistPortrait(artist.name).then((url) => {
      if (!url || !image.isConnected || card.dataset.spotlightName !== artist.name) return;
      image.onload = () => image.classList.add('loaded');
      image.onerror = () => image.classList.remove('loaded');
      image.src = url;
    });
  };
  spotlightTimer = window.setInterval(() => {
    if (document.hidden) return;
    if (index >= slides.length) {
      slides = shuffleItems(artists);
      if (slides[0].name === currentName) [slides[0], slides[1]] = [slides[1], slides[0]];
      index = 0;
    }
    showArtist(slides[index]);
    index += 1;
  }, 5000);
}

function startArtistSlider() {
  let index = 0;
  const pages = Math.ceil(artists.length / 12);
  const region = document.querySelector('.artist-slideshow');
  if (!region || pages < 2) return;
  sliderTimer = window.setInterval(() => {
    if (region.matches(':hover') || region.contains(document.activeElement) || document.hidden) return;
    index = (index + 1) % pages;
    showArtistSlide(index);
  }, 5500);
}

function showArtistSlide(index) {
  const pages = Math.ceil(artists.length / 12);
  const safeIndex = (index + pages) % pages;
  const grid = document.querySelector('#artist-grid');
  const counter = document.querySelector('#artist-slide-count');
  if (!grid || !counter) return;
  grid.innerHTML = artists.slice(safeIndex * 12, (safeIndex + 1) * 12).map(artistMarkup).join('');
  loadArtistImages();
  counter.textContent = `${String(safeIndex + 1).padStart(2, '0')} / ${String(pages).padStart(2, '0')}`;
  document.querySelectorAll('[data-slide-to]').forEach((dot) => dot.classList.toggle('active', Number(dot.dataset.slideTo) === safeIndex));
}

app.addEventListener('click', async (event) => {
  const link = event.target.closest('[data-nav]');
  if (link) {
    const href = link.getAttribute('href');
    if (href?.startsWith('/') && !href.startsWith('/#')) {
      event.preventDefault();
      navigate(href);
      return;
    }
  }
  const artistProfile = event.target.closest('[data-artist-profile]');
  if (artistProfile) { navigate(`/artists.html?artist=${encodeURIComponent(artistProfile.dataset.artistProfile)}`); return; }
  const reviewEvent = event.target.closest('[data-review-event]');
  if (reviewEvent) {
    reviewEvent.disabled = true;
    const status = reviewEvent.dataset.reviewStatus;
    const { error } = await supabase.from('events').update({ status }).eq('id', reviewEvent.dataset.reviewEvent);
    if (error) { notify(`Could not update listing: ${error.message}`); reviewEvent.disabled = false; return; }
    await refreshLiveEvents();
    notify(status === 'published' ? 'Event approved and published.' : 'Event submission rejected.');
    render();
    return;
  }
  const tab = event.target.closest('[data-account-tab]');
  if (tab) { accountPanel(tab.dataset.accountTab); if (tab.dataset.accountTab === 'tickets') loadMyTicketOrders(); return; }
  const slideButton = event.target.closest('[data-slide]');
  if (slideButton) {
    const current = Number(document.querySelector('#artist-slide-count')?.textContent.split('/')[0]) - 1;
    showArtistSlide(current + Number(slideButton.dataset.slide));
    return;
  }
  const slideDot = event.target.closest('[data-slide-to]');
  if (slideDot) { showArtistSlide(Number(slideDot.dataset.slideTo)); return; }
  const searchTerm = event.target.closest('[data-search-term]');
  if (searchTerm) { state.search = searchTerm.dataset.searchTerm; state.genre = 'All events'; render(); document.querySelector('#events')?.scrollIntoView({ behavior: 'smooth' }); return; }
  const genre = event.target.closest('[data-genre]');
  if (genre) { state.genre = genre.dataset.genre; state.search = ''; if (route() === '/genres') navigate('/events'); else { render(); if (route() === '/') document.querySelector('#events')?.scrollIntoView({ behavior: 'smooth' }); } return; }
  const artist = event.target.closest('[data-artist-search]');
  if (artist) { navigate(`/events?q=${encodeURIComponent(artist.dataset.artistSearch)}`); return; }
  const saveEvent = event.target.closest('[data-save-event]');
  if (saveEvent) {
    if (!state.user) { navigate('/login?returnTo=%2Faccount'); return; }
    const id = saveEvent.dataset.saveEvent;
    state.favorites.events = state.favorites.events.includes(id) ? state.favorites.events.filter((item) => item !== id) : [...state.favorites.events, id];
    saveFavorites(); render(); return;
  }
  const followArtist = event.target.closest('[data-follow-artist]');
  if (followArtist) {
    if (!state.user) { navigate('/login?returnTo=%2Faccount'); return; }
    const name = followArtist.dataset.followArtist;
    state.favorites.artists = state.favorites.artists.includes(name) ? state.favorites.artists.filter((item) => item !== name) : [...state.favorites.artists, name];
    saveFavorites(); render(); return;
  }
  if (event.target.closest('[data-clear-search]')) { state.search = ''; state.genre = 'All events'; render(); return; }
  if (event.target.closest('#signout')) { await supabase?.auth.signOut(); state.user = null; state.signupComplete = false; sessionStorage.removeItem('silvatix:signup-complete'); navigate('/'); }
});

app.addEventListener('input', (event) => {
  if (event.target.id === 'artist-directory-search') {
    state.artistSearch = event.target.value;
    updateArtistDirectory();
  }
});

app.addEventListener('change', (event) => {
  if (event.target.id === 'artist-genre-filter') state.artistGenre = event.target.value;
  else if (event.target.id === 'artist-origin-filter') state.artistOrigin = event.target.value;
  else return;
  updateArtistDirectory();
});

app.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'hero-search' || form.id === 'events-search') {
    state.search = form.elements.search.value.trim();
    state.genre = 'All events';
    if (form.id === 'events-search') navigate(`/events?q=${encodeURIComponent(state.search)}`);
    else { render(); document.querySelector('#events')?.scrollIntoView({ behavior: 'smooth' }); }
    return;
  }
  if (form.id === 'newsletter-form') { notify('Newsletter signups open closer to launch. No details were sent.'); form.reset(); return; }
  if (form.id === 'profile-form') {
    const notice = form.querySelector('.profile-notice');
    const { error } = await supabase.auth.updateUser({ data: { full_name: form.elements.name.value.trim() } });
    notice.textContent = error ? error.message : 'Your profile has been updated.';
    return;
  }
  if (form.id === 'event-submit-form') {
    const feedback = form.querySelector('.event-submit-feedback');
    const submit = form.querySelector('[type="submit"]');
    const values = new FormData(form);
    feedback.textContent = '';
    submit.disabled = true;
    try {
      if (!supabase || !state.user) throw new Error('Sign in to submit an event.');
      const startsAt = new Date(`${values.get('date')}T${values.get('time')}`);
      if (Number.isNaN(startsAt.getTime()) || startsAt <= new Date()) throw new Error('Choose an event date and time in the future.');
      const ticketUrl = new URL(String(values.get('ticketUrl')).trim());
      const imageValue = String(values.get('imageUrl') || '').trim();
      if (ticketUrl.protocol !== 'https:') throw new Error('The official ticket link must start with https://.');
      if (imageValue && new URL(imageValue).protocol !== 'https:') throw new Error('The poster image URL must start with https://.');
      const currency = String(values.get('currency'));
      const amount = Number(values.get('price'));
      const quantity = Number(values.get('quantity'));
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000) throw new Error('Enter the confirmed number of tickets available.');
      const fractionDigits = new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
      const { data: createdEvent, error } = await supabase.from('events').insert({
        organiser_id: state.user.id, artist: String(values.get('artist')).trim(), title: String(values.get('title')).trim(),
        description: String(values.get('description') || '').trim(), genre: String(values.get('genre')).trim(), venue: String(values.get('venue')).trim(),
        city: String(values.get('city')).trim(), country: String(values.get('country')).trim(), starts_at: startsAt.toISOString(),
        image_url: imageValue, ticket_url: ticketUrl.toString(), price_minor: Math.round(amount * (10 ** fractionDigits)), currency, status: 'pending_review',
      }).select('id').single();
      if (error) throw error;
      const { error: tierError } = await supabase.from('ticket_types').insert({
        event_id: createdEvent.id, name: 'General admission', price_minor: Math.round(amount * (10 ** fractionDigits)),
        currency, quantity_total: quantity, status: 'active',
      });
      if (tierError) throw tierError;
      form.reset();
      feedback.textContent = 'Your event was sent for review. It will appear publicly after approval.';
    } catch (error) {
      feedback.textContent = error.message || 'Could not submit this event. Please try again.';
    } finally {
      submit.disabled = false;
    }
    return;
  }
  if (form.id === 'ticket-checkout-form') {
    const feedback = form.querySelector('[data-checkout-feedback]');
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    feedback.textContent = '';
    try {
      if (!supabase || !state.user) {
        const returnTo = `${location.pathname}${location.search}`;
        navigate(`/login.html?returnTo=${encodeURIComponent(returnTo)}`);
        return;
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Please sign in again before checkout.');
      if (!apiBaseUrl) throw new Error('Online checkout is not connected yet. The SILVATIX API must be deployed first.');
      const result = await fetch(apiUrl('/api/checkout/paystack'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ ticketTypeId: form.elements.ticketTypeId.value, quantity: Number(form.elements.quantity.value) }),
      });
      const payload = await result.json();
      if (!result.ok) throw new Error(payload.error || 'Could not start checkout.');
      location.assign(payload.checkoutUrl);
    } catch (error) {
      feedback.textContent = error.message || 'Could not start checkout. Please try again.';
      submit.disabled = false;
    }
    return;
  }
  if (form.id !== 'auth-form') return;
  const mode = form.dataset.mode;
  const feedback = document.querySelector('.auth-feedback');
  const submit = form.querySelector('[type="submit"]');
  feedback.innerHTML = '';
  submit.disabled = true;
  try {
    if (!supabase) throw new Error('Supabase is not configured. Check the project .env file and restart the app.');
    const email = form.elements.email?.value.trim();
    const password = form.elements.password?.value;
    if (['signup', 'reset'].includes(mode) && password !== form.elements.confirmPassword.value) throw new Error('Your passwords do not match.');
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: form.elements.name.value.trim() }, emailRedirectTo: `${location.origin}${siteRoot}` } });
      if (error) throw error;
      state.signupComplete = true;
      sessionStorage.setItem('silvatix:signup-complete', 'true');
      document.querySelector('.header-signup')?.remove();
      if (data.session) navigate('/account', true);
      else { form.hidden = true; feedback.innerHTML = '<div class="auth-alert success" role="status">Check your inbox to verify your email before signing in.</div>'; }
    } else if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const returnTo = new URLSearchParams(location.search).get('returnTo');
      navigate(returnTo?.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/account', true);
    } else if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}${pageUrl('/auth/reset-password')}` });
      if (error) throw error;
      form.hidden = true;
      feedback.innerHTML = '<div class="auth-alert success" role="status">If an account exists for that email, a reset link is on its way.</div>';
    } else if (mode === 'reset') {
      if (!state.user) throw new Error('Open the secure password reset link from your email in this browser.');
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      form.hidden = true;
      feedback.innerHTML = '<div class="auth-alert success" role="status">Your password is updated. You can sign in now.</div>';
    }
  } catch (error) {
    feedback.innerHTML = `<div class="auth-alert error" role="alert">${escapeHtml(error.message || 'That didn’t work. Please try again.')}</div>`;
    submit.disabled = false;
  }
});

app.addEventListener('click', (event) => {
  if (event.target.closest('#events-search')) return;
  const hashLink = event.target.closest('a[href^="/#"]');
  if (hashLink && route() === '/') {
    event.preventDefault();
    document.querySelector(hashLink.getAttribute('href').slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }
});

window.addEventListener('popstate', render);

async function init() {
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    state.user = user || null;
    supabase.auth.onAuthStateChange((_event, session) => {
      state.user = session?.user || null;
      loadFavorites();
      render();
    });
  }
  state.loading = false;
  loadFavorites();
  await refreshLiveEvents();
  await render();
}

init();
