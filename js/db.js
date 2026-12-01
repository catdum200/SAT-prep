/**
 * IndexedDB layer.
 *
 * Everything the app persists lives here: the question bank, per-question
 * attempt records, and completed session results. localStorage is deliberately
 * not used — a full bank plus a long practice history runs well past the ~5MB
 * per-origin limit browsers put on it, and IndexedDB gives us indexed queries
 * for the progress dashboard instead of parsing one giant JSON blob.
 *
 * Nothing here talks to the network.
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

/* ---------------------------------------------------------------- generic */

export async function put(storeName, value) {
  const db = await openDb();
  const { tx, done } = txStores(db, [storeName], 'readwrite');
  const result = await reqAsPromise(tx.objectStore(storeName).put(value));
  await done;
  return result;
}

export async function putMany(storeName, values) {
  if (!values.length) return 0;
  const db = await openDb();
  const { tx, done } = txStores(db, [storeName], 'readwrite');
  const store = tx.objectStore(storeName);
  for (const v of values) store.put(v);
  await done;
  return values.length;
}

export async function get(storeName, key) {
  const db = await openDb();
  const { tx } = txStores(db, [storeName], 'readonly');
  return reqAsPromise(tx.objectStore(storeName).get(key));
}

export async function getAll(storeName, query, count) {
  const db = await openDb();
  const { tx } = txStores(db, [storeName], 'readonly');
  return reqAsPromise(tx.objectStore(storeName).getAll(query, count));
}

export async function getAllByIndex(storeName, indexName, query) {
  const db = await openDb();
  const { tx } = txStores(db, [storeName], 'readonly');
  return reqAsPromise(tx.objectStore(storeName).index(indexName).getAll(query));
}

export async function count(storeName) {
  const db = await openDb();
  const { tx } = txStores(db, [storeName], 'readonly');
  return reqAsPromise(tx.objectStore(storeName).count());
}

export async function del(storeName, key) {
  const db = await openDb();
  const { tx, done } = txStores(db, [storeName], 'readwrite');
  tx.objectStore(storeName).delete(key);
  await done;
}

export async function clear(storeName) {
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

export async function allAttempts() {
  return getAll(STORE.attempts);
}

export async function attemptsForSession(sessionId) {
  return getAllByIndex(STORE.attempts, 'sessionId', sessionId);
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

/** Items whose due time is at or before `now`, in due order (the index sorts them). */
export async function srsDue(now) {
  return getAllByIndex(STORE.srs, 'due', IDBKeyRange.upperBound(now));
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
  forgetLearnedLessons();
}

/** Wipes everything, including the bank. Next load re-seeds. */
export async function resetAll() {
  await clear(STORE.attempts);
  await clear(STORE.sessions);
  await clear(STORE.questions);
  await clear(STORE.meta);
  await clear(STORE.srs);
  forgetLearnedLessons();
}

/** Which lessons you have learned lives in localStorage (js/views/learn.js). */
function forgetLearnedLessons() {
  try { globalThis.localStorage?.removeItem('sat-prep-lessons-solved'); } catch { /* private mode */ }
}

export async function estimateUsage() {
  if (!navigator.storage || !navigator.storage.estimate) return null;
  try {
    return await navigator.storage.estimate();
  } catch {
    return null;
  }
}
