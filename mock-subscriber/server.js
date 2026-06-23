import http from 'http';

const PORT = 5001;

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/deliver')) {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      const url = new URL(req.url, `http://localhost:${PORT}`);
      const fail = url.searchParams.get('fail');

      if (fail === '1') {
        console.log('Mock-подписчик: возвращаем ошибку 500');
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Симуляция ошибки' }));
      } else {
        console.log('Mock-подписчик: получен webhook', body);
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
  console.log(`Mock-подписчик запущен на http://localhost:${PORT}/deliver`);
  console.log(`Тест ретраев: curl "http://localhost:${PORT}/deliver?fail=1"`);
});
