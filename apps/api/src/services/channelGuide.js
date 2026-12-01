/**
 * Engage Overdrive TV — catalog-driven channel guide (Engage Master
 * Blueprint fold-in, Ramone approved 2026-11-30; pattern from the
 * blueprint's own prototype: channels + wall-clock live rotation +
 * EPG, rebuilt on the real Service OS stack).
 *
 * The Overdrive Appliance TV channel is programmed from this lineup —
 * the same five Media OS channel films the /overdrive page carries —
 * and "what's live now" is computed here, on the server, so every
 * surface (the page, the embed, the coming Speedy Video Platform)
 * agrees on the channel. Film durations are the real measured values
 * (ffprobe of the served MP4s, 2026-11-30: 10.0s each).
 *
 * Honesty rules:
 *  - Only Overdrive Appliance TV has programming today. The other six
 *    blueprint channels report state 'in-production' with no live
 *    program — never dressed up as broadcasting.
 *  - YouTube programs and the Shop Talk Live slate are ON DEMAND /
 *    announced, not part of the timed rotation; the EPG labels them
 *    as such instead of inventing schedule slots for them.
 */

const ORIGIN = 'https://topspeedserviceos.com';

export const CHANNELS = [
  { id: 'appliance-tv', name: 'Overdrive Appliance TV' },
  { id: 'master', name: 'Appliance Master TV' },
  { id: 'smart', name: 'Smart Home TV' },
  { id: 'market', name: 'Appliance Marketplace TV' },
  { id: 'pro', name: 'Appliance Pro TV' },
  { id: '360', name: 'Top Speed 360 TV' },
  { id: 'local', name: 'Speed Local TV' },
];

/* The timed rotation: the five channel films, in channel order. */
const FILMS = [
  { id: 'odtv-film', title: 'The Overdrive Film', sub: 'How the Top Speed network works, in one short film.', duration: 10, url: ORIGIN + '/overdrive/overdrive-film-v6.mp4' },
  { id: 'odtv-arrival', title: 'Overdrive — Guided Arrival', sub: 'Full-screen GPS navigation, then the tech sets up to work.', duration: 10, url: ORIGIN + '/overdrive/overdrive-film-v5.mp4' },
  { id: 'odtv-greeting', title: 'Overdrive — The Greeting', sub: 'The tech arrives and meets the customer at the door.', duration: 10, url: ORIGIN + '/overdrive/overdrive-film-v4.mp4' },
  { id: 'odtv-crew', title: 'Overdrive — The Branded Crew', sub: 'The wrapped van and the uniform: the crew, on brand.', duration: 10, url: ORIGIN + '/overdrive/overdrive-film-v3.mp4' },
  { id: 'odtv-repair', title: 'Overdrive — The Repair', sub: 'Diagnostics at work: a refrigerator fan motor, found and fixed.', duration: 10, url: ORIGIN + '/overdrive/overdrive-film-v2.mp4' },
];

/* On-demand, NOT in the timed rotation (labeled honestly in the EPG). */
const ON_DEMAND = [
  { id: 'yt-dryer-felt', title: 'GE Dryer — Duct Trap Felt Seal Replacement', kind: 'youtube', from: 'RepairClinic · via YouTube' },
  { id: 'yt-washer-joint', title: 'GE Washer — Upper Ball Joint Replacement', kind: 'youtube', from: 'RepairClinic · via YouTube' },
  { id: 'yt-playlist', title: 'Appliance Repair Playlist', kind: 'youtube-playlist', from: 'PartSelect · via YouTube' },
  { id: 'live-shop-talk', title: 'Shop Talk Live', kind: 'live-slate', from: 'Media OS Live', note: 'Premiere to be announced.' },
];

const CYCLE_SECONDS = FILMS.reduce((s, f) => s + f.duration, 0);

function currentFilm(nowMs) {
  const t = Math.floor(nowMs / 1000) % CYCLE_SECONDS;
  let acc = 0;
  for (let i = 0; i < FILMS.length; i++) {
    if (t < acc + FILMS[i].duration) {
      return { film: FILMS[i], index: i, offsetSeconds: t - acc, cyclePositionSeconds: t };
    }
    acc += FILMS[i].duration;
  }
  return { film: FILMS[0], index: 0, offsetSeconds: 0, cyclePositionSeconds: 0 };
}

export function getChannels(nowMs = Date.now()) {
  const cur = currentFilm(nowMs);
  return CHANNELS.map((c) => (c.id === 'appliance-tv'
    ? { ...c, state: 'live', nowPlaying: cur.film.title }
    : { ...c, state: 'in-production', nowPlaying: null }));
}

export function getChannelLive(channelId, nowMs = Date.now()) {
  const channel = CHANNELS.find((c) => c.id === channelId);
  if (!channel) return null;
  if (channelId !== 'appliance-tv') return { channel, state: 'in-production', live: null };
  const cur = currentFilm(nowMs);
  const next = FILMS[(cur.index + 1) % FILMS.length];
  return {
    channel,
    state: 'live',
    live: {
      program: { id: cur.film.id, title: cur.film.title, sub: cur.film.sub, kind: 'film', url: cur.film.url, durationSeconds: cur.film.duration },
      offsetSeconds: cur.offsetSeconds,
      endsInSeconds: cur.film.duration - cur.offsetSeconds,
      cycleSeconds: CYCLE_SECONDS,
      upNext: { id: next.id, title: next.title },
    },
  };
}

export function getChannelEpg(channelId) {
  const channel = CHANNELS.find((c) => c.id === channelId);
  if (!channel) return null;
  if (channelId !== 'appliance-tv') return { channel, state: 'in-production', rotation: [], onDemand: [] };
  let acc = 0;
  const rotation = FILMS.map((f) => {
    const row = { id: f.id, title: f.title, sub: f.sub, kind: 'film', url: f.url, durationSeconds: f.duration, cycleStartSeconds: acc };
    acc += f.duration;
    return row;
  });
  return { channel, state: 'live', cycleSeconds: CYCLE_SECONDS, rotation, onDemand: ON_DEMAND };
}
