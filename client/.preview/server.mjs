import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(".preview");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

http
  .createServer((request, response) => {
    const pathname = decodeURIComponent((request.url || "/").split("?")[0]);
    let file = path.join(root, pathname === "/" ? "index.html" : pathname);

    if (!file.startsWith(root)) {
      response.writeHead(403);
      response.end("Forbidden");
      return;
    }

    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(root, "index.html");
    }

    response.writeHead(200, {
      "content-type": types[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    fs.createReadStream(file).pipe(response);
  })
  .listen(4173, "127.0.0.1", () => {
    console.log("Preview server on http://127.0.0.1:4173");
  });
