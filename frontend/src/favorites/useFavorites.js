import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function useFavorites() {
  const { user } = useAuth();
  const prefix = useMemo(() => user ? `silvatix:${user.id}` : null, [user?.id]);
  const [eventIds, setEventIds] = useState([]);
  const [artistNames, setArtistNames] = useState([]);

  useEffect(() => {
    setEventIds(prefix ? readList(`${prefix}:events`) : []);
    setArtistNames(prefix ? readList(`${prefix}:artists`) : []);
  }, [prefix]);

  const toggle = (type, value) => {
    if (!prefix) return false;
    const setValues = type === 'events' ? setEventIds : setArtistNames;
    const current = type === 'events' ? eventIds : artistNames;
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    setValues(next);
    localStorage.setItem(`${prefix}:${type}`, JSON.stringify(next));
    return true;
  };

  return {
    eventIds,
    artistNames,
    toggleEvent: (id) => toggle('events', id),
    toggleArtist: (name) => toggle('artists', name),
  };
}
