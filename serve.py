#!/usr/bin/env python3
"""
Minimal server for the SAT prep app.

The app needs an http:// origin: browsers block ES modules over file:// (CORS)
and treat file:// as an opaque origin, which makes IndexedDB unreliable or
unavailable. This uses only the standard library — no install step.

    python3 serve.py [port]

Then open http://localhost:8000. Apart from the tutor, nothing here talks to
the network; the server only reads files out of this folder.

The tutor (the "Ask tutor" panel) is the one exception. Its messages go to
/api/tutor/chat, and this server hands each one to tutor.py, which sends it to
Anthropic with your API key. The browser itself never contacts anything but
this server, and the key never leaves this machine except in that call. The
key lives outside the project, in ~/.sat-prep/anthropic-api-key, unless the
ANTHROPIC_API_KEY environment variable is set, which then wins.
"""

import http.server
import json
import os
import re
import socketserver
import subprocess
import sys
import threading

import tutor

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
ROOT = os.path.dirname(os.path.abspath(__file__))
TUTOR_SCRIPT = os.path.join(ROOT, "tutor.py")
KEY_FILE = os.environ.get("SAT_TUTOR_KEY_FILE") or os.path.join(
    os.path.expanduser("~"), ".sat-prep", "anthropic-api-key")
FAKE = os.environ.get("SAT_TUTOR_FAKE") == "1"

MAX_CHAT_BODY = 16 * 1024 * 1024  # room for a few figures and a screenshot
MAX_SMALL_BODY = 16 * 1024
CHAT_TIMEOUT = 300
KEY_SHAPE = re.compile(r"[A-Za-z0-9_\-]{20,300}")


def tutor_python():
    """The project's .venv has the anthropic package; fall back to this Python."""
    for rel in (("Scripts", "python.exe"), ("bin", "python")):
        path = os.path.join(ROOT, ".venv", *rel)
        if os.path.isfile(path):
            return path
    return sys.executable


_sdk_found = False


def sdk_available():
    """Whether tutor.py's Python can import anthropic. Rechecked until it can."""
    global _sdk_found
    if not _sdk_found:
        try:
            done = subprocess.run([tutor_python(), "-c", "import anthropic"], capture_output=True, timeout=30)
            _sdk_found = done.returncode == 0
        except (OSError, subprocess.TimeoutExpired):
            _sdk_found = False
    return _sdk_found


def read_key():
    """(key, where it came from) or (None, None)."""
    env = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    if env:
        return env, "env"
    try:
        with open(KEY_FILE, encoding="utf-8") as fh:
            key = fh.read().strip()
        if key:
            return key, "file"
    except OSError:
        pass
    return None, None


def save_key(key):
    os.makedirs(os.path.dirname(KEY_FILE), exist_ok=True)
    # Readable by this user only (the permission bits matter on macOS and Linux;
    # on Windows the user's profile folder is already private).
    fd = os.open(KEY_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        fh.write(key + "\n")


def child_env(key):
    env = dict(os.environ)
    env["PYTHONIOENCODING"] = "utf-8"
    env["PYTHONUNBUFFERED"] = "1"
    if key:
        env["ANTHROPIC_API_KEY"] = key
    return env


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # No caching, so an edited question bank shows up on reload.
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    # ------------------------------------------------------------ routing

    def do_GET(self):
        if self.path.split("?")[0].startswith("/api/"):
            self.api("GET")
        else:
            super().do_GET()

    def do_HEAD(self):
        if self.path.split("?")[0].startswith("/api/"):
            self.send_json(405, {"error": "Not allowed."})
        else:
            super().do_HEAD()

    def do_POST(self):
        self.api("POST")

    def do_DELETE(self):
        self.api("DELETE")

    def api(self, method):
        path = self.path.split("?")[0]
        problem = self.reject_reason(method)
        if problem:
            self.send_json(403, {"error": problem})
            return
        routes = {
            ("GET", "/api/tutor/status"): self.tutor_status,
            ("POST", "/api/tutor/key"): self.tutor_save_key,
            ("DELETE", "/api/tutor/key"): self.tutor_delete_key,
            ("POST", "/api/tutor/chat"): self.tutor_chat,
        }
        handler = routes.get((method, path))
        if handler:
            handler()
        else:
            self.send_json(404, {"error": "Not found."})

    def reject_reason(self, method):
        """Only this app, loaded from this server, may use the API.

        The Host check stops DNS rebinding; the Origin and Content-Type checks
        stop another website from posting to localhost from the student's
        browser (a cross-site form can't send application/json).
        """
        port = self.server.server_address[1]
        hosts = {f"localhost:{port}", f"127.0.0.1:{port}"}
        if (self.headers.get("Host") or "").lower() not in hosts:
            return "Wrong host."
        origin = self.headers.get("Origin")
        if origin is not None and origin.lower() not in {"http://" + h for h in hosts}:
            return "Cross-site requests are not allowed."
        if method != "GET":
            if origin is None:
                return "Missing Origin header."
            if self.headers.get_content_type() != "application/json":
                return "Send JSON."
        return None

    # ------------------------------------------------------------ helpers

    def send_json(self, status, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self, limit):
        """The request body as a dict, or None after sending an error."""
        try:
            length = int(self.headers.get("Content-Length") or "")
        except ValueError:
            self.send_json(411, {"error": "Missing Content-Length."})
            return None
        if length < 0 or length > limit:
            self.send_json(413, {"error": "The request is too large."})
            return None
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            self.send_json(400, {"error": "The request was not valid JSON."})
            return None
        if not isinstance(data, dict):
            self.send_json(400, {"error": "The request was not understood."})
            return None
        return data

    # ------------------------------------------------------------ the tutor

    def tutor_status(self):
        _, source = read_key()
        sdk = True if FAKE else sdk_available()
        self.send_json(200, {
            "ok": True,
            "model": tutor.MODEL,
            "sdk": sdk,
            "key": source,
            # Shown in the panel, which a screen share can capture, so no user name in it.
            "keyFile": KEY_FILE.replace(os.path.expanduser("~"), "~", 1),
            "fake": FAKE,
            "ready": FAKE or bool(sdk and source),
        })

    def tutor_save_key(self):
        data = self.read_json(MAX_SMALL_BODY)
        if data is None:
            return
        key = str(data.get("key") or "").strip()
        if not KEY_SHAPE.fullmatch(key):
            self.send_json(400, {"error": "That doesn't look like an API key. Copy the whole key, starting with sk-ant-."})
            return
        verified = False
        if FAKE:
            verified = True
        elif sdk_available():
            try:
                done = subprocess.run([tutor_python(), TUTOR_SCRIPT, "check"], capture_output=True,
                                      timeout=60, env=child_env(key), cwd=ROOT)
                result = json.loads(done.stdout.decode("utf-8").strip().splitlines()[-1])
            except (OSError, subprocess.TimeoutExpired, ValueError, IndexError):
                result = {"ok": False, "message": "Couldn't check the key. Try again."}
            if not result.get("ok"):
                self.send_json(400, {"error": result.get("message") or "Anthropic didn't accept that key."})
                return
            verified = True
        try:
            save_key(key)
        except OSError as exc:
            self.send_json(500, {"error": f"Couldn't save the key: {exc.strerror or exc}"})
            return
        _, source = read_key()
        self.send_json(200, {"ok": True, "verified": verified, "key": source})

    def tutor_delete_key(self):
        if self.read_json(MAX_SMALL_BODY) is None:
            return
        try:
            os.remove(KEY_FILE)
        except FileNotFoundError:
            pass
        except OSError as exc:
            self.send_json(500, {"error": f"Couldn't remove the key: {exc.strerror or exc}"})
            return
        _, source = read_key()
        self.send_json(200, {"ok": True, "key": source})

    def tutor_chat(self):
        data = self.read_json(MAX_CHAT_BODY)
        if data is None:
            return
        key, _ = read_key()
        if not FAKE:
            if not sdk_available():
                self.send_json(503, {"error": "The tutor needs the anthropic package. See the README section on the tutor."})
                return
            if not key:
                self.send_json(400, {"error": "No API key is set. Add one in the tutor panel."})
                return
        try:
            proc = subprocess.Popen([tutor_python(), TUTOR_SCRIPT, "chat"], stdin=subprocess.PIPE,
                                    stdout=subprocess.PIPE, env=child_env(key), cwd=ROOT)
        except OSError as exc:
            self.send_json(500, {"error": f"Couldn't start the tutor: {exc}"})
            return
        timer = threading.Timer(CHAT_TIMEOUT, proc.kill)
        timer.start()
        try:
            # tutor.py reads all of stdin before it writes anything, so this can't deadlock.
            proc.stdin.write(json.dumps(data).encode("utf-8"))
            proc.stdin.close()

            self.send_response(200)
            self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            finished = False
            for line in proc.stdout:
                self.wfile.write(line)
                self.wfile.flush()
                if b'"t": "done"' in line or b'"t": "error"' in line:
                    finished = True
            proc.wait(timeout=10)
            if not finished:
                self.wfile.write(json.dumps({"t": "error", "message": "The tutor stopped unexpectedly."}).encode() + b"\n")
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass  # the student pressed Stop or closed the page
        except subprocess.TimeoutExpired:
            pass
        finally:
            timer.cancel()
            if proc.poll() is None:
                proc.kill()
            proc.wait()


class Server(socketserver.ThreadingMixIn, socketserver.TCPServer):
    # A page load asks for dozens of modules at once. One thread and the
    # default backlog of 5 made the OS refuse some of those connections, and a
    # module that fails to load leaves the app blank.
    daemon_threads = True
    request_queue_size = 128
    # On Windows this flag lets a second server bind the same port and take
    # some of the requests; elsewhere it only avoids "address in use" on restart.
    allow_reuse_address = os.name != "nt"


if __name__ == "__main__":
    with Server(("127.0.0.1", PORT), Handler) as httpd:
        print(f"Digital SAT Prep running at http://localhost:{PORT}")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")
