// Jalankan: node index.js  (tanpa npm install)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.SERVER_PORT || process.env.PORT || 10717;

const PAGE = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Xrixz AI</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css">
</head>
<body>
<script src="js/build-ui.js"></script>
<script src="js/script.js"></script>
</body>
</html>
`;

const FILES = {
  '/css/style.css': 'text/css',
  '/js/build-ui.js': 'application/javascript',
  '/js/script.js': 'application/javascript'
};

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(PAGE);
  }
  if (!Object.hasOwn(FILES, url)) {
    res.writeHead(404);
    return res.end('Not found');
  }
  fs.readFile(path.join(__dirname, url), (err, data) => {
    if (err) { res.writeHead(500); return res.end('File hilang: ' + url); }
    res.writeHead(200, { 'Content-Type': FILES[url] + '; charset=utf-8' });
    res.end(data);
  });
}).listen(PORT, '0.0.0.0', () => console.log('Xrixz AI jalan di port ' + PORT));
