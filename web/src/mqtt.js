/* Just enough of MQTT 3.1.1 to listen to one topic at a time over a web socket. It never publishes.
   Written by hand so the page needs no library. */
const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
export function packet(type, body) { const out = [type]; let n = body.length; do { let b = n % 128; n = n >> 7; if (n) b |= 128; out.push(b); } while (n); return new Uint8Array([...out, ...body]); }
export const connectPacket = id => packet(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str(id)]);
export const subscribePacket = (n, topics) => packet(0x82, [n >> 8, n & 255, ...topics.flatMap(t => [...str(t), 0])]);
export const pingPacket = () => new Uint8Array([0xC0, 0]);

/** Collects bytes and hands back whole packets. Web sockets may split or join them. */
export function reader() {
  let buf = new Uint8Array(0);
  return chunk => {
    const all = new Uint8Array(buf.length + chunk.length); all.set(buf); all.set(chunk, buf.length); buf = all;
    const out = [];
    for (;;) {
      let len = 0, mul = 1, i = 1, b;
      do { if (i >= buf.length) return out; b = buf[i++]; len += (b & 127) * mul; mul *= 128; if (i > 5) throw new Error('Bad packet length'); } while (b & 128);
      if (buf.length < i + len) return out;
      out.push({ type: buf[0] >> 4, flags: buf[0] & 15, body: buf.slice(i, i + len) }); buf = buf.slice(i + len);
    }
  };
}
export function message(p) { const n = p.body[0] << 8 | p.body[1], q = p.flags >> 1 & 3, at = 2 + n + (q ? 2 : 0); return { topic: dec.decode(p.body.slice(2, 2 + n)), text: dec.decode(p.body.slice(at)) }; }

/** Listen to a few topics. Returns a function that hangs up. It does not reconnect by itself. */
export function listen(url, topics, onMessage, onState = () => {}) {
  const ws = new WebSocket(url, 'mqtt'); ws.binaryType = 'arraybuffer';
  const read = reader(); let ping, done = false;
  const end = why => { if (done) return; onState(why); stop(); }, late = setTimeout(() => end('closed'), 15e3);     // a feed that never says hello is closed
  const stop = () => { done = true; clearTimeout(late); clearInterval(ping); if (ws.readyState < 2) ws.close(); };
  ws.onopen = () => ws.send(connectPacket('Asteria-' + crypto.randomUUID()));
  ws.onmessage = e => { try { hear(e); } catch { end('closed'); } };                             // nonsense on the line
  const hear = e => {
    for (const p of read(new Uint8Array(e.data))) {
      if (p.type === 2) { if (p.body[1]) { end('refused'); return; } clearTimeout(late); ws.send(subscribePacket(1, topics)); ping = setInterval(() => ws.send(pingPacket()), 45e3); onState('live'); }
      if (p.type === 3) { const m = message(p); let data; try { data = JSON.parse(m.text); } catch { continue; } onMessage(m.topic, data); }
    }
  };
  ws.onclose = () => end('closed');
  return stop;
}
