#!/usr/bin/env python3
"""Servidor de desenvolvimento com live reload (só stdlib).

- Serve a pasta ROOT.
- Injeta um script de live reload em todo .html servido.
- Troca o script remoto (githack) pelo script-do-link.js local,
  a menos que a URL tenha ?remote.
- Recarrega o navegador quando qualquer arquivo da pasta muda.
"""
import os
import sys
import time
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlsplit, parse_qs

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 5500
HOST = sys.argv[3] if len(sys.argv) > 3 else "127.0.0.1"
REMOTE_SCRIPT = "https://raw.githack.com/brendonrcc/CFOClassJS/main/script.js"
LOCAL_SCRIPT = "/script.js"


def pick_index():
    """Pagina inicial: usa a passada por arg, senao a unica .html da pasta."""
    if len(sys.argv) > 4:
        return sys.argv[4]
    htmls = sorted(f for f in os.listdir(ROOT) if f.lower().endswith(".html"))
    for pref in ("central-aplicacao.html", "central-aulas-pagina-inicial.html"):
        if pref in htmls:
            return pref
    return htmls[0] if htmls else "index.html"


INDEX = pick_index()
# So troca o script remoto pelo local se o arquivo local existir neste repo.
# Como o bug esta no HTML e o script.js fica remoto, por padrao NAO troca.
SWAP_SCRIPT = os.path.isfile(os.path.join(ROOT, LOCAL_SCRIPT.lstrip("/")))

RELOAD_SNIPPET = b"""
<script>
(function () {
  var es = new EventSource('/__livereload');
  es.onmessage = function (e) { if (e.data === 'reload') location.reload(); };
  console.log('[live reload] conectado');
})();
</script>
"""

# Shim de login de dev: ativa com ?as=NICK na URL.
# Intercepta SO as duas chamadas de validacao (/forum e a planilha de
# autorizacao) para fingir que voce esta logado e autorizado no forum.
# Todo o resto (aulas, ranking, avisos) continua usando os dados reais.
AUTH_GID = "1512246214"
DEV_LOGIN_SHIM = ("""
<script>
(function () {
  var qs = new URLSearchParams(location.search);
  var nick = qs.get('as');
  if (!nick) return; // sem ?as= -> comportamento normal (valida no forum de verdade)
  var role = qs.get('role') || 'Comandante (DEV)';
  var AUTH_GID = '__AUTH_GID__';
  console.log('%c[DEV LOGIN] entrando como ' + nick + ' (' + role + ')',
              'color:#fbbf24;font-weight:bold');
  try {
    localStorage.setItem('cfo_user', JSON.stringify({ nickname: nick, role: role }));
  } catch (e) {}
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = (typeof input === 'string') ? input
            : (input && input.url) ? input.url : '';
    var path = url;
    try { path = new URL(url, location.href).pathname; } catch (e) {}
    // 1) sessao do forum: devolve o username fingido
    if (path === '/forum' || path.endsWith('/forum')) {
      var html = '<script>_userdata["username"]="' + nick + '";<\\/script>';
      return Promise.resolve(new Response(html, {
        status: 200, headers: { 'Content-Type': 'text/html' }
      }));
    }
    // 2) planilha de autorizacao: devolve uma linha "cargo<TAB>nick"
    if (url.indexOf('gid=' + AUTH_GID) !== -1) {
      var tsv = role + '\\t' + nick;
      return Promise.resolve(new Response(tsv, {
        status: 200, headers: { 'Content-Type': 'text/plain' }
      }));
    }
    return realFetch(input, init);
  };
})();
</script>
""").replace("__AUTH_GID__", AUTH_GID).encode()

version = 0
cond = threading.Condition()


def snapshot():
    state = {}
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        for f in filenames:
            p = os.path.join(dirpath, f)
            try:
                state[p] = os.stat(p).st_mtime_ns
            except OSError:
                pass
    return state


def watcher():
    global version
    last = snapshot()
    while True:
        time.sleep(0.4)
        cur = snapshot()
        if cur != last:
            last = cur
            with cond:
                version += 1
                cond.notify_all()
            print(f"[live reload] mudança detectada -> recarregando ({time.strftime('%H:%M:%S')})", flush=True)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path == "/__livereload":
            return self.serve_events()
        if url.path == "/":
            self.send_response(302)
            self.send_header("Location", "/" + INDEX)
            self.end_headers()
            return
        if url.path.endswith(".html"):
            return self.serve_html(url)
        return super().do_GET()

    def serve_html(self, url):
        path = self.translate_path(url.path)
        try:
            with open(path, "rb") as fh:
                body = fh.read()
        except OSError:
            return self.send_error(404)
        if SWAP_SCRIPT and "remote" not in parse_qs(url.query, keep_blank_values=True):
            body = body.replace(REMOTE_SCRIPT.encode(), LOCAL_SCRIPT.encode())
        head = body.lower().find(b"</head>")
        if head != -1:
            body = body[:head] + DEV_LOGIN_SHIM + body[head:]
        idx = body.lower().rfind(b"</body>")
        body = body[:idx] + RELOAD_SNIPPET + body[idx:] if idx != -1 else body + RELOAD_SNIPPET
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def serve_events(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Connection", "keep-alive")
        self.end_headers()
        with cond:
            seen = version
        try:
            self.wfile.write(b": ok\n\n")
            self.wfile.flush()
            while True:
                with cond:
                    cond.wait(timeout=15)
                    cur = version
                if cur != seen:
                    seen = cur
                    self.wfile.write(b"data: reload\n\n")
                else:
                    self.wfile.write(b": ping\n\n")
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass


if __name__ == "__main__":
    threading.Thread(target=watcher, daemon=True).start()
    ThreadingHTTPServer.daemon_threads = True
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Servindo {ROOT}", flush=True)
    print(f"Abra: http://localhost:{PORT}/{INDEX}", flush=True)
    srv.serve_forever()
