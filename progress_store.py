"""
Progress kept on this computer, so every device that opens the app shares it.

The browser app used to keep everything in its own IndexedDB, which made a
phone and the PC two separate students. With this store, serve.py answers the
app's reads and writes for practice history, the review schedule, the daily
hour and learned lessons, and every device sees the same record. The question
bank itself is still loaded into each browser.

It mirrors just enough of IndexedDB for js/db.js: object stores with a key
path, an auto-increment key for attempts, and index lookups sorted the way
IndexedDB sorts them. One SQLite file, standard library only.
"""

import json
import math
import os
import sqlite3
import threading

# store -> (key path, auto-increment, indexes)
STORES = {
    "attempts": ("id", True, {"sessionId", "questionId", "domain", "section", "ts"}),
    "sessions": ("id", False, {"mode", "status", "startedAt"}),
    "meta": ("key", False, set()),
    "srs": ("id", False, {"due", "kind"}),
    "lessons": ("id", False, set()),
}
PROGRESS_STORES = ("attempts", "sessions", "meta", "srs", "lessons")


class StoreError(ValueError):
    """A request the store can't carry out; the message is shown to the student."""


def valid_key(key):
    """IndexedDB keys we use: finite numbers and strings."""
    if isinstance(key, bool):
        return False
    if isinstance(key, (int, float)):
        return math.isfinite(key)
    return isinstance(key, str)


def sort_key(key):
    # IndexedDB orders every number before every string.
    return (0, key, "") if isinstance(key, (int, float)) else (1, 0, key)


def in_range(key, rng):
    """Whether a key falls inside a range sent by db.js (None means everything)."""
    if rng is None:
        return True
    if "only" in rng:
        return valid_key(rng["only"]) and sort_key(key) == sort_key(rng["only"])
    lower, upper = rng.get("lower"), rng.get("upper")
    if lower is not None:
        if sort_key(key) < sort_key(lower) or (rng.get("lowerOpen") and sort_key(key) == sort_key(lower)):
            return False
    if upper is not None:
        if sort_key(key) > sort_key(upper) or (rng.get("upperOpen") and sort_key(key) == sort_key(upper)):
            return False
    return True


def check_range(rng):
    if rng is None:
        return None
    if not isinstance(rng, dict):
        raise StoreError("Bad key range.")
    for name in ("only", "lower", "upper"):
        if name in rng and rng[name] is not None and not valid_key(rng[name]):
            raise StoreError("Bad key range.")
    return rng


class ProgressStore:
    def __init__(self, path):
        folder = os.path.dirname(os.path.abspath(path))
        os.makedirs(folder, exist_ok=True)
        self.lock = threading.Lock()
        self.db = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute(
            "CREATE TABLE IF NOT EXISTS rows ("
            " store TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY (store, k))")
        # IndexedDB never hands out an auto-increment key twice, even after a delete.
        self.db.execute("CREATE TABLE IF NOT EXISTS counters (store TEXT PRIMARY KEY, next INTEGER NOT NULL)")

    # ------------------------------------------------------------ plumbing

    def run(self, request):
        """Carries out one request from db.js and returns its result."""
        op = request.get("op")
        handler = getattr(self, "op_" + op, None) if isinstance(op, str) and op.isidentifier() else None
        if handler is None:
            raise StoreError("Unknown request.")
        with self.lock:
            return handler(request)

    @staticmethod
    def store_of(request):
        store = request.get("store")
        if store not in STORES:
            raise StoreError("Unknown store.")
        return store

    def rows(self, store):
        """Every (key, value) in a store, in key order."""
        out = [(json.loads(k), json.loads(v)) for k, v in
               self.db.execute("SELECT k, v FROM rows WHERE store = ?", (store,))]
        out.sort(key=lambda kv: sort_key(kv[0]))
        return out

    def write(self, store, value):
        if not isinstance(value, dict):
            raise StoreError("Bad record.")
        key_path, auto, _ = STORES[store]
        key = value.get(key_path)
        if key is None and auto:
            row = self.db.execute("SELECT next FROM counters WHERE store = ?", (store,)).fetchone()
            key = row[0] if row else 1
            value = {**value, key_path: key}
        if not valid_key(key):
            raise StoreError("Bad record key.")
        if auto and isinstance(key, (int, float)):
            nxt = int(math.floor(key)) + 1
            self.db.execute(
                "INSERT INTO counters (store, next) VALUES (?, ?)"
                " ON CONFLICT(store) DO UPDATE SET next = MAX(next, excluded.next)", (store, nxt))
        self.db.execute("INSERT OR REPLACE INTO rows (store, k, v) VALUES (?, ?, ?)",
                        (store, json.dumps(key), json.dumps(value, separators=(",", ":"))))
        return key

    def transaction(self):
        return _Transaction(self.db)

    def is_empty(self):
        return self.db.execute("SELECT COUNT(*) FROM rows").fetchone()[0] == 0

    # ------------------------------------------------------------ requests

    def op_info(self, request):
        return {"shared": True, "empty": self.is_empty()}

    def op_get(self, request):
        store = self.store_of(request)
        key = request.get("key")
        if not valid_key(key):
            raise StoreError("Bad key.")
        row = self.db.execute("SELECT v FROM rows WHERE store = ? AND k = ?", (store, json.dumps(key))).fetchone()
        return json.loads(row[0]) if row else None

    def op_getAll(self, request):
        store = self.store_of(request)
        rng = check_range(request.get("range"))
        count = request.get("count")
        out = [v for k, v in self.rows(store) if in_range(k, rng)]
        if isinstance(count, int) and not isinstance(count, bool) and count > 0:
            out = out[:count]
        return out

    def op_getAllByIndex(self, request):
        store = self.store_of(request)
        index = request.get("index")
        if index not in STORES[store][2]:
            raise StoreError("Unknown index.")
        rng = check_range(request.get("range"))
        hits = [(v[index], k, v) for k, v in self.rows(store)
                if valid_key(v.get(index)) and in_range(v[index], rng)]
        # Index order, then key order, as IndexedDB returns them.
        hits.sort(key=lambda h: (sort_key(h[0]), sort_key(h[1])))
        return [v for _, _, v in hits]

    def op_count(self, request):
        store = self.store_of(request)
        return self.db.execute("SELECT COUNT(*) FROM rows WHERE store = ?", (store,)).fetchone()[0]

    def op_put(self, request):
        store = self.store_of(request)
        with self.transaction():
            return self.write(store, request.get("value"))

    def op_putMany(self, request):
        store = self.store_of(request)
        values = request.get("values")
        if not isinstance(values, list):
            raise StoreError("Bad records.")
        with self.transaction():
            for value in values:
                self.write(store, value)
        return len(values)

    def op_del(self, request):
        store = self.store_of(request)
        key = request.get("key")
        if not valid_key(key):
            raise StoreError("Bad key.")
        self.db.execute("DELETE FROM rows WHERE store = ? AND k = ?", (store, json.dumps(key)))
        return None

    def op_clear(self, request):
        store = self.store_of(request)
        self.db.execute("DELETE FROM rows WHERE store = ?", (store,))
        return None

    def op_deleteSession(self, request):
        """A session and its attempts, together, like db.deleteSession."""
        sid = request.get("id")
        if not valid_key(sid):
            raise StoreError("Bad key.")
        with self.transaction():
            self.db.execute("DELETE FROM rows WHERE store = 'sessions' AND k = ?", (json.dumps(sid),))
            for k, v in self.rows("attempts"):
                if v.get("sessionId") == sid:
                    self.db.execute("DELETE FROM rows WHERE store = 'attempts' AND k = ?", (json.dumps(k),))
        return None

    def op_lessons(self, request):
        """Learned lessons: list them, or add and remove some."""
        add, remove = request.get("add") or [], request.get("remove") or []
        if not isinstance(add, list) or not isinstance(remove, list):
            raise StoreError("Bad lesson list.")
        with self.transaction():
            for lesson in add:
                if isinstance(lesson, str) and lesson:
                    self.write("lessons", {"id": lesson})
            for lesson in remove:
                if isinstance(lesson, str):
                    self.db.execute("DELETE FROM rows WHERE store = 'lessons' AND k = ?", (json.dumps(lesson),))
        return [v["id"] for _, v in self.rows("lessons")]

    def op_import(self, request):
        """The first device's existing progress, taken only while the store is still empty."""
        stores = request.get("stores")
        lessons = request.get("lessons") or []
        if not isinstance(stores, dict) or not isinstance(lessons, list):
            raise StoreError("Bad import.")
        with self.transaction():
            if not self.is_empty():
                return {"imported": False}
            for store, values in stores.items():
                if store not in STORES or store == "lessons" or not isinstance(values, list):
                    raise StoreError("Bad import.")
                for value in values:
                    self.write(store, value)
            for lesson in lessons:
                if isinstance(lesson, str) and lesson:
                    self.write("lessons", {"id": lesson})
        return {"imported": True}


class _Transaction:
    """BEGIN IMMEDIATE ... COMMIT, rolled back if anything inside fails."""

    def __init__(self, db):
        self.db = db

    def __enter__(self):
        self.db.execute("BEGIN IMMEDIATE")
        return self

    def __exit__(self, exc_type, exc, tb):
        self.db.execute("ROLLBACK" if exc_type else "COMMIT")
        return False
