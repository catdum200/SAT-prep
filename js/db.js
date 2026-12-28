/**
 * IndexedDB layer.
 *
 * Everything the app persists lives here: the question bank, per-question
 * attempt records, and completed session results. localStorage is deliberately
 * not used — a full bank plus a long practice history runs well past the ~5MB
 * per-origin limit browsers put on it, and IndexedDB gives us indexed queries
 * for the progress dashboard instead of parsing one giant JSON blob.
 *
 * serve.py can instead keep progress on the computer it runs on (see
 * progress_store.py), so a phone and the PC share one record. Then the
 * progress stores are read and written there, through /api/progress on the
 * same server that serves the app; the question bank always stays here.
 * Nothing here talks to any other address.
 */

const DB_NAME = 'sat-prep';
const DB_VERSION = 2;

export const STORE = {
  questions: 'questions',
  attempts: 'attempts',
  sessions: 'sessions',
  meta: 'meta',
  srs: 'srs',
};

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis) || !globalThis.indexedDB) {
      reject(new Error('IndexedDB is unavailable in this browser context.'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = req.result;
      const tx = req.transaction;

      if (!db.objectStoreNames.contains(STORE.questions)) {
        const qs = db.createObjectStore(STORE.questions, { keyPath: 'id' });
        qs.createIndex('section', 'section');
        qs.createIndex('domain', 'domain');
        qs.createIndex('difficulty', 'difficulty');
        qs.createIndex('format', 'format');
        qs.createIndex('sdd', ['section', 'domain', 'difficulty']);
      }

      if (!db.objectStoreNames.contains(STORE.attempts)) {
        const at = db.createObjectStore(STORE.attempts, { keyPath: 'id', autoIncrement: true });
        at.createIndex('sessionId', 'sessionId');
        at.createIndex('questionId', 'questionId');
        at.createIndex('domain', 'domain');
        at.createIndex('section', 'section');
        at.createIndex('ts', 'ts');
      }

      if (!db.objectStoreNames.contains(STORE.sessions)) {
        const ss = db.createObjectStore(STORE.sessions, { keyPath: 'id' });
        ss.createIndex('mode', 'mode');
        ss.createIndex('status', 'status');
        ss.createIndex('startedAt', 'startedAt');
      }

      if (!db.objectStoreNames.contains(STORE.meta)) {
        db.createObjectStore(STORE.meta, { keyPath: 'key' });
      }

      // v2: spaced-repetition schedule (missed questions, flashcards, skills).
      if (!db.objectStoreNames.contains(STORE.srs)) {
        const sr = db.createObjectStore(STORE.srs, { keyPath: 'id' });
        sr.createIndex('due', 'due');
        sr.createIndex('kind', 'kind');
      }

      // Older versions would migrate here, keyed off event.oldVersion.
      void event;
      void tx;
    };

    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };

    req.onerror = () => reject(req.error || new Error('Could not open IndexedDB.'));
    req.onblocked = () => reject(new Error('IndexedDB upgrade blocked by another open tab.'));
  });

  return dbPromise;
}

function txStores(db, names, mode) {
  const tx = db.transaction(names, mode);
  const done = new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted.'));
  });
  return { tx, done };
}

function reqAsPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/* -------------------------------------------------------- shared progress */

// What lives on the computer when serve.py shares progress. The two meta rows
// describe this browser's own copy of the question bank, so they stay here:
// shared, they would tell a phone its bank was loaded when it wasn't.
const SHARED_STORES = new Set([STORE.attempts, STORE.sessions, STORE.meta, STORE.srs]);
const LOCAL_META = new Set(['bankVersion', 'bankSeededAt', 'bankTag']);
const SOLVED_KEY = 'sat-prep-lessons-solved';

let shared = false;

/** Whether progress is kept on the computer running serve.py (decided by initStorage). */
export function isShared() {
  return shared;
}

function onServer(storeName, key) {
  return shared && SHARED_STORES.has(storeName) && !(storeName === STORE.meta && LOCAL_META.has(key));
}

async function serverCall(op, body = {}) {
  let res;
  try {
    res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op, ...body }),
    });
  } catch {
    throw new Error('Could not reach the computer that keeps your progress. Check that serve.py is still running there.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    const error = new Error(data?.error || `Saving progress failed (error ${res.status}).`);
    error.status = res.status;
    throw error;
  }
  return data.result;
}

/** A key or IDBKeyRange, in the form progress_store.py reads. */
function rangeJson(query) {
  if (query === undefined || query === null) return null;
  if (typeof IDBKeyRange !== 'undefined' && query instanceof IDBKeyRange) {
    return { lower: query.lower ?? null, upper: query.upper ?? null, lowerOpen: query.lowerOpen, upperOpen: query.upperOpen };
  }
  return { only: query };
}

/**
 * Asks serve.py, once at startup, whether it keeps progress. The first browser
 * to connect copies whatever progress it already has up to the computer (its
 * own copy stays where it is); from then on every device uses the computer's.
 * Returns { shared, copied, problem }.
 */
export async function initStorage() {
  let info;
  try {
    info = await serverCall('info');
  } catch (error) {
    // An older serve.py, or another static server: progress stays in this browser.
    if ([404, 405, 501].includes(error.status)) return { shared: false };
    // Reached by an address serve.py doesn't accept for saving progress.
    if (error.status === 403) return { shared: false, problem: error.message };
    throw error;
  }
  if (!info?.shared) return { shared: false };
  const copied = info.empty ? await copyUp() : false;
  shared = true;
  await refreshLessons();
  return { shared: true, copied };
}

async function copyUp() {
  const [attempts, sessions, srsRows, metaRows] = await Promise.all([
    localGetAll(STORE.attempts), localGetAll(STORE.sessions), localGetAll(STORE.srs), localGetAll(STORE.meta)]);
  const meta = metaRows.filter((row) => !LOCAL_META.has(row.key));
  const lessons = [...readSolved()];
  if (!attempts.length && !sessions.length && !srsRows.length && !meta.length && !lessons.length) return false;
  const result = await serverCall('import', { stores: { attempts, sessions, srs: srsRows, meta }, lessons });
  return Boolean(result?.imported);
}

function readSolved() {
  try { return new Set(JSON.parse(globalThis.localStorage?.getItem(SOLVED_KEY) || '[]')); } catch { return new Set(); }
}

function writeSolved(ids) {
  try { globalThis.localStorage?.setItem(SOLVED_KEY, JSON.stringify(ids)); } catch { /* private mode */ }
}

/**
 * Learned lessons stay in localStorage, where js/views/learn.js reads them
 * without waiting. When progress is shared, that is a copy of the computer's
 * list, refreshed here.
 */
export async function refreshLessons() {
  if (shared) writeSolved(await serverCall('lessons'));
}

/** Records a learned lesson on the computer as well (a no-op when progress isn't shared). */
export async function shareLesson(id) {
  if (shared) writeSolved(await serverCall('lessons', { add: [id] }));
}

/* ---------------------------------------------------------------- generic */

export async function put(storeName, value) {
  if (onServer(storeName, value?.key)) return serverCall('put', { store: storeName, value });
  const db = await openDb();
  const { tx, done } = txStores(db, [storeName], 'readwrite');
  const result = await reqAsPromise(tx.objectStore(storeName).put(value));
  await done;
  return result;
}

export async function putMany(storeName, values) {
  if (!values.length) return 0;
  if (onServer(storeName)) return serverCall('putMany', { store: storeName, values });
  const db = await openDb();
  const { tx, done } = txStores(db, [storeName], 'readwrite');
  const store = tx.objectStore(storeName);
  for (const v of values) store.put(v);
  await done;
  return values.length;
}

export async function get(storeName, key) {
  if (onServer(storeName, key)) return (await serverCall('get', { store: storeName, key })) ?? undefined;
  const db = await openDb();
  const { tx } = txStores(db, [storeName], 'readonly');
  return reqAsPromise(tx.objectStore(storeName).get(key));
}

export async function getAll(storeName, query, count) {
  if (onServer(storeName)) return serverCall('getAll', { store: storeName, range: rangeJson(query), count: count ?? null });
  return localGetAll(storeName, query, count);
}

async function localGetAll(storeName, query, count) {
  const db = await openDb();
  const { tx } = txStores(db, [storeName], 'readonly');
  return reqAsPromise(tx.objectStore(storeName).getAll(query, count));
}

export async function getAllByIndex(storeName, indexName, query) {
  if (onServer(storeName)) return serverCall('getAllByIndex', { store: storeName, index: indexName, range: rangeJson(query) });
  const db = await openDb();
  const { tx } = txStores(db, [storeName], 'readonly');
  return reqAsPromise(tx.objectStore(storeName).index(indexName).getAll(query));
}

export async function count(storeName) {
  if (onServer(storeName)) return serverCall('count', { store: storeName });
  const db = await openDb();
  const { tx } = txStores(db, [storeName], 'readonly');
  return reqAsPromise(tx.objectStore(storeName).count());
}

export async function del(storeName, key) {
  if (onServer(storeName, key)) return serverCall('del', { store: storeName, key });
  const db = await openDb();
  const { tx, done } = txStores(db, [storeName], 'readwrite');
  tx.objectStore(storeName).delete(key);
  await done;
}

export async function clear(storeName) {
  if (onServer(storeName)) return serverCall('clear', { store: storeName });
  return localClear(storeName);
}

async function localClear(storeName) {
  const db = await openDb();
  const { tx, done } = txStores(db, [storeName], 'readwrite');
  tx.objectStore(storeName).clear();
  await done;
}

/* ------------------------------------------------------------------- meta */

export async function getMeta(key, fallback = null) {
  const row = await get(STORE.meta, key);
  return row === undefined || row === null ? fallback : row.value;
}

export async function setMeta(key, value) {
  return put(STORE.meta, { key, value });
}

/* -------------------------------------------------------------- questions */

export async function questionCount() {
  return count(STORE.questions);
}

export async function allQuestions() {
  return getAll(STORE.questions);
}

export async function getQuestion(id) {
  return get(STORE.questions, id);
}

export async function getQuestions(ids) {
  const db = await openDb();
  const { tx } = txStores(db, [STORE.questions], 'readonly');
  const store = tx.objectStore(STORE.questions);
  return Promise.all(ids.map((id) => reqAsPromise(store.get(id))));
}

export async function replaceQuestions(questions) {
  const db = await openDb();
  const { tx, done } = txStores(db, [STORE.questions], 'readwrite');
  const store = tx.objectStore(STORE.questions);
  store.clear();
  for (const q of questions) store.put(q);
  await done;
  return questions.length;
}

/* ---------------------------------------------------------------- attempts */

export async function recordAttempt(attempt) {
  return put(STORE.attempts, attempt);
}

export async function recordAttempts(attempts) {
  return putMany(STORE.attempts, attempts);
}

/**
 * One row per question in a session. Quizzes used to be saved twice when they
 * were finished, and those rows are still in people's records. Answers given
 * on lesson pages belong to no session, so all of them count.
 */
function oncePerSession(rows) {
  const seen = new Set();
  return rows.filter((a) => {
    if (!a.sessionId) return true;
    const key = `${a.sessionId}|${a.questionId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function allAttempts() {
  return oncePerSession(await getAll(STORE.attempts));
}

export async function attemptsForSession(sessionId) {
  return oncePerSession(await getAllByIndex(STORE.attempts, 'sessionId', sessionId));
}

export async function attemptsForQuestion(questionId) {
  return getAllByIndex(STORE.attempts, 'questionId', questionId);
}

/* ---------------------------------------------------------------- sessions */

export async function saveSession(session) {
  return put(STORE.sessions, session);
}

export async function getSession(id) {
  return get(STORE.sessions, id);
}

export async function allSessions() {
  const rows = await getAll(STORE.sessions);
  return rows.sort((a, b) => b.startedAt - a.startedAt);
}

export async function completedSessions() {
  const rows = await allSessions();
  return rows.filter((s) => s.status === 'complete');
}

export async function deleteSession(id) {
  if (shared) return serverCall('deleteSession', { id });
  const db = await openDb();
  const { tx, done } = txStores(db, [STORE.sessions, STORE.attempts], 'readwrite');
  tx.objectStore(STORE.sessions).delete(id);
  const idx = tx.objectStore(STORE.attempts).index('sessionId');
  const cursorReq = idx.openCursor(IDBKeyRange.only(id));
  cursorReq.onsuccess = () => {
    const cursor = cursorReq.result;
    if (cursor) {
      cursor.delete();
      cursor.continue();
    }
  };
  await done;
}

/* -------------------------------------------------------------------- srs */

export async function srsGet(id) {
  return get(STORE.srs, id);
}

export async function srsPut(item) {
  return put(STORE.srs, item);
}

export async function srsAll() {
  return getAll(STORE.srs);
}

/* ------------------------------------------------------------------ admin */

/** Wipes practice history but keeps the question bank. */
export async function resetProgress() {
  await clear(STORE.attempts);
  await clear(STORE.sessions);
  await clear(STORE.srs);
  // The daily hour's plan and finished days (js/hour.js) go with the history.
  await del(STORE.meta, 'hourPlan');
  await del(STORE.meta, 'hourDays');
  await forgetLearnedLessons();
}

/** Wipes everything, including the bank. Next load re-seeds. */
export async function resetAll() {
  for (const name of [STORE.attempts, STORE.sessions, STORE.questions, STORE.meta, STORE.srs]) {
    // Shared progress goes on the computer; this browser's bank and meta go here.
    if (onServer(name)) await clear(name);
    await localClear(name);
  }
  await forgetLearnedLessons();
}

/** Which lessons you have learned lives in localStorage (js/views/learn.js), and on the computer when shared. */
async function forgetLearnedLessons() {
  try { globalThis.localStorage?.removeItem(SOLVED_KEY); } catch { /* private mode */ }
  if (shared) await serverCall('clear', { store: 'lessons' });
}

export async function estimateUsage() {
  if (!navigator.storage || !navigator.storage.estimate) return null;
  try {
    return await navigator.storage.estimate();
  } catch {
    return null;
  }
}
