#!/usr/bin/env python3
"""
Minimal static server for the SAT prep app.

The app needs an http:// origin: browsers block ES modules over file:// (CORS)
and treat file:// as an opaque origin, which makes IndexedDB unreliable or
unavailable. This uses only the standard library — no install step.

    python3 serve.py [port]

Then open http://localhost:8000. Nothing here talks to the network; the server
only reads files out of this folder.
"""

import http.server
import os
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # No caching, so an edited question bank shows up on reload.
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))


class Server(socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    with Server(("127.0.0.1", PORT), Handler) as httpd:
        print(f"Digital SAT Prep running at http://localhost:{PORT}")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")
