/* Serves build/ the way netlify.toml does: same security headers, same fallback to index.html. */
const fs = require('fs'), http = require('http'), path = require('path');
const root = path.resolve(__dirname, '..', process.env.BUILD_DIR || 'build');
const toml = fs.readFileSync(path.join(__dirname, '../netlify.toml'), 'utf8');
const headers = {};
[...toml.split('[headers.values]')[1].matchAll(/^\s+([\w-]+) = "(.+)"$/gm)].forEach(m => { headers[m[1]] = m[2]; });
// Sign-in tests talk to services on this machine, which the published policy rightly blocks
if (process.env.LOCAL_SERVICES) headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace('connect-src', `connect-src ${process.env.LOCAL_SERVICES}`);
const types = { '.mp3': 'audio/mpeg', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  const wanted = path.normalize(path.join(root, decodeURIComponent(req.url.split('?')[0])));
  const file = wanted.startsWith(root) && fs.existsSync(wanted) && fs.statSync(wanted).isFile() ? wanted : path.join(root, 'index.html');
  res.writeHead(200, { ...headers, 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(Number(process.env.PORT) || 4173);
