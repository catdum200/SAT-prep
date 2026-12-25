"""
Tests for progress_store.py and the /api/progress endpoint in serve.py.

    python tests/progress_store.test.py

Every store here lives in a temporary folder; nothing touches the progress
serve.py keeps for real (~/.sat-prep/progress.sqlite3). The server tests set
SAT_TAILNET_NAME, so the Tailscale checks run without Tailscale.
"""

import http.client
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from progress_store import ProgressStore, StoreError  # noqa: E402

TAILNET = "pc.tail1234.ts.net"


class Store(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, "nested", "progress.sqlite3")
        self.store = ProgressStore(self.path)

    def tearDown(self):
        self.store.db.close()
        self.tmp.cleanup()

    def run_op(self, op, **body):
        return self.store.run({"op": op, **body})

    def test_starts_empty_and_shared(self):
        self.assertEqual(self.run_op("info"), {"shared": True, "empty": True})
        self.run_op("put", store="meta", value={"key": "testDate", "value": 1})
        self.assertEqual(self.run_op("info"), {"shared": True, "empty": False})

    def test_attempt_keys_count_up_and_are_never_reused(self):
        first = self.run_op("put", store="attempts", value={"sessionId": "s1", "ts": 1})
        second = self.run_op("put", store="attempts", value={"sessionId": "s1", "ts": 2})
        self.assertEqual((first, second), (1, 2))
        self.run_op("del", store="attempts", key=2)
        self.assertEqual(self.run_op("put", store="attempts", value={"sessionId": "s1", "ts": 3}), 3)
        self.assertEqual(self.run_op("get", store="attempts", key=3)["id"], 3)

    def test_get_and_missing(self):
        self.run_op("put", store="sessions", value={"id": "abc", "mode": "topic", "status": "active", "startedAt": 5})
        self.assertEqual(self.run_op("get", store="sessions", key="abc")["mode"], "topic")
        self.assertIsNone(self.run_op("get", store="sessions", key="nope"))

    def test_get_all_ranges_and_count(self):
        self.run_op("putMany", store="attempts", values=[{"ts": t} for t in range(1, 7)])
        ids = lambda rows: [r["id"] for r in rows]  # noqa: E731
        self.assertEqual(ids(self.run_op("getAll", store="attempts", range=None)), [1, 2, 3, 4, 5, 6])
        self.assertEqual(ids(self.run_op("getAll", store="attempts", range={"lower": 2, "upper": 5, "lowerOpen": True, "upperOpen": False})), [3, 4, 5])
        self.assertEqual(ids(self.run_op("getAll", store="attempts", range={"only": 4})), [4])
        self.assertEqual(ids(self.run_op("getAll", store="attempts", range=None, count=2)), [1, 2])
        self.assertEqual(self.run_op("count", store="attempts"), 6)

    def test_index_lookup_sorts_by_index_then_key(self):
        self.run_op("putMany", store="srs", values=[
            {"id": "c", "due": 30, "kind": "card"},
            {"id": "a", "due": 10, "kind": "card"},
            {"id": "b", "due": 10, "kind": "question"},
            {"id": "d", "due": 99, "kind": "card"},
        ])
        due = self.run_op("getAllByIndex", store="srs", index="due", range={"lower": None, "upper": 30, "lowerOpen": False, "upperOpen": False})
        self.assertEqual([r["id"] for r in due], ["a", "b", "c"])
        cards = self.run_op("getAllByIndex", store="srs", index="kind", range={"only": "card"})
        self.assertEqual([r["id"] for r in cards], ["a", "c", "d"])
        with self.assertRaises(StoreError):
            self.run_op("getAllByIndex", store="srs", index="nope", range=None)

    def test_numbers_sort_before_strings(self):
        self.run_op("putMany", store="meta", values=[{"key": "b"}, {"key": "a"}])
        self.run_op("putMany", store="srs", values=[{"id": "x", "due": "later"}, {"id": "y", "due": 5}])
        self.assertEqual([r["key"] for r in self.run_op("getAll", store="meta", range=None)], ["a", "b"])
        by_due = self.run_op("getAllByIndex", store="srs", index="due", range=None)
        self.assertEqual([r["id"] for r in by_due], ["y", "x"])

    def test_delete_session_takes_its_attempts_only(self):
        self.run_op("put", store="sessions", value={"id": "s1", "mode": "topic", "status": "done", "startedAt": 1})
        self.run_op("put", store="sessions", value={"id": "s2", "mode": "topic", "status": "done", "startedAt": 2})
        self.run_op("putMany", store="attempts", values=[{"sessionId": "s1"}, {"sessionId": "s2"}, {"sessionId": "s1"}])
        self.run_op("deleteSession", id="s1")
        self.assertIsNone(self.run_op("get", store="sessions", key="s1"))
        self.assertEqual([a["sessionId"] for a in self.run_op("getAll", store="attempts", range=None)], ["s2"])

    def test_clear_one_store(self):
        self.run_op("put", store="meta", value={"key": "hourPlan", "value": {}})
        self.run_op("put", store="srs", value={"id": "x", "due": 1})
        self.run_op("clear", store="srs")
        self.assertEqual(self.run_op("count", store="srs"), 0)
        self.assertEqual(self.run_op("count", store="meta"), 1)

    def test_lessons(self):
        self.assertEqual(self.run_op("lessons"), [])
        self.assertEqual(self.run_op("lessons", add=["rw-b", "rw-a", "rw-a"]), ["rw-a", "rw-b"])
        self.assertEqual(self.run_op("lessons", remove=["rw-a"]), ["rw-b"])
        self.run_op("clear", store="lessons")
        self.assertEqual(self.run_op("lessons"), [])

    def test_import_only_into_an_empty_store(self):
        stores = {
            "attempts": [{"id": 7, "sessionId": "s1"}, {"id": 9, "sessionId": "s1"}],
            "sessions": [{"id": "s1", "mode": "topic", "status": "done", "startedAt": 1}],
            "meta": [{"key": "testDate", "value": 123}],
            "srs": [{"id": "card-1", "due": 5, "kind": "card"}],
        }
        self.assertEqual(self.run_op("import", stores=stores, lessons=["rw-a"]), {"imported": True})
        self.assertEqual(self.run_op("get", store="meta", key="testDate")["value"], 123)
        self.assertEqual(self.run_op("lessons"), ["rw-a"])
        # New attempts carry on after the highest imported id.
        self.assertEqual(self.run_op("put", store="attempts", value={"sessionId": "s2"}), 10)
        # A second device's copy is not merged on top.
        again = self.run_op("import", stores={"meta": [{"key": "testDate", "value": 999}]}, lessons=[])
        self.assertEqual(again, {"imported": False})
        self.assertEqual(self.run_op("get", store="meta", key="testDate")["value"], 123)

    def test_bad_requests(self):
        for request in [
            {"op": "drop"}, {"op": "__init__"}, {"op": 5},
            {"op": "get", "store": "questions", "key": 1},
            {"op": "get", "store": "meta", "key": None},
            {"op": "get", "store": "meta", "key": True},
            {"op": "put", "store": "meta", "value": "x"},
            {"op": "put", "store": "meta", "value": {"nokey": 1}},
            {"op": "putMany", "store": "meta", "values": "x"},
            {"op": "getAll", "store": "meta", "range": {"only": [1]}},
            {"op": "import", "stores": {"questions": []}, "lessons": []},
        ]:
            with self.subTest(request=request), self.assertRaises(StoreError):
                self.store.run(request)

    def test_a_failed_batch_writes_nothing(self):
        with self.assertRaises(StoreError):
            self.run_op("putMany", store="meta", values=[{"key": "a"}, {"nokey": 1}])
        self.assertEqual(self.run_op("count", store="meta"), 0)

    def test_progress_survives_a_restart(self):
        self.run_op("put", store="meta", value={"key": "testDate", "value": 42})
        self.run_op("put", store="attempts", value={"ts": 1})
        self.store.db.close()
        self.store = ProgressStore(self.path)
        self.assertEqual(self.run_op("get", store="meta", key="testDate")["value"], 42)
        self.assertEqual(self.run_op("put", store="attempts", value={"ts": 2}), 2)


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class ServerBase(unittest.TestCase):
    extra_args = []

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.port = free_port()
        env = dict(os.environ, SAT_TUTOR_FAKE="1", SAT_TAILNET_NAME=TAILNET,
                   SAT_TUTOR_KEY_FILE=os.path.join(cls.tmp.name, "key"), ANTHROPIC_API_KEY="")
        args = [sys.executable, "serve.py", str(cls.port),
                "--progress-file", os.path.join(cls.tmp.name, "progress.sqlite3"), *cls.extra_args]
        cls.server = subprocess.Popen(args, cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(80):
            try:
                if cls.request("GET", "/")[0] == 200:
                    break
            except OSError:
                time.sleep(0.25)
        else:
            raise RuntimeError("serve.py did not start")

    @classmethod
    def tearDownClass(cls):
        cls.server.terminate()
        cls.server.wait(timeout=10)
        # Windows can hold the database file a moment after the server exits.
        for _ in range(20):
            try:
                cls.tmp.cleanup()
                break
            except PermissionError:
                time.sleep(0.25)

    @classmethod
    def request(cls, method, path, body=None, host=None, origin=None, content_type="application/json"):
        conn = http.client.HTTPConnection("127.0.0.1", cls.port, timeout=30)
        headers = {"Host": host or f"localhost:{cls.port}"}
        if origin:
            headers["Origin"] = origin
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = content_type
            headers["Content-Length"] = str(len(data))
        conn.request(method, path, body=data, headers=headers)
        resp = conn.getresponse()
        text = resp.read().decode("utf-8")
        conn.close()
        return resp.status, text

    def progress(self, body, host=None, origin="same"):
        if origin == "same":
            origin = f"http://localhost:{self.port}"
        return self.request("POST", "/api/progress", body, host=host, origin=origin)


class SharedServer(ServerBase):
    def test_reads_and_writes_from_this_computer(self):
        code, text = self.progress({"op": "info"})
        self.assertEqual(code, 200, text)
        self.assertTrue(json.loads(text)["result"]["shared"])
        code, text = self.progress({"op": "put", "store": "meta", "value": {"key": "k", "value": 1}})
        self.assertEqual(code, 200, text)
        code, text = self.progress({"op": "get", "store": "meta", "key": "k"})
        self.assertEqual(json.loads(text)["result"], {"key": "k", "value": 1})

    def test_bad_request_is_a_400_with_a_message(self):
        code, text = self.progress({"op": "get", "store": "questions", "key": 1})
        self.assertEqual(code, 400)
        self.assertEqual(json.loads(text)["error"], "Unknown store.")

    def test_this_computers_tailnet_name_is_allowed(self):
        for host in (TAILNET, TAILNET + ":443"):
            with self.subTest(host=host):
                code, text = self.progress({"op": "info"}, host=host, origin="https://" + TAILNET)
                self.assertEqual(code, 200, text)
        # tailscale serve may also pass the request on with a local Host.
        code, text = self.progress({"op": "info"}, origin="https://" + TAILNET)
        self.assertEqual(code, 200, text)
        # The tutor accepts it too.
        code, text = self.request("GET", "/api/tutor/status", host=TAILNET, origin="https://" + TAILNET)
        self.assertEqual(code, 200, text)

    def test_other_names_and_origins_are_refused(self):
        cases = [
            ("other.tail1234.ts.net", "https://other.tail1234.ts.net"),
            ("evil.example", "https://" + TAILNET),
            (TAILNET, "https://evil.example"),
            (TAILNET, "http://" + TAILNET),          # only https comes through Tailscale
            (TAILNET + ":8000", "https://" + TAILNET),
            (TAILNET, None),                         # a write needs an Origin
        ]
        for host, origin in cases:
            with self.subTest(host=host, origin=origin):
                code, _ = self.progress({"op": "info"}, host=host, origin=origin)
                self.assertEqual(code, 403)

    def test_form_posts_are_refused(self):
        code, _ = self.request("POST", "/api/progress", {"op": "info"}, origin=f"http://localhost:{self.port}",
                               content_type="text/plain")
        self.assertEqual(code, 403)


class LocalProgressServer(ServerBase):
    extra_args = ["--local-progress"]

    def test_says_progress_is_not_shared(self):
        code, text = self.progress({"op": "info"})
        self.assertEqual(code, 200, text)
        self.assertEqual(json.loads(text)["result"], {"shared": False})

    def test_refuses_to_store_anything(self):
        code, _ = self.progress({"op": "put", "store": "meta", "value": {"key": "k"}})
        self.assertEqual(code, 409)
        self.assertFalse(os.path.exists(os.path.join(self.tmp.name, "progress.sqlite3")))


if __name__ == "__main__":
    unittest.main(verbosity=1)
