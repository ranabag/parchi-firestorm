"""Parchi desktop voice service. No remote APIs or saved conversation logs."""

import argparse
import json
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from .speech import Speech

SERVER = Path(__file__).resolve().parent
PUBLIC = SERVER.parent / "public"

# Both editions share one frontend. On localhost, speech uses the offline adapter.
FILES = {
    "/": PUBLIC / "index.html",
    "/audio.js": SERVER / "local.js",
    "/recorder.js": SERVER / "recorder.js",
}
for name in (
    "app.js",
    "logic.js",
    "style.css",
    "cover.png",
    "intent.js",
    "trained.js",
    "questions.js",
    "clips.js",
):
    FILES["/" + name] = PUBLIC / name
for language in ("en", "hi"):
    for number in range(6):
        clip = f"samples/{language}-{number}.wav"
        FILES["/" + clip] = PUBLIC / clip
MIME = {
    "html": "text/html; charset=utf-8",
    "css": "text/css",
    "js": "text/javascript; charset=utf-8",
    "png": "image/png",
}
MIME["wav"] = "audio/wav"
voice = Speech()
capacity = threading.BoundedSemaphore(3)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(35)

    def reply(self, data, status=200, mime="application/json"):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False).encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.send_header(
                "Cache-Control", "private, max-age=600" if mime == "image/png" else "no-store"
            )
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Permissions-Policy", "microphone=(self), camera=(), geolocation=()")
            self.send_header(
                "Content-Security-Policy",
                "default-src 'self'; script-src 'self'; style-src 'self'; media-src 'self' blob:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
            )
            self.end_headers()
            self.wfile.write(data)
        except (ConnectionError, TimeoutError):
            pass

    def local(self):
        return self.headers.get("Host") == self.server.host

    def do_GET(self):
        if not self.local():
            return self.reply({}, 403)
        path = urlsplit(self.path).path
        if path == "/api/status":
            return self.reply(
                {
                    "app": "Parchi",
                    "state": voice.status,
                    "voices": {"en": "en-IN female", "hi": "hi-IN female"},
                }
            )
        if path not in FILES:
            return self.reply({}, 404)
        f = FILES[path]
        if not f.is_file():
            return self.reply({}, 404)
        self.reply(f.read_bytes(), mime=MIME[f.suffix[1:]])

    def do_POST(self):
        if (
            not self.local()
            or self.headers.get("Origin") != "http://" + self.server.host
            or self.headers.get("X-Parchi") != "1"
        ):
            return self.reply({}, 403)
        if self.path not in ("/api/hear", "/api/say"):
            return self.reply({}, 404)
        if voice.status != "ready":
            return self.reply({"error": "Voice engine is not ready."}, 503)
        if not capacity.acquire(False):
            return self.reply({"error": "Try again shortly."}, 429)
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not 1 <= n <= (800000 if self.path == "/api/hear" else 4096):
                return self.reply({}, 413)
            body = self.rfile.read(n)
            lang = self.headers.get("X-Language", "en")
            if self.path == "/api/hear":
                self.reply(voice.hear(body, lang))
            else:
                self.reply(voice.say(body.decode("utf-8"), lang), mime="audio/wav")
        except (ValueError, UnicodeError):
            self.reply({"error": "Could not read that input."}, 400)
        except Exception as exc:  # noqa: BLE001 - native model errors must stay out of HTTP responses.
            print("Voice call failed:", type(exc).__name__, flush=True)
            self.reply({"error": "Voice processing failed."}, 500)
        finally:
            capacity.release()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--open", action="store_true")
    parser.add_argument("--port", type=int, default=8773)
    args = parser.parse_args()
    try:
        serv = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    except OSError:
        import urllib.request

        url = f"http://127.0.0.1:{args.port}"
        try:
            with urllib.request.urlopen(url + "/api/status", timeout=2) as r:
                reuse = json.load(r).get("app") == "Parchi"
        except (OSError, ValueError, AttributeError):
            reuse = False
        if reuse:
            if args.open:
                webbrowser.open(url)
            print("Parchi is already running at", url)
            return
        serv = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    serv.host = "127.0.0.1:" + str(serv.server_port)
    url = "http://" + serv.host + "/"
    print(
        "Parchi  /  Team firestorm\n" + url + "\nKeep this window open. Press Ctrl+C to quit.",
        flush=True,
    )
    threading.Thread(target=voice.load, daemon=True).start()
    if args.open:
        webbrowser.open(url)
    try:
        serv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        serv.server_close()


if __name__ == "__main__":
    main()
