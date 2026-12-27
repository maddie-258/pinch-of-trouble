// Helper servers for linking two computers. "stun" tells each computer its own outside address;
// "turn" is the relay that passes the game and voice along (still encrypted) when a direct link is blocked.
// The relay login has to ship with the page, so treat it as public: if it is misused, make a new one and replace it here.
export const RELAY = { host: 'free.expressturn.com:3478', user: '000000002113755042', pass: 'iqd+8ZYlXZ8OTIk/54Fnq8I2MqQ=', tls: false }; // public by design: every player's browser needs it. Used up? Make new ones at expressturn.com

const FIND = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const LIBRARY = { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }; // PeerJS's shared relay, only until ours is set

export function relayServers(r = RELAY) {
  if (!r) return [LIBRARY];
  const [host, port = '3478'] = r.host.split(':'), urls = [`turn:${host}:${port}?transport=udp`, `turn:${host}:${port}?transport=tcp`];
  if (r.tls) urls.push(`turns:${host}:443?transport=tcp`); // looks like ordinary web traffic, for strict networks
  return [{ urls, username: r.user, credential: r.pass }];
}

export function options(search = location.search, hostname = location.hostname) {
  const q = new URLSearchParams(search), local = /^(localhost|127\.0\.0\.1)$/.test(hostname), policy = q.get('route') === 'relay' ? { iceTransportPolicy: 'relay' } : {}; // ?route=relay: refuse direct links, to test the relay
  if (local && q.get('broker')) { // automated tests: everything on this machine
    const turn = q.get('turn') ? [{ urls: `turn:127.0.0.1:${+q.get('turn')}?transport=udp`, username: 'test', credential: q.get('turnpass') || 'test' }] : [];
    return { host: hostname, port: +q.get('broker'), path: '/', secure: false, config: { iceServers: turn, ...policy } };
  }
  return { config: { iceServers: [...FIND, ...relayServers()], sdpSemantics: 'unified-plan', ...policy } };
}
