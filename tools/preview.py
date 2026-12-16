"""Local layout harness. The test page is never added to the hosting bundle."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

BASE = Path(__file__).resolve().parent.parent / "public"


class Preview(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.headers.get("Host") != "127.0.0.1:8774":
            return self.send_error(403)
        path = urlsplit(self.path).path
        if path not in ("/mobile", "/tablet"):
            return super().do_GET()
        widths = [320, 390, 430] if path == "/mobile" else [768, 600]
        page = """<!doctype html><html><meta charset="utf-8"><title>Parchi · Layout check</title>
        <style>body{margin:0;background:#d9e5e3;display:flex;justify-content:safe center;font:14px Segoe UI;color:#224941}
        main{display:flex;width:max-content;gap:16px;transform-origin:top left}
        div{flex:none;margin-top:4px}iframe{display:block;border:0;background:white;margin-top:4px;box-shadow:0 2px 7px #0002}
        </style><body><section><main>"""
        for w in widths:
            page += f'<div>{w} px<iframe title="Parchi at {w} pixels" width="{w}" height="840" src="/"></iframe></div>'
        data = (
            page
            + """</main></section><script>
        const tray=document.querySelector('section'), row=tray.firstChild;
        function fit(){
          const scale=Math.max(.55,Math.min(1,(innerWidth-22)/row.offsetWidth,(innerHeight-6)/row.offsetHeight));
          row.style.transform='scale('+scale+')';
          tray.style.width=Math.ceil(row.offsetWidth*scale)+'px';
          tray.style.height=Math.ceil(row.offsetHeight*scale)+'px';
          tray.style.overflow='hidden';
        }
        fit();addEventListener('resize',fit);
        </script></body></html>"""
        ).encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    print("Local web and viewport preview http://127.0.0.1:8774/mobile")
    try:
        ThreadingHTTPServer(
            ("127.0.0.1", 8774), partial(Preview, directory=str(BASE))
        ).serve_forever()
    except KeyboardInterrupt:
        pass
