import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Globe2, Headphones, Heart, MapPin, Menu, Music2, Search, Sparkles, Ticket, X } from 'lucide-react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { artists, eventSamples, genres } from './data/events.js';
import { AuthProvider, useAuth } from './auth/AuthContext.jsx';
import { useFavorites } from './favorites/useFavorites.js';
import AccountPage from './pages/AccountPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import EventDetailsPage from './pages/EventDetailsPage.jsx';
import EventsPage from './pages/EventsPage.jsx';

function Wordmark() {
  return <Link className="wordmark" to="/" aria-label="SILVATIX home">SILVA<span>TIX</span><b>.</b></Link>;
}

function Header({ onSearch }) {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileQuery, setMobileQuery] = useState('');
  const submitMobileSearch = (event) => {
    event.preventDefault();
    onSearch(mobileQuery);
    document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  };
  return (
    <header className="site-header">
      <div className="header-inner">
        <Wordmark />
        <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`} aria-label="Main navigation">
          <Link to="/events" onClick={() => setMenuOpen(false)}>Discover</Link>
          <Link to="/#artists" onClick={() => setMenuOpen(false)}>Artists</Link>
          <Link to="/#genres" onClick={() => setMenuOpen(false)}>Genres</Link>
          <Link to="/#about" onClick={() => setMenuOpen(false)}>How it works</Link>
          <form className="mobile-search" onSubmit={submitMobileSearch}>
            <Search size={17} aria-hidden="true" /><input value={mobileQuery} onChange={(event) => setMobileQuery(event.target.value)} placeholder="Artist, event or city" aria-label="Search events" /><button aria-label="Submit search"><ArrowRight size={17} /></button>
          </form>
        </nav>
        <div className="header-actions"><button className="region-button" aria-label="Current region United Kingdom"><Globe2 size={16} /><span>UK / GBP</span><ChevronDown size={14} /></button>{!user && <Link className="header-signup" to="/signup">Create account <ArrowUpRight size={14} /></Link>}<Link className="header-login" to={user ? '/account' : '/login'}>{user ? 'My account' : 'Sign in'} <ArrowUpRight size={14} /></Link><button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button></div>
      </div>
    </header>
  );
}

function EventCard({ event, onSelect, isSaved, onSave }) {
  return (
    <article className="event-card">
      <button className="event-poster" onClick={() => onSelect(event)} aria-label={`View sample listing: ${event.artist} ${event.title}`} style={{ '--poster-image': `url(https://images.unsplash.com/${event.image}?auto=format&fit=crop&w=900&q=85)` }}>
        <span className="poster-date"><CalendarDays size={13} />{event.date}</span><span className="poster-arrow"><ArrowUpRight size={18} /></span>
        <span className={`poster-art ${event.color}`}><span>{event.artist.split(' ').map(word => word[0]).join('')}</span></span>
      </button>
      <div className="event-card-copy"><div className="card-overline"><span>{event.genre}</span><span className="sample-label">SAMPLE</span></div><button className="event-title-button" onClick={() => onSelect(event)}><h3>{event.artist}</h3><span>{event.title}</span></button><div className="card-location"><MapPin size={14} /><span>{event.venue} · {event.city}</span></div><div className="event-price-row"><span>Tickets from <strong>{event.price}</strong></span><button className={isSaved ? 'save-button saved' : 'save-button'} onClick={() => onSave?.(event.id)} aria-label={isSaved ? `Remove ${event.artist} from saved events` : `Save ${event.artist} event`}><Heart size={16} fill={isSaved ? 'currentColor' : 'none'} /></button><button className="card-arrow" onClick={() => onSelect(event)} aria-label={`View ${event.artist} sample event`}><ArrowRight size={17} /></button></div></div>
    </article>
  );
}

function ArtistSlideshow({ onArtistSelect }) {
  const artistsPerSlide = 12;
  const slides = Array.from({ length: Math.ceil(artists.length / artistsPerSlide) }, (_, index) =>
    artists.slice(index * artistsPerSlide, (index + 1) * artistsPerSlide),
  );
  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setCurrentSlide((slide) => (slide + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const showSlide = (slide) => setCurrentSlide((slide + slides.length) % slides.length);
  const visibleArtists = slides[currentSlide] || [];

  return <div className="artist-slideshow" role="region" aria-roledescription="carousel" aria-label="Featured musicians" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
    <div className="artist-grid" aria-live="polite" aria-atomic="true">
      {visibleArtists.map((artist) => <button className="artist-tile" key={artist.name} onClick={() => onArtistSelect(artist.name)} aria-label={`Search sample events for ${artist.name}`}><span className={`artist-art ${artist.tint}`}>{artist.initials}<ArrowUpRight size={15} /></span><span className="artist-name">{artist.name}</span><span className="artist-genre">{artist.genre}</span><span className="artist-origin">{artist.origin}</span></button>)}
    </div>
    <div className="artist-slide-controls" aria-label="Musician slideshow controls">
      <button className="artist-slide-arrow" onClick={() => showSlide(currentSlide - 1)} aria-label="Previous musicians"><ChevronLeft size={18} /></button>
      <div className="artist-slide-dots">{slides.map((_, index) => <button key={index} className={index === currentSlide ? 'artist-slide-dot active' : 'artist-slide-dot'} onClick={() => showSlide(index)} aria-label={`Show musician group ${index + 1}`} aria-current={index === currentSlide ? 'true' : undefined} />)}</div>
      <span className="artist-slide-count">{String(currentSlide + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
      <button className="artist-slide-arrow" onClick={() => showSlide(currentSlide + 1)} aria-label="Next musicians"><ChevronRight size={18} /></button>
    </div>
  </div>;
}

function SampleDialog({ event, onClose }) {
  if (!event) return null;
  return (
    <div className="dialog-backdrop" role="presentation" onClick={onClose}>
      <section className="sample-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={(e) => e.stopPropagation()}>
        <button className="dialog-close" onClick={onClose} aria-label="Close event details"><X size={20} /></button>
        <span className="dialog-kicker"><Ticket size={15} /> Sample listing</span><h2 id="dialog-title">{event.artist}<br /><span>{event.title}</span></h2>
        <div className="dialog-details"><span><CalendarDays size={16} />{event.fullDate}</span><span><MapPin size={16} />{event.venue}, {event.city}</span><span><Music2 size={16} />{event.genre}</span></div>
        <p className="dialog-note">This is example content for the SILVATIX design. Event dates, availability, venues, and prices are placeholders; ticket sales are not open.</p>
        <button className="button button-muted" onClick={onClose}>Back to discovering <ArrowRight size={16} /></button>
      </section>
    </div>
  );
}

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { eventIds, toggleEvent } = useFavorites();
  const [search, setSearch] = useState('');
  const [activeGenre, setActiveGenre] = useState('All events');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [toast, setToast] = useState('');
  const [email, setEmail] = useState('');
  const [menuQuery, setMenuQuery] = useState('');
  const filteredEvents = useMemo(() => eventSamples.filter(event => {
    const matchesGenre = activeGenre === 'All events' || event.genre === activeGenre;
    const searchTerm = search.trim().toLowerCase();
    const matchesSearch = !searchTerm || `${event.artist} ${event.title} ${event.city} ${event.venue} ${event.country} ${event.genre}`.toLowerCase().includes(searchTerm);
    return matchesGenre && matchesSearch;
  }), [activeGenre, search]);
  const notify = (message) => {
    setToast(message);
    window.clearTimeout(window.silvatixToastTimer);
    window.silvatixToastTimer = window.setTimeout(() => setToast(''), 2800);
  };
  const submitSearch = (event) => {
    event.preventDefault();
    setSearch(menuQuery);
    setActiveGenre('All events');
    document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
  };
  const selectArtist = (artist) => {
    setSearch(artist);
    setMenuQuery(artist);
    setActiveGenre('All events');
    document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
  };
  const newsletterSubmit = (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setEmail('');
    notify('Newsletter signups open closer to launch. No details were sent.');
  };
  return (
    <>
      <Header onSearch={setSearch} />
      <main>
        <section className="hero-section" id="home">
          <div className="hero-backdrop" aria-hidden="true" />
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" />The world, on stage</div>
              <h1>Go where<br />the <span>music</span> is.</h1>
              <p>Find the shows worth travelling for. Discover live music from your city to everywhere.</p>
              <form className="hero-search" onSubmit={submitSearch} role="search">
                <Search size={19} aria-hidden="true" /><input value={menuQuery} onChange={(event) => setMenuQuery(event.target.value)} placeholder="Artist, event or city" aria-label="Search by artist, event or city" /><button aria-label="Find events"><ArrowRight size={19} /></button>
              </form>
              <div className="search-suggestions"><span>Try:</span>{['Afrobeats', 'London', 'Live music'].map(term => <button key={term} onClick={() => {setMenuQuery(term); setSearch(term); document.getElementById('events')?.scrollIntoView({behavior:'smooth'});}}>{term}</button>)}</div>
            </div>
            <button className="hero-feature" onClick={() => setSelectedEvent(eventSamples[0])} aria-label="View Tems sample event details">
              <span className="feature-topline"><span><Sparkles size={14} /> In the spotlight</span><span className="feature-count">01 / 06</span></span>
              <span className="feature-title">TEM<span>S</span></span>
              <span className="feature-name">Sample live event <ArrowUpRight size={16} /></span>
              <span className="feature-bottom"><span><MapPin size={14} />The O2 · London</span><span>JAN 15 <ArrowRight size={15} /></span></span>
            </button>
          </div>
          <div className="hero-bottom"><div className="hero-bottom-inner"><span>Discover. Book. Experience.</span><span className="hero-scroll">Scroll to explore <ArrowDown size={14} /></span><span>Live music, worldwide <Globe2 size={14} /></span></div></div>
        </section>

        <div className="sample-notice"><span className="notice-pulse" /> Preview listings · Event details, dates, availability and prices are illustrative sample content.</div>

        <section className="content-section events-section" id="events">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" />Your next night out</div><h2>Find your <span>live.</span></h2></div><a className="all-link" href="#upcoming">Explore all shows <ArrowUpRight size={15} /></a></div>
          <div className="event-tools"><div className="filter-list" role="group" aria-label="Filter by genre"><button className={activeGenre === 'All events' ? 'genre-filter active' : 'genre-filter'} onClick={() => setActiveGenre('All events')}>All events <span>{eventSamples.length}</span></button>{genres.slice(0, 5).map(genre => <button key={genre.name} className={activeGenre === genre.name ? 'genre-filter active' : 'genre-filter'} onClick={() => setActiveGenre(genre.name)}>{genre.name}</button>)}</div><div className="result-count">{filteredEvents.length} sample {filteredEvents.length === 1 ? 'show' : 'shows'}</div></div>
          {filteredEvents.length ? <div className="event-grid">{filteredEvents.slice(0, 3).map(event => <EventCard key={event.id} event={event} onSelect={setSelectedEvent} isSaved={eventIds.includes(event.id)} onSave={(id) => user ? toggleEvent(id) : navigate('/login?returnTo=%2F')} />)}</div> : <div className="empty-state"><Search size={22} /><strong>No shows match that search.</strong><span>Try another artist, city, or genre.</span><button onClick={() => {setSearch('');setMenuQuery('');setActiveGenre('All events')}}>Clear filters</button></div>}
          <div className="section-bottom-link"><a className="all-link" href="#upcoming">View the full calendar <ArrowRight size={16} /></a></div>
        </section>

        <section className="marquee-band" aria-label="SILVATIX tagline"><div>YOUR CITY <span>✳</span> YOUR SOUND <span>✳</span> YOUR PEOPLE <span>✳</span> YOUR CITY <span>✳</span> YOUR SOUND <span>✳</span> YOUR PEOPLE <span>✳</span></div></section>

        <section className="content-section artists-section" id="artists">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" />Nigeria to the world</div><h2>Artists you <span>love.</span></h2></div><p className="section-aside">{artists.length} featured musicians, including {artists.filter((artist) => artist.origin === 'Nigeria').length} from Nigeria. Select an artist to find sample listings.</p></div>
          <ArtistSlideshow onArtistSelect={selectArtist} />
        </section>

        <section className="genre-section" id="genres"><div className="genre-inner"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" />Find your frequency</div><h2>Pick a <span>feeling.</span></h2></div><p className="section-aside">One tap to your kind of night.</p></div><div className="genre-grid">{genres.map(genre => <button className={`genre-card ${genre.className}`} key={genre.name} onClick={() => {setActiveGenre(genre.name);setSearch('');setMenuQuery('');document.getElementById('events')?.scrollIntoView({behavior:'smooth'});}}><span className="genre-symbol">{genre.icon}</span><span>{genre.name}</span><ArrowUpRight size={17} /></button>)}</div></div></section>

        <section className="content-section upcoming-section" id="upcoming">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" />Put it in the diary</div><h2>Coming <span>up.</span></h2></div><div className="calendar-note"><CalendarDays size={16} /> A little something for later</div></div>
          <div className="upcoming-list">{eventSamples.slice(0, 5).map((event, index) => <button key={event.id} className="upcoming-row" onClick={() => setSelectedEvent(event)}><span className="upcoming-no">0{index + 1}</span><span className="upcoming-date">{event.date}</span><span className={`upcoming-avatar ${event.color}`}>{event.artist.split(' ').map(word => word[0]).join('')}</span><span className="upcoming-artist">{event.artist}<small>{event.genre}</small></span><span className="upcoming-venue">{event.city}<small>{event.venue}</small></span><span className="upcoming-price">From {event.price}</span><ArrowUpRight className="upcoming-arrow" size={19} /></button>)}</div>
        </section>

        <section className="newsletter-section" id="about"><div className="newsletter-art" aria-hidden="true"><Headphones size={70} strokeWidth={1} /><span>✳</span></div><div className="newsletter-copy"><div className="eyebrow"><span className="eyebrow-line" />Stay in the loop</div><h2>Good shows.<br /><span>Good timing.</span></h2><p>Be first to hear when SILVATIX opens its doors.</p></div><form className="newsletter-form" onSubmit={newsletterSubmit}><label htmlFor="newsletter-email">Your email address</label><div className="newsletter-input"><input id="newsletter-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /><button type="submit">Keep me posted <ArrowRight size={16} /></button></div><small>Preview only. No email is collected or sent yet.</small></form></section>
      </main>
      <footer className="site-footer"><div className="footer-top"><Wordmark /><span className="footer-tagline">Discover. Book. Experience.</span><a href="#home" onClick={(e) => {e.preventDefault();window.scrollTo({top:0,behavior:'smooth'})}}>Back to top ↑</a></div><div className="footer-bottom"><span>Made for the moments that stay with you.</span><span>© {new Date().getFullYear()} SILVATIX · Sample marketplace preview</span><span>Built for everywhere <Globe2 size={14} /></span></div></footer>
      {selectedEvent && <SampleDialog event={selectedEvent} onClose={() => setSelectedEvent(null)} />}
      <div className={`toast ${toast ? 'toast-visible' : ''}`} role="status"><Check size={16} />{toast}</div>
    </>
  );
}

function NotFound() {
  return <main className="not-found"><Wordmark /><p>404 — Nothing playing here.</p><h1>Wrong <span>stage.</span></h1><Link className="button" to="/">Back to SILVATIX <ArrowRight size={16} /></Link></main>;
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="auth-shell"><section className="auth-card"><h1>Loading your account…</h1></section></main>;
  return user ? children : <Navigate to="/login?returnTo=%2Faccount" replace />;
}

export default function App() {
  return <AuthProvider><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/events" element={<EventsPage />} />
    <Route path="/events/:id" element={<EventDetailsPage />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/signup" element={<AuthPage mode="signup" />} />
    <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
    <Route path="/auth/reset-password" element={<AuthPage mode="reset" />} />
    <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
    <Route path="/admin" element={<RequireAuth><AdminPage /></RequireAuth>} />
    <Route path="*" element={<NotFound />} />
  </Routes></AuthProvider>;
}
