import { Router } from 'express';
import { store } from '../data/store.js';

const router = Router();

const slugify = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Public completed-job feed for one city (PT-904 battle plan move 8,
 * riding PT-857's completion loop; PT-899 city pages consume it).
 *
 * This is the "recent repairs" proof block the benchmark competitors
 * rank with — fed from real Book OS completions only. A city with no
 * completed jobs returns an honest empty feed, never filler.
 *
 * PRIVACY: returns appliance + city + completion month only. Never a
 * customer name, address, phone, or reference code.
 *
 * GET /city-jobs/:citySlug — public, read-only.
 */
router.get('/city-jobs/:citySlug', (req, res) => {
  const wanted = slugify(req.params.citySlug);
  if (!wanted) return res.status(400).json({ error: 'City is required' });
  const jobs = [...store.bookings.values()]
    .filter((booking) => booking.status === 'COMPLETED' && booking.completedAt && slugify(booking.city) === wanted)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
    .slice(0, 10)
    .map((booking) => ({
      appliance: booking.appliance || 'Appliance',
      city: booking.city,
      completedMonth: String(booking.completedAt).slice(0, 7),
    }));
  return res.json({ data: { city: jobs.length ? jobs[0].city : null, jobs, count: jobs.length } });
});

export default router;
