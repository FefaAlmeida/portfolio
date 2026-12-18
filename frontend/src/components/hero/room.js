export function drawHeroRoom(
  context,
  width,
  height,
  stageTop,
  stageHeight,
  yaw,
  pitch,
  { platform = true } = {},
) {
  context.clearRect(0, 0, width, height);
  if (!width || !stageHeight) return;

  const focalLength = width * 0.95;
  const centerX = width / 2;
  const centerY = stageTop + stageHeight * 0.49;
  const cameraX = yaw * 105;
  const cameraY = pitch * 110;
  const halfWidth = width * 0.62;
  const ceiling = -(stageHeight * 0.82 + stageTop * 1.3);
  const floor = stageHeight * 1.02;
  const rear = focalLength * 1.12;
  const columns = width < 680 ? 6 : 8;
  const cellWidth = (2 * halfWidth) / columns;
  const rows = platform
    ? 4
    : Math.min(128, Math.max(2, Math.round((floor - ceiling) / cellWidth)));
  const sections = platform ? 7 : Math.round(rear / cellWidth);

  function project(x, y, z) {
    const scale = focalLength / (focalLength + z);
    return [centerX + (x - cameraX) * scale, centerY + (y - cameraY) * scale];
  }

  function line(start, end) {
    context.moveTo(...project(...start));
    context.lineTo(...project(...end));
  }

  function roomFrame(z) {
    context.moveTo(...project(-halfWidth, ceiling, z));
    context.lineTo(...project(halfWidth, ceiling, z));
    context.lineTo(...project(halfWidth, floor, z));
    context.lineTo(...project(-halfWidth, floor, z));
    context.closePath();
  }

  const roomLight = context.createRadialGradient(
    centerX,
    centerY,
    0,
    centerX,
    centerY,
    width * 0.7,
  );
  roomLight.addColorStop(0, "#141116");
  roomLight.addColorStop(1, "#0a090c");
  context.fillStyle = roomLight;
  context.fillRect(0, 0, width, height);
  context.beginPath();
  for (let column = 1; column < columns; column++) {
    const x = -halfWidth + cellWidth * column;
    context.moveTo(...project(x, ceiling, 0));
    context.lineTo(...project(x, ceiling, rear));
    context.lineTo(...project(x, floor, rear));
    context.lineTo(...project(x, floor, 0));
  }
  for (let row = 1; row < rows; row++) {
    const y = ceiling + ((floor - ceiling) * row) / rows;
    context.moveTo(...project(-halfWidth, y, 0));
    context.lineTo(...project(-halfWidth, y, rear));
    context.lineTo(...project(halfWidth, y, rear));
    context.lineTo(...project(halfWidth, y, 0));
  }
  for (let section = 1; section < sections; section++) {
    roomFrame((rear * section) / sections);
  }
  context.lineWidth = 1.2;
  context.strokeStyle = "#353037";
  context.stroke();

  context.beginPath();
  for (const x of [-halfWidth, halfWidth]) {
    line([x, ceiling, 0], [x, ceiling, rear]);
    line([x, floor, 0], [x, floor, rear]);
  }
  roomFrame(rear);
  context.lineWidth = 1.6;
  context.strokeStyle = "#4a414a";
  context.stroke();

  context.fillStyle = "#302831";
  for (let row = 1; row < rows * 4; row++) {
    if (row % 4 === 0) continue;
    const y = ceiling + ((floor - ceiling) * row) / (rows * 4);
    for (let column = 1; column < columns * 5; column++) {
      if (column % 5 === 0) continue;
      const x = -halfWidth + (2 * halfWidth * column) / (columns * 5);
      const [px, py] = project(x, y, rear);
      context.fillRect(px, py, 1, 1);
    }
  }

  const focus = context.createRadialGradient(
    centerX - cameraX * 0.35,
    stageTop + stageHeight * 0.41 - cameraY * 0.35,
    0,
    centerX - cameraX * 0.35,
    stageTop + stageHeight * 0.41 - cameraY * 0.35,
    stageHeight * 0.61,
  );
  focus.addColorStop(0, platform ? "#100d12de" : "#100d1280");
  focus.addColorStop(0.46, platform ? "#100d1280" : "#100d1240");
  focus.addColorStop(1, "#100d1200");
  context.fillStyle = focus;
  context.fillRect(0, 0, width, height);

  if (!platform) return;

  const radius = Math.min(width * 0.52, stageHeight * 1.39, 820);
  const platformDepth = radius + width * 0.07;
  const platformHeight = stageHeight * 0.71;
  const thickness = Math.min(32, stageHeight * 0.067);
  const segments = 80;
  const sideStart = Math.asin(radius / (focalLength + platformDepth));
  const sideSteps = segments / 2;

  function rim(angle, drop = 0, size = 1) {
    return project(
      Math.cos(angle) * radius * size,
      platformHeight + drop,
      platformDepth - Math.sin(angle) * radius * size,
    );
  }

  // A closed cylinder wall follows the same projected rim as the top.
  context.beginPath();
  context.moveTo(...rim(sideStart));
  const sideAngle = (Math.PI - 2 * sideStart) / sideSteps;
  for (let step = 1; step <= sideSteps; step++) {
    context.lineTo(...rim(sideStart + step * sideAngle));
  }
  for (let step = sideSteps; step >= 0; step--) {
    context.lineTo(...rim(sideStart + step * sideAngle, thickness));
  }
  context.closePath();
  const shading = context.createLinearGradient(0, 0, width, 0);
  shading.addColorStop(0, "#29252c");
  shading.addColorStop(0.46, "#4a3c48");
  shading.addColorStop(1, "#211b25");
  context.fillStyle = shading;
  context.fill();

  context.beginPath();
  context.moveTo(...rim(0));
  const angleStep = (Math.PI * 2) / segments;
  for (let step = 1; step < segments; step++) {
    context.lineTo(...rim(step * angleStep));
  }
  context.closePath();
  const platformLight = context.createLinearGradient(
    0,
    centerY + stageHeight * 0.28,
    0,
    centerY + stageHeight * 0.72,
  );
  platformLight.addColorStop(0, "#161319");
  platformLight.addColorStop(1, "#221a23");
  context.fillStyle = platformLight;
  context.fill();
  context.strokeStyle = "#7d6374";
  context.lineWidth = 1;
  context.stroke();

  context.beginPath();
  context.moveTo(...rim(0, 0, 0.85));
  for (let step = 1; step < segments; step++) {
    context.lineTo(...rim(step * angleStep, 0, 0.85));
  }
  context.closePath();
  context.strokeStyle = "#6b5062";
  context.setLineDash([1, 3]);
  context.stroke();
  context.setLineDash([]);

  context.beginPath();
  context.moveTo(...rim(0, 0, 0.47));
  for (let step = 1; step < segments; step++) {
    context.lineTo(...rim(step * angleStep, 0, 0.47));
  }
  context.closePath();
  context.strokeStyle = "#624051";
  context.stroke();
}
