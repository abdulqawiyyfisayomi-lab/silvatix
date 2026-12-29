import { artists, eventSamples, genres } from './data/events.js';
import { supabase } from './lib/supabase.js';
import './styles.css';

const app = document.querySelector('#app');
const state = { user: null, loading: true, favorites: { events: [], artists: [] }, search: '', genre: 'All events', toastTimer: 0 };
let sliderTimer = 0;

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const money = (value) => escapeHtml(value);
const route = () => window.location.pathname.replace(/\/$/, '') || '/';
const navigate = (path, replace = false) => {
  if (replace) history.replaceState({}, '', path);
  else history.pushState({}, '', path);
  render();
  window.scrollTo(0, 0);
};
const eventById = (id) => eventSamples.find((event) => event.id === id);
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
  return `<header class="site-header"><div class="header-inner">
    <a class="wordmark" href="/" data-nav aria-label="SILVATIX home">SILVA<span>TIX</span><b>.</b></a>
    <nav class="main-nav" aria-label="Main navigation"><a href="/events" data-nav>Discover</a><a href="/#artists">Artists</a><a href="/#genres">Genres</a><a href="/#about">How it works</a></nav>
    <div class="header-actions"><a class="header-signup" href="/signup" data-nav>Create account ↗</a><a class="header-login" href="${state.user ? '/account' : '/login'}" data-nav>${state.user ? 'My account' : 'Sign in'} ↗</a></div>
  </div></header>`;
}

function artistMarkup(artist) {
  return `<button class="artist-tile" data-artist-search="${escapeHtml(artist.name)}" aria-label="Search sample events for ${escapeHtml(artist.name)}">
    <span class="artist-art ${escapeHtml(artist.tint)}">${escapeHtml(artist.initials)}<span aria-hidden="true">↗</span></span>
    <span class="artist-name">${escapeHtml(artist.name)}</span><span class="artist-genre">${escapeHtml(artist.genre)}</span><span class="artist-origin">${escapeHtml(artist.origin)}</span>
  </button>`;
}

function eventMarkup(event, compact = false) {
  const saved = state.favorites.events.includes(event.id);
  return `<article class="event-card ${compact ? 'event-card-compact' : ''}">
    <a class="event-poster" href="/events/${encodeURIComponent(event.id)}" data-nav aria-label="View ${escapeHtml(event.artist)} sample event" style="--poster-image:url(https://images.unsplash.com/${escapeHtml(event.image)}?auto=format&fit=crop&w=900&q=85)">
      <span class="poster-date">${escapeHtml(event.date)}</span><span class="poster-arrow">↗</span><span class="poster-art ${escapeHtml(event.color)}">${escapeHtml(event.artist.split(' ').map((word) => word[0]).join(''))}</span>
    </a>
    <div class="event-card-copy"><div class="card-overline"><span>${escapeHtml(event.genre)}</span><span class="sample-label">SAMPLE</span></div>
      <a class="event-title-button" href="/events/${encodeURIComponent(event.id)}" data-nav><h3>${escapeHtml(event.artist)}</h3><span>${escapeHtml(event.title)}</span></a>
      <div class="card-location">${escapeHtml(event.venue)} · ${escapeHtml(event.city)}</div>
      <div class="event-price-row"><span>Tickets from <strong>${money(event.price)}</strong></span><button class="save-button ${saved ? 'saved' : ''}" data-save-event="${event.id}" aria-label="${saved ? 'Remove' : 'Save'} ${escapeHtml(event.artist)}">${saved ? '♥' : '♡'}</button><a class="card-arrow" href="/events/${encodeURIComponent(event.id)}" data-nav aria-label="View event">→</a></div>
    </div>
  </article>`;
}

function homePage() {
  const featured = eventSamples[0];
  const filtered = eventSamples.filter((event) => {
    const matchesGenre = state.genre === 'All events' || event.genre === state.genre;
    const query = state.search.trim().toLowerCase();
    const matchesSearch = !query || `${event.artist} ${event.title} ${event.city} ${event.venue} ${event.country} ${event.genre}`.toLowerCase().includes(query);
    return matchesGenre && matchesSearch;
  });
  const nigerianCount = artists.filter((artist) => artist.origin === 'Nigeria').length;
  const slides = Math.ceil(artists.length / 12);
  return `${header()}<main>
    <section class="hero-section" id="home"><div class="hero-backdrop" aria-hidden="true"></div><div class="hero-inner">
      <div class="hero-copy"><div class="eyebrow"><span class="eyebrow-line"></span>The world, on stage</div><h1>Go where<br>the <span>music</span> is.</h1><p>Find the shows worth travelling for. Discover live music from your city to everywhere.</p>
        <form class="hero-search" id="hero-search" role="search"><span aria-hidden="true">⌕</span><input name="search" value="${escapeHtml(state.search)}" placeholder="Artist, event or city" aria-label="Search by artist, event or city"><button aria-label="Find events">→</button></form>
        <div class="search-suggestions"><span>Try:</span>${['Afrobeats', 'London', 'Live music'].map((term) => `<button data-search-term="${term}">${term}</button>`).join('')}</div>
      </div>
      <a class="hero-feature" href="/events/${featured.id}" data-nav aria-label="View ${escapeHtml(featured.artist)} sample event"><span class="feature-topline"><span>✳ In the spotlight</span><span class="feature-count">01 / 06</span></span><span class="feature-title">TEMS</span><span class="feature-name">Sample live event ↗</span><span class="feature-bottom"><span>${escapeHtml(featured.venue)} · ${escapeHtml(featured.city)}</span><span>${escapeHtml(featured.date)} →</span></span></a>
    </div><div class="hero-bottom"><div class="hero-bottom-inner"><span>Discover. Book. Experience.</span><span class="hero-scroll">Scroll to explore ↓</span><span>Live music, worldwide ◉</span></div></div></section>
    <div class="sample-notice"><span class="notice-pulse"></span>Preview listings · Event details, dates, availability and prices are illustrative sample content.</div>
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
    </form><div class="auth-links">${mode === 'login' ? '<a href="/forgot-password" data-nav>Forgot password?</a><span>New here? <a href="/signup" data-nav>Create an account</a></span>' : ''}${mode === 'signup' ? '<span>Already have an account? <a href="/login" data-nav>Sign in</a></span>' : ''}${mode === 'forgot' ? '<span>Remembered it? <a href="/login" data-nav>Back to sign in</a></span>' : ''}${mode === 'reset' ? '<a href="/login" data-nav>Continue to sign in</a>' : ''}</div>
  </section></main>`;
}

function accountPage() {
  if (state.loading) return '<main class="auth-shell"><section class="auth-card"><h1>Loading your account…</h1></section></main>';
  if (!state.user) return '<main class="auth-shell"><section class="auth-card"><h1>Sign in to continue.</h1><a class="button button-lime" href="/login" data-nav>Sign in →</a></section></main>';
  const savedEvents = eventSamples.filter((event) => state.favorites.events.includes(event.id));
  const followed = artists.filter((artist) => state.favorites.artists.includes(artist.name));
  return `<main class="account-shell"><header class="account-header"><div><p class="eyebrow"><span class="eyebrow-line"></span>Your space</p><h1>Good to see you<span>.</span></h1><p>${escapeHtml(state.user.email)}</p></div><div class="account-header-actions"><a class="signout-button" href="/admin" data-nav id="admin-link" hidden>Admin console</a><button class="signout-button" id="signout">↗ Sign out</button></div></header>
    <div class="account-layout"><nav class="account-nav" aria-label="Account sections"><button class="account-tab active" data-account-tab="tickets">▣ My tickets</button><button class="account-tab" data-account-tab="saved">♡ Saved events</button><button class="account-tab" data-account-tab="artists">♫ Artists I follow</button><button class="account-tab" data-account-tab="profile">◎ Profile</button></nav><section class="account-panel" id="account-panel"></section></div>
    <p class="sample-disclaimer">Ticket history and downloads appear after ticket purchasing is connected.</p></main>`;
}

function accountPanel(tab = 'tickets') {
  const panel = document.querySelector('#account-panel');
  if (!panel) return;
  document.querySelectorAll('[data-account-tab]').forEach((button) => button.classList.toggle('active', button.dataset.accountTab === tab));
  if (tab === 'tickets') panel.innerHTML = `<div class="panel-heading"><div><h2>My tickets</h2><p>Your upcoming and past event tickets will live here.</p></div></div><div class="ticket-empty"><span>▣</span><h3>No tickets yet</h3><p>Ticket checkout is being built. When bookings open, your tickets and event details will appear here.</p><a href="/events" data-nav class="button button-lime">Discover events →</a></div>`;
  if (tab === 'saved') panel.innerHTML = `<div class="panel-heading"><div><h2>Saved events</h2><p>Keep the shows you’re considering close by.</p></div></div>${state.favorites.events.length ? `<div class="saved-list">${state.favorites.events.map((id) => eventById(id)).filter(Boolean).map((event) => `<article class="saved-row"><span class="saved-date">${escapeHtml(event.date)}</span><div><strong>${escapeHtml(event.artist)}</strong><small>${escapeHtml(event.venue)} · ${escapeHtml(event.city)}</small></div><a href="/events/${event.id}" data-nav>View event →</a><button data-save-event="${event.id}" aria-label="Remove saved event">Remove</button></article>`).join('')}</div>` : '<div class="ticket-empty"><h3>No saved events yet</h3><p>Save a sample event and it will appear here.</p><a href="/events" data-nav class="button button-lime">Browse events →</a></div>'}`;
  if (tab === 'artists') panel.innerHTML = `<div class="panel-heading"><div><h2>Artists I follow</h2><p>Find new dates from musicians you love.</p></div></div>${followed.length ? `<div class="followed-list">${followed.map((artist) => `<article><span>${escapeHtml(artist.initials)}</span><strong>${escapeHtml(artist.name)}</strong><button data-follow-artist="${escapeHtml(artist.name)}">Following · remove</button></article>`).join('')}</div>` : '<div class="ticket-empty"><h3>Your lineup starts here</h3><p>Open an event and follow an artist to start your list.</p><a href="/events" data-nav class="button button-lime">Find musicians →</a></div>'}`;
  if (tab === 'profile') panel.innerHTML = `<div class="panel-heading"><div><h2>Your profile</h2><p>Manage the details on your SILVATIX account.</p></div></div><form class="profile-form" id="profile-form"><label>Full name<input name="name" required maxlength="100" value="${escapeHtml(state.user.user_metadata?.full_name || '')}"></label><label>Email address<input type="email" value="${escapeHtml(state.user.email || '')}" disabled></label><small>Email changes will be added in a later account update.</small><button class="button button-lime">Save profile →</button><p class="profile-notice" role="status"></p></form>`;
}

function eventsPage() {
  const params = new URLSearchParams(location.search);
  const query = params.get('q') || state.search;
  const list = eventSamples.filter((event) => `${event.artist} ${event.title} ${event.city} ${event.country} ${event.genre}`.toLowerCase().includes(query.toLowerCase()));
  return `${header()}<main class="events-page"><div class="section-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>Worldwide sample listings</div><h1>Find your <span>live.</span></h1></div><p class="section-aside">Dates, prices, and availability are sample content.</p></div><form class="hero-search" id="events-search"><span>⌕</span><input name="search" value="${escapeHtml(query)}" placeholder="Artist, event or city"><button>Search →</button></form><div class="event-tools"><div class="filter-list"><button class="genre-filter ${state.genre === 'All events' ? 'active' : ''}" data-genre="All events">All events</button>${genres.map((genre) => `<button class="genre-filter ${state.genre === genre.name ? 'active' : ''}" data-genre="${escapeHtml(genre.name)}">${escapeHtml(genre.name)}</button>`).join('')}</div></div><div class="event-grid">${list.filter((event) => state.genre === 'All events' || event.genre === state.genre).map((event) => eventMarkup(event)).join('')}</div>${list.length ? '' : '<div class="empty-state"><strong>No sample events match.</strong><span>Try a different artist, city, or genre.</span></div>'}</main><div class="toast" role="status"></div>`;
}

function eventPage(id) {
  const event = eventById(decodeURIComponent(id));
  if (!event) return notFound();
  const following = state.favorites.artists.includes(event.artist);
  const saved = state.favorites.events.includes(event.id);
  return `${header()}<main class="event-detail-shell"><a class="back-home" href="/events" data-nav>← All sample events</a><section class="event-detail"><div class="event-detail-art ${escapeHtml(event.color)}"><span>${escapeHtml(event.artist.split(' ').map((word) => word[0]).join(''))}</span></div><div class="event-detail-copy"><p class="eyebrow"><span class="eyebrow-line"></span>${escapeHtml(event.genre)} · Sample event</p><h1>${escapeHtml(event.artist)}<br><span>${escapeHtml(event.title)}</span></h1><p class="event-detail-meta">${escapeHtml(event.fullDate)}<br>${escapeHtml(event.venue)}, ${escapeHtml(event.city)}, ${escapeHtml(event.country)}</p><p class="event-detail-price">From ${money(event.price)}</p><p class="event-detail-note">This listing is illustrative. Ticket sales and availability are not active yet.</p><div class="event-detail-actions"><button class="button button-lime" disabled>Ticket checkout coming soon</button><button class="button button-muted" data-save-event="${event.id}">${saved ? '♥ Saved event' : '♡ Save event'}</button><button class="button button-muted" data-follow-artist="${escapeHtml(event.artist)}">${following ? 'Following artist' : 'Follow artist'}</button></div></div></section></main><div class="toast" role="status"></div>`;
}

function adminPage() {
  if (state.loading) return '<main class="auth-shell"><section class="auth-card"><h1>Checking your account…</h1></section></main>';
  if (!state.user) return '<main class="auth-shell"><section class="auth-card"><h1>Sign in to continue.</h1><a class="button button-lime" href="/login?returnTo=%2Fadmin" data-nav>Sign in →</a></section></main>';
  return `${header()}<main class="admin-shell"><a class="back-home" href="/account" data-nav>← Your account</a><section class="admin-panel"><span class="admin-icon">◈</span><p class="eyebrow"><span class="eyebrow-line"></span>SILVATIX ADMIN</p><h1>Checking access…</h1><p>Verifying your role with Supabase.</p></section></main>`;
}

function notFound() {
  return `<main class="not-found"><a class="wordmark" href="/" data-nav>SILVA<span>TIX</span><b>.</b></a><p>404 — Nothing playing here.</p><h1>Wrong <span>stage.</span></h1><a class="button button-lime" href="/" data-nav>Back to SILVATIX →</a></main>`;
}

async function render() {
  window.clearInterval(sliderTimer);
  const path = route();
  if (path === '/') app.innerHTML = homePage();
  else if (path === '/events') app.innerHTML = eventsPage();
  else if (path.startsWith('/events/')) app.innerHTML = eventPage(path.slice('/events/'.length));
  else if (['/login', '/signup', '/forgot-password', '/auth/reset-password'].includes(path)) {
    const mode = ({ '/login': 'login', '/signup': 'signup', '/forgot-password': 'forgot', '/auth/reset-password': 'reset' })[path];
    if (state.user && mode !== 'reset') { navigate('/account', true); return; }
    app.innerHTML = authPage(mode);
  } else if (path === '/account') app.innerHTML = accountPage();
  else if (path === '/admin') app.innerHTML = adminPage();
  else app.innerHTML = notFound();
  if (path === '/account' && state.user) {
    accountPanel(document.querySelector('[data-account-tab].active')?.dataset.accountTab || 'tickets');
    supabase?.rpc('is_silvatix_admin').then(({ data, error }) => {
      const adminLink = document.querySelector('#admin-link');
      if (adminLink && !error) adminLink.hidden = !data;
    });
  }
  if (path === '/admin' && state.user) {
    const panel = document.querySelector('.admin-panel');
    const { data, error } = supabase ? await supabase.rpc('is_silvatix_admin') : { data: false, error: new Error('Supabase unavailable') };
    if (panel) panel.innerHTML = error || !data ? '<span class="admin-icon">◈</span><p class="eyebrow"><span class="eyebrow-line"></span>SILVATIX ADMIN</p><h1>Admin access required<span>.</span></h1><p>This account does not have the SILVATIX admin role.</p>' : `<span class="admin-icon">◈</span><p class="eyebrow"><span class="eyebrow-line"></span>SILVATIX ADMIN</p><h1>Admin access confirmed<span>.</span></h1><p>Signed in as ${escapeHtml(state.user.email)}. Your admin role has been verified.</p><div class="admin-notice"><strong>Admin tools are being built.</strong><br>Event approvals, customer management, payments, and payouts will be added in the admin dashboard phase.</div>`;
  }
  if (path === '/' && artists.length > 12) startArtistSlider();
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
  const tab = event.target.closest('[data-account-tab]');
  if (tab) { accountPanel(tab.dataset.accountTab); return; }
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
  if (genre) { state.genre = genre.dataset.genre; state.search = ''; render(); if (route() === '/') document.querySelector('#events')?.scrollIntoView({ behavior: 'smooth' }); return; }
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
  if (event.target.closest('#signout')) { await supabase?.auth.signOut(); state.user = null; navigate('/'); }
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
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: form.elements.name.value.trim() }, emailRedirectTo: `${location.origin}/` } });
      if (error) throw error;
      if (data.session) navigate('/account', true);
      else { form.hidden = true; feedback.innerHTML = '<div class="auth-alert success" role="status">Check your inbox to verify your email before signing in.</div>'; }
    } else if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const returnTo = new URLSearchParams(location.search).get('returnTo');
      navigate(returnTo?.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/account', true);
    } else if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/reset-password` });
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
  await render();
}

init();
