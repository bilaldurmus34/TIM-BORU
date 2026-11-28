const http = require('http');
const { WebSocketServer } = require('ws');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('TIM-BORU Otoriter Battle Royale Sunucusu Aktif');
});

const wss = new WebSocketServer({ server });
const players = new Map();
let zoneRadius = 2200;

setInterval(() => {
  if (players.size >= 2 && zoneRadius > 140) zoneRadius -= 4;
  const snapshot = JSON.stringify({
    type: 'world_state',
    alive: players.size,
    zoneRadius,
    players: Array.from(players.values())
  });
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(snapshot);
  }
}, 100);

wss.on('connection', (ws) => {
  const id = Math.random().toString(36).slice(2, 9);
  players.set(id, { id, x: -1600, y: 5, z: -180, yaw: 0, hp: 100, lastTs: Date.now() });

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      const p = players.get(id);
      if (!p) return;

      if (msg.type === 'move') {
        const now = Date.now();
        const dt = (now - p.lastTs) / 1000;
        const dist = Math.hypot(msg.x - p.x, msg.z - p.z);
        if (dt > 0 && dist / dt > 45) return; // Speedhack koruması
        p.x = msg.x;
        p.y = msg.y;
        p.z = msg.z;
        p.yaw = msg.yaw;
        p.lastTs = now;
      }
    } catch (_) {}
  });

  ws.on('close', () => players.delete(id));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`TIM-BORU Sunucu Port: ${PORT}`));
