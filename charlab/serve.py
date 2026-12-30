"""Character lab dev server (development only, never deployed).

Serves the project root so lab pages can read references/, exhibition/ and charlab/,
and accepts two POST endpoints from lab pages:
  /log            append text to charlab/work/log.txt (so headless runs can report)
  /save?path=...  write the request body to a file under charlab/out/ or exhibition/models/
Run from anywhere:  python charlab/serve.py  (port 8061)
"""
import http.server, os, sys, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOWED = [os.path.join(ROOT, 'charlab', 'out'), os.path.join(ROOT, 'exhibition', 'models'), os.path.join(ROOT, 'charlab', 'work')]
LOG = os.path.join(ROOT, 'charlab', 'work', 'log.txt')


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *a):
        pass

    def do_POST(self):
        url = urllib.parse.urlparse(self.path)
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if url.path == '/log':
            os.makedirs(os.path.dirname(LOG), exist_ok=True)
            with open(LOG, 'a', encoding='utf-8') as f:
                f.write(body.decode('utf-8', 'replace') + '\n')
            return self._ok()
        if url.path == '/save':
            rel = urllib.parse.parse_qs(url.query).get('path', [''])[0]
            target = os.path.abspath(os.path.join(ROOT, rel))
            if not any(target.startswith(a + os.sep) for a in ALLOWED):
                self.send_error(403, 'path not allowed'); return
            os.makedirs(os.path.dirname(target), exist_ok=True)
            with open(target, 'wb') as f:
                f.write(body)
            return self._ok()
        self.send_error(404)

    def _ok(self):
        self.send_response(200); self.send_header('Content-Length', '2'); self.end_headers(); self.wfile.write(b'ok')


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8061
    http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
