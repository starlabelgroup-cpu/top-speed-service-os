/**
 * Top Speed 360 Super Pack — streaming feed (the Owner approved 2026-12-01).
 *
 * A Roku Direct Publisher-shaped JSON feed generated from the REAL Media
 * OS catalog, so the Roku and Amazon Fire TV channels plug into live data
 * the day the platform developer accounts exist. Only content with a
 * direct stream URL is included — today that is the channel films from
 * the live rotation. YouTube partner videos are embed-only and are never
 * listed as streams; Mux-hosted videos join when their playback URLs
 * ride the catalog.
 */
import { getVideoCatalog } from './videoCatalog.js';
import { getChannelEpg } from './channelGuide.js';

const THUMB = 'https://top-speed-service-os.vercel.app/api/v1/app/brand-images/lockup-wide.webp';

function slug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export async function buildStreamFeed() {
  const catalog = await getVideoCatalog();
  const epg = getChannelEpg('appliance-tv');
  const rotation = (epg && epg.rotation) || [];
  const byId = new Map((catalog.videos || []).map((v) => [v.id, v]));
  const date = String(catalog.generatedAt || new Date().toISOString()).slice(0, 10);

  const items = rotation.map((f) => {
    const v = byId.get(f.id) || {};
    return {
      id: f.id,
      title: f.title,
      shortDescription: f.sub || v.sub || '',
      thumbnail: THUMB,
      genres: ['special interest'],
      tags: v.categories || [],
      releaseDate: date,
      content: {
        dateAdded: date,
        duration: f.durationSeconds || 10,
        captions: [],
        videos: [{ url: f.url, quality: 'HD', videoType: 'MP4' }],
      },
    };
  });

  const playlists = [{ name: 'top-speed-films', itemIds: items.map((i) => i.id) }];
  const categories = [{ name: 'Top Speed Films', playlistName: 'top-speed-films', order: 'manual' }];
  const seen = new Set(['top-speed-films']);
  for (const item of items) {
    for (const tag of item.tags) {
      const name = slug(tag);
      if (seen.has(name)) continue;
      seen.add(name);
      playlists.push({ name, itemIds: items.filter((i) => i.tags.includes(tag)).map((i) => i.id) });
      categories.push({ name: tag, playlistName: name, order: 'manual' });
    }
  }

  return {
    providerName: 'Top Speed 360',
    language: 'en-US',
    lastUpdated: catalog.generatedAt || new Date().toISOString(),
    shortFormVideos: items,
    categories,
    playlists,
  };
}
