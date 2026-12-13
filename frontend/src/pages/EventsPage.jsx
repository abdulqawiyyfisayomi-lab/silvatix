import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Heart, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { eventSamples, genres, sampleCountries } from '../data/events.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useFavorites } from '../favorites/useFavorites.js';

function ResultsCard({ event, isSaved, onSave }) {
  return <article className="result-card">
    <Link className="result-image" to={`/events/${event.id}`} style={{ '--poster-image': `url(https://images.unsplash.com/${event.image}?auto=format&fit=crop&w=900&q=80)` }}>
      <span className="poster-date"><CalendarDays size={13} />{event.date}</span><span className={`poster-art ${event.color}`}>{event.artist.split(' ').map((part) => part[0]).join('')}</span>
    </Link>
    <div className="result-card-body"><div className="result-meta"><span>{event.genre}</span><span className="sample-label">SAMPLE</span></div><Link className="result-title" to={`/events/${event.id}`}><strong>{event.artist}</strong><span>{event.title}</span></Link><div className="result-place"><MapPin size={14} />{event.venue} · {event.city}, {event.country}</div><div className="result-bottom"><span>From <strong>{event.price}</strong></span><button className={isSaved ? 'save-button saved' : 'save-button'} onClick={() => onSave(event.id)} aria-label={isSaved ? `Remove ${event.artist} from saved events` : `Save ${event.artist} event`}><Heart size={16} fill={isSaved ? 'currentColor' : 'none'} /></button><Link className="result-link" to={`/events/${event.id}`}>Details <ArrowUpRight size={14} /></Link></div></div>
  </article>;
}

export default function EventsPage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [genre, setGenre] = useState(params.get('genre') || '');
  const [country, setCountry] = useState(params.get('country') || '');
  const [city, setCity] = useState(params.get('city') || '');
  const [date, setDate] = useState(params.get('date') || '');
  const [sort, setSort] = useState('popularity');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { eventIds, toggleEvent } = useFavorites();
  const visibleCities = useMemo(() => eventSamples.filter((event) => !country || event.country === country).map((event) => event.city).filter((value, index, all) => all.indexOf(value) === index).sort(), [country]);
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = eventSamples.filter((event) =>
      (!term || `${event.artist} ${event.title} ${event.venue} ${event.city} ${event.country} ${event.genre}`.toLowerCase().includes(term)) &&
      (!genre || event.genre === genre) && (!country || event.country === country) && (!city || event.city === city) && (!date || event.dateValue === date));
    return filtered.sort((a, b) => sort === 'popularity' ? b.popularity - a.popularity : a.dateValue.localeCompare(b.dateValue));
  }, [query, genre, country, city, date, sort]);
  const reset = () => { setQuery(''); setGenre(''); setCountry(''); setCity(''); setDate(''); setParams({}); };
  const handleSave = (id) => {
    if (!user) { navigate('/login?returnTo=%2Fevents'); return; }
    toggleEvent(id);
  };

  return <main className="subpage-shell"><div className="subpage-head"><Link className="back-home" to="/"><ArrowLeft size={15} />SILVATIX home</Link><div className="eyebrow"><span className="eyebrow-line" />Find your next night out</div><h1>Discover <span>events.</span></h1><p>Search live music by artist, location, date, or the sound you’re after.</p></div>
    <form className="discovery-search" onSubmit={(e) => {e.preventDefault();setParams({q:query,...(genre&&{genre}),...(country&&{country}),...(city&&{city}),...(date&&{date})});}}><Search size={19} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Artist, event, venue or city" aria-label="Search events" /><button type="submit">Search <ArrowRight size={16} /></button></form>
    <div className="discovery-layout"><aside className="filter-panel"><div className="filter-title"><SlidersHorizontal size={16} /><strong>Filter events</strong></div><label>Music genre<select value={genre} onChange={(e) => setGenre(e.target.value)}><option value="">All genres</option>{genres.map((item) => <option key={item.name}>{item.name}</option>)}</select></label><label>Country<select value={country} onChange={(e) => {setCountry(e.target.value);setCity('')}}><option value="">Everywhere</option>{sampleCountries.map((item) => <option key={item}>{item}</option>)}</select></label><label>City<select value={city} onChange={(e) => setCity(e.target.value)}><option value="">All cities</option>{visibleCities.map((item) => <option key={item}>{item}</option>)}</select></label><label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label><button className="clear-filters" onClick={reset} type="button">Clear all filters</button></aside>
      <section className="results-panel"><div className="results-heading"><div><strong>{results.length} sample {results.length === 1 ? 'event' : 'events'}</strong><small>Listings shown are for design preview only.</small></div><label>Sort by<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="popularity">Popularity</option><option value="date">Date: soonest</option></select></label></div>{results.length ? <div className="results-grid">{results.map((event) => <ResultsCard key={event.id} event={event} isSaved={eventIds.includes(event.id)} onSave={handleSave} />)}</div> : <div className="empty-state"><Search size={22} /><strong>No events found.</strong><span>Try a different search or clear some filters.</span><button onClick={reset}>Clear filters</button></div>}</section></div>
  </main>;
}
