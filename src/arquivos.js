// arquivos da pasta public: ficam na memória, comprimidos, e o celular só baixa de novo o que mudou
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };
const PUBLICO = path.join(__dirname, '..', 'public');
const arquivos = new Map();
for (const n of fs.readdirSync(PUBLICO, { recursive: true }).map(n => n.replace(/\\/g, '/'))) {
  const tipo = TIPOS[path.extname(n)];
  if (!tipo) continue;                          // só estes tipos podem ser baixados
  const inteiro = fs.readFileSync(path.join(PUBLICO, n));
  arquivos.set('/' + n, { tipo, inteiro, menor: n.endsWith('.png') ? null : zlib.gzipSync(inteiro, { level: 9 }),
    marca: `W/"${crypto.createHash('sha1').update(inteiro).digest('hex').slice(0, 16)}"` });      // muda quando o arquivo muda
}

function entregar(req, res) {
  const pedido = req.url.split('?')[0], a = arquivos.get(pedido === '/' ? '/index.html' : pedido);
  if (!a) { res.writeHead(404); return res.end(); }
  const topo = { 'Content-Type': a.tipo, 'Cache-Control': 'no-cache', ETag: a.marca, Vary: 'Accept-Encoding' };   // no-cache: sempre confere se mudou
  if (String(req.headers['if-none-match'] || '').includes(a.marca.slice(2))) { res.writeHead(304, topo); return res.end(); }
  const comprimir = a.menor && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (comprimir) topo['Content-Encoding'] = 'gzip';
  const corpo = comprimir ? a.menor : a.inteiro;
  res.writeHead(200, { ...topo, 'Content-Length': corpo.length });
  res.end(req.method === 'HEAD' ? undefined : corpo);
}

module.exports = { entregar };
