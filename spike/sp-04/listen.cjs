// Waits for measure.js to post, writes it to the file given, and exits. Gives up after 90 s.
const http = require('node:http');
const fs = require('node:fs');
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*' }).end();
    fs.writeFileSync(process.argv[2], body);
    console.log('MEASURE', body);
    process.exit(0);
  });
});
server.listen(8765, '127.0.0.1');
setTimeout(() => {
  console.log('MEASURE none');
  process.exit(0);
}, 90_000);
