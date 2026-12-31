import "cesium/Build/Cesium/Widgets/widgets.css";
import * as Cesium from "cesium";
import "./style.css";

const CITY = { lon: 105.7469, lat: 10.0452 };
const googleKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const viewer = new Cesium.Viewer("cesiumContainer", {
  animation:false,timeline:false,geocoder:false,homeButton:false,sceneModePicker:false,
  baseLayerPicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,
  selectionIndicator:false,shouldAnimate:true,terrain:Cesium.Terrain.fromWorldTerrain()
});
viewer.scene.globe.enableLighting=true;
viewer.scene.globe.depthTestAgainstTerrain=true;
viewer.scene.screenSpaceCameraController.minimumZoomDistance=8;
viewer.scene.screenSpaceCameraController.maximumZoomDistance=800000;
viewer.camera.setView({destination:Cesium.Cartesian3.fromDegrees(CITY.lon,CITY.lat,11500),
  orientation:{heading:0,pitch:Cesium.Math.toRadians(-48),roll:0}});

const $=id=>document.getElementById(id);
const status=(id,dot,text,ok=false)=>{$(id).textContent=text;$(dot).classList.toggle("ok",ok);};
let googleTiles;
async function loadGoogleTiles(){
  if(!googleKey||googleKey.includes("PASTE_YOUR")){status("googleStatus","googleDot","Cần API key");return;}
  try{
    googleTiles=await Cesium.Cesium3DTileset.fromUrl(
      `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(googleKey)}`,
      {maximumScreenSpaceError:2,maximumMemoryUsage:768,dynamicScreenSpaceError:true}
    );
    viewer.scene.primitives.add(googleTiles);
    status("googleStatus","googleDot","Đã kết nối",true);
  }catch(e){console.error(e);status("googleStatus","googleDot","Lỗi API / billing");}
}

// Geographic data is fetched in small view windows, not as one enormous city-wide request.
let osmSource, lastOsmCenter=null, osmBusy=false;
const traffic=[];
const npcEntities=[];
const roadPaths=[];
function metersBetween(a,b){
  const dy=(a.lat-b.lat)*111320,dx=(a.lon-b.lon)*111320*Math.cos(Cesium.Math.toRadians(a.lat));
  return Math.hypot(dx,dy);
}
async function loadOsmWindow(lon,lat,force=false){
  if(osmBusy)return;
  if(lastOsmCenter&&!force&&metersBetween({lon,lat},lastOsmCenter)<1250)return;
  osmBusy=true;
  const radius=Math.max(.006,Math.min(.018,viewer.camera.positionCartographic.height/180000));
  const south=lat-radius, north=lat+radius, west=lon-radius/Math.cos(Cesium.Math.toRadians(lat)), east=lon+radius/Math.cos(Cesium.Math.toRadians(lat));
  const q=`[out:json][timeout:35];(way["highway"](${south},${west},${north},${east});way["building"](${south},${west},${north},${east});node["amenity"](${south},${west},${north},${east});node["shop"](${south},${west},${north},${east});node["tourism"](${south},${west},${north},${east});way["amenity"](${south},${west},${north},${east});way["shop"](${south},${west},${north},${east}););out center geom;`;
  try{
    const response=await fetch("https://overpass-api.de/api/interpreter",{method:"POST",
      headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:"data="+encodeURIComponent(q)});
    if(!response.ok)throw new Error("Overpass HTTP "+response.status);
    const data=await response.json();
    if(osmSource)viewer.dataSources.remove(osmSource,true);
    osmSource=new Cesium.CustomDataSource("OSM - roads buildings and places");
    roadPaths.length=0;
    for(const ent of traffic)viewer.entities.remove(ent);
    traffic.length=0;
    for(const ent of npcEntities)viewer.entities.remove(ent);
    npcEntities.length=0;
    let roads=0,buildings=0,places=0;
    for(const item of data.elements||[]){
      const tags=item.tags||{};
      const center=item.center||((item.lat&&item.lon)?{lat:item.lat,lon:item.lon}:null);
      if(item.type==="way"&&tags.highway&&item.geometry?.length>1){
        const pts=item.geometry.map(p=>({lon:p.lon,lat:p.lat}));
        roadPaths.push(pts);
        osmSource.entities.add({polyline:{positions:pts.map(p=>Cesium.Cartesian3.fromDegrees(p.lon,p.lat,1.5)),
          width:tags.highway==="motorway"||tags.highway==="primary"?3:1.6,
          material:Cesium.Color.fromCssColorString("#f3bd66").withAlpha(.78),clampToGround:true}});
        roads++;
      }
      if(item.type==="way"&&tags.building&&item.geometry?.length>2){
        const pts=item.geometry.map(p=>Cesium.Cartesian3.fromDegrees(p.lon,p.lat));
        const levels=Number(tags["building:levels"])||2;
        const explicit=Number.parseFloat(tags.height);
        const height=Math.max(3,Math.min(90,explicit||levels*3.1));
        const colors=["#b8a18a","#d3c0a6","#9faaa8","#c9b9a1","#aab8b0","#d7c8b3"];
        const seed=(Number(item.id)||0)%colors.length;
        osmSource.entities.add({polygon:{
          hierarchy:new Cesium.PolygonHierarchy(pts),height:0,extrudedHeight:height,
          material:Cesium.Color.fromCssColorString(colors[seed]).withAlpha(.86),
          outline:true,outlineColor:Cesium.Color.fromCssColorString("#554f48").withAlpha(.55)
        }});
        buildings++;
      }
      if(center&&(tags.amenity||tags.shop||tags.tourism)){
        const name=tags.name||tags.amenity||tags.shop||tags.tourism||"Địa điểm";
        const type=tags.amenity||tags.shop||tags.tourism;
        const pos=Cesium.Cartesian3.fromDegrees(center.lon,center.lat,3);
        const e=osmSource.entities.add({position:pos,
          point:{pixelSize:8,color:Cesium.Color.fromCssColorString("#27d6ad"),outlineColor:Cesium.Color.WHITE,outlineWidth:1},
          label:{text:name,font:"11px sans-serif",fillColor:Cesium.Color.WHITE,outlineColor:Cesium.Color.BLACK,
            outlineWidth:2,style:Cesium.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new Cesium.Cartesian2(0,-14),
            scaleByDistance:new Cesium.NearFarScalar(300,1,3500,.35)},
          description:`<b>${name}</b><br>Loại địa điểm: ${type}<br>Dữ liệu: OpenStreetMap`});
        e.name=name;
        e.properties=new Cesium.PropertyBag({placeType:type,placeName:name});
        npcEntities.push(e);places++;
      }
    }
    await viewer.dataSources.add(osmSource);
    spawnTraffic();
    lastOsmCenter={lon,lat};
    status("osmStatus","osmDot",`${roads} đường · ${buildings} nhà · ${places} điểm`,true);
  }catch(e){console.warn("OSM load failed",e);status("osmStatus","osmDot","Lỗi tải / thử lại");}
  finally{osmBusy=false;}
}

function spawnTraffic(){
  const paths=roadPaths.filter(p=>p.length>5);
  if(!paths.length)return;
  for(let i=0;i<Math.min(18,paths.length);i++){
    const path=paths[Math.floor(i*paths.length/Math.min(18,paths.length))];
    const start=(i*7)%Math.max(1,path.length-1);
    const vehicle={path,index:start,phase:0,speed:.8+(i%4)*.32};
    const entity=viewer.entities.add({
      position:new Cesium.CallbackProperty(()=>{
        const p=vehicle.path[Math.floor(vehicle.index)%vehicle.path.length];
        return Cesium.Cartesian3.fromDegrees(p.lon,p.lat,1.1);
      },false),
      ellipsoid:{radii:new Cesium.Cartesian3(1.7,.8,.65),
        material:Cesium.Color.fromCssColorString(["#e6e8e9","#d84c3f","#e6bd42","#2b75b9"][i%4])}
    });
    traffic.push(entity);
    entity._vehicle=vehicle;
  }
}

const player={lon:CITY.lon,lat:CITY.lat,heading:0,speed:0};
const playerPos=()=>Cesium.Cartesian3.fromDegrees(player.lon,player.lat,1.8);
const body=viewer.entities.add({position:new Cesium.CallbackProperty(playerPos,false),
  cylinder:{length:1.35,topRadius:.28,bottomRadius:.34,material:Cesium.Color.fromCssColorString("#1678e8"),outline:true,outlineColor:Cesium.Color.WHITE}});
viewer.entities.add({position:new Cesium.CallbackProperty(()=>Cesium.Cartesian3.fromDegrees(player.lon,player.lat,2.75),false),
  ellipsoid:{radii:new Cesium.Cartesian3(.27,.27,.27),material:Cesium.Color.fromCssColorString("#f1c49b")}});
viewer.entities.add({position:new Cesium.CallbackProperty(()=>Cesium.Cartesian3.fromDegrees(
  player.lon+Math.sin(player.heading)*.000012,player.lat+Math.cos(player.heading)*.000012,2.1),false),
  point:{pixelSize:8,color:Cesium.Color.YELLOW,outlineColor:Cesium.Color.BLACK,outlineWidth:1}});

const keys=new Set();
const keyMap={KeyW:"forward",ArrowUp:"forward",KeyS:"back",ArrowDown:"back",KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right",ShiftLeft:"run",ShiftRight:"run"};
window.addEventListener("keydown",e=>{if(keyMap[e.code]){keys.add(keyMap[e.code]);e.preventDefault();}});
window.addEventListener("keyup",e=>{if(keyMap[e.code])keys.delete(keyMap[e.code]);});
window.addEventListener("blur",()=>keys.clear());
document.querySelectorAll("[data-move]").forEach(b=>{
  const a=b.dataset.move;
  b.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(a);b.classList.add("pressed");});
  ["pointerup","pointercancel","pointerleave"].forEach(t=>b.addEventListener(t,e=>{e.preventDefault();keys.delete(a);b.classList.remove("pressed");}));
});

let previous=performance.now(),lastOsmCheck=0;
function animate(now){
  const dt=Math.min((now-previous)/1000,.05);previous=now;
  const direction=(keys.has("forward")?1:0)-(keys.has("back")?1:0);
  const turning=(keys.has("right")?1:0)-(keys.has("left")?1:0);
  player.heading+=turning*1.8*dt;
  player.speed=direction*(keys.has("run")?5.2:2.2);
  if(direction){
    const d=player.speed*dt;
    player.lat+=Math.cos(player.heading)*d/111320;
    player.lon+=Math.sin(player.heading)*d/(111320*Math.cos(Cesium.Math.toRadians(player.lat)));
  }
  $("playerState").textContent=direction?(keys.has("run")?"ĐANG CHẠY":"ĐANG ĐI BỘ"):"ĐỨNG YÊN";
  $("playerSpeed").textContent=Math.abs(player.speed).toFixed(1)+" m/s";
  traffic.forEach(ent=>{
    const v=ent._vehicle;if(!v)return;
    v.phase+=dt*v.speed;
    v.index=(v.index+Math.max(0,Math.floor(v.phase)))%v.path.length;
    v.phase%=1;
  });
  if(now-lastOsmCheck>5000){lastOsmCheck=now;loadOsmWindow(player.lon,player.lat);}
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

function speak(text){
  if(!("speechSynthesis" in window)){alert("Trình duyệt này chưa hỗ trợ đọc tiếng nói.");return;}
  speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang="vi-VN";utterance.rate=.94;utterance.pitch=1;
  const voices=speechSynthesis.getVoices();
  utterance.voice=voices.find(v=>v.lang.toLowerCase().startsWith("vi"))||null;
  speechSynthesis.speak(utterance);
}
viewer.selectedEntityChanged.addEventListener(entity=>{
  if(!entity||!entity.name)return;
  $("npcName").textContent=entity.name;
  $("npcLine").textContent=`Chào bạn! Đây là ${entity.name}. Bạn đang khám phá khu vực Cần Thơ. Chúc bạn có chuyến tham quan vui vẻ!`;
  $("npcPanel").classList.add("visible");
});
$("npcSpeak").addEventListener("click",()=>speak($("npcLine").textContent));
$("npcClose").addEventListener("click",()=>{$("npcPanel").classList.remove("visible");viewer.selectedEntity=undefined;});
$("followButton").addEventListener("click",()=>{viewer.trackedEntity=body;});
$("homeButton").addEventListener("click",()=>{
  viewer.trackedEntity=undefined;player.lon=CITY.lon;player.lat=CITY.lat;player.heading=0;
  viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(CITY.lon,CITY.lat,850),
    orientation:{heading:0,pitch:Cesium.Math.toRadians(-55),roll:0},duration:1.6});
});
loadGoogleTiles();
loadOsmWindow(CITY.lon,CITY.lat,true);


// --- Final usability layer: place search, GPS, coordinates and display controls ---
const coordinateNode = document.getElementById("liveCoordinates");
const cameraButton = document.getElementById("cameraModeButton");
const locateButton = document.getElementById("locateButton");
const searchForm = document.getElementById("placeSearchForm");
const searchInput = document.getElementById("placeSearchInput");
const searchResult = document.getElementById("placeSearchResult");
let followCamera = false;
let nightMode = false;

function updateCoordinates(){
  if(coordinateNode) coordinateNode.textContent = player.lat.toFixed(5)+"°N, "+player.lon.toFixed(5)+"°E";
}
const oldAnimateCoordinateHook = requestAnimationFrame;
setInterval(updateCoordinates, 500);

cameraButton?.addEventListener("click",()=>{
  followCamera=!followCamera;
  viewer.trackedEntity=followCamera?body:undefined;
  cameraButton.textContent=followCamera?"Tắt camera theo nhân vật":"Bật camera theo nhân vật";
});
locateButton?.addEventListener("click",()=>{
  if(!navigator.geolocation){searchResult.textContent="Thiết bị không hỗ trợ định vị.";return;}
  searchResult.textContent="Đang xin quyền vị trí…";
  navigator.geolocation.getCurrentPosition(pos=>{
    player.lat=pos.coords.latitude; player.lon=pos.coords.longitude;
    viewer.trackedEntity=undefined;
    viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(player.lon,player.lat,950),
      orientation:{heading:0,pitch:Cesium.Math.toRadians(-55),roll:0},duration:1.5});
    loadOsmWindow(player.lon,player.lat,true);
    searchResult.textContent="Đã đưa bản đồ đến vị trí thiết bị.";
    updateCoordinates();
  },err=>{
    searchResult.textContent=err.code===1?"Bạn chưa cấp quyền vị trí. Hãy cho phép định vị trong trình duyệt.":"Không lấy được vị trí. Hãy kiểm tra GPS và thử lại.";
  },{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
});
searchForm?.addEventListener("submit",async e=>{
  e.preventDefault();
  const term=searchInput.value.trim();
  if(!term)return;
  searchResult.textContent="Đang tìm địa điểm…";
  try{
    const url="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=vn&q="+encodeURIComponent(term+" Cần Thơ");
    const response=await fetch(url,{headers:{Accept:"application/json"}});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const found=await response.json();
    if(!found.length){searchResult.textContent="Không tìm thấy địa điểm. Thử tên đường hoặc địa danh khác.";return;}
    const p=found[0],lat=Number(p.lat),lon=Number(p.lon);
    player.lat=lat;player.lon=lon;viewer.trackedEntity=undefined;
    viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(lon,lat,750),
      orientation:{heading:0,pitch:Cesium.Math.toRadians(-58),roll:0},duration:1.6});
    loadOsmWindow(lon,lat,true);
    searchResult.textContent=p.display_name;
    updateCoordinates();
  }catch(err){console.warn(err);searchResult.textContent="Máy chủ tìm kiếm đang bận. Vui lòng thử lại sau.";}
});
document.getElementById("nightModeButton")?.addEventListener("click",e=>{
  nightMode=!nightMode;
  viewer.scene.globe.enableLighting=true;
  viewer.clock.currentTime=Cesium.JulianDate.fromDate(new Date(nightMode?"2026-12-31T19:00:00Z":"2026-12-31T05:00:00Z"));
  viewer.clock.shouldAnimate=false;
  e.currentTarget.textContent=nightMode?"Chuyển ánh sáng ban ngày":"Chuyển ánh sáng buổi tối";
});
