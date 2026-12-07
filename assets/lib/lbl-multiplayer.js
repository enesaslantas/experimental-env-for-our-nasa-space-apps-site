/* =========================================================
   Left Behind League · Firebase Realtime Database 3D Multiplayer (v3)
   - 3D Avatar Senkronizasyonu + Elde Bidon Gosterimi
   - 3 Kisilik Arac Yolcu Sistemi (1 Surucu + 2 Yolcu)
   - Ortak Paylasilan Araclar (Rover & Kasif-1) + Spawn Noktasinda Otomatik Yeniden Dogma
   - Kalici Online 3B Insa (Base Building) Senkronizasyonu (Ciksan da Silinmez!)
   ========================================================= */
import { attachTrunkToHeli, animateHeliTrunk, buildFuelCanister } from "./lbl-systems.js?v=mp-v5";

const FIREBASE_SDK_VER = "10.14.1";
const MAX_PASSENGERS = 2;
const IDLE_VEH_TTL_MS = 30 * 60 * 1000; // Kullanilmayan araclar 30 dk sonra otomatik silinir
let _fbModulesPromise = null;

async function loadFirebaseModules() {
  if (!_fbModulesPromise) {
    _fbModulesPromise = Promise.all([
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VER}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VER}/firebase-database.js`)
    ]);
  }
  return _fbModulesPromise;
}

function getFirebaseConfig() {
  try {
    if (window.LBL_FIREBASE_CONFIG) return window.LBL_FIREBASE_CONFIG;
    if (window.parent && window.parent !== window && window.parent.LBL_FIREBASE_CONFIG) {
      return window.parent.LBL_FIREBASE_CONFIG;
    }
  } catch (e) {}
  return null;
}

function getOptions() {
  const defaults = { defaultRoom: "genel", sendIntervalMs: 80, staleTimeoutMs: 25000 };
  try {
    if (window.LBL_MP_OPTIONS) return { ...defaults, ...window.LBL_MP_OPTIONS };
    if (window.parent && window.parent !== window && window.parent.LBL_MP_OPTIONS) {
      return { ...defaults, ...window.parent.LBL_MP_OPTIONS };
    }
  } catch (e) {}
  return defaults;
}

function getUrlRoom() {
  try {
    const q1 = new URLSearchParams(window.location.search).get("room");
    if (q1) return q1;
  } catch (e) {}
  try {
    if (window.parent && window.parent !== window) {
      const q2 = new URLSearchParams(window.parent.location.search).get("room");
      if (q2) return q2;
    }
  } catch (e) {}
  return null;
}

function isConfigValid(cfg) {
  return !!(
    cfg &&
    cfg.apiKey && !String(cfg.apiKey).includes("BURAYA_") &&
    cfg.databaseURL && !String(cfg.databaseURL).includes("BURAYA_") &&
    cfg.projectId && !String(cfg.projectId).includes("BURAYA_")
  );
}

function sanitizeRoom(raw) {
  const s = String(raw || "genel").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 18);
  return s || "genel";
}

function angleLerp(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function getSeatLocalOffset(type, seat) {
  if (type === "heli") {
    if (seat === 1) return [1.32, 1.12, -0.18];
    if (seat === 2) return [-1.32, 1.12, -0.18];
    return [0, 1.12, -0.12];
  }
  if (seat === 1) return [0.61, 0.88, -0.96];
  if (seat === 2) return [-0.61, 0.88, -0.96];
  return [0, 0.88, -0.08];
}

function injectStyles() {
  if (document.getElementById("lbl-mp-style")) return;
  const st = document.createElement("style");
  st.id = "lbl-mp-style";
  st.textContent = `
    #mpHud{position:fixed;top:104px;left:18px;z-index:26;font:12.5px/1.35 "Segoe UI",system-ui,sans-serif;color:#eef4ff;user-select:none}
    body.heli-on #mpHud{top:auto;bottom:16px;left:18px}
    #mpBadge{display:inline-flex;align-items:center;gap:7px;background:rgba(8,12,22,.82);border:1px solid rgba(150,190,255,.42);border-radius:999px;padding:6px 12px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.38)}
    #mpBadge .dot{width:8px;height:8px;border-radius:50%;background:#6b7280;flex:none}
    #mpBadge.on .dot{background:#4ade80;box-shadow:0 0 8px #4ade80}
    #mpBadge.off .dot{background:#f59e0b}
    #mpBadge.err .dot{background:#ef4444}
    #mpPanel{display:none;margin-top:8px;width:274px;max-width:88vw;background:rgba(8,12,22,.93);border:1px solid rgba(150,190,255,.4);border-radius:12px;padding:10px;box-shadow:0 12px 30px rgba(0,0,0,.55)}
    #mpPanel.open{display:block}
    #mpPanel .row{display:flex;gap:6px;margin-bottom:8px}
    #mpPanel input{flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(150,190,255,.38);background:rgba(255,255,255,.09);color:#fff;font:inherit;outline:none}
    #mpPanel button{padding:6px 9px;border-radius:8px;border:1px solid rgba(150,190,255,.42);background:rgba(70,120,255,.32);color:#fff;cursor:pointer;font:inherit;font-weight:600}
    #mpPanel button:hover{background:rgba(70,120,255,.52)}
    #mpPlayers{max-height:112px;overflow:auto;font-size:12px;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.14)}
    #mpPlayers .pl{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:3px 4px;opacity:.95}
    #mpPlayers .pl-r{display:flex;align-items:center;gap:5px;flex:none}
    #mpPlayers .pl-seat{font-size:10.5px;color:#ffd166;font-weight:700}
    #mpPlayers .pl-join{padding:2px 7px;font-size:11px;border-radius:999px;border:1px solid #06d6a0;background:rgba(6,214,160,.24);color:#b6ffea;cursor:pointer;font-weight:700}
    #mpPlayers .pl-join:hover{background:rgba(6,214,160,.52);color:#fff}
    #mpPlayers .pl-join.exit{border-color:#ff8fa3;background:rgba(239,71,111,.35);color:#ffd6de}
    #mpChatLog{max-height:92px;overflow:auto;font-size:11.5px;margin-bottom:6px;display:flex;flex-direction:column;gap:3px}
    #mpChatLog .msg{background:rgba(255,255,255,.07);padding:3px 6px;border-radius:6px;word-break:break-word}
    #mpChatLog .msg b{color:#9fc4ff}
    #mpEmotes{display:flex;gap:4px;margin-bottom:6px}
    #mpEmotes button{flex:1;padding:4px 0;font-size:14px}
    .mp-tag{position:fixed;transform:translate(-50%,-100%);pointer-events:none;z-index:12;background:rgba(8,12,24,.82);border:1px solid rgba(150,190,255,.48);color:#fff;font:600 11.5px/1.25 "Segoe UI",system-ui,sans-serif;padding:3px 8px;border-radius:999px;white-space:nowrap;display:none}
    .mp-tag .mp-bub{display:block;margin-bottom:3px;background:#ffffff;color:#111827;padding:3px 8px;border-radius:10px;font-weight:700;text-align:center}
    #mpPassBtn{position:fixed;left:50%;bottom:206px;transform:translateX(-50%);z-index:28;display:none;padding:10px 20px;font:700 14.5px/1.2 "Segoe UI",system-ui,sans-serif;border-radius:999px;border:2px solid #80ffdb;background:linear-gradient(135deg,#0ea57a,#087f5b);color:#fff;cursor:pointer;box-shadow:0 6px 22px rgba(0,0,0,.5);white-space:nowrap;user-select:none;touch-action:manipulation}
    #mpPassBtn:hover{filter:brightness(1.12)}
    #mpPassBtn.exit{border-color:#ffb08f;background:linear-gradient(135deg,#e76f51,#c13c2a)}
    #mpPassBtn.board-shared{border-color:#ffd166;background:linear-gradient(135deg,#2f6fd6,#1a428a)}
    #mpPassBanner{position:fixed;left:50%;top:114px;transform:translateX(-50%);z-index:24;display:none;padding:5px 14px;border-radius:999px;background:rgba(8,14,28,.82);border:1px solid rgba(128,255,219,.55);color:#b6ffea;font:700 12.5px/1.3 "Segoe UI",system-ui,sans-serif;pointer-events:none;white-space:nowrap}
    body.mob-hud-on #mpHud{top:58px;left:10px;bottom:auto}
    body.mob-hud-on #vitals{display:none !important}
    body.mob-hud-on #mpBadge{padding:4px 9px;font-size:11px}
    body.mob-hud-on #mpPassBtn{top:auto;bottom:196px;padding:8px 15px;font-size:12.5px}
    body.mob-hud-on #mpPassBanner{top:92px;font-size:11px}
    @media (orientation:portrait) and (max-width:600px){
      body.mob-hud-on #mpHud{top:60px;left:8px}
      body.mob-hud-on #mpPassBtn{bottom:204px}
      body.mob-hud-on #mpPassBanner{top:94px}
    }
  `;
  document.head.appendChild(st);
}

export function createMultiplayer(ctx) {
  injectStyles();

  const opts = getOptions();
  let roomId = sanitizeRoom(getUrlRoom() || localStorage.getItem("lbl_mp_room") || opts.defaultRoom);
  const myId = "p_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);

  const remotes = new Map();
  const sharedVehs = new Map();
  const tmpV = new ctx.THREE.Vector3();
  const _seatV = new ctx.THREE.Vector3();
  const _vehE = new ctx.THREE.Euler(0, 0, 0, "YXZ");
  const _vehQ = new ctx.THREE.Quaternion();
  const _camPos = new ctx.THREE.Vector3();
  const _camTarget = new ctx.THREE.Vector3();

  const PASS = {
    on: false,
    hostId: "",
    hostType: "",
    seat: 0,
    hostName: "",
    camYawOff: 0,
    lastPYaw: 0,
    camReady: false
  };

  let fb = null;
  let connected = false;
  let connecting = false;
  let errorMsg = "";
  let started = false;
  let unsubPlayers = null;
  let unsubChat = null;
  let unsubVehicles = null;
  let unsubBuilds = null;
  let myRef = null;
  let activeVehId = null;
  let activeVehType = null;
  let lastSent = 0;
  let lastVehSent = 0;
  let lastSpawnCheck = 0;
  let pendingEmote = null;
  let lastBubbleText = "";
  let lastBubbleUntil = 0;
  let nearCandidate = null;
  let nearSharedVeh = null;

  const roverSpawnPad = ctx.getRoverSpawnPos ? ctx.getRoverSpawnPos() : { x: -6.5, z: -2.0 };
  const heliSpawnPad = ctx.getHeliSpawnPos ? ctx.getHeliSpawnPos() : { x: 12, z: -12 };

  try {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d");
    x.strokeStyle = "rgba(128,255,219,.85)"; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.stroke();
    x.fillStyle = "rgba(255,255,255,.9)"; x.font = "bold 46px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("ROVER", 128, 128);
    const padM = new ctx.THREE.Mesh(
      new ctx.THREE.CircleGeometry(2.6, 36),
      new ctx.THREE.MeshStandardMaterial({ map: new ctx.THREE.CanvasTexture(c), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })
    );
    padM.rotation.x = -Math.PI / 2;
    const py = ctx.getTerrainH ? ctx.getTerrainH(roverSpawnPad.x, roverSpawnPad.z) : 0;
    padM.position.set(roverSpawnPad.x, py + 0.04, roverSpawnPad.z);
    ctx.scene.add(padM);
  } catch (e) {}

  const hud = document.createElement("div");
  hud.id = "mpHud";
  hud.style.display = "none";
  hud.innerHTML = `
    <div id="mpBadge" class="off" title="Multiplayer">
      <span class="dot"></span>
      <span id="mpStatus">Offline</span>
    </div>
    <div id="mpPanel">
      <div class="row">
        <input id="mpRoomIn" maxlength="18" placeholder="Oda kodu..." value="${roomId}">
        <button type="button" id="mpRoomBtn">Katıl</button>
        <button type="button" id="mpCopyBtn" title="Davet linkini kopyala">🔗</button>
      </div>
      <div id="mpPlayers"></div>
      <div id="mpEmotes">
        <button type="button" data-em="wave" data-tr="👋 Selam!" data-en="👋 Hi!">👋</button>
        <button type="button" data-em="cheer" data-tr="🚀 Harika!" data-en="🚀 Awesome!">🚀</button>
        <button type="button" data-em="spin" data-tr="🤩 Buldum!" data-en="🤩 Found it!">🤩</button>
        <button type="button" data-em="jump" data-tr="🚙 Geliyorum!" data-en="🚙 Coming!">🚙</button>
      </div>
      <div id="mpChatLog"></div>
      <div class="row" style="margin-bottom:0">
        <input id="mpChatIn" maxlength="80" placeholder="Mesaj yaz...">
        <button type="button" id="mpChatSend">➤</button>
      </div>
    </div>
  `;
  document.body.appendChild(hud);

  const passBtn = document.createElement("button");
  passBtn.id = "mpPassBtn";
  passBtn.type = "button";
  document.body.appendChild(passBtn);

  const passBanner = document.createElement("div");
  passBanner.id = "mpPassBanner";
  document.body.appendChild(passBanner);

  const badge = hud.querySelector("#mpBadge");
  const statusEl = hud.querySelector("#mpStatus");
  const panel = hud.querySelector("#mpPanel");
  const roomIn = hud.querySelector("#mpRoomIn");
  const roomBtn = hud.querySelector("#mpRoomBtn");
  const copyBtn = hud.querySelector("#mpCopyBtn");
  const playersEl = hud.querySelector("#mpPlayers");
  const chatLog = hud.querySelector("#mpChatLog");
  const chatIn = hud.querySelector("#mpChatIn");
  const chatSend = hud.querySelector("#mpChatSend");

  [hud, passBtn].forEach(el => {
    ["pointerdown", "mousedown", "touchstart"].forEach(ev => {
      el.addEventListener(ev, e => e.stopPropagation());
    });
  });
  [roomIn, chatIn].forEach(inp => {
    inp.addEventListener("keydown", e => e.stopPropagation());
    inp.addEventListener("keyup", e => e.stopPropagation());
  });

  badge.onclick = () => panel.classList.toggle("open");

  function t(tr, en) {
    return (ctx.getLang ? ctx.getLang() : "tr") === "en" ? en : tr;
  }

  function flash(msg) {
    if (ctx.showFlash) ctx.showFlash(msg);
  }

  function getOccupiedSeats(hostUid, excludeUid = null) {
    const used = new Set();
    if (PASS.on && PASS.hostId === hostUid && myId !== excludeUid) used.add(PASS.seat);
    for (const [uid, r] of remotes) {
      if (uid === excludeUid) continue;
      if (r.target && r.target.hostId === hostUid && (r.target.seat === 1 || r.target.seat === 2)) {
        used.add(r.target.seat);
      }
    }
    return used;
  }

  function findFreeSeat(hostUid) {
    const used = getOccupiedSeats(hostUid, myId);
    if (!used.has(1)) return 1;
    if (!used.has(2)) return 2;
    return 0;
  }

  function getPassengerCount(hostUid) {
    return getOccupiedSeats(hostUid).size;
  }

  function getBasePath() {
    return `rooms/${roomId}/${ctx.planet}`;
  }

  function patchSharedVehicle(vid, patchObj) {
    if (!connected || !fb || !vid) return;
    const vRef = fb.dbMod.ref(fb.db, `${getBasePath()}/vehicles/${vid}`);
    fb.dbMod.update(vRef, { ...patchObj, ts: Date.now() }).catch(() => {});
  }

  function createSharedVehicleRecord(type, x, z, yaw = 0, isPad = true, driverId = "") {
    if (!connected || !fb) return null;
    const vid = `${type}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const y = ctx.getTerrainH ? ctx.getTerrainH(x, z) : 0;
    const payload = {
      type,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      z: Math.round(z * 100) / 100,
      yaw: Math.round(yaw * 1000) / 1000,
      pitch: 0,
      roll: 0,
      batt: 1,
      trunkOpen: false,
      canisters: 0,
      driverId: driverId || "",
      moving: false,
      heliAir: false,
      spawnPad: !!isPad,
      lastUsedTs: Date.now(),
      ts: Date.now()
    };
    fb.dbMod.set(fb.dbMod.ref(fb.db, `${getBasePath()}/vehicles/${vid}`), payload).catch(() => {});
    return vid;
  }

  function claimSharedVehicle(vid) {
    const v = sharedVehs.get(vid);
    if (!v) return null;
    if (v.driverId && v.driverId !== myId) {
      flash(t("Bu aracı şu an başka biri sürüyor!", "Someone else is driving this vehicle!"));
      return null;
    }
    activeVehId = vid;
    activeVehType = v.type;
    if (connected && fb) {
      const dRef = fb.dbMod.ref(fb.db, `${getBasePath()}/vehicles/${vid}/driverId`);
      fb.dbMod.onDisconnect(dRef).set("").catch(() => {});
      patchSharedVehicle(vid, { driverId: myId, spawnPad: false, lastUsedTs: Date.now() });
    }
    return v;
  }

  function ensureActiveVehicleForLocalDrive(type, x, z, yaw) {
    if (!connected || !fb) return null;
    if (activeVehId && activeVehType === type) return activeVehId;
    let best = null, bd = 6.5;
    for (const v of sharedVehs.values()) {
      if (v.type !== type || v.driverId) continue;
      const d = Math.hypot(v.x - x, v.z - z);
      if (d < bd) { bd = d; best = v; }
    }
    if (best) {
      claimSharedVehicle(best.id);
      return best.id;
    }
    const vid = createSharedVehicleRecord(type, x, z, yaw, false, myId);
    if (vid) {
      activeVehId = vid;
      activeVehType = type;
      const dRef = fb.dbMod.ref(fb.db, `${getBasePath()}/vehicles/${vid}/driverId`);
      fb.dbMod.onDisconnect(dRef).set("").catch(() => {});
    }
    return vid;
  }

  function releaseSharedVehicle(finalState) {
    if (!activeVehId) return;
    const vid = activeVehId;
    activeVehId = null;
    activeVehType = null;
    if (connected && fb) {
      const dRef = fb.dbMod.ref(fb.db, `${getBasePath()}/vehicles/${vid}/driverId`);
      fb.dbMod.onDisconnect(dRef).cancel().catch(() => {});
      patchSharedVehicle(vid, { ...(finalState || {}), driverId: "", moving: false, heliAir: false, spawnPad: false, lastUsedTs: Date.now() });
    }
  }

  function ensureSpawnPadsReplenished() {
    if (!connected || !fb || !started) return;
    const now = Date.now();
    if (now - lastSpawnCheck < 2500) return;
    lastSpawnCheck = now;

    let minUid = myId;
    for (const uid of remotes.keys()) if (uid < minUid) minUid = uid;
    if (minUid !== myId) return;

    for (const v of sharedVehs.values()) {
      if (v.driverId) continue;
      const idleAge = now - (v.lastUsedTs || v.ts || now);
      if (!v.spawnPad && idleAge >= IDLE_VEH_TTL_MS) {
        fb.dbMod.remove(fb.dbMod.ref(fb.db, `${getBasePath()}/vehicles/${v.id}`)).catch(() => {});
      }
    }
    const onlineCount = remotes.size + 1;
    const maxPerType = Math.max(4, onlineCount + 2);

    const checkType = (type, pad, defaultYaw) => {
      const list = [];
      let hasOnPad = false;
      for (const v of sharedVehs.values()) {
        if (v.type !== type) continue;
        list.push(v);
        if (!v.driverId && Math.hypot(v.x - pad.x, v.z - pad.z) < 5.5) {
          hasOnPad = true;
        }
      }
      if (!hasOnPad) {
        if (list.length >= maxPerType) {
          const idle = list.filter(v => !v.driverId).sort((a, b) => (a.ts || 0) - (b.ts || 0));
          if (idle.length > 0) {
            fb.dbMod.remove(fb.dbMod.ref(fb.db, `${getBasePath()}/vehicles/${idle[0].id}`)).catch(() => {});
          }
        }
        createSharedVehicleRecord(type, pad.x, pad.z, defaultYaw, true, "");
      }
    };

    checkType("rover", roverSpawnPad, 0);
    checkType("heli", heliSpawnPad, Math.PI * 0.15);
  }

  function removeSharedVehMesh(vid) {
    const v = sharedVehs.get(vid);
    if (!v) return;
    if (v.mesh) ctx.scene.remove(v.mesh);
    sharedVehs.delete(vid);
  }

  function clearSharedVehicles() {
    for (const vid of Array.from(sharedVehs.keys())) removeSharedVehMesh(vid);
  }

  function buildSharedVehMesh(type) {
    let mesh = null;
    if (type === "heli" && typeof ctx.buildHeli === "function") {
      mesh = ctx.buildHeli();
      attachTrunkToHeli(mesh, ctx.THREE);
    } else if (type === "rover" && typeof ctx.buildRover === "function") {
      mesh = ctx.buildRover();
      mesh.scale.setScalar(1.18);
    }
    if (mesh) {
      mesh.rotation.order = "YXZ";
      ctx.scene.add(mesh);
    }
    return mesh;
  }

  function resolveSharedVehicleCollisions(obj, radius) {
    for (const v of sharedVehs.values()) {
      if (v.driverId || !v.mesh || !v.mesh.visible) continue;
      const lim = (v.type === "heli" ? 2.1 : 1.55) + radius;
      const dx = obj.x - v.x, dz = obj.z - v.z;
      const d = Math.hypot(dx, dz);
      if (d < lim && d > 0.001 && Math.abs((obj.y || 0) - (v.y || 0)) < 2.6) {
        obj.x = v.x + (dx / d) * lim;
        obj.z = v.z + (dz / d) * lim;
      }
    }
  }

  function boardHost(hostUid) {
    const rec = remotes.get(hostUid);
    if (!rec || !rec.target) return false;
    const isHeli = !!rec.target.heli;
    const isRide = !!rec.target.ride && !isHeli;
    if (!isHeli && !isRide) {
      flash(t("Bu oyuncu şu an bir araçta değil.", "This player is not in a vehicle."));
      return false;
    }
    if (ctx.canPlayerBoard && !ctx.canPlayerBoard()) {
      flash(t("Havadayken veya fırtınada araca binemezsin!", "Cannot board mid-air or during a storm!"));
      return false;
    }
    if (typeof ctx.onBeforeBoardPassenger === "function") {
      const ok = ctx.onBeforeBoardPassenger();
      if (ok === false) return false;
    }
    const freeSeat = findFreeSeat(hostUid);
    if (!freeSeat) {
      flash(t("Araç dolu! (En fazla 3 kişi)", "Vehicle is full! (Max 3 players)"));
      return false;
    }
    const P = ctx.getPlayerObj ? ctx.getPlayerObj() : null;
    PASS.on = true;
    PASS.hostId = hostUid;
    PASS.hostType = isHeli ? "heli" : "rover";
    PASS.seat = freeSeat;
    PASS.hostName = rec.target.name || t("Kâşif", "Explorer");
    PASS.camYawOff = 0;
    PASS.lastPYaw = P ? P.yaw : 0;
    PASS.camReady = false;

    const vehLabel = isHeli ? t("uzay aracına", "spacecraft") : t("roverına", "rover");
    flash(t(`🤝 ${PASS.hostName} adlı kâşifin ${vehLabel} bindin!`, `🤝 Boarded ${PASS.hostName}'s ${vehLabel}!`));
    pushLocalState(true);
    renderPlayerList();
    updatePassUI();
    return true;
  }

  function exitPassenger(reasonMsg = null) {
    if (!PASS.on) return false;
    const prevType = PASS.hostType;
    const hostRec = remotes.get(PASS.hostId);
    const P = ctx.getPlayerObj ? ctx.getPlayerObj() : null;
    const H = ctx.getTerrainH;

    PASS.on = false;
    PASS.hostId = "";
    PASS.hostType = "";
    PASS.seat = 0;
    PASS.hostName = "";
    PASS.camReady = false;

    if (P) {
      const baseYaw = hostRec ? hostRec.pos.yaw : P.yaw;
      const baseX = hostRec ? hostRec.pos.x : P.x;
      const baseZ = hostRec ? hostRec.pos.z : P.z;
      const baseY = hostRec ? hostRec.pos.y : P.y;
      const side = Math.cos(baseYaw);
      const sideZ = -Math.sin(baseYaw);
      const dist = prevType === "heli" ? 3.2 : 2.5;
      P.x = baseX + side * dist;
      P.z = baseZ + sideZ * dist;
      const gy = H ? H(P.x, P.z) : 0;
      if (baseY > gy + 2.0) { P.y = baseY; P.vy = 0; P.onG = false; }
      else { P.y = gy; P.vy = 0; P.onG = true; }
      P.yaw = baseYaw;
      P.pitch = 0;
    }

    if (typeof ctx.onPassengerExit === "function") ctx.onPassengerExit();
    flash(reasonMsg || t("⬇ Araçtan indin.", "⬇ Exited the vehicle."));
    pushLocalState(true);
    renderPlayerList();
    updatePassUI();
    return true;
  }

  function resolveSeatConflicts() {
    if (!PASS.on) return;
    const hostRec = remotes.get(PASS.hostId);
    if (!hostRec || !hostRec.target) {
      exitPassenger(t("Sürücü ayrıldı, araçtan indin.", "Driver left, you exited the vehicle."));
      return;
    }
    const nowHeli = !!hostRec.target.heli;
    const nowRide = !!hostRec.target.ride && !nowHeli;
    if (!nowHeli && !nowRide) {
      exitPassenger(t("Sürücü araçtan indi.", "Driver exited the vehicle."));
      return;
    }
    PASS.hostType = nowHeli ? "heli" : "rover";
    PASS.hostName = hostRec.target.name || PASS.hostName;

    for (const [uid, r] of remotes) {
      if (r.target && r.target.hostId === PASS.hostId && r.target.seat === PASS.seat && uid < myId) {
        const alt = PASS.seat === 1 ? 2 : 1;
        const used = getOccupiedSeats(PASS.hostId, myId);
        if (!used.has(alt)) { PASS.seat = alt; pushLocalState(true); }
        else exitPassenger(t("Araç doldu!", "Vehicle is full!"));
        break;
      }
    }
  }

  function refreshStaticTexts() {
    roomIn.placeholder = t("Oda kodu...", "Room code...");
    roomBtn.textContent = t("Katıl", "Join");
    chatIn.placeholder = t("Mesaj yaz...", "Type a message...");
    copyBtn.title = t("Davet linkini kopyala", "Copy invite link");
    updateBadge();
    updatePassUI();
  }

  function updateBadge() {
    const count = remotes.size + (connected ? 1 : 0);
    if (!isConfigValid(getFirebaseConfig())) {
      badge.className = "off";
      statusEl.textContent = t("Solo · Key Yok", "Solo · No Key");
      return;
    }
    if (errorMsg) {
      badge.className = "err";
      statusEl.textContent = t("Bağlantı Hatası", "Connection Error");
      return;
    }
    if (connecting) {
      badge.className = "off";
      statusEl.textContent = t("Bağlanıyor…", "Connecting…");
      return;
    }
    badge.className = connected ? "on" : "off";
    statusEl.textContent = connected
      ? `${roomId} · ${count} ${t("kâşif", "online")}`
      : t("Offline", "Offline");
  }

  function renderPlayerList() {
    const loc = ctx.getLocalState();
    const myDriving = loc.heli || loc.ride;
    const myIc = loc.heli ? "🚁" : loc.ride ? "🚙" : PASS.on ? "💺" : "🟢";
    const mySeatTxt = myDriving ? `<span class="pl-seat">${1 + getPassengerCount(myId)}/3</span>` : "";
    let html = `<div class="pl"><span>${myIc} ${escapeHtml(loc.name || t("Kâşif", "Explorer"))} (${t("Sen", "You")})</span><span class="pl-r">${mySeatTxt}<span>${loc.found || 0}★</span></span></div>`;

    for (const [uid, r] of remotes) {
      const st = r.target || {};
      const isDriver = !!(st.heli || st.ride) && !st.hostId;
      const modeIc = st.hostId ? "💺" : st.heli ? "🚁" : st.ride ? "🚙" : "🚶";
      let actionHtml = "";
      if (isDriver) {
        const occ = 1 + getPassengerCount(uid);
        if (PASS.on && PASS.hostId === uid) {
          actionHtml = `<span class="pl-seat">${occ}/3</span><button type="button" class="pl-join exit" data-exit="1">${t("İn", "Exit")}</button>`;
        } else if (occ < 1 + MAX_PASSENGERS) {
          actionHtml = `<span class="pl-seat">${occ}/3</span><button type="button" class="pl-join" data-board="${escapeHtml(uid)}">${t("+Bin", "+Ride")}</button>`;
        } else {
          actionHtml = `<span class="pl-seat">3/3</span>`;
        }
      }
      html += `<div class="pl"><span>${modeIc} ${escapeHtml(st.name || t("Kâşif", "Explorer"))}</span><span class="pl-r">${actionHtml}<span>${st.found || 0}★</span></span></div>`;
    }
    playersEl.innerHTML = html;
    updateBadge();
  }

  playersEl.addEventListener("click", e => {
    const exitB = e.target.closest("[data-exit]");
    if (exitB) { exitPassenger(); return; }
    const boardB = e.target.closest("[data-board]");
    if (boardB) boardHost(boardB.dataset.board);
  });

  function updatePassUI() {
    if (!started) {
      passBtn.style.display = "none";
      passBanner.style.display = "none";
      return;
    }
    if (PASS.on) {
      const ic = PASS.hostType === "heli" ? "🚁" : "🚙";
      const total = 1 + getPassengerCount(PASS.hostId);
      passBtn.textContent = t("⬇ Araçtan İn (G)", "⬇ Exit Vehicle (G)");
      passBtn.className = "exit";
      passBtn.style.display = "block";
      passBanner.textContent = t(
        `${ic} ${PASS.hostName} sürüyor · Yolcu ${PASS.seat} (${total}/3)`,
        `${ic} ${PASS.hostName} driving · Seat ${PASS.seat} (${total}/3)`
      );
      passBanner.style.display = "block";
      return;
    }

    passBanner.style.display = "none";
    const loc = ctx.getLocalState();
    if (!loc.ride && !loc.heli && nearCandidate) {
      const ic = nearCandidate.type === "heli" ? "🚁" : "🚙";
      const occ = 1 + getPassengerCount(nearCandidate.uid);
      passBtn.textContent = t(
        `🤝 Yolcu Ol: ${nearCandidate.name} ${ic} (${occ}/3 · G)`,
        `🤝 Ride with ${nearCandidate.name} ${ic} (${occ}/3 · G)`
      );
      passBtn.className = "";
      passBtn.style.display = "block";
    } else if (!loc.ride && !loc.heli && nearSharedVeh) {
      const isH = nearSharedVeh.type === "heli";
      const fuelTxt = isH ? ` · ${Math.round((nearSharedVeh.batt ?? 1) * 100)}%⛽` : "";
      passBtn.textContent = isH
        ? t(`🚀 Uzay Aracına Bin (H)${fuelTxt}`, `🚀 Board Spacecraft (H)${fuelTxt}`)
        : t(`🚙 Rover'ı Sür (H)`, `🚙 Drive Rover (H)`);
      passBtn.className = "board-shared";
      passBtn.style.display = "block";
    } else {
      passBtn.style.display = "none";
    }
  }

  function tryBoardNearestShared() {
    if (!nearSharedVeh || !ctx.onBoardSharedVehicle) return false;
    if (ctx.canPlayerBoard && !ctx.canPlayerBoard()) {
      flash(t("Havadayken veya fırtınada araca binemezsin!", "Cannot board a vehicle mid-air or during a storm!"));
      return false;
    }
    const v = claimSharedVehicle(nearSharedVeh.id);
    if (!v) return false;
    ctx.onBoardSharedVehicle(v);
    return true;
  }

  function spawnVehicleAt(type, x, z, yaw = 0) {
    if (!connected || !fb) return false;
    for (const v of sharedVehs.values()) {
      if (!v.driverId && Math.hypot(v.x - x, v.z - z) < 4.2) {
        flash(t("Pistte zaten bir araç duruyor! Önce onu çek.", "A vehicle is already parked on this pad!"));
        return false;
      }
    }
    createSharedVehicleRecord(type, x, z, yaw, false, "");
    return true;
  }

  passBtn.onclick = () => {
    if (PASS.on) exitPassenger();
    else if (nearCandidate) boardHost(nearCandidate.uid);
    else if (nearSharedVeh) tryBoardNearestShared();
  };

  window.addEventListener("keydown", e => {
    if (!started) return;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.code === "KeyG") {
      if (PASS.on) { e.preventDefault(); exitPassenger(); }
      else if (nearCandidate) { e.preventDefault(); boardHost(nearCandidate.uid); }
    } else if (e.code === "KeyH" && !PASS.on) {
      const loc = ctx.getLocalState();
      if (!loc.ride && !loc.heli && nearSharedVeh) {
        e.preventDefault();
        e.stopImmediatePropagation();
        tryBoardNearestShared();
      }
    } else if (PASS.on && (e.code === "KeyH" || e.code === "KeyR" || e.code === "KeyF")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      exitPassenger();
    }
  }, true);

  function disposeObj(o) {
    if (!o) return;
    if (ctx.LBL && typeof ctx.LBL.disposeTree === "function") {
      try { ctx.LBL.disposeTree(o); } catch (e) {}
    }
  }

  function removeRemote(uid) {
    const r = remotes.get(uid);
    if (!r) return;
    ctx.scene.remove(r.group);
    disposeObj(r.avatar);
    if (r.tagEl && r.tagEl.parentNode) r.tagEl.remove();
    remotes.delete(uid);
  }

  function clearAllRemotes() {
    for (const uid of Array.from(remotes.keys())) removeRemote(uid);
  }

  function buildRemoteMesh(uid, data) {
    const group = new ctx.THREE.Group();
    group.rotation.order = "YXZ";
    const avCfg = data.avatar || {
      gender: "kiz", skin: "ten2", hairStyle: "kisa",
      hairColor: "kahve", face: "mutlu", outfit: "tulum", accessory: "astronot"
    };
    const avatar = ctx.LBL.buildAvatar3D(avCfg);
    avatar.scale.setScalar(ctx.LBL_SCALE || 0.62);
    avatar.traverse(o => { if (o.isMesh) o.castShadow = true; });
    group.add(avatar);

    const handCan = buildFuelCanister(ctx.THREE);
    handCan.scale.setScalar(0.85);
    handCan.position.set(0.42, 0.92, 0.32);
    handCan.visible = false;
    group.add(handCan);

    let roverMesh = null;
    if (typeof ctx.buildRover === "function") {
      try {
        roverMesh = ctx.buildRover();
        roverMesh.scale.setScalar(1.18);
        roverMesh.visible = false;
        group.add(roverMesh);
      } catch (e) {}
    }

    let heliMesh = null;
    if (typeof ctx.buildHeli === "function") {
      try {
        heliMesh = ctx.buildHeli();
        attachTrunkToHeli(heliMesh, ctx.THREE);
        heliMesh.visible = false;
        group.add(heliMesh);
      } catch (e) {}
    }

    ctx.scene.add(group);

    const tagEl = document.createElement("div");
    tagEl.className = "mp-tag";
    document.body.appendChild(tagEl);

    const rec = {
      uid, group, avatar, handCan,
      avatarKey: JSON.stringify(avCfg),
      roverMesh, heliMesh, tagEl,
      anim: { t: 0, phase: 0, walk: 0, moving: false, lookYaw: 0, react: null },
      pos: {
        x: data.x || 0, y: data.y || 0, z: data.z || 0,
        yaw: data.yaw || 0, pitch: data.pitch || 0, roll: data.roll || 0
      },
      target: { ...data },
      lastEmoteTs: data.emoteTs || 0
    };
    group.position.set(rec.pos.x, rec.pos.y, rec.pos.z);
    remotes.set(uid, rec);
    return rec;
  }

  async function disconnectCurrent() {
    if (PASS.on) exitPassenger();
    if (activeVehId) releaseSharedVehicle();
    if (unsubPlayers) { unsubPlayers(); unsubPlayers = null; }
    if (unsubChat) { unsubChat(); unsubChat = null; }
    if (unsubVehicles) { unsubVehicles(); unsubVehicles = null; }
    if (unsubBuilds) { unsubBuilds(); unsubBuilds = null; }
    if (myRef && fb) {
      try { await fb.dbMod.remove(myRef); } catch (e) {}
      myRef = null;
    }
    clearAllRemotes();
    clearSharedVehicles();
    chatLog.innerHTML = "";
    connected = false;
  }

  async function connectRoom(nextRoom) {
    roomId = sanitizeRoom(nextRoom);
    roomIn.value = roomId;
    try { localStorage.setItem("lbl_mp_room", roomId); } catch (e) {}

    await disconnectCurrent();
    errorMsg = "";

    const cfg = getFirebaseConfig();
    if (!isConfigValid(cfg)) {
      connecting = false;
      updateBadge();
      renderPlayerList();
      return;
    }

    connecting = true;
    updateBadge();

    try {
      const [appMod, dbMod] = await loadFirebaseModules();
      const app = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(cfg);
      const db = dbMod.getDatabase(app);
      fb = { appMod, dbMod, db };
    } catch (e) {
      console.warn("[LBL-MP] Firebase bağlantı hatası:", e);
      connecting = false;
      errorMsg = String(e && e.message || e);
      updateBadge();
      renderPlayerList();
      return;
    }

    const { ref, onValue, onDisconnect, query, limitToLast } = fb.dbMod;
    const basePath = getBasePath();
    const playersRef = ref(fb.db, `${basePath}/players`);
    myRef = ref(fb.db, `${basePath}/players/${myId}`);

    onDisconnect(myRef).remove().catch(() => {});
    connecting = false;
    connected = true;
    pushLocalState(true);

    unsubPlayers = onValue(playersRef, snap => {
      const val = snap.val() || {};
      const now = Date.now();
      const seen = new Set();

      for (const [uid, p] of Object.entries(val)) {
        if (uid === myId || !p) continue;
        if (p.ts && now - p.ts > opts.staleTimeoutMs) continue;
        seen.add(uid);

        let rec = remotes.get(uid);
        if (!rec) {
          rec = buildRemoteMesh(uid, p);
        } else if (p.avatar) {
          const avKey = JSON.stringify(p.avatar);
          if (avKey !== rec.avatarKey) {
            rec.group.remove(rec.avatar);
            disposeObj(rec.avatar);
            rec.avatar = ctx.LBL.buildAvatar3D(p.avatar);
            rec.avatar.scale.setScalar(ctx.LBL_SCALE || 0.62);
            rec.avatar.traverse(o => { if (o.isMesh) o.castShadow = true; });
            rec.group.add(rec.avatar);
            rec.avatarKey = avKey;
          }
        }
        rec.target = p;
        if (p.emote && p.emoteTs && p.emoteTs !== rec.lastEmoteTs) {
          rec.lastEmoteTs = p.emoteTs;
          rec.anim.react = { type: p.emote, start: rec.anim.t };
        }
      }

      for (const uid of Array.from(remotes.keys())) {
        if (!seen.has(uid)) removeRemote(uid);
      }
      resolveSeatConflicts();
      renderPlayerList();
    }, err => {
      console.warn("[LBL-MP] Okuma hatası (Database Rules kontrol edin):", err);
      errorMsg = "rules";
      connected = false;
      updateBadge();
    });

    unsubVehicles = onValue(ref(fb.db, `${basePath}/vehicles`), snap => {
      const val = snap.val() || {};
      const seen = new Set();
      for (const [vid, vd] of Object.entries(val)) {
        if (!vd || !vd.type) continue;
        const _age = Date.now() - (vd.lastUsedTs || vd.ts || Date.now());
        if (!vd.driverId && !vd.spawnPad && _age >= IDLE_VEH_TTL_MS) continue;
        seen.add(vid);
        let rec = sharedVehs.get(vid);
        if (!rec) {
          rec = {
            id: vid,
            type: vd.type,
            mesh: buildSharedVehMesh(vd.type),
            x: vd.x || 0, y: vd.y || 0, z: vd.z || 0,
            yaw: vd.yaw || 0, pitch: vd.pitch || 0, roll: vd.roll || 0,
            batt: vd.batt ?? 1,
            trunkOpen: !!vd.trunkOpen,
            canisters: vd.canisters || 0,
            driverId: vd.driverId || "",
            moving: !!vd.moving,
            heliAir: !!vd.heliAir,
            spawnPad: !!vd.spawnPad,
            lastUsedTs: vd.lastUsedTs || vd.ts || Date.now(),
            ts: vd.ts || Date.now(),
            target: { ...vd }
          };
          sharedVehs.set(vid, rec);
        } else {
          rec.target = { ...vd };
          rec.batt = vd.batt ?? rec.batt;
          rec.trunkOpen = !!vd.trunkOpen;
          rec.canisters = vd.canisters || 0;
          rec.driverId = vd.driverId || "";
          rec.moving = !!vd.moving;
          rec.heliAir = !!vd.heliAir;
          rec.spawnPad = !!vd.spawnPad;
          rec.lastUsedTs = vd.lastUsedTs || vd.ts || rec.lastUsedTs;
          rec.ts = vd.ts || rec.ts;
        }
      }
      for (const vid of Array.from(sharedVehs.keys())) {
        if (!seen.has(vid)) removeSharedVehMesh(vid);
      }
      ensureSpawnPadsReplenished();
    }, () => {});

    unsubBuilds = onValue(ref(fb.db, `${basePath}/builds`), snap => {
      const val = snap.val() || {};
      if (typeof ctx.onBuildsUpdate === "function") ctx.onBuildsUpdate(val);
    }, () => {});

    const chatQ = query(ref(fb.db, `${basePath}/chat`), limitToLast(14));
    unsubChat = onValue(chatQ, snap => {
      const val = snap.val() || {};
      const rows = Object.values(val).sort((a, b) => (a.ts || 0) - (b.ts || 0));
      chatLog.innerHTML = rows.map(m =>
        `<div class="msg"><b>${escapeHtml(m.name || "Kâşif")}:</b> ${escapeHtml(m.text || "")}</div>`
      ).join("");
      chatLog.scrollTop = chatLog.scrollHeight;
    });

    renderPlayerList();
  }

  function pushLocalState(force = false) {
    if (!connected || !myRef || !fb || !started) return;
    const now = performance.now();
    if (!force && now - lastSent < opts.sendIntervalMs) return;
    lastSent = now;

    const s = ctx.getLocalState();
    const payload = {
      name: (s.name || "Kâşif").slice(0, 16),
      x: Math.round(s.x * 100) / 100,
      y: Math.round(s.y * 100) / 100,
      z: Math.round(s.z * 100) / 100,
      yaw: Math.round(s.yaw * 1000) / 1000,
      pitch: Math.round((s.pitch || 0) * 1000) / 1000,
      roll: Math.round((s.roll || 0) * 1000) / 1000,
      moving: !!s.moving,
      run: !!s.run,
      onG: !!s.onG,
      ride: !PASS.on && !!s.ride,
      heli: !PASS.on && !!s.heli,
      heliAir: !PASS.on && !!s.heliAir,
      carryingCan: !!s.carryingCan,
      trunkOpen: !!s.trunkOpen,
      canisters: s.canisters || 0,
      vehId: activeVehId || "",
      hostId: PASS.on ? PASS.hostId : "",
      hostType: PASS.on ? PASS.hostType : "",
      seat: PASS.on ? PASS.seat : 0,
      found: s.found || 0,
      avatar: s.avatar || null,
      bubble: Date.now() < lastBubbleUntil ? lastBubbleText : "",
      ts: Date.now()
    };
    if (pendingEmote) {
      payload.emote = pendingEmote.type;
      payload.emoteTs = pendingEmote.ts;
      pendingEmote = null;
    }
    fb.dbMod.update(myRef, payload).catch(() => {});

    if (activeVehId && !PASS.on && (s.ride || s.heli) && now - lastVehSent >= opts.sendIntervalMs) {
      lastVehSent = now;
      patchSharedVehicle(activeVehId, {
        x: payload.x, y: payload.y, z: payload.z,
        yaw: payload.yaw, pitch: payload.pitch, roll: payload.roll,
        batt: s.batt !== undefined ? Math.round(s.batt * 1000) / 1000 : 1,
        trunkOpen: payload.trunkOpen,
        canisters: payload.canisters,
        moving: payload.moving,
        heliAir: payload.heliAir,
        driverId: myId
      });
    }
  }

  function sendChat(text) {
    const clean = String(text || "").trim().slice(0, 80);
    if (!clean) return;
    lastBubbleText = clean;
    lastBubbleUntil = Date.now() + 4500;
    if (connected && fb) {
      const loc = ctx.getLocalState();
      const { ref, push } = fb.dbMod;
      push(ref(fb.db, `${getBasePath()}/chat`), {
        uid: myId,
        name: (loc.name || "Kâşif").slice(0, 16),
        text: clean,
        ts: Date.now()
      }).catch(() => {});
      pushLocalState(true);
    }
  }

  function saveBuild(id, data) {
    if (!connected || !fb) return;
    fb.dbMod.set(fb.dbMod.ref(fb.db, `${getBasePath()}/builds/${id}`), data).catch(err => {
      console.warn("[LBL-MP] Build kayıt hatası (Firebase Rules kontrol edin):", err);
    });
  }

  function deleteBuild(id) {
    if (!connected || !fb) return;
    fb.dbMod.remove(fb.dbMod.ref(fb.db, `${getBasePath()}/builds/${id}`)).catch(() => {});
  }

  roomBtn.onclick = () => connectRoom(roomIn.value);
  roomIn.addEventListener("keydown", e => { if (e.key === "Enter") connectRoom(roomIn.value); });

  copyBtn.onclick = () => {
    try {
      const rawHref = (window.parent && window.parent !== window) ? window.parent.location.href : window.location.href;
      const baseHref = rawHref.includes("appassets.androidplatform.net")
        ? "https://enesaslantas.github.io/experimental-env-for-our-nasa-space-apps-site/"
        : rawHref;
      const u = new URL(baseHref);
      u.searchParams.set("room", roomId);
      navigator.clipboard.writeText(u.toString());
      copyBtn.textContent = "✅";
      setTimeout(() => { copyBtn.textContent = "🔗"; }, 1400);
    } catch (e) {}
  };

  chatSend.onclick = () => { sendChat(chatIn.value); chatIn.value = ""; };
  chatIn.addEventListener("keydown", e => {
    if (e.key === "Enter") { sendChat(chatIn.value); chatIn.value = ""; }
  });

  hud.querySelectorAll("#mpEmotes button").forEach(btn => {
    btn.onclick = () => {
      pendingEmote = { type: btn.dataset.em, ts: Date.now() };
      if (ctx.onLocalWave && btn.dataset.em === "wave") ctx.onLocalWave();
      sendChat(t(btn.dataset.tr, btn.dataset.en));
      pushLocalState(true);
    };
  });

  const cleanup = () => {
    if (activeVehId && fb) {
      try { fb.dbMod.update(fb.dbMod.ref(fb.db, `${getBasePath()}/vehicles/${activeVehId}`), { driverId: "", moving: false, heliAir: false }); } catch (e) {}
    }
    if (myRef && fb) {
      try { fb.dbMod.remove(myRef); } catch (e) {}
    }
  };
  window.addEventListener("beforeunload", cleanup);
  window.addEventListener("pagehide", cleanup);

  refreshStaticTexts();

  function applySeatedPose(avatar, anim, isDriver) {
    const parts = avatar && avatar.userData && avatar.userData.parts;
    if (!parts) return;
    if (parts.legL) parts.legL.rotation.x = -1.28;
    if (parts.legR) parts.legR.rotation.x = -1.28;
    if (parts.body) parts.body.position.y = 0;
    if (!anim || !anim.react) {
      if (isDriver) {
        if (parts.armL) { parts.armL.rotation.x = -0.88; parts.armL.rotation.z = -0.18; }
        if (parts.armR) { parts.armR.rotation.x = -0.88; parts.armR.rotation.z = 0.18; }
      } else {
        if (parts.armL) { parts.armL.rotation.x = -0.45; parts.armL.rotation.z = -0.22; }
        if (parts.armR) { parts.armR.rotation.x = -0.45; parts.armR.rotation.z = 0.22; }
      }
    }
  }

  function computeSeatTransform(hostPose, type, seat, outPos, outQuat) {
    const [ox, oy, oz] = getSeatLocalOffset(type, seat);
    const rx = type === "rover" ? -(hostPose.pitch || 0) : (hostPose.pitch || 0);
    const ry = (hostPose.yaw || 0) + Math.PI;
    const rz = hostPose.roll || 0;
    _vehE.set(rx, ry, rz, "YXZ");
    outQuat.setFromEuler(_vehE);
    outPos.set(ox, oy, oz).applyQuaternion(outQuat).add(
      _seatV.set(hostPose.x, hostPose.y, hostPose.z)
    );
  }

  function getHostWorldPose(hostUid) {
    if (hostUid === myId && typeof ctx.getLocalVehicle === "function") {
      return ctx.getLocalVehicle();
    }
    const r = remotes.get(hostUid);
    if (!r || !r.target) return null;
    const isHeli = !!r.target.heli;
    const isRide = !!r.target.ride && !isHeli;
    if (!isHeli && !isRide) return null;
    return {
      x: r.pos.x, y: r.pos.y, z: r.pos.z,
      yaw: r.pos.yaw, pitch: r.pos.pitch || 0, roll: r.pos.roll || 0,
      type: isHeli ? "heli" : "rover"
    };
  }

  return {
    start() {
      if (started) return;
      started = true;
      hud.style.display = "block";
      refreshStaticTexts();
      connectRoom(roomId);
    },
    isConnected: () => connected,
    hasSharedVehicles: () => connected && sharedVehs.size > 0,
    getSharedHelis: () => Array.from(sharedVehs.values()).filter(v => v.type === "heli"),
    getRemotePlayersSnapshot: () => {
      const out = [];
      for (const [uid, r] of remotes) {
        const tgt = r.target || {};
        out.push({
          uid,
          name: tgt.name || "Kâşif",
          x: r.pos.x,
          z: r.pos.z,
          yaw: r.pos.yaw || 0,
          ride: !!tgt.ride,
          heli: !!tgt.heli,
          passenger: !!tgt.hostId
        });
      }
      return out;
    },
    getSharedVehiclesSnapshot: () => {
      const out = [];
      for (const v of sharedVehs.values()) {
        if (v.driverId || !v.mesh || !v.mesh.visible) continue;
        out.push({ id: v.id, type: v.type, x: v.x, z: v.z, batt: v.batt ?? 1 });
      }
      return out;
    },
    getActiveVehId: () => activeVehId,
    claimSharedVehicle,
    ensureActiveVehicleForLocalDrive,
    releaseSharedVehicle,
    patchSharedVehicle,
    tryBoardNearestShared,
    spawnVehicleAt,
    getRoomId: () => roomId,
    resolveSharedVehicleCollisions,
    saveBuild,
    deleteBuild,
    updateLang() {
      refreshStaticTexts();
      renderPlayerList();
    },
    isPassenger() { return PASS.on; },
    getPassengerInfo() { return PASS.on ? { ...PASS } : null; },
    exitPassenger,
    resetPassengerCam() { PASS.camYawOff = 0; },

    preTick(dt) {
      if (!started) return;
      const k = Math.min(1, dt * 11);
      const tNow = performance.now() / 1000;

      for (const [, v] of sharedVehs) {
        if (!v.mesh) continue;
        const activeDriverAlive = v.driverId && (v.driverId === myId || remotes.has(v.driverId));
        if (activeDriverAlive) {
          v.mesh.visible = false;
          continue;
        }
        if (v.driverId && !remotes.has(v.driverId) && v.driverId !== myId) {
          patchSharedVehicle(v.id, { driverId: "" });
        }
        v.mesh.visible = true;
        const tgt = v.target || v;
        v.x += ((tgt.x || 0) - v.x) * k;
        v.y += ((tgt.y || 0) - v.y) * k;
        v.z += ((tgt.z || 0) - v.z) * k;
        v.yaw = angleLerp(v.yaw, tgt.yaw || 0, k);
        v.pitch += ((tgt.pitch || 0) - v.pitch) * k;
        v.roll += ((tgt.roll || 0) - v.roll) * k;

        v.mesh.position.set(v.x, v.y, v.z);
        if (v.type === "heli") {
          v.mesh.rotation.set(v.pitch, v.yaw + Math.PI, v.roll);
          animateHeliTrunk(v.mesh, v.trunkOpen, v.canisters, dt);
        } else {
          v.mesh.rotation.set(-v.pitch, v.yaw + Math.PI, v.roll);
        }
      }

      for (const [, r] of remotes) {
        const tgt = r.target;
        if (!tgt || tgt.hostId) continue;

        r.pos.x += ((tgt.x || 0) - r.pos.x) * k;
        r.pos.y += ((tgt.y || 0) - r.pos.y) * k;
        r.pos.z += ((tgt.z || 0) - r.pos.z) * k;
        r.pos.yaw = angleLerp(r.pos.yaw, tgt.yaw || 0, k);
        r.pos.pitch += ((tgt.pitch || 0) - r.pos.pitch) * k;
        r.pos.roll += ((tgt.roll || 0) - r.pos.roll) * k;

        const inHeli = !!tgt.heli;
        const inRide = !!tgt.ride && !inHeli;

        r.group.position.set(r.pos.x, r.pos.y, r.pos.z);
        if (inHeli) r.group.rotation.set(r.pos.pitch, r.pos.yaw + Math.PI, r.pos.roll);
        else if (inRide) r.group.rotation.set(-r.pos.pitch, r.pos.yaw + Math.PI, r.pos.roll);
        else r.group.rotation.set(0, r.pos.yaw + Math.PI, 0);

        if (r.roverMesh) {
          r.roverMesh.visible = inRide;
          if (inRide && tgt.moving && r.roverMesh.userData && r.roverMesh.userData.wheels) {
            for (const w of r.roverMesh.userData.wheels) w.rotation.x += dt * 12;
          }
        }
        if (r.heliMesh) {
          r.heliMesh.visible = inHeli;
          if (inHeli) {
            animateHeliTrunk(r.heliMesh, !!tgt.trunkOpen, tgt.canisters || 0, dt);
            if (r.heliMesh.userData && r.heliMesh.userData.flames) {
              const air = !!tgt.heliAir;
              const fl = 0.85 + 0.15 * Math.sin(tNow * 45);
              for (const q of r.heliMesh.userData.flames) {
                const showDown = q.k === "down" && air;
                const showMain = q.k === "main" && air && !!tgt.moving;
                q.f.visible = showDown || showMain;
                if (q.f.visible) q.f.scale.set(0.9, (showMain ? 1.0 : 0.85) * fl, 0.9);
              }
            }
          }
        }

        r.avatar.visible = true;
        if (inHeli) r.avatar.position.set(0, 1.12, -0.12);
        else if (inRide) r.avatar.position.set(0, 0.88, -0.08);
        else r.avatar.position.set(0, 0, 0);

        if (r.handCan) r.handCan.visible = !!tgt.carryingCan && !inHeli && !inRide;

        r.anim.moving = !!tgt.moving && !inRide && !inHeli;
        if (ctx.LBL && typeof ctx.LBL.animateAvatar === "function") {
          ctx.LBL.animateAvatar(r.avatar, r.anim, dt * (tgt.run ? 1.45 : 1));
        }
        if (inRide || inHeli) applySeatedPose(r.avatar, r.anim, true);
      }
    },

    tickPassenger(dt) {
      if (!PASS.on) return;
      resolveSeatConflicts();
      if (!PASS.on) return;
      const hostPose = getHostWorldPose(PASS.hostId);
      if (!hostPose) { exitPassenger(t("Araçla bağlantı kesildi.", "Lost connection to vehicle.")); return; }
      const P = ctx.getPlayerObj ? ctx.getPlayerObj() : null;
      if (!P) return;

      PASS.camYawOff += (P.yaw - PASS.lastPYaw);
      PASS.lastPYaw = P.yaw;

      const seatPos = new ctx.THREE.Vector3();
      computeSeatTransform(hostPose, PASS.hostType, PASS.seat, seatPos, _vehQ);
      P.x = seatPos.x; P.y = seatPos.y; P.z = seatPos.z;
      P.vy = 0; P.onG = PASS.hostType !== "heli";
    },

    postPassenger(dt) {
      if (!PASS.on) return;
      const hostPose = getHostWorldPose(PASS.hostId);
      if (!hostPose) return;

      const P = ctx.getPlayerObj ? ctx.getPlayerObj() : null;
      const KID = ctx.getKidObj ? ctx.getKidObj() : null;
      const H = ctx.getTerrainH;
      if (!P || !KID) return;

      const seatPos = new ctx.THREE.Vector3();
      computeSeatTransform(hostPose, PASS.hostType, PASS.seat, seatPos, _vehQ);

      KID.visible = true;
      KID.position.copy(seatPos);
      KID.quaternion.copy(_vehQ);

      const lg = KID.userData && KID.userData.legs;
      const ar = KID.userData && KID.userData.arms;
      if (lg) for (const l of lg) { l.hip.rotation.x = -1.28; l.knee.rotation.x = 0; }
      if (ar && ar.length >= 2) {
        ar[0].sh.rotation.x = -0.45; ar[0].sh.rotation.z = 0.22; ar[0].el.rotation.x = -0.35;
        ar[1].sh.rotation.x = -0.45; ar[1].sh.rotation.z = -0.22; ar[1].el.rotation.x = -0.35;
      }

      const isHeli = PASS.hostType === "heli";
      const ang = hostPose.yaw + PASS.camYawOff;
      const camD = isHeli ? 8.8 : 4.8;
      const camH = (isHeli ? 3.4 : 2.65) - Math.max(-0.9, Math.min(0.7, P.pitch)) * (isHeli ? 4.2 : 2.4);
      _camTarget.set(hostPose.x + Math.sin(ang) * camD, hostPose.y + camH, hostPose.z + Math.cos(ang) * camD);
      if (H) {
        const minY = H(_camTarget.x, _camTarget.z) + 0.85;
        if (_camTarget.y < minY) _camTarget.y = minY;
      }
      if (!PASS.camReady) { _camPos.copy(_camTarget); PASS.camReady = true; }
      else _camPos.lerp(_camTarget, Math.min(1, dt * 8));
      ctx.camera.position.copy(_camPos);
      ctx.camera.lookAt(hostPose.x, hostPose.y + (isHeli ? 1.65 : 1.35), hostPose.z);
    },

    tick(dt) {
      if (!started) return;
      pushLocalState(false);
      ensureSpawnPadsReplenished();

      const loc = ctx.getLocalState();
      let bestCand = null, bestDist = 12.0;
      let bestVeh = null, bestVehDist = 5.4;

      if (!PASS.on && !loc.ride && !loc.heli) {
        for (const v of sharedVehs.values()) {
          if (v.driverId || !v.mesh || !v.mesh.visible) continue;
          const d = Math.hypot(v.x - loc.x, v.z - loc.z);
          if (d < bestVehDist) { bestVehDist = d; bestVeh = v; }
        }
      }

      for (const [uid, r] of remotes) {
        const tgt = r.target;
        if (!tgt) continue;

        if (tgt.hostId) {
          const hostPose = getHostWorldPose(tgt.hostId);
          if (r.roverMesh) r.roverMesh.visible = false;
          if (r.heliMesh) r.heliMesh.visible = false;
          if (r.handCan) r.handCan.visible = false;
          r.avatar.visible = true;
          r.avatar.position.set(0, 0, 0);

          if (hostPose) {
            const seatNum = (tgt.seat === 1 || tgt.seat === 2) ? tgt.seat : 1;
            const seatPos = new ctx.THREE.Vector3();
            computeSeatTransform(hostPose, hostPose.type, seatNum, seatPos, _vehQ);
            r.group.position.copy(seatPos);
            r.group.quaternion.copy(_vehQ);
            r.pos.x = seatPos.x; r.pos.y = seatPos.y; r.pos.z = seatPos.z;
          } else {
            r.group.position.set(tgt.x || 0, tgt.y || 0, tgt.z || 0);
          }

          r.anim.moving = false;
          if (ctx.LBL && typeof ctx.LBL.animateAvatar === "function") {
            ctx.LBL.animateAvatar(r.avatar, r.anim, dt);
          }
          applySeatedPose(r.avatar, r.anim, false);
        } else {
          const isHeli = !!tgt.heli;
          const isRide = !!tgt.ride && !isHeli;
          if (!PASS.on && !loc.ride && !loc.heli && (isHeli || isRide)) {
            const dHost = Math.hypot(r.pos.x - loc.x, r.pos.z - loc.z);
            if (dHost < bestDist && getPassengerCount(uid) < MAX_PASSENGERS) {
              bestDist = dHost;
              bestCand = { uid, name: tgt.name || t("Kâşif", "Explorer"), type: isHeli ? "heli" : "rover", dist: dHost };
            }
          }
        }

        const inHeli = !!tgt.heli && !tgt.hostId;
        const inRide = !!tgt.ride && !inHeli && !tgt.hostId;
        const isPass = !!tgt.hostId;
        const dist = Math.hypot(r.pos.x - loc.x, r.pos.z - loc.z);
        if (dist < 160) {
          const tagY = inHeli ? 3.25 : inRide ? 2.65 : isPass ? 1.95 : 2.15;
          tmpV.set(r.pos.x, r.pos.y + tagY, r.pos.z).project(ctx.camera);
          if (tmpV.z < 1 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.05) {
            r.tagEl.style.display = "block";
            r.tagEl.style.left = ((tmpV.x + 1) / 2 * innerWidth) + "px";
            r.tagEl.style.top = ((1 - tmpV.y) / 2 * innerHeight) + "px";
            const bub = tgt.bubble ? `<span class="mp-bub">${escapeHtml(tgt.bubble)}</span>` : "";
            const seatBadge = (inHeli || inRide) ? ` · ${1 + getPassengerCount(uid)}/3` : (isPass ? " 💺" : "");
            const distTxt = dist < 4 ? "" : ` · ${Math.round(dist)} m`;
            r.tagEl.innerHTML = `${bub}${escapeHtml(tgt.name || "Kâşif")}${seatBadge}${distTxt}`;
          } else {
            r.tagEl.style.display = "none";
          }
        } else {
          r.tagEl.style.display = "none";
        }
      }

      nearCandidate = bestCand;
      nearSharedVeh = bestVeh;
      updatePassUI();
    }
  };
}
