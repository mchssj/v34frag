// Supabase falso para probar el reporter en CSSO sin tocar la base real.
// Uso: node mock_supabase.mjs <carpeta de salida> [puerto]
// En el servidor: csstv_api_url "http://127.0.0.1:<puerto>/rest/v1/rpc/ingest_server_chunk", csstv_send "1",
// y cualquier csstv_api_key / csstv_server_token que no esté vacío.
// csstv_license responde ok; ingest_server_chunk guarda cada parte en <salida>/<n>_ingest.json y
// devuelve un UUID; las demás RPC devuelven null. Todo pedido queda en <salida>/pedidos.log.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import dgram from 'node:dgram';

const out = process.argv[2];
const port = Number(process.argv[3] || 8787);
if (!out) {
  console.error('Falta la carpeta de salida');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });
let n = 0;

http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks).toString('utf8');
    const rpc = (req.url.match(/\/rpc\/([a-z_]+)/) || [, req.url])[1];
    n++;
    fs.appendFileSync(path.join(out, 'pedidos.log'), `${new Date().toISOString()} ${req.method} ${rpc} ${body.length} bytes\n`);
    let reply = 'null';
    if (rpc === 'csstv_license') reply = JSON.stringify({ ok: true, server_id: '', name: 'Prueba CSSO', expires_at: null });
    else if (rpc === 'ingest_server_chunk') {
      fs.writeFileSync(path.join(out, `${String(n).padStart(4, '0')}_ingest.json`), body);
      reply = '"00000000-0000-4000-8000-000000000000"';
    }
    console.log(`${req.method} ${rpc} ${body.length} bytes`);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(reply);
  });
}).listen(port, '127.0.0.1', () => console.log(`Supabase falso en http://127.0.0.1:${port}`));

// Relay del HUD falso (opcional): node mock_supabase.mjs <salida> <puerto> <puerto UDP>
// En el servidor: csstv_hud_host "127.0.0.1", csstv_hud_port "<puerto UDP>", csstv_hud_key "prueba".
// Guarda cada paquete en <salida>/hud.log (una línea por paquete, cortada a 200 caracteres).
const udpPort = Number(process.argv[4] || 0);
if (udpPort) {
  const sock = dgram.createSocket('udp4');
  sock.on('message', (msg) => fs.appendFileSync(path.join(out, 'hud.log'), msg.toString('utf8').slice(0, 200).replace(/\n/g, ' ') + '\n'));
  sock.bind(udpPort, '127.0.0.1', () => console.log(`Relay del HUD falso en udp://127.0.0.1:${udpPort}`));
}
