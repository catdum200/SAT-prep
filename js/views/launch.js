/**
 * Starting a practice session from a button: disables the button while the
 * questions are picked, and reports failures as a toast instead of a dead click.
 */

import { toast } from '../util.js';
import * as session from '../session.js';
import * as db from '../db.js';
import { PRACTICE_MODES } from '../framework.js';
import { isAttempted } from '../check.js';
import { weakLessons } from '../taught.js';
import { knownNow, checkNow } from './learn.js';

/** Sets that ask only about what you have been taught. Topic practice and timed tests cover everything. */
const TAUGHT_ONLY = new Set(['skill', 'mixed', 'science', 'drill', 'review']);

/** Adds what you have been taught, which lessons need more practice, and which to keep fresh. */
async function withTaught({ alsoTaught = [], ...config }) {
  if (!TAUGHT_ONLY.has(config.mode)) return config;
  const attempts = await db.allAttempts();
  const known = await knownNow({ attempts, also: alsoTaught });
  return { ...config, known, weak: weakLessons(attempts, known), warm: [...(await checkNow(attempts)).passed] };
}

export async function launch(ctx, config, event) {
  const button = event?.currentTarget || null;
  if (button) button.disabled = true;
  try {
    await settleUntimed();
    const s = await session.createSession(await withTaught(config));
    ctx.navigate(`#/practice/${s.id}`);
  } catch (error) {
    console.error(error);
    toast(error.message || 'Could not start that practice set.');
    if (button) button.disabled = false;
  }
}

/**
 * A short untimed set left half-done is closed before a new one starts: with
 * answers it is finished so they count, without any it is dropped. A timed
 * test, or a "What do I know?", is left alone so it can still be resumed.
 */
async function settleUntimed() {
  const active = await session.findActiveSession();
  if (!active || PRACTICE_MODES[active.mode]?.timed || PRACTICE_MODES[active.mode]?.test) return;
  const answered = Object.values(active.responses || {})
    .some(isAttempted);
  if (answered) await session.finishSession(active);
  else await session.abandonSession(active);
}

/** Which skills the Math generators cover (empty if they failed to load). */
let genCache = null;
export async function generatorSkills() {
  if (genCache) return genCache;
  try {
    const gen = await import('../gen/index.js');
    genCache = new Set(gen.skillsWithGenerators());
  } catch {
    genCache = new Set();
  }
  return genCache;
}
