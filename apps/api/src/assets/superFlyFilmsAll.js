/**
 * Super Fly Video Player — merged film library (PT-860, 2026-12-28):
 * the original PT-792 films plus the two PT-860 batches, exposed as the
 * single SUPER_FLY_FILMS map the TV route consumes.
 */
import { SUPER_FLY_FILMS as BASE_FILMS } from './superFlyFilms.js';
import { SUPER_FLY_FILMS_2 } from './superFlyFilms2.js';
import { SUPER_FLY_FILMS_3 } from './superFlyFilms3.js';

export const SUPER_FLY_FILMS = { ...BASE_FILMS, ...SUPER_FLY_FILMS_2, ...SUPER_FLY_FILMS_3 };
