import {randomUUID} from 'node:crypto';
import {isAtSeatApproach, isWalkable, ROOM_CAPACITIES, seatsForRoom} from './dist/venue-layout.mjs';
import {DEFAULT_THEME, VENUE_THEMES} from './dist/venue-themes.mjs';

const reactionTypes = new Set(['cheer', 'oooh', 'clap', 'nooo', 'flare', 'smoke', 'betel']);

function sendEvent(response, event, data) {
  response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function openStream(response) {
  response.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store',
    'X-Accel-Buffering': 'no',
  });
}

function appearanceFrom(params) {
  const team = params.get('team');
  const jersey = params.get('jersey');
  return {
    faction: params.get('faction') === 't' ? 't' : 'ct',
    team: /^[a-z\d .-]{1,40}$/i.test(team || '') ? team : '自由配色',
    jersey: /^#[\da-f]{6}$/i.test(jersey || '') ? jersey : '#ff8038',
  };
}

function broadcast(room, event, data) {
  for (const {response} of room.members.values()) sendEvent(response, event, data);
}

function publishSeats(room) {
  const players = Array.from(room.members.values(), member => member.player);
  for (const {response, player} of room.members.values()) {
    sendEvent(response, 'room', {theme: room.theme, capacity: room.capacity, selfId: player.id, players});
  }
}

function join(room, session, response) {
  openStream(response);
  const existing = room.members.get(session);
  if (!existing && room.members.size === room.capacity) {
    sendEvent(response, 'full', {theme: room.theme, capacity: room.capacity});
    response.end();
    return;
  }

  const numbersInUse = new Set(Array.from(room.members.values(), ({number}) => number));
  const number = Array.from({length: room.capacity}, (_, i) => i + 1)
    .find(value => !numbersInUse.has(value));
  const member = existing ?? {
    number,
    player: {id: randomUUID(), name: `观众 ${number}`, seatId: null, seated: false, appearance: null, position: null},
    lastReaction: 0,
  };
  member.response = response;
  room.members.set(session, member);
  if (existing) existing.closeStream();

  const heartbeat = setInterval(() => response.write(': heartbeat\n\n'), 15000);
  member.closeStream = () => response.end();
  response.on('close', () => {
    clearInterval(heartbeat);
    if (room.members.get(session)?.response !== response) return;
    room.members.delete(session);
    publishSeats(room);
  });
  publishSeats(room);
}

function applyAction(room, member, params) {
  const {player} = member;
  const seatId = params.get('seatId');

  switch (params.get('action')) {
    case 'reserve':
      if (!room.seats.some(seat => seat.label === seatId)) return 400;
      if (Array.from(room.members.values()).some(other => other !== member && other.player.seatId === seatId)) {
        return 409;
      }
      if (player.seatId === seatId) return 204;
      player.seatId = seatId;
      player.seated = false;
      break;
    case 'sit': {
      if (!seatId || player.seatId !== seatId) return 409;
      const seat = room.seats.find(position => position.label === seatId);
      if (!player.position || !isAtSeatApproach(player.position.x, player.position.z, seat.index, room.seats)) return 409;
      player.position = {
        x: seat.approachX,
        z: seat.approachZ,
        yaw: player.position.yaw,
      };
      player.seated = true;
      break;
    }
    case 'release':
      if (seatId !== player.seatId) return 204;
      player.seatId = null;
      player.seated = false;
      break;
    case 'appear':
      player.appearance = appearanceFrom(params);
      break;
    case 'move': {
      if (player.seated) return 204;
      const x = Number.parseFloat(params.get('x'));
      const z = Number.parseFloat(params.get('z'));
      const yaw = Number.parseFloat(params.get('yaw'));
      if (!isWalkable(x, z, room.seats) || !Number.isFinite(yaw)) return 400;
      player.position = {x, z, yaw};
      broadcast(room, 'move', {id: player.id, position: player.position});
      return 204;
    }
    case 'chat': {
      const message = (params.get('message') || '').trim().slice(0, 120);
      if (message) broadcast(room, 'chat', {id: player.id, name: player.name, message});
      return 204;
    }
    case 'reaction': {
      const type = params.get('type');
      if (!reactionTypes.has(type)) return 400;
      const now = Date.now();
      if (now - member.lastReaction >= 300) {
        member.lastReaction = now;
        broadcast(room, 'reaction', {id: player.id, type});
      }
      return 204;
    }
    default:
      return 400;
  }

  publishSeats(room);
  return 204;
}

export function createVenueRoomHandler() {
  const rooms = new Map(Object.keys(VENUE_THEMES).flatMap(theme => ROOM_CAPACITIES.map(capacity => [
    `${theme}:${capacity}`, {theme, capacity, seats: seatsForRoom(capacity), members: new Map()},
  ])));
  return function handleVenueRoom(request, response, url) {
    if (!url.pathname.startsWith('/arena-room/')) return false;

    const {searchParams} = url;
    const theme = searchParams.get('theme') ?? DEFAULT_THEME;
    const room = rooms.get(`${theme}:${searchParams.get('capacity')}`);
    const session = searchParams.get('session');
    const origin = request.headers.origin;
    const sameOrigin = !origin || ['http://', 'https://'].some(scheme => origin === scheme + request.headers.host);
    let status = 404;

    if (!sameOrigin) {
      status = 403;
    } else if (!room || !/^[a-f\d]{32}$/.test(session || '')) {
      status = 400;
    } else if (url.pathname === '/arena-room/events' && request.method === 'GET') {
      join(room, session, response);
      return true;
    } else if (url.pathname === '/arena-room/action' && request.method === 'POST') {
      const member = room.members.get(session);
      const selfId = searchParams.get('selfId');
      status = member && (selfId === null || member.player.id === selfId)
        ? applyAction(room, member, searchParams)
        : 403;
    }

    response.writeHead(status).end();
    return true;
  };
}
