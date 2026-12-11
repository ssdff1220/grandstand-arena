import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:http';
import {once} from 'node:events';
import test from 'node:test';
import {createVenueRoomHandler} from '../venue-rooms.mjs';

async function startServer(t) {
  const handle = createVenueRoomHandler();
  const server = createServer((req, res) => handle(req, res, new URL(req.url, 'http://localhost')));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = `http://127.0.0.1:${server.address().port}/arena-room/`;
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });

  return async function connect(capacity, theme, {status = 200, session = randomBytes(16).toString('hex')} = {}) {
    const query = new URLSearchParams({capacity, session});
    if (theme !== undefined) query.set('theme', theme);
    const controller = new AbortController();
    const stream = await fetch(`${address}events?${query}`, {signal: controller.signal});
    assert.equal(stream.status, status);
    if (!stream.ok) return;
    const reader = stream.body.pipeThrough(new TextDecoderStream()).getReader();
    let pending = '';

    async function nextEvent() {
      while (!pending.includes('\n\n')) {
        const chunk = await reader.read();
        assert.equal(chunk.done, false);
        pending += chunk.value;
      }
      const end = pending.indexOf('\n\n');
      const [event, data] = pending.slice(0, end).split('\n');
      pending = pending.slice(end + 2);
      return {type: event.slice(7), data: JSON.parse(data.slice(6))};
    }

    return {
      first: await nextEvent(),
      nextEvent,
      close: () => controller.abort(),
      send: (action, fields = {}) => fetch(
        `${address}action?${new URLSearchParams({...Object.fromEntries(query), ...fields, action})}`,
        {method: 'POST'},
      ),
    };
  };
}

test('separates rooms of the same capacity by theme and defaults old clients to esports', {timeout: 8000}, async t => {
  const connect = await startServer(t);
  const esports = await connect(6, 'esports');
  const football = await connect(6, 'football');
  assert.equal(esports.first.data.players.length, 1);
  assert.equal(football.first.data.players.length, 1);
  assert.equal(esports.first.data.theme, 'esports');
  assert.equal(football.first.data.theme, 'football');
  assert.equal((await esports.send('reserve', {seatId: 'B04'})).status, 204);
  assert.equal((await football.send('reserve', {seatId: 'B04'})).status, 204);

  const legacy = await connect(6);
  assert.equal(legacy.first.data.theme, 'esports');
  assert.equal(legacy.first.data.players.length, 2);
  assert.equal((await legacy.send('reserve', {seatId: 'B04'})).status, 409);
  assert.equal((await esports.send('reserve', {theme: 'football', seatId: 'B05'})).status, 403);
  assert.equal((await legacy.send('reserve', {theme: 'toString', seatId: 'B04'})).status, 400);
  await connect(6, 'unknown', {status: 400});
});

test('ignores delayed actions from the member before an automatic reconnect', {timeout: 8000}, async t => {
  const connect = await startServer(t);
  const session = randomBytes(16).toString('hex');
  const first = await connect(6, 'football', {session});
  const observer = await connect(6, 'football');
  first.close();
  assert.equal((await observer.nextEvent()).data.players.length, 1);

  const reconnected = await connect(6, 'football', {session});
  assert.notEqual(reconnected.first.data.selfId, first.first.data.selfId);
  const delayed = await reconnected.send('reserve', {selfId: first.first.data.selfId, seatId: 'B04'});
  assert.equal(delayed.status, 403);
  assert.equal((await observer.send('reserve', {seatId: 'B04'})).status, 204);
  assert.equal((await reconnected.send('reserve', {selfId: reconnected.first.data.selfId, seatId: 'B05'})).status, 204);
});

test('keeps 6- and 16-person rooms separate and caps admissions', {timeout: 8000}, async t => {
  const connect = await startServer(t);
  for (const capacity of [6, 16]) {
    for (let i = 0; i < capacity; i++) {
      const player = await connect(capacity);
      assert.equal(player.first.type, 'room');
      assert.equal(player.first.data.players.length, i + 1);
      assert.equal(player.first.data.capacity, capacity);
    }
    const extra = await connect(capacity);
    assert.equal(extra.first.type, 'full');
    assert.equal((await extra.send('reserve', {seatId: 'A01'})).status, 403);
  }
});

test('only reserves seats in the selected room layout', {timeout: 8000}, async t => {
  const connect = await startServer(t);
  const small = await connect(6);
  const large = await connect(16);

  assert.equal((await small.send('reserve', {seatId: 'B03'})).status, 400);
  assert.equal((await large.send('reserve', {seatId: 'A01'})).status, 400);
  assert.equal((await small.send('reserve', {seatId: 'B04'})).status, 204);
  assert.equal((await large.send('reserve', {seatId: 'B03'})).status, 204);
});

test('admits a single claimant for a seat and releases it when that viewer leaves', {timeout: 8000}, async t => {
  const connect = await startServer(t);
  const first = await connect(6);
  const second = await connect(6);
  await first.nextEvent();

  const responses = await Promise.all([
    first.send('reserve', {seatId: 'B04'}),
    second.send('reserve', {seatId: 'B04'}),
  ]);
  assert.deepEqual(responses.map(response => response.status).sort(), [204, 409]);
  const winner = responses[0].status === 204 ? first : second;
  const observer = winner === first ? second : first;
  const reservation = await observer.nextEvent();
  const reserved = reservation.data.players.find(player => player.seatId === 'B04');
  assert.equal(reserved.id, winner.first.data.selfId);
  assert.equal(reserved.seated, false);

  assert.equal((await winner.send('appear', {faction: 't', team: 'NAVI', jersey: '#e0aa04'})).status, 204);
  const appearance = await observer.nextEvent();
  assert.deepEqual(appearance.data.players.find(player => player.id === reserved.id).appearance,
    {faction: 't', team: 'NAVI', jersey: '#e0aa04'});

  assert.equal((await winner.send('sit', {seatId: 'B04', x: -1.3, z: -0.45})).status, 409);
  assert.equal((await winner.send('move', {x: -1.3, z: -1.4, yaw: 0})).status, 400);
  assert.equal((await winner.send('move', {x: -1.3, z: -0.45, yaw: 0})).status, 204);
  assert.equal((await observer.nextEvent()).type, 'move');
  assert.equal((await winner.send('sit', {seatId: 'B04'})).status, 204);
  assert.equal((await observer.nextEvent()).data.players.find(player => player.seatId === 'B04').seated, true);
  winner.close();
  assert.equal((await observer.nextEvent()).data.players.length, 1);
  assert.equal((await observer.send('reserve', {seatId: 'B04'})).status, 204);
});
