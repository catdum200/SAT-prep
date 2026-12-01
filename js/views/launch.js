/**
 * Starting a practice session from a button: disables the button while the
 * questions are picked, and reports failures as a toast instead of a dead click.
 */

import { toast } from '../util.js';
import * as session from '../session.js';
import { PRACTICE_MODES } from '../framework.js';

export async function launch(ctx, config, event) {
  const button = event?.currentTarget || null;
  if (button) button.disabled = true;
  try {
    await settleUntimed();
    const s = await session.createSession(config);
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
 * test is left alone so it can still be resumed.
 */
async function settleUntimed() {
  const active = await session.findActiveSession();
  if (!active || PRACTICE_MODES[active.mode]?.timed) return;
  const answered = Object.values(active.responses || {})
    .some((r) => r.value !== null && r.value !== undefined && r.value !== '');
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
