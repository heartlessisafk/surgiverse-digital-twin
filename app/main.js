const canvas = document.getElementById("twinCanvas");
const ctx = canvas.getContext("2d");
const sliceSlider = document.getElementById("sliceSlider");
const viewerState = document.getElementById("viewerState");
const meshUpload = document.getElementById("meshUpload");

const state = {
  angleX: -0.24,
  angleY: 0.62,
  zoom: 1,
  slice: Number(sliceSlider.value) / 100,
  mode: "solid",
  dragging: false,
  lastX: 0,
  lastY: 0,
  mesh: null,
  meshName: "",
  layers: {
    kidney: true,
    tumor: true,
    artery: true,
    vein: true,
    route: true,
  },
};

const palette = {
  kidney: "#be7567",
  tumor: "#d94748",
  artery: "#bd3038",
  vein: "#2865b1",
  route: "#0f8f8d",
  grid: "rgba(20,33,38,0.11)",
};

const organs = [
  { layer: "kidney", x: -0.1, y: 0.02, z: 0, rx: 1.05, ry: 1.5, rz: 0.62, color: palette.kidney },
  { layer: "tumor", x: 0.52, y: 0.46, z: 0.38, rx: 0.28, ry: 0.34, rz: 0.24, color: palette.tumor },
];

const vessels = [
  { layer: "artery", color: palette.artery, points: [[-0.72, -0.18, -0.18], [-0.38, 0.02, 0.02], [0.02, 0.17, 0.18], [0.45, 0.32, 0.28], [0.72, 0.2, 0.12]] },
  { layer: "vein", color: palette.vein, points: [[-0.68, 0.22, 0.08], [-0.25, 0.15, -0.06], [0.14, 0.04, -0.18], [0.52, -0.08, -0.12], [0.77, -0.2, -0.04]] },
  { layer: "route", color: palette.route, dashed: true, points: [[-0.98, 0.76, 0.52], [-0.56, 0.58, 0.42], [-0.12, 0.55, 0.36], [0.28, 0.52, 0.38], [0.52, 0.46, 0.38]] },
];

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(640, Math.floor(rect.width * ratio));
  canvas.height = Math.max(520, Math.floor(rect.height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  draw();
}

function rotate(point) {
  let [x, y, z] = point;
  const cosY = Math.cos(state.angleY);
  const sinY = Math.sin(state.angleY);
  const cosX = Math.cos(state.angleX);
  const sinX = Math.sin(state.angleX);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;
  const y1 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;
  return [x1, y1, z2];
}

function project(point) {
  const [x, y, z] = rotate(point);
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width, rect.height) * 0.26 * state.zoom;
  const depth = 1.8 + z * 0.22;
  return {
    x: rect.width / 2 + (x * scale) / depth,
    y: rect.height / 2 + (y * scale) / depth,
    z,
    scale: scale / depth,
  };
}

function parseObj(text) {
  const vertices = [];
  const faces = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("v ")) {
      const [, x, y, z] = trimmed.split(/\s+/);
      vertices.push([Number(x), Number(y), Number(z)]);
      return;
    }

    if (trimmed.startsWith("f ")) {
      const indices = trimmed
        .slice(2)
        .trim()
        .split(/\s+/)
        .map((item) => Number(item.split("/")[0]) - 1)
        .filter((index) => Number.isInteger(index) && index >= 0);

      for (let i = 1; i < indices.length - 1; i += 1) {
        faces.push([indices[0], indices[i], indices[i + 1]]);
      }
    }
  });

  if (vertices.length === 0 || faces.length === 0) {
    throw new Error("OBJ must contain vertices and faces.");
  }

  return normalizeMesh(vertices, faces);
}

function normalizeMesh(vertices, faces) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  vertices.forEach((vertex) => {
    vertex.forEach((value, index) => {
      min[index] = Math.min(min[index], value);
      max[index] = Math.max(max[index], value);
    });
  });

  const center = min.map((value, index) => (value + max[index]) / 2);
  const size = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1;
  const normalized = vertices.map(([x, y, z]) => [
    ((x - center[0]) / size) * 2.35,
    ((z - center[2]) / size) * 2.65,
    ((y - center[1]) / size) * 2.15,
  ]);

  return {
    vertices: normalized,
    faces,
    faceLimit: Math.min(faces.length, 5200),
  };
}

async function loadObjFromUrl(url, name) {
  viewerState.textContent = `Loading ${name}...`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${name}`);
  const text = await response.text();
  state.mesh = parseObj(text);
  state.meshName = name;
  viewerState.textContent = `${name} loaded: ${state.mesh.vertices.length.toLocaleString()} vertices, ${state.mesh.faces.length.toLocaleString()} faces`;
  draw();
}

function loadObjFromFile(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      state.mesh = parseObj(String(reader.result));
      state.meshName = file.name;
      viewerState.textContent = `${file.name} loaded: ${state.mesh.vertices.length.toLocaleString()} vertices, ${state.mesh.faces.length.toLocaleString()} faces`;
      draw();
    } catch (error) {
      viewerState.textContent = error.message;
    }
  });
  reader.readAsText(file);
}

function shade(hex, amount) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

function drawGrid(rect) {
  ctx.save();
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x < rect.width; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, rect.height);
    ctx.stroke();
  }
  for (let y = 0; y < rect.height; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(rect.width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawScanVolume(rect) {
  const centerX = rect.width / 2;
  const centerY = rect.height / 2;
  const width = Math.min(rect.width * 0.72, 580);
  const height = Math.min(rect.height * 0.7, 430);
  const depth = 54;

  ctx.save();
  ctx.globalAlpha = 0.84;
  ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
  ctx.strokeStyle = "rgba(8, 109, 112, 0.28)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(centerX - width / 2, centerY - height / 2);
  ctx.lineTo(centerX + width / 2, centerY - height / 2);
  ctx.lineTo(centerX + width / 2 + depth, centerY - height / 2 - depth * 0.42);
  ctx.lineTo(centerX - width / 2 + depth, centerY - height / 2 - depth * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(centerX + width / 2, centerY - height / 2);
  ctx.lineTo(centerX + width / 2, centerY + height / 2);
  ctx.lineTo(centerX + width / 2 + depth, centerY + height / 2 - depth * 0.42);
  ctx.lineTo(centerX + width / 2 + depth, centerY - height / 2 - depth * 0.42);
  ctx.closePath();
  ctx.fillStyle = "rgba(15, 143, 141, 0.06)";
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(20, 33, 38, 0.12)";
  for (let i = 0; i <= 8; i++) {
    const x = centerX - width / 2 + (width / 8) * i;
    ctx.beginPath();
    ctx.moveTo(x, centerY - height / 2);
    ctx.lineTo(x, centerY + height / 2);
    ctx.stroke();
  }
  for (let i = 0; i <= 6; i++) {
    const y = centerY - height / 2 + (height / 6) * i;
    ctx.beginPath();
    ctx.moveTo(centerX - width / 2, y);
    ctx.lineTo(centerX + width / 2, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEllipsoid(organ) {
  if (!state.layers[organ.layer]) return;
  if (organ.layer === "kidney" && state.mesh) return;
  const center = project([organ.x, organ.y, organ.z]);
  const radiusX = organ.rx * center.scale;
  const radiusY = organ.ry * center.scale;
  const visibleBand = Math.abs(state.slice - (0.5 + organ.z * 0.35));
  const alpha = state.mode === "xray" ? 0.48 : Math.max(0.62, 1 - visibleBand * 1.2);
  const gradient = ctx.createRadialGradient(center.x - radiusX * 0.35, center.y - radiusY * 0.42, 2, center.x, center.y, radiusY);
  gradient.addColorStop(0, shade(organ.color, 58));
  gradient.addColorStop(0.62, organ.color);
  gradient.addColorStop(1, shade(organ.color, -34));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(center.x, center.y);
  ctx.rotate(state.angleY * 0.22);
  ctx.scale(radiusX, radiusY);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fillStyle = state.mode === "risk" && organ.layer === "tumor" ? "#f0a238" : gradient;
  ctx.fill();
  if (organ.layer === "kidney") {
    ctx.globalAlpha = alpha * 0.38;
    ctx.strokeStyle = "rgba(255, 232, 220, 0.72)";
    ctx.lineWidth = 0.014;
    for (let i = -0.72; i <= 0.72; i += 0.24) {
      ctx.beginPath();
      ctx.ellipse(i * 0.35, i * 0.08, 0.72 - Math.abs(i) * 0.28, 0.18, -0.45, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
  }
  ctx.lineWidth = organ.layer === "tumor" ? 0.045 : 0.018;
  ctx.strokeStyle = organ.layer === "tumor" ? "#7b1718" : "rgba(93, 40, 36, 0.45)";
  ctx.stroke();
  ctx.restore();
}

function drawMesh() {
  if (!state.layers.kidney || !state.mesh) return;
  const projected = state.mesh.vertices.map(project);
  const faces = state.mesh.faces
    .slice(0, state.mesh.faceLimit)
    .map((face) => {
      const points = face.map((index) => projected[index]);
      return {
        points,
        z: (points[0].z + points[1].z + points[2].z) / 3,
      };
    })
    .sort((a, b) => a.z - b.z);

  ctx.save();
  ctx.globalAlpha = state.mode === "xray" ? 0.46 : 0.9;
  faces.forEach(({ points, z }) => {
    const light = Math.max(0, Math.min(1, (z + 1.2) / 2.4));
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[1].x, points[1].y);
    ctx.lineTo(points[2].x, points[2].y);
    ctx.closePath();
    ctx.fillStyle = state.mode === "risk"
      ? `rgba(${190 + light * 35}, ${112 + light * 22}, ${72 + light * 18}, 0.88)`
      : `rgba(${151 + light * 62}, ${91 + light * 32}, ${78 + light * 28}, 0.84)`;
    ctx.fill();
  });

  ctx.globalAlpha = state.mode === "xray" ? 0.34 : 0.2;
  ctx.strokeStyle = "rgba(82, 38, 34, 0.55)";
  ctx.lineWidth = 0.65;
  faces.filter((_, index) => index % 7 === 0).forEach(({ points }) => {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[1].x, points[1].y);
    ctx.lineTo(points[2].x, points[2].y);
    ctx.closePath();
    ctx.stroke();
  });
  ctx.restore();
}

function drawPath(path) {
  if (!state.layers[path.layer]) return;
  const projected = path.points.map(project);
  ctx.save();
  ctx.lineWidth = path.layer === "route" ? 5 : 8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = path.color;
  ctx.globalAlpha = state.mode === "xray" ? 0.85 : 0.96;
  if (path.dashed) ctx.setLineDash([14, 10]);
  ctx.beginPath();
  projected.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  projected.forEach((point) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, path.layer === "route" ? 4 : 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = path.color;
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.restore();
}

function drawSlicePlane() {
  const rect = canvas.getBoundingClientRect();
  const y = rect.height * (0.18 + state.slice * 0.64);
  ctx.save();
  ctx.fillStyle = "rgba(15, 143, 141, 0.105)";
  ctx.strokeStyle = "rgba(15, 143, 141, 0.55)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.fillRect(rect.width * 0.13, y - 20, rect.width * 0.74, 40);
  ctx.strokeRect(rect.width * 0.13, y - 20, rect.width * 0.74, 40);
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(8, 109, 112, 0.9)";
  ctx.font = "700 11px Inter, sans-serif";
  ctx.fillText(`SLICE ${Math.round(state.slice * 100).toString().padStart(2, "0")}`, rect.width * 0.13 + 10, y - 28);
  ctx.restore();
}

function drawLabels() {
  const labels = [
    ["Tumor", [0.52, 0.46, 0.38], palette.tumor, state.layers.tumor],
    ["Renal artery", [0.45, 0.32, 0.28], palette.artery, state.layers.artery],
    ["Safe route", [-0.12, 0.55, 0.36], palette.route, state.layers.route],
  ];
  ctx.save();
  ctx.font = "700 13px Inter, sans-serif";
  labels.forEach(([text, point, color, visible]) => {
    if (!visible) return;
    const projected = project(point);
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const width = ctx.measureText(text).width + 20;
    ctx.beginPath();
    ctx.roundRect(projected.x + 12, projected.y - 28, width, 28, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#142126";
    ctx.fillText(text, projected.x + 22, projected.y - 10);
  });
  ctx.restore();
}

function draw() {
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);
  const bg = ctx.createLinearGradient(0, 0, rect.width, rect.height);
  bg.addColorStop(0, "#eef5f5");
  bg.addColorStop(0.52, "#dce8ea");
  bg.addColorStop(1, "#cbdadd");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, rect.width, rect.height);
  drawGrid(rect);
  drawScanVolume(rect);
  drawSlicePlane();
  drawMesh();
  [...organs].sort((a, b) => a.z - b.z).forEach(drawEllipsoid);
  vessels.forEach(drawPath);
  drawLabels();
}

canvas.addEventListener("pointerdown", (event) => {
  state.dragging = true;
  state.lastX = event.clientX;
  state.lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (!state.dragging) return;
  state.angleY += (event.clientX - state.lastX) * 0.008;
  state.angleX += (event.clientY - state.lastY) * 0.006;
  state.lastX = event.clientX;
  state.lastY = event.clientY;
  viewerState.textContent = `Rotation ${Math.round(state.angleY * 57)} deg | Slice ${Math.round(state.slice * 100)}%`;
  draw();
});

canvas.addEventListener("pointerup", () => {
  state.dragging = false;
});

canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  state.zoom = Math.max(0.72, Math.min(1.7, state.zoom - event.deltaY * 0.001));
  draw();
});

sliceSlider.addEventListener("input", () => {
  state.slice = Number(sliceSlider.value) / 100;
  viewerState.textContent = `Axial slice ${sliceSlider.value}%`;
  draw();
});

document.querySelectorAll("[data-layer]").forEach((input) => {
  input.addEventListener("change", () => {
    state.layers[input.dataset.layer] = input.checked;
    draw();
  });
});

document.querySelectorAll(".mode").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    state.mode = button.dataset.mode;
    draw();
  });
});

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
    button.classList.add("active");
    document.getElementById(button.dataset.view).classList.add("active");
  });
});

document.getElementById("resetView").addEventListener("click", () => {
  state.angleX = -0.24;
  state.angleY = 0.62;
  state.zoom = 1;
  sliceSlider.value = 58;
  state.slice = 0.58;
  viewerState.textContent = "View reset";
  draw();
});

document.getElementById("loadRealKidney").addEventListener("click", () => {
  loadObjFromUrl("./assets/kidney_clean.obj", "kidney_clean.obj").catch((error) => {
    viewerState.textContent = error.message;
  });
});

meshUpload.addEventListener("change", () => {
  const [file] = meshUpload.files;
  if (file) loadObjFromFile(file);
});

document.getElementById("runPipeline").addEventListener("click", async () => {
  document.querySelector('[data-view="pipeline"]').click();
  const steps = Array.from(document.querySelectorAll("#pipelineList li"));
  for (const step of steps) {
    step.className = "running";
    step.querySelector("strong").textContent = "running";
    await new Promise((resolve) => setTimeout(resolve, 460));
    step.className = "done";
    step.querySelector("strong").textContent = "done";
  }
  viewerState.textContent = "Automation complete: twin, route, and report generated.";
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
loadObjFromUrl("./assets/kidney_clean.obj", "kidney_clean.obj").catch(() => {
  viewerState.textContent = "Illustrative kidney loaded. Use Load real kidney or upload an OBJ.";
});
