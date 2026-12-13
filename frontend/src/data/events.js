export const eventSamples = [
  { id: 'tems-london', artist: 'Tems', title: 'Live in London', city: 'London', country: 'United Kingdom', venue: 'The O2', date: 'JAN 15', dateValue: '2027-01-15', fullDate: 'Friday, 15 January 2027', genre: 'Afrobeats', price: '£68', image: 'photo-1501386761578-eac5c94b800a', color: 'coral', popularity: 99 },
  { id: 'burna-manchester', artist: 'Burna Boy', title: 'The Live Experience', city: 'Manchester', country: 'United Kingdom', venue: 'Co-op Live', date: 'JAN 22', dateValue: '2027-01-22', fullDate: 'Friday, 22 January 2027', genre: 'Afrobeats', price: '£74', image: 'photo-1459749411175-04bf5292ceea', color: 'orange', popularity: 94 },
  { id: 'sza-london', artist: 'SZA', title: 'An Evening with SZA', city: 'London', country: 'United Kingdom', venue: 'The O2', date: 'FEB 04', dateValue: '2027-02-04', fullDate: 'Thursday, 4 February 2027', genre: 'R&B', price: '£82', image: 'photo-1506157786151-b8491531f063', color: 'purple', popularity: 92 },
  { id: 'dave-birmingham', artist: 'Dave', title: 'The Headline Show', city: 'Birmingham', country: 'United Kingdom', venue: 'Utilita Arena', date: 'FEB 12', dateValue: '2027-02-12', fullDate: 'Friday, 12 February 2027', genre: 'Hip-hop', price: '£58', image: 'photo-1470229722913-7c0e2dbbafd3', color: 'blue', popularity: 87 },
  { id: 'dua-manchester', artist: 'Dua Lipa', title: 'Radical Optimism Night', city: 'Manchester', country: 'United Kingdom', venue: 'AO Arena', date: 'FEB 19', dateValue: '2027-02-19', fullDate: 'Friday, 19 February 2027', genre: 'Pop', price: '£76', image: 'photo-1501386761578-eac5c94b800a', color: 'pink', popularity: 91 },
  { id: 'coldplay-paris', artist: 'Coldplay', title: 'Live in Paris', city: 'Paris', country: 'France', venue: 'Accor Arena', date: 'MAR 06', dateValue: '2027-03-06', fullDate: 'Saturday, 6 March 2027', genre: 'Rock', price: '€92', image: 'photo-1506157786151-b8491531f063', color: 'green', popularity: 96 },
  { id: 'rema-lagos', artist: 'Rema', title: 'Homecoming Live', city: 'Lagos', country: 'Nigeria', venue: 'Eko Convention Centre', date: 'MAR 18', dateValue: '2027-03-18', fullDate: 'Thursday, 18 March 2027', genre: 'Afrobeats', price: '₦55,000', image: 'photo-1459749411175-04bf5292ceea', color: 'orange', popularity: 85 },
  { id: 'yussef-new-york', artist: 'Yussef Dayes', title: 'Live Session', city: 'New York', country: 'United States', venue: 'Brooklyn Steel', date: 'APR 02', dateValue: '2027-04-02', fullDate: 'Friday, 2 April 2027', genre: 'Jazz', price: '$48', image: 'photo-1470229722913-7c0e2dbbafd3', color: 'blue', popularity: 74 },
];

export const genres = [
  { name: 'Afrobeats', icon: '✳', className: 'genre-afro' },
  { name: 'R&B', icon: '◒', className: 'genre-rnb' },
  { name: 'Pop', icon: '✦', className: 'genre-pop' },
  { name: 'Hip-hop', icon: '▰', className: 'genre-hiphop' },
  { name: 'Rock', icon: '⚡', className: 'genre-rock' },
  { name: 'Jazz', icon: '〰', className: 'genre-jazz' },
];

export const artists = [
  { name: 'Tems', genre: 'Afrobeats', tint: 'artist-lime', initials: 'T' },
  { name: 'Burna Boy', genre: 'Afrobeats', tint: 'artist-orange', initials: 'BB' },
  { name: 'SZA', genre: 'R&B', tint: 'artist-purple', initials: 'S' },
  { name: 'Dave', genre: 'Hip-hop', tint: 'artist-blue', initials: 'D' },
  { name: 'Dua Lipa', genre: 'Pop', tint: 'artist-pink', initials: 'DL' },
  { name: 'Coldplay', genre: 'Rock', tint: 'artist-yellow', initials: 'C' },
];

export const sampleCountries = [...new Set(eventSamples.map((event) => event.country))].sort();
export const sampleCities = [...new Set(eventSamples.map((event) => event.city))].sort();
