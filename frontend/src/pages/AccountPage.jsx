import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, Heart, LogOut, Ticket, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { eventSamples } from '../data/events.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useFavorites } from '../favorites/useFavorites.js';

const tabs = [
  { id: 'tickets', label: 'My tickets', icon: Ticket },
  { id: 'saved', label: 'Saved events', icon: Heart },
  { id: 'artists', label: 'Artists I follow', icon: CalendarDays },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

export default function AccountPage() {
  const { user, supabase } = useAuth();
  const { eventIds, artistNames, toggleEvent, toggleArtist } = useFavorites();
  const [tab, setTab] = useState('tickets');
  const [name, setName] = useState(user?.user_metadata?.full_name || '');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => setName(user?.user_metadata?.full_name || ''), [user]);
  useEffect(() => {
    let active = true;
    if (!supabase || !user) return () => { active = false; };
    supabase.rpc('is_silvatix_admin').then(({ data, error }) => {
      if (active && !error) setIsAdmin(Boolean(data));
    });
    return () => { active = false; };
  }, [supabase, user]);

  const saveProfile = async (event) => {
    event.preventDefault(); setNotice(''); setSaving(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
    setSaving(false); setNotice(error ? error.message : 'Your profile has been updated.');
  };
  const signOut = async () => { await supabase.auth.signOut(); };
  const savedEvents = eventSamples.filter((event) => eventIds.includes(event.id));

  return <main className="account-shell"><header className="account-header"><div><p className="eyebrow"><span className="eyebrow-line" />Your space</p><h1>Good to see you<span>.</span></h1><p>{user?.email}</p></div><div className="account-header-actions">{isAdmin && <Link className="signout-button" to="/admin"><UserRound size={15} />Admin console</Link>}<button className="signout-button" onClick={signOut}><LogOut size={15} />Sign out</button></div></header>
    <div className="account-layout"><nav className="account-nav" aria-label="Account sections">{tabs.map(({id,label,icon:Icon}) => <button key={id} className={tab===id?'account-tab active':'account-tab'} onClick={() => setTab(id)}><Icon size={16} />{label}</button>)}</nav><section className="account-panel">
      {tab === 'tickets' && <><div className="panel-heading"><div><h2>My tickets</h2><p>Your upcoming and past event tickets live here.</p></div></div><div className="ticket-empty"><span><Ticket size={24} /></span><h3>No tickets yet</h3><p>When you book your first show, you’ll find your tickets and event details here. Ticket checkout is coming in a later phase.</p><Link to="/events" className="button button-lime">Discover events <ArrowRight size={15} /></Link></div></>}
      {tab === 'saved' && <><div className="panel-heading"><div><h2>Saved events</h2><p>Keep the shows you’re considering close by.</p></div></div>{savedEvents.length ? <div className="saved-list">{savedEvents.map((event) => <article key={event.id} className="saved-row"><span className="saved-date">{event.date}</span><div><strong>{event.artist}</strong><small>{event.city} · {event.fullDate}</small></div><Link to={`/events/${event.id}`}>Details <ArrowRight size={14} /></Link><button onClick={() => toggleEvent(event.id)} aria-label={`Remove ${event.artist} from saved events`}><Heart size={17} fill="currentColor" /></button></article>)}</div> : <div className="ticket-empty"><span><Heart size={22} /></span><h3>Nothing saved just yet</h3><p>Browse sample events and save the ones you want to remember.</p><Link to="/events" className="button button-lime">Browse events <ArrowRight size={15} /></Link></div>}</>}
      {tab === 'artists' && <><div className="panel-heading"><div><h2>Artists I follow</h2><p>Find new dates from the musicians you love.</p></div></div>{artistNames.length ? <div className="followed-list">{artistNames.map((artist) => <article key={artist}><span>{artist.slice(0,1)}</span><strong>{artist}</strong><button onClick={() => toggleArtist(artist)}>Following · remove</button></article>)}</div> : <div className="ticket-empty"><span><UserRound size={22} /></span><h3>Your lineup starts here</h3><p>Open a sample event page and follow its artist to start your list.</p><Link to="/events" className="button button-lime">Find musicians <ArrowRight size={15} /></Link></div>}</>}
      {tab === 'profile' && <><div className="panel-heading"><div><h2>Your profile</h2><p>Manage the details on your SILVATIX account.</p></div></div><form className="profile-form" onSubmit={saveProfile}><label>Full name<input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label><label>Email address<input type="email" value={user?.email || ''} disabled /></label><small>Email changes will be added in a later account update.</small><button className="button button-lime" disabled={saving}>{saving ? 'Saving…' : 'Save profile'} <ArrowRight size={15} /></button>{notice && <p role="status" className="profile-notice">{notice}</p>}</form></>}
    </section></div><p className="sample-disclaimer">Ticket downloads and purchase history appear after the ticket purchasing phase is complete.</p></main>;
}
