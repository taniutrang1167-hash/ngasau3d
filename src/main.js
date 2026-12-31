import "cesium/Build/Cesium/Widgets/widgets.css";
import * as Cesium from "cesium";
import "./style.css";

const CITY = { lon: 105.7469, lat: 10.0452, height: 11500 };
const googleKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const viewer = new Cesium.Viewer("cesiumContainer", {
  animation: false,
  timeline: false,
  geocoder: false,
  homeButton: false,
  sceneModePicker: false,
  baseLayerPicker: false,
  navigationHelpButton: false,
  fullscreenButton: false,
  infoBox: false,
  selectionIndicator: false,
  shouldAnimate: true,
  terrain: Cesium.Terrain.fromWorldTerrain(),
});

viewer.scene.globe.enableLighting = true;
viewer.scene.globe.depthTestAgainstTerrain = true;
viewer.scene.screenSpaceCameraController.minimumZoomDistance = 80;
viewer.scene.screenSpaceCameraController.maximumZoomDistance = 800000;
viewer.camera.setView({
  destination: Cesium.Cartesian3.fromDegrees(CITY.lon, CITY.lat, CITY.height),
  orientation: { heading: Cesium.Math.toRadians(0), pitch: Cesium.Math.toRadians(-48), roll: 0 },
});

const setStatus = (id, dotId, text, ok = false) => {
  document.getElementById(id).textContent = text;
  document.getElementById(dotId).classList.toggle("ok", ok);
};

async function loadGooglePhotorealisticTiles() {
  if (!googleKey || googleKey.includes("PASTE_YOUR")) {
    setStatus("googleStatus", "googleDot", "Cần API key");
    console.info("Add VITE_GOOGLE_MAPS_API_KEY to .env to enable Google Photorealistic 3D Tiles.");
    return;
  }
  try {
    const url = `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(googleKey)}`;
    const tileset = await Cesium.Cesium3DTileset.fromUrl(url, {
      maximumScreenSpaceError: 2,
      maximumMemoryUsage: 1024,
      dynamicScreenSpaceError: true,
      preferLeaves: true,
    });
    viewer.scene.primitives.add(tileset);
    setStatus("googleStatus", "googleDot", "Đã kết nối", true);
  } catch (error) {
    console.error("Google 3D Tiles error:", error);
    setStatus("googleStatus", "googleDot", "Lỗi API key");
  }
}

// Load real OSM road geometry for the visible central area. Overpass is public
// and rate-limited; requests are intentionally restricted to a modest bbox.
async function loadOsmRoads() {
  const south = 10.015, west = 105.705, north = 10.075, east = 105.79;
  const query = `[out:json][timeout:25];(way["highway"](${south},${west},${north},${east}););out geom;`;
  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: "data=" + encodeURIComponent(query),
    });
    if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
    const data = await response.json();
    const source = new Cesium.CustomDataSource("OpenStreetMap roads");
    for (const way of data.elements ?? []) {
      if (!way.geometry || way.geometry.length < 2) continue;
      const positions = way.geometry.map(p => Cesium.Cartesian3.fromDegrees(p.lon, p.lat, 3));
      source.entities.add({
        polyline: {
          positions,
          width: 2,
          material: new Cesium.Color(1, 0.78, 0.35, 0.82),
          clampToGround: true,
        },
      });
    }
    await viewer.dataSources.add(source);
    setStatus("osmStatus", "osmDot", `${source.entities.values.length} đoạn đường`, true);
  } catch (error) {
    console.warn("OSM road data unavailable:", error);
    setStatus("osmStatus", "osmDot", "Không tải được");
  }
}

document.getElementById("homeButton").addEventListener("click", () => {
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(CITY.lon, CITY.lat, CITY.height),
    orientation: { heading: 0, pitch: Cesium.Math.toRadians(-48), roll: 0 },
    duration: 1.8,
  });
});

loadGooglePhotorealisticTiles();
loadOsmRoads();
