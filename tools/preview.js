/* Vista previa local del sitio, igual que en Netlify (las rutas /en/, /css/… funcionan).
 * Uso:  cd tools && npm run preview   →   abrir http://localhost:8080
 * Sin dependencias. Ctrl+C para cortar. */
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 8080;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".webp": "image/webp",
  ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".svg": "image/svg+xml" };

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(ROOT, p);
  const send = (code, f) => { res.writeHead(code, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); };
  if (!file.startsWith(ROOT + path.sep) || /[\\/](tools|\.git)[\\/]/.test(file) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    return send(404, path.join(ROOT, "404.html"));
  }
  send(200, file);
}).listen(PORT, "127.0.0.1", () => console.log(`Vista previa en http://localhost:${PORT}  (Ctrl+C para cortar)`));
