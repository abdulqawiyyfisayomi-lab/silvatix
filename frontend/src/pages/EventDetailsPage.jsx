import { ArrowLeft, ArrowRight, CalendarDays, Heart, MapPin, Music2, Ticket } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eventSamples } from '../data/events.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useFavorites } from '../favorites/useFavorites.js';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { eventIds, artistNames, toggleEvent, toggleArtist } = useFavorites();
  const event = eventSamples.find((item) => item.id === id);
  if (!event) return <main className="subpage-shell"><Link className="back-home" to="/events"><ArrowLeft size={15} />Back to events</Link><div className="empty-state"><strong>We couldn’t find that event.</strong><Link to="/events">Browse all sample events</Link></div></main>;
  const savedEvent = eventIds.includes(event.id);
  const following = artistNames.includes(event.artist);
  const requireLogin = () => navigate(`/login?returnTo=${encodeURIComponent(`/events/${event.id}`)}`);

  return <main className="subpage-shell detail-shell"><Link className="back-home" to="/events"><ArrowLeft size={15} />All events</Link><div className="detail-hero" style={{ '--poster-image': `url(https://images.unsplash.com/${event.image}?auto=format&fit=crop&w=1500&q=85)` }}><span className="sample-label">SAMPLE LISTING · NOT ON SALE</span><div><span className="eyebrow"><span className="eyebrow-line" />{event.genre}</span><h1>{event.artist}<br /><span>{event.title}</span></h1></div></div><div className="detail-content"><div className="detail-facts"><span><CalendarDays size={18} /><span><small>Date</small>{event.fullDate}</span></span><span><MapPin size={18} /><span><small>Venue</small>{event.venue}, {event.city}, {event.country}</span></span><span><Music2 size={18} /><span><small>Genre</small>{event.genre}</span></span></div><aside className="detail-buy-card"><span className="eyebrow"><span className="eyebrow-line" />Example price</span><strong>{event.price}<small>+</small></strong><p>Ticket inventory and price are placeholders for this preview.</p><button className="button button-muted" disabled title="Checkout is being built in Phase 6">Ticket checkout opens in a later phase</button><div className="detail-save-actions"><button className={savedEvent ? 'save-button saved' : 'save-button'} onClick={() => user ? toggleEvent(event.id) : requireLogin()}><Heart size={16} fill={savedEvent ? 'currentColor' : 'none'} />{savedEvent ? 'Saved event' : 'Save event'}</button><button className={following ? 'save-button saved' : 'save-button'} onClick={() => user ? toggleArtist(event.artist) : requireLogin()}>{following ? 'Following' : `Follow ${event.artist}`}</button></div></aside></div><p className="sample-disclaimer">SILVATIX preview content. This event is illustrative; the date, venue, availability, and price are not verified, and tickets are not available for purchase.</p></main>;
}
