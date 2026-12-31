import "cesium/Build/Cesium/Widgets/widgets.css";
import * as Cesium from "cesium";
import "./style.css";

const CITY = { lon: 105.7469, lat: 10.0452, height: 0 };
const googleKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const viewer = new Cesium.Viewer("cesiumContainer", {
  animation: false, timeline: false, geocoder: false, homeButton: false,
  sceneModePicker: false, baseLayerPicker: false, navigationHelpButton: false,
  fullscreenButton: false, infoBox: false, selectionIndicator: false,
  shouldAnimate: true, terrain: Cesium.Terrain.fromWorldTerrain(),
});
viewer.scene.globe.enableLighting = true;
viewer.scene.globe.depthTestAgainstTerrain = true;
viewer.scene.screenSpaceCameraController.minimumZoomDistance = 8;
viewer.scene.screenSpaceCameraController.maximumZoomDistance = 800000;
viewer.camera.setView({
  destination: Cesium.Cartesian3.fromDegrees(CITY.lon, CITY.lat, 11500),
  orientation: { heading: 0, pitch: Cesium.Math.toRadians(-48), roll: 0 },
});

const setStatus = (id, dotId, text, ok = false) => {
  document.getElementById(id).textContent = text;
  document.getElementById(dotId).classList.toggle("ok", ok);
};

async function loadGooglePhotorealisticTiles() {
  if (!googleKey || googleKey.includes("PASTE_YOUR")) {
    setStatus("googleStatus", "googleDot", "Cần API key");
    return;
  }
  try {
    const url = `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(googleKey)}`;
    const tileset = await Cesium.Cesium3DTileset.fromUrl(url, {
      maximumScreenSpaceError: 2, maximumMemoryUsage: 1024,
      dynamicScreenSpaceError: true, preferLeaves: true,
    });
    viewer.scene.primitives.add(tileset);
    setStatus("googleStatus", "googleDot", "Đã kết nối", true);
  } catch (error) {
    console.error("Google 3D Tiles:", error);
    setStatus("googleStatus", "googleDot", "Lỗi API key");
  }
}

// OSM roads and useful public places around central Ninh Kieu.
async function loadOsmData() {
  const south = 10.015, west = 105.705, north = 10.075, east = 105.79;
  const query = `[out:json][timeout:25];(way["highway"](${south},${west},${north},${east});node["amenity"](${south},${west},${north},${east});node["shop"](${south},${west},${north},${east}););out center geom;`;
  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: "data=" + encodeURIComponent(query),
    });
    if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
    const data = await response.json();
    const roads = new Cesium.CustomDataSource("OpenStreetMap roads");
    const places = new Cesium.CustomDataSource("OpenStreetMap places");
    for (const item of data.elements ?? []) {
      const tags = item.tags ?? {};
      if (item.type === "way" && tags.highway && item.geometry?.length > 1) {
        roads.entities.add({ polyline: {
          positions: item.geometry.map(p => Cesium.Cartesian3.fromDegrees(p.lon, p.lat, 2)),
          width: 2, material: new Cesium.Color(1, .76, .35, .78), clampToGround: true,
        }});
      } else if (item.type === "node" && (tags.amenity || tags.shop)) {
        const name = tags.name || tags.amenity || tags.shop || "Địa điểm";
        places.entities.add({
          position: Cesium.Cartesian3.fromDegrees(item.lon, item.lat, 5),
          point: { pixelSize: 7, color: Cesium.Color.fromCssColorString("#22d3a6"), outlineColor: Cesium.Color.WHITE, outlineWidth: 1, heightReference: Cesium.HeightReference.CLAMP_TO_GROUND },
          label: { text: name, font: "11px sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 2, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -13), scaleByDistance: new Cesium.NearFarScalar(500, 1, 5000, .45) },
        });
      }
    }
    await viewer.dataSources.add(roads);
    await viewer.dataSources.add(places);
    setStatus("osmStatus", "osmDot", `${roads.entities.values.length} đường · ${places.entities.values.length} điểm`, true);
  } catch (error) {
    console.warn("OSM unavailable:", error);
    setStatus("osmStatus", "osmDot", "Không tải được");
  }
}

// A simple walkable 3D avatar placed on the real geographic surface.
const player = { lon: CITY.lon, lat: CITY.lat, heading: 0, speed: 0, running: false };
const playerPosition = () => Cesium.Cartesian3.fromDegrees(player.lon, player.lat, 1.8);
const body = viewer.entities.add({
  position: new Cesium.CallbackProperty(playerPosition, false),
  cylinder: { length: 1.35, topRadius: .28, bottomRadius: .34, material: Cesium.Color.fromCssColorString("#1678e8"), outline: true, outlineColor: Cesium.Color.WHITE },
});
const head = viewer.entities.add({
  position: new Cesium.CallbackProperty(() => Cesium.Cartesian3.fromDegrees(player.lon, player.lat, 2.75), false),
  ellipsoid: { radii: new Cesium.Cartesian3(.27, .27, .27), material: Cesium.Color.fromCssColorString("#f1c49b"), outline: true, outlineColor: Cesium.Color.WHITE },
});
const facing = viewer.entities.add({
  position: new Cesium.CallbackProperty(() => Cesium.Cartesian3.fromDegrees(
    player.lon + Math.sin(player.heading) * .000012,
    player.lat + Math.cos(player.heading) * .000012, 2.1), false),
  point: { pixelSize: 8, color: Cesium.Color.YELLOW, outlineColor: Cesium.Color.BLACK, outlineWidth: 1 },
});

const keys = new Set();
const keyMap = { KeyW: "forward", ArrowUp: "forward", KeyS: "back", ArrowDown: "back", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", ShiftLeft: "run", ShiftRight: "run" };
window.addEventListener("keydown", e => { if (keyMap[e.code]) { keys.add(keyMap[e.code]); e.preventDefault(); } });
window.addEventListener("keyup", e => { if (keyMap[e.code]) keys.delete(keyMap[e.code]); });
window.addEventListener("blur", () => keys.clear());
document.querySelectorAll("[data-move]").forEach(button => {
  const action = button.dataset.move;
  const start = e => { e.preventDefault(); keys.add(action); button.classList.add("pressed"); };
  const stop = e => { e.preventDefault(); keys.delete(action); button.classList.remove("pressed"); };
  button.addEventListener("pointerdown", start);
  ["pointerup", "pointercancel", "pointerleave"].forEach(type => button.addEventListener(type, stop));
});

let previous = performance.now();
function animatePlayer(now) {
  const dt = Math.min((now - previous) / 1000, .05);
  previous = now;
  const forward = keys.has("forward") ? 1 : 0;
  const back = keys.has("back") ? 1 : 0;
  const left = keys.has("left") ? 1 : 0;
  const right = keys.has("right") ? 1 : 0;
  const turning = right - left;
  player.heading += turning * 1.8 * dt;
  const direction = forward - back;
  player.running = keys.has("run");
  player.speed = direction * (player.running ? 5.2 : 2.2);
  if (direction) {
    const distance = player.speed * dt;
    const northMeters = Math.cos(player.heading) * distance;
    const eastMeters = Math.sin(player.heading) * distance;
    player.lat += northMeters / 111320;
    player.lon += eastMeters / (111320 * Math.cos(Cesium.Math.toRadians(player.lat)));
  }
  document.getElementById("playerState").textContent = direction ? (player.running ? "ĐANG CHẠY" : "ĐANG ĐI BỘ") : "ĐỨNG YÊN";
  document.getElementById("playerSpeed").textContent = `${Math.abs(player.speed).toFixed(1)} m/s`;
  requestAnimationFrame(animatePlayer);
}
requestAnimationFrame(animatePlayer);

document.getElementById("followButton").addEventListener("click", () => {
  viewer.camera.lookAt(playerPosition(), new Cesium.HeadingPitchRange(player.heading, Cesium.Math.toRadians(-28), 28));
  viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
});
document.getElementById("homeButton").addEventListener("click", () => {
  player.lon = CITY.lon; player.lat = CITY.lat; player.heading = 0;
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(CITY.lon, CITY.lat, 850),
    orientation: { heading: 0, pitch: Cesium.Math.toRadians(-55), roll: 0 }, duration: 1.6,
  });
});

loadGooglePhotorealisticTiles();
loadOsmData();
