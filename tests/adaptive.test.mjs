/**
 * Drives a full adaptive test through the session engine in the browser,
 * without clicking through 98 questions.
 *
 * Checks the things that make adaptive mode meaningful: the stage order, that
 * routing happens between modules rather than per question, that Module 1
 * performance selects the route, that Module 2 is built only once the route is
 * known, and that the lower route actually bounds the reachable score.
 *
 * Needs a server: python3 serve.py 8123 &
 * Run with: node tests/adaptive.test.mjs
 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const CANDIDATES = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  process.env.CHROME_PATH,
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } });

const BASE = process.env.SAT_BASE || 'http://localhost:8123';
const errors = [];

const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage();
page.on('pageerror', e => errors.push('pageerror: ' + e.message));

const step = (name, fn) => fn()
  .then(() => console.log('  ok   ' + name))
  .catch(e => { console.log('  FAIL ' + name + ' :: ' + e.message); errors.push(name + ': ' + e.message); });

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForSelector('h1', { timeout: 15000 });

/**
 * Runs one adaptive session inside the page.
 * `accuracy` is the share of each module answered correctly.
 */
async function runAdaptive(accuracy) {
  return page.evaluate(async (acc) => {
    const session = await import('/js/session.js');
    const bank = await import('/js/bank.js');

    const s = await session.createSession({ mode: 'adaptive', withBreak: true });
    const trace = { stages: s.stages.map(st => ({ id: st.id, kind: st.kind, pending: !!st.pending })) };

    const answerStage = async (stage, share) => {
      const questions = await session.stageQuestions(s, stage);
      let i = 0;
      for (const q of questions) {
        const shouldBeRight = (i / questions.length) < share;
        i += 1;
        let value;
        if (q.format === 'spr') {
          value = shouldBeRight ? String(q.acceptedAnswers[0]) : 'nope';
        } else {
          value = shouldBeRight ? q.answer : (q.answer + 1) % 4;
        }
        await session.recordResponse(s, q, value);
      }
      return questions.length;
    };

    const visited = [];
    let guard = 0;
    while (guard++ < 20) {
      const stage = session.currentStage(s);
      if (!stage) break;
      visited.push({ id: stage.id, kind: stage.kind, n: stage.questionIds ? stage.questionIds.length : null });
      if (stage.kind === 'module') await answerStage(stage, acc);
      const next = await session.advanceStage(s);
      if (!next) break;
    }

    const results = s.results || session.buildResults(s);
    void bank;
    return {
      trace,
      visited,
      routes: Object.fromEntries(Object.entries(s.routes).map(([k, v]) => [k, v.route])),
      routeDetail: s.routes,
      results,
      status: s.status,
    };
  }, accuracy);
}

console.log('\n== structure ==');
const hi = await runAdaptive(0.95);

await step('stage order matches the real test', async () => {
  const ids = hi.visited.map(v => v.id);
  const expected = ['rw-m1', 'rw-route', 'rw-m2', 'break', 'math-m1', 'math-route', 'math-m2'];
  if (JSON.stringify(ids) !== JSON.stringify(expected)) {
    throw new Error('got ' + JSON.stringify(ids));
  }
});

await step('module 2 is deferred until the route is known', async () => {
  const m2 = hi.trace.stages.filter(s => /-m2$/.test(s.id));
  if (!m2.length || !m2.every(s => s.pending)) throw new Error('module 2 was prebuilt');
});

await step('official module sizes', async () => {
  const sizes = Object.fromEntries(hi.visited.filter(v => v.n).map(v => [v.id, v.n]));
  if (sizes['rw-m1'] !== 27 || sizes['rw-m2'] !== 27) throw new Error('R&W modules: ' + JSON.stringify(sizes));
  if (sizes['math-m1'] !== 22 || sizes['math-m2'] !== 22) throw new Error('Math modules: ' + JSON.stringify(sizes));
});

await step('98 questions total', async () => {
  const total = hi.visited.filter(v => v.n).reduce((a, v) => a + v.n, 0);
  if (total !== 98) throw new Error('got ' + total);
});

console.log('\n== routing ==');
await step('high Module 1 performance routes to the harder module', async () => {
  if (hi.routes.rw !== 'upper' || hi.routes.math !== 'upper') {
    throw new Error('routes: ' + JSON.stringify(hi.routes));
  }
});

const lo = await runAdaptive(0.30);
await step('low Module 1 performance routes to the easier module', async () => {
  if (lo.routes.rw !== 'lower' || lo.routes.math !== 'lower') {
    throw new Error('routes: ' + JSON.stringify(lo.routes));
  }
});

await step('routing decision records the module 1 numbers it used', async () => {
  const d = hi.routeDetail.rw;
  if (!d || d.total !== 27) throw new Error('decision: ' + JSON.stringify(d));
  if (d.correct / d.total < d.threshold) throw new Error('upper route below threshold');
});

console.log('\n== scoring ==');
await step('scores are in range and reported in tens', async () => {
  for (const r of [hi, lo]) {
    const rep = r.results.scoreReport;
    if (!rep) throw new Error('no score report');
    if (rep.total < 400 || rep.total > 1600) throw new Error('total ' + rep.total);
    if (rep.total % 10 !== 0) throw new Error('total not a multiple of 10: ' + rep.total);
    for (const s of Object.values(rep.sections)) {
      if (s.scaled < 200 || s.scaled > 800) throw new Error('section ' + s.scaled);
    }
  }
});

await step('better performance scores higher', async () => {
  if (!(hi.results.scoreReport.total > lo.results.scoreReport.total)) {
    throw new Error(`high=${hi.results.scoreReport.total} low=${lo.results.scoreReport.total}`);
  }
});

await step('the lower route bounds the reachable score', async () => {
  // Someone routed low who then aces Module 2 still cannot reach the top.
  const capped = await page.evaluate(async () => {
    const { scaleSection } = await import('/js/scoring.js');
    return { rw: scaleSection('rw', 54, 'lower'), math: scaleSection('math', 44, 'lower') };
  });
  if (capped.rw > 620 || capped.math > 620) throw new Error('not bounded: ' + JSON.stringify(capped));
});

await step('score report is flagged as an estimate', async () => {
  if (hi.results.scoreReport.estimate !== true) throw new Error('not flagged');
  if (!hi.results.scoreReport.margin) throw new Error('no margin reported');
});

console.log('\n== completion ==');
await step('session completes and records every question', async () => {
  if (hi.status !== 'complete') throw new Error('status ' + hi.status);
  if (hi.results.total !== 98) throw new Error('recorded ' + hi.results.total);
});

await step('no question repeats across the four modules', async () => {
  const dupes = await page.evaluate(async () => {
    const session = await import('/js/session.js');
    const s = await session.createSession({ mode: 'adaptive', withBreak: false });
    const ids = [];
    let guard = 0;
    while (guard++ < 20) {
      const stage = session.currentStage(s);
      if (!stage) break;
      if (stage.kind === 'module' && stage.questionIds) ids.push(...stage.questionIds);
      if (stage.kind === 'module') {
        const qs = await session.stageQuestions(s, stage);
        for (const q of qs) await session.recordResponse(s, q, q.format === 'spr' ? String(q.acceptedAnswers[0]) : q.answer);
      }
      if (!await session.advanceStage(s)) break;
    }
    const seen = new Set(); const dup = [];
    for (const id of ids) { if (seen.has(id)) dup.push(id); seen.add(id); }
    return dup;
  });
  if (dupes.length) throw new Error(dupes.length + ' repeated: ' + dupes.slice(0, 3).join(', '));
});

console.log('\n== module composition ==');
await step('assembled math modules hit the grid-in share', async () => {
  const shares = await page.evaluate(async () => {
    const bank = await import('/js/bank.js');
    const out = [];
    for (let i = 0; i < 6; i += 1) {
      const mod = await bank.buildModule('math', {});
      out.push(mod.filter(q => q.format === 'spr').length / mod.length);
    }
    return out;
  });
  const avg = shares.reduce((a, b) => a + b, 0) / shares.length;
  // Target is 25%; allow a little slack for thin domain/difficulty buckets.
  if (avg < 0.18 || avg > 0.32) throw new Error('average grid-in share ' + avg.toFixed(2));
});

await step('modules follow the domain blueprint', async () => {
  const counts = await page.evaluate(async () => {
    const bank = await import('/js/bank.js');
    const mod = await bank.buildModule('math', {});
    const by = {};
    for (const q of mod) by[q.domain] = (by[q.domain] || 0) + 1;
    return { by, n: mod.length };
  });
  if (counts.n !== 22) throw new Error('module size ' + counts.n);
  const alg = counts.by['Algebra'] || 0;
  const geo = counts.by['Geometry and Trigonometry'] || 0;
  // Algebra is ~35% of Math, Geometry ~15%, so Algebra must outweigh Geometry.
  if (!(alg > geo)) throw new Error('blueprint not applied: ' + JSON.stringify(counts.by));
});

await step('R&W modules run in the official domain order', async () => {
  const order = await page.evaluate(async () => {
    const bank = await import('/js/bank.js');
    const mod = await bank.buildModule('rw', {});
    return mod.map(q => q.domain);
  });
  const expected = ['Craft and Structure', 'Information and Ideas',
    'Standard English Conventions', 'Expression of Ideas'];
  const seen = [];
  for (const d of order) if (seen[seen.length - 1] !== d) seen.push(d);
  const filtered = expected.filter(d => seen.includes(d));
  if (JSON.stringify(seen) !== JSON.stringify(filtered)) {
    throw new Error('domains out of order: ' + seen.join(' -> '));
  }
});

console.log('\n== realism (measured on official practice tests 4-11) ==');
await step('each test has the official Reading and Writing skill mix, in order', async () => {
  const bad = await page.evaluate(async () => {
    const bank = await import('/js/bank.js');
    const { RW_SKILL_GROUPS } = await import('/js/framework.js');
    const RANK = { easy: 0, medium: 1, hard: 2 };
    const out = [];
    for (let i = 0; i < 25; i += 1) {
      const m1 = await bank.buildModule('rw', {});
      const m2 = await bank.buildModule2('rw', i % 2 ? 'upper' : 'lower', { exclude: new Set(m1.map((q) => q.id)) });
      const n = (skill) => [...m1, ...m2].filter((q) => q.skill === skill).length;
      if (n('Cross-Text Connections') !== 1) out.push('cross-text ' + n('Cross-Text Connections'));
      if (n('Words in Context') !== 9) out.push('words ' + n('Words in Context'));
      if (n('Transitions') !== 6) out.push('transitions ' + n('Transitions'));
      for (const m of [m1, m2]) {
        if (m.length !== 27) out.push('size ' + m.length);
        const keys = m.map((q) => RW_SKILL_GROUPS.findIndex((g) => g.includes(q.skill)) * 10 + RANK[q.difficulty]);
        if (keys.some((k, j) => j && k < keys[j - 1])) out.push('order');
      }
    }
    return out;
  });
  if (bad.length) throw new Error([...new Set(bad)].join('; '));
});

await step('Math spreads across skills', async () => {
  const bad = await page.evaluate(async () => {
    const bank = await import('/js/bank.js');
    const { DOMAINS } = await import('/js/framework.js');
    const out = [];
    for (let i = 0; i < 25; i += 1) {
      const m1 = await bank.buildModule('math', {});
      const m2 = await bank.buildModule2('math', 'upper', { exclude: new Set(m1.map((q) => q.id)) });
      for (const d of DOMAINS.math) {
        const counts = d.skills.map((k) => [...m1, ...m2].filter((q) => q.skill === k).length);
        if (Math.max(...counts) - Math.min(...counts) > 1) out.push(d.id + ' ' + counts);
      }
    }
    return out;
  });
  if (bad.length) throw new Error(bad.slice(0, 3).join('; '));
});

await step('a new test avoids questions already answered', async () => {
  const shared = await page.evaluate(async () => {
    const session = await import('/js/session.js');
    const ids = [];
    for (let t = 0; t < 2; t += 1) {
      const s = await session.createSession({ mode: 'module', section: 'rw' });
      ids.push(s.stages[0].questionIds);
      for (const q of await session.stageQuestions(s, s.stages[0])) await session.recordResponse(s, q, q.answer);
      await session.finishSession(s);
    }
    return ids[1].filter((id) => ids[0].includes(id)).length;
  });
  if (shared) throw new Error(shared + ' repeated');
});

console.log('\n== test conditions ==');
await step('the clock runs on the review page, and time running out locks it', async () => {
  const id = await page.evaluate(async () => {
    const session = await import('/js/session.js');
    const s = await session.createSession({ mode: 'adaptive', withBreak: false });
    session.stageState(s, s.stages[0]).elapsedMs = 32 * 60_000 - 9000;
    await session.save(s);
    return s.id;
  });
  await page.goto(`${BASE}#/practice/${id}`);
  await page.waitForSelector('#navPillBtn');
  if (await page.locator('#tutorBtn').isVisible()) throw new Error('tutor offered in a timed test');
  await page.keyboard.press('Alt+t');
  if (await page.locator('#tutorPanel').isVisible().catch(() => false)) throw new Error('Alt+T opened the tutor');
  await page.click('#topbarCenter .iconbtn');
  if (/is-hidden/.test(await page.getAttribute('.timer', 'class'))) throw new Error('timer hidden in the last 5 minutes');
  await page.click('#navPillBtn');
  await page.click('button:has-text("Go to Review Page")');
  await page.waitForSelector('h1:has-text("Check your work")');
  // Leave the "blanks" question open while the clock runs out.
  await page.click('button:has-text("Submit module")');
  await page.waitForSelector('.modal:has-text("Submit with blanks?")');
  await page.waitForSelector('.modal:has-text("Time is up")', { timeout: 15000 });
  await page.click('.modal button:has-text("Continue")');
  await page.waitForSelector('h1:has-text("Time expired")');
  await page.click('button:has-text("Submit module")');
});

await step('nothing about Module 1 is revealed before Module 2', async () => {
  await page.waitForSelector('button:has-text("Start Module 2")', { timeout: 8000 });
  const text = await page.textContent('#view') + await page.textContent('#topbar');
  if (/harder|easier|rout|accuracy|%|\d+ \/ \d+/i.test(text)) throw new Error('reveals: ' + text.slice(0, 200));
  await page.click('button:has-text("Start Module 2")');
  await page.waitForSelector('#navPillBtn');
});

await step('the tutor comes back after the test', async () => {
  await page.goto(`${BASE}#/practice`);
  await page.goto(`${BASE}#/`);
  await page.locator('#tutorBtn').waitFor({ state: 'visible', timeout: 8000 });
});

console.log('\n== non-adaptive full test ==');
await step('full test has no routing stages', async () => {
  const kinds = await page.evaluate(async () => {
    const session = await import('/js/session.js');
    const s = await session.createSession({ mode: 'full', withBreak: true });
    return s.stages.map(st => st.kind);
  });
  if (kinds.includes('route')) throw new Error('full test inserted a routing stage');
  if (!kinds.includes('break')) throw new Error('full test has no break');
});

await browser.close();
console.log('\n' + (errors.length ? errors.length + ' FAILURES\n' + errors.join('\n') : 'ALL ADAPTIVE TESTS PASSED'));
process.exit(errors.length ? 1 : 0);
