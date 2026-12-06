export function createBirdFollower(start) {
  const bird = { x: start.x, z: start.z, yaw: Math.PI };
  const path = [];
  const waypointSpacing = .32;
  const trailingWaypoints = 5;

  function track(player) {
    const last = path.at(-1);
    if (!last || Math.hypot(player.x - last.x, player.z - last.z) >= waypointSpacing) {
      path.push({ x: player.x, z: player.z });
    }
  }

  function advance(seconds, canMove) {
    let remaining = seconds * 9.5;
    let moved = false;
    while (path.length > trailingWaypoints && remaining > 0) {
      const point = path[0];
      const dx = point.x - bird.x, dz = point.z - bird.z;
      const distance = Math.hypot(dx, dz);
      if (distance < .001) {
        path.shift();
        continue;
      }
      const step = Math.min(remaining, distance, .12);
      const x = bird.x + dx / distance * step;
      const z = bird.z + dz / distance * step;
      if (!canMove(x, z)) break;
      Object.assign(bird, { x, z, yaw: Math.atan2(dx, dz) });
      remaining -= step;
      moved = true;
    }
    return moved;
  }

  return {
    bird, track, advance,
    reset() {
      Object.assign(bird, { x: start.x, z: start.z, yaw: Math.PI });
      path.length = 0;
    },
  };
}
