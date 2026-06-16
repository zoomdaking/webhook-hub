import http from 'http';

const PORT = 5001;

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/deliver') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const url = new URL(req.url, `http://localhost:${PORT}`);
      const fail = url.searchParams.get('fail');

      if (fail === '1') {
        console.log('Mock subscriber: returning 500 error');
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Simulated failure' }));
      } else {
        console.log('Mock subscriber: received webhook', body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok' }));
      }
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(PORT, () => {
  console.log(`Mock subscriber running on http://localhost:${PORT}/deliver`);
  console.log(`Test retries: curl "http://localhost:${PORT}/deliver?fail=1"`);
});
