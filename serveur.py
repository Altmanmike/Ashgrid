# Petit serveur local sans cache (les modifications de la carte sont prises en compte à chaque rechargement).
import http.server, socketserver, os, webbrowser

PORT = 8765
os.chdir(os.path.dirname(os.path.abspath(__file__)))

class SansCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

SansCache.extensions_map['.js'] = 'text/javascript'
with socketserver.TCPServer(('127.0.0.1', PORT), SansCache) as httpd:
    url = f'http://127.0.0.1:{PORT}/index.html'
    print('ASHGRID tourne sur', url, '- fermez cette fenêtre pour arrêter.')
    webbrowser.open(url)
    httpd.serve_forever()
