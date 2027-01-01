/* Serves build/ the way netlify.toml does: same security headers, same fallback to index.html. */
const fs = require('fs'), http = require('http'), path = require('path');
const root = path.resolve(__dirname, '..', process.env.BUILD_DIR || 'build');
const toml = fs.readFileSync(path.join(__dirname, '../netlify.toml'), 'utf8');
const headers = {};
[...toml.split('[headers.values]')[1].matchAll(/^\s+([\w-]+) = "(.+)"$/gm)].forEach(m => { headers[m[1]] = m[2]; });
// Sign-in tests talk to services on this machine, which the published policy rightly blocks
if (process.env.LOCAL_SERVICES) headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace('connect-src', `connect-src ${process.env.LOCAL_SERVICES}`);
const types = { '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  const wanted = path.normalize(path.join(root, decodeURIComponent(req.url.split('?')[0])));
  const file = wanted.startsWith(root) && fs.existsSync(wanted) && fs.statSync(wanted).isFile() ? wanted : path.join(root, 'index.html');
  // Safari probes the continuous chapter recording with a byte-range request.
  if (file.endsWith('.mp3')) {
    const size = fs.statSync(file).size;
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    res.setHeader('Accept-Ranges', 'bytes');
    if (range) {
      const start = Number(range[1]), end = Math.min(size - 1, range[2] ? Number(range[2]) : size - 1);
      if (start > end) { res.writeHead(416, { 'Content-Range': 'bytes */' + size }); res.end(); return; }
      res.writeHead(206, { ...headers, 'Content-Type': 'audio/mpeg', 'Content-Length': end - start + 1,
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size });
      fs.createReadStream(file, { start, end }).pipe(res); return;
    }
    res.setHeader('Content-Length', size);
  }
  res.writeHead(200, { ...headers, 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(Number(process.env.PORT) || 4173);
