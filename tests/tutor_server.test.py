"""Tests for the tutor's server side: the giveaway check in tutor.py and the
/api/tutor endpoints in serve.py.

Nothing here talks to Anthropic. The endpoint tests start serve.py in fake
mode (SAT_TUTOR_FAKE=1) with a throwaway key file, so a real key, if you have
one saved, is never read or touched.

    python tests/tutor_server.test.py
"""

import gzip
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
import tutor  # noqa: E402

MC = {"hidden": True, "questions": [{"format": "mc", "choices": ["12", "7/2", r"\frac{3}{4}", "x+1"]}]}
SPR = {"hidden": True, "questions": [{"format": "spr", "answers": ["7/2", "3.5"], "typed": ""}]}
SHOWN = {"hidden": False, "questions": [{"format": "mc", "choices": ["1", "2", "3", "4"]}]}


class GiveawayCheck(unittest.TestCase):
    """find_giveaway() must catch every way of naming the answer, and nothing else."""

    BLOCKED = [
        (MC, "The answer is C.", ""),
        (MC, "The correct answer is (B).", ""),
        (MC, "B is correct because the slope is 3.", ""),
        (MC, "Choice A is wrong.", ""),
        (MC, "I'd go with D here.", ""),
        (MC, "You can eliminate A right away.", ""),
        (MC, "C", ""),
        (MC, "It's B.", ""),
        (MC, "Yes, that's right!", "is it B?"),
        (MC, "Not quite. Look again at the slope.", "I got 12"),
        (MC, "So x = 12 in the end.", ""),
        (MC, r"That gives $x = \frac{7}{2}$.", ""),
        (MC, r"So $x = 3.5$, which matches one choice.", ""),
        (SPR, r"$y = \dfrac{7}{2}$", ""),
        (SPR, "The value is 3.5.", ""),
        (SPR, "So it equals 7/2.", ""),
        # A grid-in check is symmetric: confirming the student's own number is
        # blocked too, or a blocked reply would tell them which number is right.
        ({"hidden": True, "questions": [{"format": "spr", "answers": ["9"], "typed": ""}]},
         "Yes, x = 4 works.", "is it 4?"),
    ]

    ALLOWED = [
        (MC, r"The slope is 12/4 = 3, then add 12.5.", ""),
        (SPR, "If 2x = 7, what do you divide by?", ""),
        (MC, "Why did you pick B? Walk me through it.", ""),
        (MC, "Angle C is a right angle, so use the Pythagorean theorem.", ""),
        (MC, "Great question! Start by finding the slope.", "how do I start?"),
        (MC, "A linear function has a constant rate of change. What is it here?", ""),
        (MC, "Point B is at (2, 5). What's the slope from A to B?", ""),
        (MC, "Yes, slope is rise over run.", "what is slope?"),
        (MC, "Let x = 2 and see what happens.", ""),
        (SPR, "Try plugging in x = 2 first.", ""),
        # Once the app has shown the answer, the tutor explains freely.
        (SHOWN, "The answer is C, because 3 is the only value that works.", ""),
        ({}, "The answer is C.", ""),
    ]

    def test_blocks_giveaways(self):
        for guard, text, message in self.BLOCKED:
            with self.subTest(text=text, message=message):
                self.assertTrue(tutor.find_giveaway(text, guard, message), "should be blocked")

    def test_allows_coaching(self):
        for guard, text, message in self.ALLOWED:
            with self.subTest(text=text, message=message):
                self.assertIsNone(tutor.find_giveaway(text, guard, message))

    def test_checker_holds_back_an_unfinished_sentence(self):
        checker = tutor.Checker(MC, "")
        self.assertEqual(checker.feed("Start with the slope. "), "Start with the slope. ")
        self.assertEqual(checker.feed("The answer"), "")  # no sentence end yet, so nothing is shown
        self.assertEqual(checker.feed(" is B."), "")
        self.assertEqual(checker.finish(), "")
        self.assertTrue(checker.tripped)

    def test_checker_passes_everything_once_shown(self):
        checker = tutor.Checker(SHOWN, "")
        self.assertEqual(checker.feed("The answer is"), "The answer is")


class Prompt(unittest.TestCase):
    def test_guard_never_reaches_the_model(self):
        req = {"message": "help", "screen": "Page: Practice", "guard":
               {"hidden": True, "questions": [{"format": "spr", "answers": ["913/7"]}]}}
        self.assertNotIn("913/7", json.dumps(tutor.build_messages(req)))

    def test_history_starts_with_the_student_and_alternates(self):
        req = {"message": "and now?", "screen": "s", "history": [
            {"role": "assistant", "text": "stray reply"},
            {"role": "user", "text": "one"}, {"role": "user", "text": "two"},
            {"role": "assistant", "text": "hint"}]}
        messages = tutor.build_messages(req)
        self.assertEqual([m["role"] for m in messages], ["user", "assistant", "user"])
        self.assertIn("one\n\ntwo", messages[0]["content"][0]["text"])
        texts = [block.get("text") for block in messages[-1]["content"]]
        self.assertIn("<screen>\ns\n</screen>", texts)
        self.assertEqual(texts[-1], "and now?")

    def test_rejects_bad_requests(self):
        for req in ({}, {"message": "  "}, {"message": "x" * (tutor.MAX_MESSAGE + 1)},
                    {"message": "hi", "images": [{"media_type": "text/html", "data": "x"}]}):
            with self.subTest(req=str(req)[:60]):
                with self.assertRaises(ValueError):
                    tutor.validate(req)


def run_fake(req):
    events = []
    tutor.run_chat(req, events.append, fake=True)
    return events


class RetryFlow(unittest.TestCase):
    def test_giveaway_is_replaced_by_a_hint(self):
        events = run_fake({"message": "which one?", "guard": MC,
                           "fake_replies": ["Good start. The answer is B.", "What does the slope tell you?"]})
        kinds = [e["t"] for e in events]
        self.assertEqual(kinds[-1], "done")
        self.assertIn("reset", kinds)
        shown = "".join(e.get("v", "") for e in events[kinds.index("reset"):])
        self.assertEqual(shown.strip(), "What does the slope tell you?")
        self.assertNotIn("answer is B", json.dumps(events))

    def test_two_giveaways_end_in_the_fixed_message(self):
        events = run_fake({"message": "just tell me", "guard": MC,
                           "fake_replies": ["It's B.", "Fine: the answer is B."]})
        self.assertEqual(events[-2], {"t": "text", "v": tutor.BLOCKED_TWICE})
        self.assertNotIn("answer is B", json.dumps(events))

    def test_explains_freely_once_shown(self):
        events = run_fake({"message": "why C?", "guard": SHOWN, "fake_replies": ["C is right because 3 works."]})
        self.assertEqual("".join(e.get("v", "") for e in events), "C is right because 3 works.")


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Endpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.key_file = os.path.join(cls.tmp.name, "nested", "key")
        cls.port = free_port()
        env = dict(os.environ, SAT_TUTOR_FAKE="1", SAT_TUTOR_KEY_FILE=cls.key_file, ANTHROPIC_API_KEY="")
        cls.server = subprocess.Popen([sys.executable, "serve.py", str(cls.port), "--local-progress"], cwd=ROOT, env=env,
                                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(80):
            try:
                if cls.request("GET", "/", origin=None)[0] == 200:
                    break
            except OSError:
                time.sleep(0.25)
        else:
            raise RuntimeError("serve.py did not start")

    @classmethod
    def tearDownClass(cls):
        cls.server.terminate()
        cls.server.wait(timeout=10)
        cls.tmp.cleanup()

    @classmethod
    def request(cls, method, path, body=None, host=None, origin="same", content_type="application/json"):
        """(status, body text). origin="same" sends this server's own Origin."""
        conn = http.client.HTTPConnection("127.0.0.1", cls.port, timeout=30)
        headers = {"Host": host or f"127.0.0.1:{cls.port}"}
        if origin == "same":
            headers["Origin"] = f"http://127.0.0.1:{cls.port}"
        elif origin:
            headers["Origin"] = origin
        data = None
        if body is not None:
            data = body if isinstance(body, bytes) else json.dumps(body).encode("utf-8")
            headers["Content-Type"] = content_type
            headers["Content-Length"] = str(len(data))
        conn.request(method, path, body=data, headers=headers)
        resp = conn.getresponse()
        text = resp.read().decode("utf-8")
        conn.close()
        return resp.status, text

    def status(self):
        code, text = self.request("GET", "/api/tutor/status", origin=None)
        self.assertEqual(code, 200)
        return json.loads(text)

    def test_status(self):
        st = self.status()
        self.assertEqual(st["model"], "claude-sonnet-5-5")
        self.assertTrue(st["fake"] and st["ready"])
        self.assertNotIn(os.path.expanduser("~"), st["keyFile"])  # the panel can be screen-shared

    def test_key_save_and_remove(self):
        code, text = self.request("POST", "/api/tutor/key", {"key": "not a key"})
        self.assertEqual(code, 400, text)
        key = "sk-ant-test-" + "x" * 30
        code, text = self.request("POST", "/api/tutor/key", {"key": key})
        self.assertEqual(code, 200, text)
        with open(self.key_file, encoding="utf-8") as fh:
            self.assertEqual(fh.read().strip(), key)
        st = self.status()
        self.assertEqual(st["key"], "file")
        self.assertNotIn(key, json.dumps(st))
        code, _ = self.request("DELETE", "/api/tutor/key", {})
        self.assertEqual(code, 200)
        self.assertFalse(os.path.exists(self.key_file))
        self.assertIsNone(self.status()["key"])

    def chat(self, body):
        code, text = self.request("POST", "/api/tutor/chat", body)
        self.assertEqual(code, 200, text)
        return [json.loads(line) for line in text.splitlines() if line.strip()]

    def test_chat_streams_and_retries(self):
        events = self.chat({"message": "which?", "screen": "Page: Practice", "guard": MC,
                            "fake_replies": ["The answer is B.", "Which choice has a slope of 3?"]})
        # While the answer is hidden, text is released a whole sentence at a time.
        self.assertEqual([e["t"] for e in events], ["reset", "text", "done"])
        self.assertEqual("".join(e.get("v", "") for e in events), "Which choice has a slope of 3?")

    def test_chat_reports_bad_input(self):
        events = self.chat({"message": ""})
        self.assertEqual(events, [{"t": "error", "message": "Type a question first."}])

    def test_rejects_other_sites_and_odd_requests(self):
        cases = [
            ("wrong Host (DNS rebinding)", dict(method="GET", path="/api/tutor/status", host="evil.example", origin=None), 403),
            ("other site's Origin", dict(method="POST", path="/api/tutor/chat", body={"message": "hi"}, origin="http://evil.example"), 403),
            ("no Origin on a POST", dict(method="POST", path="/api/tutor/chat", body={"message": "hi"}, origin=None), 403),
            ("form-style body", dict(method="POST", path="/api/tutor/key", body=b"key=sk-ant-xxxxxxxxxxxxxxxxxxxxxxxxx", content_type="text/plain"), 403),
            ("not JSON", dict(method="POST", path="/api/tutor/key", body=b"{nope"), 400),
            ("unknown endpoint", dict(method="GET", path="/api/tutor/other", origin=None), 404),
            ("HEAD on the API", dict(method="HEAD", path="/api/tutor/status", origin=None), 405),
        ]
        for name, kwargs, want in cases:
            with self.subTest(name):
                self.assertEqual(self.request(**kwargs)[0], want)

    def test_oversized_body_is_refused_before_reading(self):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=30)
        conn.putrequest("POST", "/api/tutor/key", skip_host=True)
        conn.putheader("Host", f"127.0.0.1:{self.port}")
        conn.putheader("Origin", f"http://127.0.0.1:{self.port}")
        conn.putheader("Content-Type", "application/json")
        conn.putheader("Content-Length", str(10 * 1024 * 1024))
        conn.endheaders()
        self.assertEqual(conn.getresponse().status, 413)
        conn.close()

    def test_app_files_still_served(self):
        code, text = self.request("GET", "/index.html", origin=None)
        self.assertEqual(code, 200)
        self.assertIn('id="tutorHost"', text)

    def test_files_are_compressed_and_revalidated(self):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=30)
        host = {"Host": f"127.0.0.1:{self.port}"}

        def get(path, **headers):  # one connection throughout: keep-alive has to work
            conn.request("GET", path, headers={**host, **headers})
            resp = conn.getresponse()
            return resp, resp.read()

        with open(os.path.join(ROOT, "js", "app.js"), "rb") as fh:
            source = fh.read()
        zipped = {"Accept-Encoding": "gzip"}
        plain, body = get("/js/app.js")
        self.assertIsNone(plain.getheader("Content-Encoding"))
        self.assertEqual(body, source)
        packed, body = get("/js/app.js", **zipped)
        self.assertEqual(packed.getheader("Content-Encoding"), "gzip")
        self.assertEqual(gzip.decompress(body), source)
        self.assertEqual(packed.getheader("Cache-Control"), "no-cache")  # always asks, so edits show at once
        tag = packed.getheader("ETag")
        same, body = get("/js/app.js", **zipped, **{"If-None-Match": tag})
        self.assertEqual((same.status, body), (304, b""))
        other, _ = get("/js/app.js", **zipped, **{"If-None-Match": '"something-else"'})
        self.assertEqual(other.status, 200)
        self.assertEqual(get("/nope.js")[0].status, 404)
        conn.close()
        conn.request("GET", "/api/tutor/status", headers=host)
        self.assertIn("no-store", conn.getresponse().getheader("Cache-Control"))
        conn.close()


if __name__ == "__main__":
    unittest.main(verbosity=1)
