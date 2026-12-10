import * as T from './vendor/three.js';
import {supporter} from './supporter.js';
import {roomForCapacity, walkwayHeight} from './venue-layout.mjs';

export function createVenuePlayers(world, stage, roomGroups) {
  const players = new Map();

  function updateVisibleCount() {
    stage.dataset.visiblePlayers = [...players.values()].filter(player => player.model.visible).length;
  }

  function place(player, position) {
    const seat = player.seat;
    if (!seat && !position) {
      player.model.visible = false;
      return;
    }

    const {x, z} = seat ?? position;
    const height = seat ? seat.height + 0.17 : walkwayHeight(z, player.room.seats) + 0.05;
    player.target.set(x, height, seat ? z - 0.13 : z);
    player.model.rotation.y = seat ? Math.atan2(-x, player.room.screenZ - z) : Math.PI + position.yaw;
    if (!player.model.visible) player.model.position.copy(player.target);
    player.model.visible = true;
  }

  function sync(roster, selfId, capacity) {
    const room = roomForCapacity(capacity);
    const group = roomGroups.get(capacity);
    const active = new Set();
    for (const member of roster) {
      if (member.id === selfId || !member.appearance) continue;
      active.add(member.id);
      let player = players.get(member.id);
      if (!player) {
        const model = supporter(0);
        model.name = `viewer-${member.id}`;
        model.visible = false;
        group.add(model);
        player = {model, target: new T.Vector3(), action: null, actionUntil: 0, room};
        players.set(member.id, player);
      }
      if (player.room !== room) {
        group.add(player.model);
        player.room = room;
      }
      const {team, jersey, faction} = member.appearance;
      player.model.userData.setTeam(team);
      player.model.userData.setColor(jersey);
      player.model.userData.setFaction(faction);
      player.seat = member.seated ? room.seats.find(seat => seat.label === member.seatId) : undefined;
      place(player, member.position);
    }

    for (const [id, player] of players) {
      if (active.has(id)) continue;
      player.model.removeFromParent();
      player.model.traverse(object => object.material?.dispose());
      players.delete(id);
    }
    updateVisibleCount();
  }

  function move(id, position) {
    const player = players.get(id);
    if (!player || player.seat) return;
    const wasVisible = player.model.visible;
    place(player, position);
    if (player.model.visible !== wasVisible) updateVisibleCount();
  }

  function animate(now, dt) {
    const smoothing = 1 - Math.exp(-16 * dt);
    for (const player of players.values()) {
      const reaction = now < player.actionUntil ? Math.sin(now * (player.action === 'clap' ? .017 : .009)) : 0;
      player.model.position.lerp(player.target, smoothing);
      player.model.position.y = T.MathUtils.lerp(player.model.position.y, player.target.y + Math.max(0, reaction) * .3, smoothing);
      player.model.rotation.z = reaction * .11;
    }
  }

  function react(id, action) {
    const player = players.get(id);
    if (!player) return;
    player.action = action;
    player.actionUntil = performance.now() + 2200;
  }

  updateVisibleCount();
  return {sync, move, animate, react, model: id => players.get(id)?.model};
}
