/* =========================================================
   Left Behind League · Multi-Stage Progression, Rocket Invention,
   Orbital Transfer Calculation (Moon <-> Mars) & Permadeath System (v4)
   ========================================================= */

const PROG_STORAGE_KEY = "lbl_prog_v4";
const PLANET_STORAGE_KEY = "lbl_current_planet";

function defaultProgress() {
  return {
    stage: 1,
    xp: 0,
    rp: 0,
    inspected: [],
    distWalked: 0,
    heliDist: 0,
    buildsCount: 0,
    hasPersonalBase: false,
    canisterPicked: false,
    canisterStoredOrRefueled: false,
    rocketParts: { engine: false, guidance: false, shield: false },
    rocketBuilt: { moon: null, mars: null },
    visitedMars: false,
    flightsCompleted: 0,
    deaths: 0
  };
}

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROG_STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      const d = defaultProgress();
      return {
        ...d,
        ...raw,
        rocketParts: { ...d.rocketParts, ...(raw.rocketParts || {}) },
        rocketBuilt: { ...d.rocketBuilt, ...(raw.rocketBuilt || {}) },
        inspected: Array.isArray(raw.inspected) ? raw.inspected : []
      };
    }
  } catch (e) {}
  return defaultProgress();
}

function saveProgress(st) {
  try { localStorage.setItem(PROG_STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
}

function injectProgStyles(isMoon) {
  if (document.getElementById("lbl-prog-style")) return;
  const accent = isMoon ? "#7fb0ff" : "#ff9a5a";
  const st = document.createElement("style");
  st.id = "lbl-prog-style";
  st.textContent = `
    #progPill{
      position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:27;
      display:none;align-items:center;gap:10px;padding:6px 14px;border-radius:999px;
      background:rgba(8,12,24,.88);border:1.5px solid ${accent};color:#fff;
      font:700 12.5px/1.2 "Segoe UI",system-ui,sans-serif;cursor:pointer;
      box-shadow:0 6px 20px rgba(0,0,0,.48);white-space:nowrap;user-select:none;
      touch-action:manipulation;
    }
    #progPill:hover{background:rgba(24,36,72,.95)}
    #progPill .lvl-badge{
      background:linear-gradient(135deg,#ffd166,#f4a261);color:#111827;
      padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;
    }
    #progPill .xp-mini{width:68px;height:6px;border-radius:4px;background:rgba(255,255,255,.16);overflow:hidden}
    #progPill .xp-mini i{display:block;height:100%;background:linear-gradient(90deg,#4ade80,#7fe3ff);width:0%}
    body.mob-hud-on #progPill{top:58px;left:auto;right:10px;transform:none;padding:4px 9px;font-size:10.5px;gap:5px}
    @media (orientation:portrait) and (max-width:600px){body.mob-hud-on #progPill{top:60px;right:8px}}
    body.mob-hud-on #progPill .xp-mini{width:42px}

    #progModal,#launchModal,#deathModal{
      position:fixed;inset:0;z-index:65;display:none;align-items:center;justify-content:center;
      background:rgba(4,7,16,.8);backdrop-filter:blur(6px);padding:14px;
      font-family:"Segoe UI",system-ui,sans-serif;color:#eef4ff;
    }
    #progModal.on,#launchModal.on,#deathModal.on{display:flex}
    .pm-card{
      width:min(620px,95vw);max-height:88vh;overflow:auto;background:#0d142b;
      border:1.5px solid ${accent};border-radius:18px;padding:18px 20px;
      box-shadow:0 20px 60px rgba(0,0,0,.75);position:relative;
    }
    .pm-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
    .pm-head h2{margin:0;font-size:19px;color:#ffd166}
    .pm-close{
      width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.25);
      background:rgba(255,255,255,.08);color:#fff;font:700 15px/1 sans-serif;cursor:pointer;
    }
    .pm-close:hover{background:#ef476f}
    .pm-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
    .pm-stat{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:8px 10px;text-align:center}
    .pm-stat b{display:block;font-size:16px;color:#7fe3ff}
    .pm-stat span{font-size:11px;opacity:.78}
    .pm-stages{display:flex;flex-direction:column;gap:8px;margin-bottom:14px}
    .pm-st{
      padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);
      border:1px solid rgba(255,255,255,.1);
    }
    .pm-st.cur{border-color:#ffd166;background:rgba(255,209,102,.09)}
    .pm-st.done{border-color:#4ade80;background:rgba(74,222,128,.08);opacity:.88}
    .pm-st-t{display:flex;justify-content:space-between;font-weight:800;font-size:13.5px;margin-bottom:4px}
    .pm-tasks{margin:0;padding-left:18px;font-size:12.5px;line-height:1.5;opacity:.92}
    .pm-tasks li.ok{color:#4ade80;text-decoration:line-through}

    .pm-lab{border-top:1px solid rgba(255,255,255,.14);padding-top:12px;margin-top:10px}
    .pm-lab h3{margin:0 0 8px;font-size:15px;color:#7fe3ff}
    .pm-parts{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:10px}
    .pm-part{
      background:rgba(255,255,255,.05);border:1.5px solid rgba(150,190,255,.28);border-radius:12px;
      padding:10px;display:flex;flex-direction:column;gap:6px;font-size:12px;
    }
    .pm-part.done{border-color:#4ade80;background:rgba(74,222,128,.12)}
    .pm-btn{
      padding:9px 14px;border-radius:10px;border:0;font:800 13px/1.2 inherit;
      background:linear-gradient(135deg,#ffd166,#f4a261);color:#111827;cursor:pointer;
      transition:transform .1s,filter .15s;
    }
    .pm-btn:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-1px)}
    .pm-btn:disabled{opacity:.42;cursor:not-allowed}
    .pm-btn.rocket{width:100%;padding:12px;font-size:15px;background:linear-gradient(135deg,#06d6a0,#0096c7);color:#fff}
    .pm-btn.danger{width:100%;padding:12px;font-size:15px;background:linear-gradient(135deg,#ef476f,#d62828);color:#fff}

    #rocketInteractBtn{
      position:fixed;left:50%;bottom:256px;transform:translateX(-50%);z-index:29;
      display:none;padding:11px 22px;font:800 15px/1.2 "Segoe UI",system-ui,sans-serif;
      border-radius:999px;border:2px solid #ffd166;
      background:linear-gradient(135deg,#e76f51,#d62828);color:#fff;cursor:pointer;
      box-shadow:0 8px 26px rgba(231,111,81,.55);white-space:nowrap;touch-action:manipulation;
    }
    body.mob-hud-on #rocketInteractBtn{top:auto;bottom:244px;font-size:12.5px;padding:8px 15px}

    .lc-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
    @media(max-width:560px){.lc-grid{grid-template-columns:1fr}}
    .lc-field{background:rgba(255,255,255,.05);border:1px solid rgba(150,190,255,.28);border-radius:12px;padding:10px 12px}
    .lc-field label{display:block;font-size:12px;font-weight:700;color:#9fc4ff;margin-bottom:4px}
    .lc-field .lc-hint{font-size:11px;opacity:.75;margin-bottom:6px;line-height:1.35}
    .lc-field input{
      width:100%;padding:8px 10px;border-radius:8px;border:1px solid rgba(150,190,255,.45);
      background:rgba(4,8,20,.9);color:#ffd166;font:700 15px/1.2 ui-monospace,Consolas,monospace;
      box-sizing:border-box;
    }
    .lc-manual{
      background:rgba(127,176,255,.08);border:1px solid rgba(127,176,255,.32);
      border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.5;margin-bottom:10px;
    }
    .lc-manual summary{cursor:pointer;font-weight:800;color:#ffd166}
    .lc-warn{
      background:rgba(239,71,111,.15);border:1px solid rgba(239,71,111,.55);
      border-radius:10px;padding:8px 10px;font-size:12px;color:#ffd6de;margin-bottom:12px;
    }

    #orbitOverlay{
      position:fixed;inset:0;z-index:75;display:none;flex-direction:column;align-items:center;justify-content:center;
      background:radial-gradient(circle at 50% 45%, #0c1736 0%, #04060f 80%);color:#eef4ff;
      font-family:"Segoe UI",system-ui,sans-serif;padding:16px;
    }
    #orbitOverlay.on{display:flex}
    #orbitCanvas{
      width:min(620px,94vw);height:min(340px,46vh);border-radius:16px;
      border:1.5px solid rgba(127,176,255,.4);background:#050814;box-shadow:0 14px 40px rgba(0,0,0,.65);
    }
    #orbitLog{
      width:min(620px,94vw);margin-top:12px;display:flex;flex-direction:column;gap:5px;
      font:600 13px/1.35 ui-monospace,Consolas,monospace;
    }
    .ol-row{padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.06);border-left:3px solid #7fe3ff}
    .ol-row.ok{border-left-color:#4ade80;color:#b8ffd2}
    .ol-row.fail{border-left-color:#ef476f;color:#ffc2cf;background:rgba(239,71,111,.18)}

    .death-card{
      width:min(520px,94vw);background:#1a0910;border:2px solid #ef476f;border-radius:18px;
      padding:22px;text-align:center;box-shadow:0 0 60px rgba(239,71,111,.45);
    }
    .death-card h2{margin:0 0 8px;font-size:24px;color:#ff6b8b}
    .death-reason{
      background:rgba(239,71,111,.15);border:1px solid rgba(239,71,111,.45);
      border-radius:12px;padding:12px;margin:12px 0;font-size:13.5px;line-height:1.5;text-align:left;
    }
  `;
  document.head.appendChild(st);
}

export function buildOrbitalRocket(THREE) {
  const root = new THREE.Group();
  const concreteM = new THREE.MeshStandardMaterial({ color: 0x5c6270, roughness: 0.9, metalness: 0.1 });
  const steelM = new THREE.MeshStandardMaterial({ color: 0x3b4458, roughness: 0.5, metalness: 0.7 });
  const orangeM = new THREE.MeshStandardMaterial({ color: 0xe8692b, roughness: 0.45, metalness: 0.25 });
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xf4f5f8, roughness: 0.32, metalness: 0.22 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x1b202c, roughness: 0.55, metalness: 0.55 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xd9a83c, roughness: 0.35, metalness: 0.78 });
  const winM = new THREE.MeshBasicMaterial({ color: 0x7fe3ff });

  const pad = new THREE.Group();
  root.add(pad);
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.5, 8), concreteM);
  basePlate.position.y = 0.25; basePlate.receiveShadow = true; pad.add(basePlate);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.14, 8, 32), orangeM);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.52; pad.add(ring);
  const trench = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.52, 16), darkM);
  trench.position.y = 0.27; pad.add(trench);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 10.5, 0.95), steelM);
  tower.position.set(2.55, 5.5, 0); tower.castShadow = true; pad.add(tower);
  for (let y = 2.0; y <= 9.5; y += 2.5) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 0.35), orangeM);
    arm.position.set(1.55, y, 0); pad.add(arm);
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3b5c }));
  beacon.position.set(2.55, 11.0, 0); pad.add(beacon);

  const rocket = new THREE.Group();
  rocket.position.y = 0.55;
  root.add(rocket);

  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.72, 14), darkM);
    noz.position.set(Math.cos(a) * 0.46, 0.36, Math.sin(a) * 0.46);
    rocket.add(noz);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 1.3), orangeM);
    fin.position.set(Math.cos(a) * 1.15, 1.5, Math.sin(a) * 1.15);
    fin.rotation.y = -a + Math.PI / 2;
    fin.castShadow = true;
    rocket.add(fin);
  }

  const stage1 = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.02, 5.6, 24), whiteM);
  stage1.position.y = 3.5; stage1.castShadow = true; rocket.add(stage1);
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.45, 24), darkM);
  band1.position.y = 6.2; rocket.add(band1);
  const stage2 = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 3.0, 24), whiteM);
  stage2.position.y = 7.9; stage2.castShadow = true; rocket.add(stage2);
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.38, 24), orangeM);
  band2.position.y = 8.4; rocket.add(band2);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.86, 0.32, 24), goldM);
  shield.position.y = 9.55; rocket.add(shield);
  const capsule = new THREE.Mesh(new THREE.ConeGeometry(0.90, 2.3, 24), whiteM);
  capsule.position.y = 10.85; capsule.castShadow = true; rocket.add(capsule);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), winM);
    w.position.set(Math.sin(a) * 0.62, 10.35, Math.cos(a) * 0.62);
    w.lookAt(Math.sin(a) * 2, 10.5, Math.cos(a) * 2);
    rocket.add(w);
  }
  const les = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 1.5, 10), orangeM);
  les.position.y = 12.6; rocket.add(les);

  const flame = new THREE.Group();
  flame.visible = false;
  flame.position.y = 0.05;
  const fOut = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 6.5, 16),
    new THREE.MeshBasicMaterial({ color: 0xff7b29, transparent: true, opacity: 0.82 })
  );
  fOut.rotation.x = Math.PI; fOut.position.y = -3.25; flame.add(fOut);
  const fIn = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 4.4, 14),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95 })
  );
  fIn.rotation.x = Math.PI; fIn.position.y = -2.2; flame.add(fIn);
  rocket.add(flame);

  root.userData = { rocket, pad, flame, beacon };
  return root;
}

export function createProgressionSystem(ctx) {
  injectProgStyles(ctx.isMoon);

  const planet = ctx.isMoon ? "moon" : "mars";
  const targetPlanet = ctx.isMoon ? "mars" : "moon";
  const t = (tr, en) => (ctx.getLang() === "en" ? en : tr);

  let st = loadProgress();
  try { localStorage.setItem(PLANET_STORAGE_KEY, planet); } catch (e) {}

  let rocketObj = null;
  let rocketPos = null;
  let launchSeq = null;
  let lastPX = ctx.P.x, lastPZ = ctx.P.z;
  let lastHX = ctx.HELI.x, lastHZ = ctx.HELI.z;
  let nearRocket = false;

  const pill = document.createElement("button");
  pill.id = "progPill";
  pill.type = "button";
  document.body.appendChild(pill);

  const rocketBtn = document.createElement("button");
  rocketBtn.id = "rocketInteractBtn";
  rocketBtn.type = "button";
  document.body.appendChild(rocketBtn);

  const progModal = document.createElement("div");
  progModal.id = "progModal";
  document.body.appendChild(progModal);

  const launchModal = document.createElement("div");
  launchModal.id = "launchModal";
  document.body.appendChild(launchModal);

  const orbitOverlay = document.createElement("div");
  orbitOverlay.id = "orbitOverlay";
  orbitOverlay.innerHTML = `
    <h2 id="orbitTitle" style="margin:0 0 10px;color:#ffd166;font-size:20px">🚀 Yörünge Transferi</h2>
    <canvas id="orbitCanvas" width="620" height="340"></canvas>
    <div id="orbitLog"></div>
  `;
  document.body.appendChild(orbitOverlay);

  const deathModal = document.createElement("div");
  deathModal.id = "deathModal";
  document.body.appendChild(deathModal);

  [pill, rocketBtn, progModal, launchModal, deathModal].forEach(el => {
    ["pointerdown", "mousedown", "touchstart"].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
  });

  function getStageDefs() {
    const inspectedN = st.inspected.length;
    const dist = Math.round(st.distWalked);
    const heliD = Math.round(st.heliDist);
    const partsDone = (st.rocketParts.engine ? 1 : 0) + (st.rocketParts.guidance ? 1 : 0) + (st.rocketParts.shield ? 1 : 0);
    const rocketReady = !!(st.rocketBuilt.moon || st.rocketBuilt.mars);

    return [
      {
        id: 1,
        title: t("Aşama 1 · Yüzey Kâşifi", "Stage 1 · Surface Explorer"),
        reward: "+100 XP · +25 RP",
        tasks: [
          { ok: inspectedN >= 2, txt: t(`2 tarihi NASA aracını incele (${Math.min(2, inspectedN)}/2)`, `Inspect 2 NASA vehicles (${Math.min(2, inspectedN)}/2)`) },
          { ok: dist >= 120, txt: t(`120 m yüzey keşfi yap (${Math.min(120, dist)}/120 m)`, `Explore 120 m on the surface (${Math.min(120, dist)}/120 m)`) }
        ]
      },
      {
        id: 2,
        title: t("Aşama 2 · Koloni Kurucusu", "Stage 2 · Colony Builder"),
        reward: "+200 XP · +35 RP",
        tasks: [
          { ok: st.buildsCount >= 4, txt: t(`4 adet 3B yapı inşa et (${Math.min(4, st.buildsCount)}/4)`, `Build 4 structures (${Math.min(4, st.buildsCount)}/4)`) },
          { ok: st.hasPersonalBase, txt: t("Kişisel Benzin İstasyonu veya Araç Pisti kur", "Build a Personal Fuel Station or Vehicle Pad") }
        ]
      },
      {
        id: 3,
        title: t("Aşama 3 · Yakıt Mühendisi", "Stage 3 · Fuel Engineer"),
        reward: "+300 XP · +45 RP",
        tasks: [
          { ok: st.canisterPicked, txt: t("Üsten 1 Yakıt Bidonu al (E)", "Pick up 1 Fuel Canister from a base (E)") },
          { ok: st.canisterStoredOrRefueled, txt: t("Bagaja bidon koy (T+E) veya yakıt doldur (F)", "Store canister in trunk (T+E) or refuel (F)") }
        ]
      },
      {
        id: 4,
        title: t("Aşama 4 · Uçuş & Ar-Ge", "Stage 4 · Flight & R&D"),
        reward: t("Roket Planı Açılır +400 XP · +60 RP", "Unlocks Rocket Blueprint +400 XP · +60 RP"),
        tasks: [
          { ok: inspectedN >= 3 || heliD >= 100, txt: t(`3. NASA aracını incele (${Math.min(3, inspectedN)}/3) veya Kâşif-1 ile 100 m uç (${Math.min(100, heliD)} m)`, `Inspect 3rd NASA vehicle (${Math.min(3, inspectedN)}/3) or fly Explorer-1 100 m (${Math.min(100, heliD)} m)`) },
          { ok: st.buildsCount >= 6, txt: t(`Toplam 6 yapı inşa et (${Math.min(6, st.buildsCount)}/6)`, `Build 6 structures total (${Math.min(6, st.buildsCount)}/6)`) }
        ]
      },
      {
        id: 5,
        title: t("Aşama 5 · Yörünge Roketini İcat Et", "Stage 5 · Invent Orbital Rocket"),
        reward: t("3B Yörünge Roketi +500 XP", "3D Orbital Rocket +500 XP"),
        tasks: [
          { ok: partsDone >= 3, txt: t(`3 Roket Alt Sistemini icat et (${partsDone}/3)`, `Invent all 3 Rocket Subsystems (${partsDone}/3)`) },
          { ok: rocketReady, txt: t("Yörünge Roketini & Rampasını yüzeye kur", "Deploy Orbital Rocket & Launchpad on surface") }
        ]
      },
      {
        id: 6,
        title: t("Aşama 6 · Ay → Mars Gezegenler Arası Fırlatma", "Stage 6 · Moon → Mars Interplanetary Launch"),
        reward: t("Mars'a Erişim + Mars Öncüsü", "Access to Mars + Mars Pioneer"),
        tasks: [
          { ok: st.visitedMars, txt: t("Roket hesaplamalarını doğru yap ve Mars'a sağ ulaş!", "Pass orbital launch math and land safely on Mars!") }
        ]
      }
    ];
  }

  function evaluateStages() {
    const defs = getStageDefs();
    const rewards = [
      { xp: 100, rp: 25 },
      { xp: 200, rp: 35 },
      { xp: 300, rp: 45 },
      { xp: 400, rp: 60 },
      { xp: 500, rp: 80 },
      { xp: 800, rp: 120 }
    ];
    let leveled = false;
    while (st.stage <= defs.length) {
      const cur = defs[st.stage - 1];
      if (cur && cur.tasks.every(tk => tk.ok)) {
        const rw = rewards[st.stage - 1] || { xp: 200, rp: 30 };
        st.xp += rw.xp;
        st.rp += rw.rp;
        st.stage += 1;
        leveled = true;
        ctx.showFlash(t(`🏆 ${cur.title} tamamlandı! (+${rw.xp} XP · +${rw.rp} RP)`, `🏆 ${cur.title} complete! (+${rw.xp} XP · +${rw.rp} RP)`));
      } else {
        break;
      }
    }
    saveProgress(st);
    updatePill();
    if (leveled && progModal.classList.contains("on")) renderProgModal();
  }

  function updatePill() {
    const lvl = Math.min(7, st.stage);
    const defs = getStageDefs();
    const cur = defs[Math.min(defs.length - 1, st.stage - 1)];
    const doneTasks = cur ? cur.tasks.filter(x => x.ok).length : 1;
    const totTasks = cur ? cur.tasks.length : 1;
    const pct = st.stage > defs.length ? 100 : Math.round((doneTasks / totTasks) * 100);
    const planetIc = ctx.isMoon ? "🌕" : "🔴";
    pill.innerHTML = `
      <span class="lvl-badge">${planetIc} ${t("Aşama", "Stage")} ${lvl}/6</span>
      <span>${st.visitedMars ? t("Mars Öncüsü", "Mars Pioneer") : (cur ? cur.title.split("·")[1].trim() : "")}</span>
      <span class="xp-mini"><i style="width:${pct}%"></i></span>
      <span style="color:#7fe3ff">${st.rp} RP</span>
    `;
  }

  function spawnRocketMeshAt(pos) {
    if (rocketObj) ctx.scene.remove(rocketObj);
    rocketObj = buildOrbitalRocket(ctx.THREE);
    rocketObj.position.set(pos.x, pos.y, pos.z);
    rocketObj.rotation.y = pos.yaw || 0;
    ctx.scene.add(rocketObj);
    rocketPos = { ...pos };
  }

  if (st.rocketBuilt && st.rocketBuilt[planet]) {
    spawnRocketMeshAt(st.rocketBuilt[planet]);
  } else if (!ctx.isMoon && st.visitedMars) {
    const rx = ctx.P.x + 7.5, rz = ctx.P.z - 6.5;
    const pos = { x: rx, y: ctx.H(rx, rz), z: rz, yaw: 0 };
    st.rocketBuilt.mars = pos;
    saveProgress(st);
    spawnRocketMeshAt(pos);
  }

  function deployRocketInFront() {
    const fx = -Math.sin(ctx.P.yaw), fz = -Math.cos(ctx.P.yaw);
    const rx = ctx.P.x + fx * 10.5;
    const rz = ctx.P.z + fz * 10.5;
    const ry = ctx.H(rx, rz);
    const pos = { x: Math.round(rx * 10) / 10, y: ry, z: Math.round(rz * 10) / 10, yaw: ctx.P.yaw };
    st.rocketBuilt[planet] = pos;
    spawnRocketMeshAt(pos);
    evaluateStages();
    progModal.classList.remove("on");
    ctx.showFlash(t("🚀 Yörünge Roketi kuruldu! Yanına gidip (L) fırlatma hesaplamalarını yap!", "🚀 Orbital Rocket deployed! Approach and press (L) for launch calculations!"));
  }

  function renderProgModal() {
    const defs = getStageDefs();
    const canInvent = st.stage >= 5;
    const p = st.rocketParts;
    const allParts = p.engine && p.guidance && p.shield;
    const hasRocketHere = !!st.rocketBuilt[planet];

    progModal.innerHTML = `
      <div class="pm-card">
        <div class="pm-head">
          <h2>🧬 ${t("Kâşif Gelişim & Roket Ar-Ge Merkezi", "Explorer Progression & Rocket R&D")}</h2>
          <button type="button" class="pm-close" id="pmClose">✕</button>
        </div>
        <div class="pm-stats">
          <div class="pm-stat"><b>${t("Aşama", "Stage")} ${Math.min(7, st.stage)}</b><span>${ctx.isMoon ? t("Konum: Ay", "Location: Moon") : t("Konum: Mars", "Location: Mars")}</span></div>
          <div class="pm-stat"><b>${st.xp} XP</b><span>${t("Deneyim", "Experience")}</span></div>
          <div class="pm-stat"><b>${st.rp} RP</b><span>${t("Araştırma Puanı", "Research Points")}</span></div>
        </div>
        <div class="pm-stages">
          ${defs.map(d => {
            const cls = st.stage > d.id ? "done" : (st.stage === d.id ? "cur" : "");
            const badge = st.stage > d.id ? "✅" : (st.stage === d.id ? "⭐" : "🔒");
            return `
              <div class="pm-st ${cls}">
                <div class="pm-st-t"><span>${badge} ${d.title}</span><span style="color:#ffd166;font-size:11.5px">${d.reward}</span></div>
                <ul class="pm-tasks">${d.tasks.map(tk => `<li class="${tk.ok ? "ok" : ""}">${tk.txt}</li>`).join("")}</ul>
              </div>
            `;
          }).join("")}
        </div>
        <div class="pm-lab">
          <h3>🚀 ${t("Roket İcat Laboratuvarı (Aşama 5'te Açılır)", "Rocket Invention Lab (Unlocks at Stage 5)")}</h3>
          <div class="pm-parts">
            <div class="pm-part ${p.engine ? "done" : ""}">
              <b>🔥 ${t("1. Kriyojenik İtki Motoru", "1. Cryogenic Engine")}</b>
              <span>${t("LOX/CH₄ yüksek verimli vakum motoru (Isp: 360s)", "High-Isp LOX/CH₄ vacuum engine (360s)")}</span>
              <button type="button" class="pm-btn" data-inv="engine" ${(!canInvent || p.engine || st.rp < 40) ? "disabled" : ""}>
                ${p.engine ? t("✅ İcat Edildi", "✅ Invented") : t("İcat Et (40 RP)", "Invent (40 RP)")}
              </button>
            </div>
            <div class="pm-part ${p.guidance ? "done" : ""}">
              <b>🧭 ${t("2. Yörünge Güdüm Bilgisayarı", "2. Orbital Guidance")}</b>
              <span>${t("Hohmann transfer ve faz açısı hesaplayıcı", "Hohmann transfer & phase-angle autopilot")}</span>
              <button type="button" class="pm-btn" data-inv="guidance" ${(!canInvent || p.guidance || st.rp < 40) ? "disabled" : ""}>
                ${p.guidance ? t("✅ İcat Edildi", "✅ Invented") : t("İcat Et (40 RP)", "Invent (40 RP)")}
              </button>
            </div>
            <div class="pm-part ${p.shield ? "done" : ""}">
              <b>🛡️ ${t("3. Mars Isı Kalkanı Kapsülü", "3. Mars Heat Shield")}</b>
              <span>${t("12° atmosfer girişi ve paraşütlü iniş modülü", "12° aerobraking shield & parachute capsule")}</span>
              <button type="button" class="pm-btn" data-inv="shield" ${(!canInvent || p.shield || st.rp < 40) ? "disabled" : ""}>
                ${p.shield ? t("✅ İcat Edildi", "✅ Invented") : t("İcat Et (40 RP)", "Invent (40 RP)")}
              </button>
            </div>
          </div>
          <button type="button" class="pm-btn rocket" id="pmDeployRocket" ${!allParts ? "disabled" : ""}>
            ${hasRocketHere
              ? t("🚀 Yörünge Roketini Yanıma Yeniden Kur", "🚀 Re-Deploy Orbital Rocket Nearby")
              : t("🚀 Yörünge Roketini & Rampasını Kur", "🚀 Build & Deploy Orbital Rocket")}
          </button>
        </div>
      </div>
    `;

    progModal.querySelector("#pmClose").onclick = () => progModal.classList.remove("on");
    progModal.querySelectorAll("[data-inv]").forEach(btn => {
      btn.onclick = () => {
        const k = btn.dataset.inv;
        if (st.stage < 5 || st.rocketParts[k] || st.rp < 40) return;
        st.rp -= 40;
        st.rocketParts[k] = true;
        st.xp += 120;
        if (ctx.getAudio && ctx.getAudio()) ctx.getAudio().playBuildSnap();
        evaluateStages();
        renderProgModal();
      };
    });
    const dep = progModal.querySelector("#pmDeployRocket");
    if (dep) dep.onclick = () => { if (allParts) deployRocketInFront(); };
  }

  pill.onclick = () => {
    renderProgModal();
    progModal.classList.add("on");
  };

  function getRoutePhysics() {
    if (ctx.isMoon) {
      return {
        routeTitle: t("🌕 AY → 🔴 MARS Fırlatma Hesaplama Terminali", "🌕 MOON → 🔴 MARS Launch Calculation Computer"),
        dv: { label: t("1. Toplam Δv (Kaçış + TMI) [m/s]", "1. Total Δv (Escape + TMI) [m/s]"), min: 3100, max: 3550, target: 3300, hint: t("Ay kaçış hızı (2380) + Trans-Mars enjeksiyonu (920)", "Lunar escape (2380) + Trans-Mars Injection (920)") },
        fuel: { label: t("2. Gerekli Yakıt Kütlesi [ton]", "2. Propellant Mass [tons]"), min: 17.5, max: 23.5, target: 19.0, hint: t("Tsiolkovsky: m_yakıt = m_f · (e^(Δv/v_e) − 1), m_f=12 t, v_e=3530 m/s", "Tsiolkovsky: m_fuel = 12 · (e^(Δv/3530) − 1)") },
        phase: { label: t("3. Hohmann Faz Açısı [derece °]", "3. Hohmann Phase Angle [deg °]"), min: 38, max: 50, target: 44, hint: t("Fırlatma anında Mars, Dünya-Ay sisteminin kaç derece önünde olmalı?", "How many degrees ahead of Earth-Moon must Mars be at launch?") },
        entry: { label: t("4. Mars Atmosfer Giriş Açısı [derece °]", "4. Mars Atmospheric Entry Angle [deg °]"), min: 10, max: 14, target: 12, hint: t("<10° atmosferden seker, >14° ısı kalkanı erir!", "<10° skips into space, >14° burns heat shield!") },
        manualHtml: t(
          `<b>Verilen Sabitler (Ay → Mars):</b><br>
           • Ay kaçış hızı: <code>v_e = √(2gR) ≈ 2380 m/s</code> · TMI ek hızı: <code>+920 m/s</code> ⇒ <b>Δv = 2380 + 920</b><br>
           • Kuru roket kütlesi: <code>m_f = 12 ton</code> · Egzoz hızı: <code>v_e = Isp·g₀ = 360·9.81 ≈ 3530 m/s</code><br>
           • Tsiolkovsky Roket Denklemi: <code>m_yakıt = 12 × (e^(Δv / 3530) − 1)</code> (<code>e^0.935 ≈ 2.55</code>)<br>
           • Hohmann Transfer (1 AU → 1.524 AU): 259 günlük transferde Mars <code>136°</code> ilerler ⇒ <code>θ = 180° − 136°</code><br>
           • Mars aerofren güvenli giriş koridoru: <b>10° ile 14° arası</b> (ideal 12°).`,
          `<b>Mission Constants (Moon → Mars):</b><br>
           • Lunar escape: <code>2380 m/s</code> + TMI burn <code>+920 m/s</code> ⇒ <b>Δv = 3300 m/s</b><br>
           • Dry mass: <code>m_f = 12 t</code> · Exhaust velocity: <code>v_e = 3530 m/s</code><br>
           • Tsiolkovsky: <code>m_fuel = 12 × (e^(Δv / 3530) − 1)</code> (<code>e^0.935 ≈ 2.55</code>)<br>
           • Hohmann Phase Angle: Mars travels <code>136°</code> during 259-day transfer ⇒ <code>θ = 180° − 136°</code><br>
           • Safe Mars aerobraking corridor: <b>10° to 14°</b> (ideal 12°).`
        )
      };
    }
    return {
      routeTitle: t("🔴 MARS → 🌕 AY Dönüş Hesaplama Terminali", "🔴 MARS → 🌕 MOON Return Calculation Computer"),
      dv: { label: t("1. Toplam Δv (Mars Kaçış + TLI) [m/s]", "1. Total Δv (Mars Escape + TLI) [m/s]"), min: 5900, max: 6500, target: 6200, hint: t("Mars kaçış (5030) + Dünya-Ay dönüş transferi (1170)", "Mars escape (5030) + Trans-Earth/Lunar burn (1170)") },
      fuel: { label: t("2. Gerekli Yakıt Kütlesi [ton]", "2. Propellant Mass [tons]"), min: 48, max: 60, target: 52, hint: t("Tsiolkovsky: m_f=12 t, v_e=3728 m/s (Isp=380s)", "Tsiolkovsky: m_f=12 t, v_e=3728 m/s") },
      phase: { label: t("3. Dönüş Faz Açısı [derece °]", "3. Return Phase Angle [deg °]"), min: 68, max: 82, target: 75, hint: t("Dünya-Ay sistemi Mars'ın kaç derece gerisinde olmalı?", "How many degrees behind Mars must Earth-Moon be?") },
      entry: { label: t("4. Ay Retro-Frenleme İrtifası [km]", "4. Lunar Retro-Burn Altitude [km]"), min: 20, max: 32, target: 25, hint: t("Ay'da atmosfer yok! Çok alçakta çakılırsın, çok yüksekte yakıt biter.", "No atmosphere on Moon! Too low = crash, too high = dry.") },
      manualHtml: t(
        `<b>Verilen Sabitler (Mars → Ay Dönüş):</b><br>
         • Mars kaçış hızı: <code>5030 m/s</code> + Dönüş transferi: <code>+1170 m/s</code> ⇒ <b>Δv = 6200 m/s</b><br>
         • Kuru kütle: <code>12 ton</code> · Gelişmiş motor <code>v_e = 3728 m/s</code> ⇒ <code>12 × (e^(6200/3728) − 1) ≈ 51.3 ton</code><br>
         • Dönüş Hohmann faz açısı: <b>75°</b> (68°–82°)<br>
         • Ay güvenli retro-frenleme başlangıç irtifası: <b>20 – 32 km</b> (ideal 25 km).`,
        `<b>Return Constants (Mars → Moon):</b><br>
         • Mars escape: <code>5030 m/s</code> + Return burn: <code>+1170 m/s</code> ⇒ <b>Δv = 6200 m/s</b><br>
         • Tsiolkovsky (<code>v_e = 3728 m/s</code>): <code>12 × (e^(6200/3728) − 1) ≈ 51.3 t</code><br>
         • Return phase angle: <b>75°</b> (68°–82°)<br>
         • Safe lunar powered-descent altitude: <b>20–32 km</b> (ideal 25 km).`
      )
    };
  }

  function evaluateLaunchMath(inputs) {
    const ph = getRoutePhysics();
    const failures = [];
    const dv = Number(inputs.dv), fuel = Number(inputs.fuel), phase = Number(inputs.phase), entry = Number(inputs.entry);

    if (!Number.isFinite(dv) || dv < ph.dv.min) {
      failures.push({ phase: "ascent", msg: t(`💥 Yetersiz Δv (${dv || 0} m/s): Roket yerçekiminden kurtulamayıp yüzeye çakıldı!`, `💥 Insufficient Δv (${dv || 0} m/s): Failed to escape gravity and crashed!`) });
    } else if (dv > ph.dv.max) {
      failures.push({ phase: "transfer", msg: t(`☄️ Aşırı Δv (${dv} m/s): Hedef gezegen yörüngesini ıskalayıp derin uzayda kayboldun!`, `☄️ Excessive Δv (${dv} m/s): Overshot target orbit into deep space!`) });
    }
    if (!Number.isFinite(fuel) || fuel < ph.fuel.min) {
      failures.push({ phase: "transfer", msg: t(`⛽ Yakıt Tükendi (${fuel || 0} ton): Transfer yanışı tamamlanamadı, yörüngede oksijensiz kaldın!`, `⛽ Out of Fuel (${fuel || 0} t): Burn cut short, stranded without oxygen!`) });
    } else if (fuel > ph.fuel.max) {
      failures.push({ phase: "ascent", msg: t(`🔥 Aşırı Yakıt Kütlesi (${fuel} ton): İtki/Ağırlık oranı 1'in altına düştü, kalkışta patlama!`, `🔥 Overweight Propellant (${fuel} t): TWR < 1, booster exploded on ascent!`) });
    }
    if (!Number.isFinite(phase) || phase < ph.phase.min || phase > ph.phase.max) {
      failures.push({ phase: "transfer", msg: t(`🌌 Yanlış Hohmann Faz Açısı (${phase || 0}°): Hedef yörüngeye ulaştın ama gezegen milyonlarca km uzaktaydı!`, `🌌 Wrong Phase Angle (${phase || 0}°): Reached orbit, but the planet wasn't there!`) });
    }
    if (!Number.isFinite(entry) || entry < ph.entry.min) {
      failures.push({
        phase: "entry",
        msg: ctx.isMoon
          ? t(`💨 Çok Sığ Giriş Açısı (${entry || 0}°): Mars atmosferinden sekip yıldızlararası boşluğa savruldun!`, `💨 Too Shallow Entry (${entry || 0}°): Skipped off Mars atmosphere into deep space!`)
          : t(`💥 Çok Alçak Frenleme (${entry || 0} km): Ay yüzeyine fren yapamadan çarptın!`, `💥 Too Low Retro-Burn (${entry || 0} km): Impacted lunar surface!`)
      });
    } else if (entry > ph.entry.max) {
      failures.push({
        phase: "entry",
        msg: ctx.isMoon
          ? t(`🔥 Aşırı Dik Giriş Açısı (${entry}°): Isı kalkanı 3400°C'de eridi ve kapsül parçalandı!`, `🔥 Too Steep Entry (${entry}°): Heat shield melted at 3400°C!`)
          : t(`⛽ Çok Yüksek Frenleme (${entry} km): İniş yakıtı havada bitti ve serbest düşüşle çakıldın!`, `⛽ Too High Retro-Burn (${entry} km): Ran dry high above Moon and crashed!`)
      });
    }
    return { ok: failures.length === 0, failures };
  }

  function openLaunchComputer() {
    const ph = getRoutePhysics();
    launchModal.innerHTML = `
      <div class="pm-card">
        <div class="pm-head">
          <h2>${ph.routeTitle}</h2>
          <button type="button" class="pm-close" id="lcClose">✕</button>
        </div>
        <div class="lc-warn">
          ⚠️ ${t("DİKKAT: Hesaplamalar yanlış olsa bile roket yine ateşlenir! Hedefe ulaşamazsan kâşif hayatını kaybeder ve TÜM seviye/roket ilerlemen sıfırdan başlar.",
                 "WARNING: The rocket ALWAYS launches even with wrong math! If you miss the target or burn up, you DIE and ALL progression resets to Stage 1!")}
        </div>
        <details class="lc-manual">
          <summary>📖 ${t("Uçuş El Kitabı & Fizik Formüllerini Göster", "Show Flight Manual & Physics Formulas")}</summary>
          <div style="margin-top:8px">${ph.manualHtml}</div>
        </details>
        <div class="lc-grid">
          <div class="lc-field">
            <label>${ph.dv.label}</label>
            <div class="lc-hint">${ph.dv.hint}</div>
            <input id="lcDv" type="number" step="10" placeholder="ör. ${ph.dv.target}">
          </div>
          <div class="lc-field">
            <label>${ph.fuel.label}</label>
            <div class="lc-hint">${ph.fuel.hint}</div>
            <input id="lcFuel" type="number" step="0.5" placeholder="ör. ${ph.fuel.target}">
          </div>
          <div class="lc-field">
            <label>${ph.phase.label}</label>
            <div class="lc-hint">${ph.phase.hint}</div>
            <input id="lcPhase" type="number" step="1" placeholder="ör. ${ph.phase.target}">
          </div>
          <div class="lc-field">
            <label>${ph.entry.label}</label>
            <div class="lc-hint">${ph.entry.hint}</div>
            <input id="lcEntry" type="number" step="0.5" placeholder="ör. ${ph.entry.target}">
          </div>
        </div>
        <button type="button" class="pm-btn danger" id="lcIgnite">🚀 ${t("ATEŞLE VE FIRLAT!", "IGNITE & LAUNCH!")}</button>
      </div>
    `;
    launchModal.querySelectorAll("input").forEach(inp => {
      inp.addEventListener("keydown", e => e.stopPropagation());
      inp.addEventListener("keyup", e => e.stopPropagation());
    });
    launchModal.querySelector("#lcClose").onclick = () => launchModal.classList.remove("on");
    launchModal.querySelector("#lcIgnite").onclick = () => {
      const inputs = {
        dv: launchModal.querySelector("#lcDv").value,
        fuel: launchModal.querySelector("#lcFuel").value,
        phase: launchModal.querySelector("#lcPhase").value,
        entry: launchModal.querySelector("#lcEntry").value
      };
      launchModal.classList.remove("on");
      startRocketLaunchSequence(inputs);
    };
    launchModal.classList.add("on");
  }

  rocketBtn.onclick = e => { e.stopPropagation(); openLaunchComputer(); };

  function playRocketRoar(durationSec) {
    try {
      const aud = ctx.getAudio ? ctx.getAudio() : null;
      const AC = aud && aud.getContext();
      const master = aud && aud.getMaster();
      const nbuf = aud && aud.getNoiseBuf();
      if (!AC || !master || !nbuf) return;
      const t0 = AC.currentTime;
      const src = AC.createBufferSource(); src.buffer = nbuf; src.loop = true;
      const lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 340;
      const g = AC.createGain();
      g.gain.setValueAtTime(0.01, t0);
      g.gain.linearRampToValueAtTime(0.45, t0 + 0.7);
      g.gain.setValueAtTime(0.42, t0 + durationSec - 0.5);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + durationSec);
      src.connect(lp); lp.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + durationSec + 0.1);
    } catch (e) {}
  }

  function startRocketLaunchSequence(inputs) {
    if (!rocketObj || !rocketPos) return;
    if (ctx.onBeforeLaunch) ctx.onBeforeLaunch();
    const evalRes = evaluateLaunchMath(inputs);
    ctx.KID.visible = false;
    rocketObj.userData.flame.visible = true;
    playRocketRoar(4.2);
    ctx.showFlash(t("🔥 ANA MOTORLAR ATEŞLENDİ — KALKIŞ!", "🔥 MAIN ENGINES IGNITED — LIFTOFF!"));

    launchSeq = {
      t: 0,
      phase: "3d_ascent",
      ok: evalRes.ok,
      failures: evalRes.failures,
      inputs,
      startY: 0.55
    };
  }

  function runOrbitTelemetryAnimation(evalRes) {
    orbitOverlay.classList.add("on");
    orbitOverlay.querySelector("#orbitTitle").textContent = ctx.isMoon
      ? t("🚀 Yörünge Transferi: AY → MARS", "🚀 Orbital Transfer: MOON → MARS")
      : t("🚀 Yörünge Transferi: MARS → AY", "🚀 Orbital Transfer: MARS → MOON");
    const logEl = orbitOverlay.querySelector("#orbitLog");
    logEl.innerHTML = "";
    const cv = orbitOverlay.querySelector("#orbitCanvas");
    const c = cv.getContext("2d");

    const addLog = (txt, cls = "") => {
      const div = document.createElement("div");
      div.className = "ol-row " + cls;
      div.textContent = txt;
      logEl.appendChild(div);
    };

    const failFirst = evalRes.failures[0] || null;
    const failAtU = !failFirst ? 2.0 : (failFirst.phase === "ascent" ? 0.28 : failFirst.phase === "transfer" ? 0.65 : 0.92);

    let stepLogged = 0;
    const startMs = performance.now();
    const totalMs = 5600;

    function drawOrbit(now) {
      const u = Math.min(1, (now - startMs) / totalMs);
      const stopped = u >= failAtU;
      const effU = Math.min(u, failAtU);

      if (stepLogged === 0 && u > 0.05) {
        stepLogged = 1;
        addLog(t("T+00:08 · Yüzeyden ayrılış ve tırmanış yanışı başladı…", "T+00:08 · Liftoff and ascent burn nominal…"));
      }
      if (stepLogged === 1 && u > 0.30) {
        stepLogged = 2;
        if (failFirst && failFirst.phase === "ascent") addLog(failFirst.msg, "fail");
        else addLog(t("T+04:12 · Kaçış hızı doğrulandı — Hohmann transfer yörüngesine girildi ✓", "T+04:12 · Escape velocity nominal — Entered Hohmann transfer ✓"), "ok");
      }
      if (stepLogged === 2 && u > 0.66 && (!failFirst || failFirst.phase !== "ascent")) {
        stepLogged = 3;
        if (failFirst && failFirst.phase === "transfer") addLog(failFirst.msg, "fail");
        else addLog(t("T+148g · Gezegen yakalama koridoru hizalandı ✓", "T+148d · Planetary intercept aligned ✓"), "ok");
      }
      if (stepLogged === 3 && u > 0.92 && (!failFirst || failFirst.phase === "entry")) {
        stepLogged = 4;
        if (failFirst) addLog(failFirst.msg, "fail");
        else addLog(ctx.isMoon ? t("T+259g · Mars aerofrenleme ve yumuşak iniş BAŞARILI! 🎉", "T+259d · Mars aerobraking & touchdown SUCCESS! 🎉") : t("T+259g · Ay retro-frenleme ve yumuşak iniş BAŞARILI! 🎉", "T+259d · Lunar retro-landing SUCCESS! 🎉"), "ok");
      }

      const W = cv.width, H = cv.height;
      c.fillStyle = "#050814"; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(255,255,255,.35)";
      for (let i = 0; i < 42; i++) c.fillRect((i * 97) % W, (i * 53) % H, 1.5, 1.5);

      const cx = W * 0.5, cy = H * 0.54;
      const rMoon = 78, rMars = 148;
      c.fillStyle = "#ffd166"; c.beginPath(); c.arc(cx, cy, 14, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(127,176,255,.35)"; c.lineWidth = 1.5;
      c.beginPath(); c.arc(cx, cy, rMoon, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = "rgba(255,130,80,.35)";
      c.beginPath(); c.arc(cx, cy, rMars, 0, Math.PI * 2); c.stroke();

      const a0 = Math.PI;
      const aEarth = a0 + effU * 1.4;
      const aMars = (ctx.isMoon ? (a0 + 0.77) : a0) + effU * 0.85;
      c.fillStyle = "#7fb0ff"; c.beginPath(); c.arc(cx + Math.cos(aEarth) * rMoon, cy + Math.sin(aEarth) * rMoon, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ff7b54"; c.beginPath(); c.arc(cx + Math.cos(aMars) * rMars, cy + Math.sin(aMars) * rMars, 8, 0, Math.PI * 2); c.fill();

      const rStart = ctx.isMoon ? rMoon : rMars;
      const rEnd = ctx.isMoon ? rMars : rMoon;
      const angStart = ctx.isMoon ? Math.PI : 0;
      const angEnd = ctx.isMoon ? (Math.PI + 1.62) : Math.PI;

      c.strokeStyle = stopped && failFirst ? "#ef476f" : "#4ade80";
      c.lineWidth = 2.5;
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const uu = (i / 40) * effU;
        const rr = rStart + (rEnd - rStart) * uu + (stopped && failFirst ? uu * 25 : 0);
        const aa = angStart + (angEnd - angStart) * uu;
        const px = cx + Math.cos(aa) * rr, py = cy + Math.sin(aa) * rr;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();

      const curR = rStart + (rEnd - rStart) * effU;
      const curA = angStart + (angEnd - angStart) * effU;
      const sx = cx + Math.cos(curA) * curR, sy = cy + Math.sin(curA) * curR;

      if (stopped && failFirst) {
        c.fillStyle = "#ef476f"; c.beginPath(); c.arc(sx, sy, 10 + Math.sin(now * 0.03) * 4, 0, Math.PI * 2); c.fill();
      } else {
        c.fillStyle = "#ffffff"; c.beginPath(); c.arc(sx, sy, 4.5, 0, Math.PI * 2); c.fill();
      }

      if (u < 1 && (!stopped || now - startMs < failAtU * totalMs + 1400)) {
        requestAnimationFrame(drawOrbit);
      } else {
        setTimeout(() => {
          orbitOverlay.classList.remove("on");
          if (evalRes.ok) completeInterplanetaryArrival();
          else triggerPermadeath(evalRes.failures);
        }, 900);
      }
    }
    requestAnimationFrame(drawOrbit);
  }

  function completeInterplanetaryArrival() {
    if (targetPlanet === "mars") st.visitedMars = true;
    st.flightsCompleted += 1;
    st.xp += 600;
    st.rp += 100;
    evaluateStages();
    try { localStorage.setItem(PLANET_STORAGE_KEY, targetPlanet); } catch (e) {}

    const payload = {
      type: "lbl-planet-transfer",
      target: targetPlanet,
      from: planet,
      explorer: ctx.getExplorerName ? ctx.getExplorerName() : "Kâşif",
      age: ctx.getAge ? ctx.getAge() : 12,
      avatar: ctx.getAvatarCfg ? ctx.getAvatarCfg() : null,
      room: ctx.getMP && ctx.getMP().getRoomId ? ctx.getMP().getRoomId() : "genel"
    };

    if (window.parent && window.parent !== window) {
      window.parent.postMessage(payload, "*");
    } else {
      window.location.href = targetPlanet + ".html?arrive=1";
    }
  }

  function triggerPermadeath(failures) {
    const prevDeaths = (st.deaths || 0) + 1;
    st = defaultProgress();
    st.deaths = prevDeaths;
    saveProgress(st);
    try { localStorage.setItem(PLANET_STORAGE_KEY, "moon"); } catch (e) {}

    if (rocketObj) { ctx.scene.remove(rocketObj); rocketObj = null; rocketPos = null; }
    updatePill();

    deathModal.innerHTML = `
      <div class="death-card">
        <h2>☠️ ${t("GÖREV BAŞARISIZ — HAYATINI KAYBETTİN", "MISSION FAILED — YOU DIED")}</h2>
        <p style="opacity:.88;font-size:13.5px;margin:0 0 10px">
          ${t("Yörünge hesaplamalarındaki hata nedeniyle kapsül hedefe ulaşamadı. Tüm aşamaların, XP'lerin ve roket icatların sıfırlandı.",
              "Due to orbital calculation errors, the spacecraft failed to reach its destination. All your stages, XP, and rocket inventions have been reset.")}
        </p>
        <div class="death-reason">
          <b>${t("Kaza Otopsisi:", "Failure Autopsy:")}</b><br>
          ${failures.map(f => "• " + f.msg).join("<br>")}
        </div>
        <button type="button" class="pm-btn danger" id="btnRespawnMoon">🔄 ${t("Sıfırdan Ay'da Yeniden Başla (Aşama 1)", "Restart From Scratch on Moon (Stage 1)")}</button>
      </div>
    `;
    deathModal.querySelector("#btnRespawnMoon").onclick = () => {
      deathModal.classList.remove("on");
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          type: "lbl-permadeath-reset",
          explorer: ctx.getExplorerName ? ctx.getExplorerName() : "Kâşif",
          age: ctx.getAge ? ctx.getAge() : 12,
          avatar: ctx.getAvatarCfg ? ctx.getAvatarCfg() : null
        }, "*");
      } else {
        window.location.href = "moon.html?arrive=1&reset=1";
      }
    };
    deathModal.classList.add("on");
  }

  window.addEventListener("keydown", e => {
    if (!ctx.getStarted()) return;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.code === "KeyP") {
      e.preventDefault();
      if (progModal.classList.contains("on")) progModal.classList.remove("on");
      else { renderProgModal(); progModal.classList.add("on"); }
    } else if (e.code === "KeyL" && nearRocket && !launchSeq) {
      e.preventDefault();
      openLaunchComputer();
    } else if (e.code === "Escape") {
      progModal.classList.remove("on");
      launchModal.classList.remove("on");
    }
  });

  updatePill();

  return {
    isLaunching: () => !!launchSeq,
    getRocketPos: () => rocketPos ? { ...rocketPos } : null,
    isModalOpen: () => progModal.classList.contains("on") || launchModal.classList.contains("on") || deathModal.classList.contains("on"),
    openPanel: () => { renderProgModal(); progModal.classList.add("on"); },
    refreshTexts: () => updatePill(),

    onInspectVehicle(vehId) {
      if (!vehId) return;
      if (!st.inspected.includes(vehId)) {
        st.inspected.push(vehId);
        st.xp += 45;
        st.rp += 15;
        evaluateStages();
      }
    },
    onBuildPiece(type) {
      st.buildsCount += 1;
      st.xp += 15;
      if (type === "fuel_station" || type === "spawn_pad") {
        st.hasPersonalBase = true;
        st.rp += 20;
      }
      evaluateStages();
    },
    onPickupCanister() {
      st.canisterPicked = true;
      st.xp += 25;
      evaluateStages();
    },
    onStoreOrRefuelCanister() {
      st.canisterStoredOrRefueled = true;
      st.xp += 40;
      st.rp += 15;
      evaluateStages();
    },

    tick(dt) {
      pill.style.display = ctx.getStarted() ? "inline-flex" : "none";
      if (!ctx.getStarted()) return;

      if (!launchSeq) {
        const dp = Math.hypot(ctx.P.x - lastPX, ctx.P.z - lastPZ);
        if (dp > 0.05 && dp < 12) {
          st.distWalked += dp;
          if (Math.floor(st.distWalked / 25) !== Math.floor((st.distWalked - dp) / 25)) evaluateStages();
        }
        lastPX = ctx.P.x; lastPZ = ctx.P.z;

        if (ctx.HELI.on) {
          const dh = Math.hypot(ctx.HELI.x - lastHX, ctx.HELI.z - lastHZ);
          if (dh > 0.05 && dh < 25) {
            st.heliDist += dh;
            if (Math.floor(st.heliDist / 25) !== Math.floor((st.heliDist - dh) / 25)) evaluateStages();
          }
        }
        lastHX = ctx.HELI.x; lastHZ = ctx.HELI.z;
      }

      if (rocketObj && rocketPos) {
        if (rocketObj.userData.beacon) {
          rocketObj.userData.beacon.visible = (Math.floor(performance.now() / 450) % 2) === 0;
        }
        if (launchSeq && launchSeq.phase === "3d_ascent") {
          launchSeq.t += dt;
          const u = launchSeq.t;
          const r = rocketObj.userData.rocket;
          const accel = 1.8 * u * u * u;
          r.position.y = launchSeq.startY + accel;
          const fl = rocketObj.userData.flame;
          fl.scale.set(0.9 + Math.random() * 0.25, 0.9 + Math.random() * 0.45, 0.9 + Math.random() * 0.25);

          const shake = Math.max(0, 0.28 - u * 0.05);
          ctx.camera.position.set(
            rocketPos.x + 14 + (Math.random() - 0.5) * shake,
            rocketPos.y + 4.5 + accel * 0.25 + (Math.random() - 0.5) * shake,
            rocketPos.z + 16
          );
          ctx.camera.lookAt(rocketPos.x, rocketPos.y + r.position.y + 4.5, rocketPos.z);

          if (u >= 3.4) {
            launchSeq.phase = "orbit_sim";
            runOrbitTelemetryAnimation({ ok: launchSeq.ok, failures: launchSeq.failures });
          }
          rocketBtn.style.display = "none";
          return;
        }

        const dR = Math.hypot(rocketPos.x - ctx.P.x, rocketPos.z - ctx.P.z);
        nearRocket = dR < 8.5 && !ctx.HELI.on && !ctx.RIDE.on;
        if (nearRocket) {
          rocketBtn.textContent = ctx.isMoon
            ? t("🚀 Mars'a Fırlatma Terminali (L)", "🚀 Mars Launch Computer (L)")
            : t("🚀 Ay'a Dönüş Terminali (L)", "🚀 Moon Return Computer (L)");
          rocketBtn.style.display = "block";
        } else {
          rocketBtn.style.display = "none";
        }
      } else {
        nearRocket = false;
        rocketBtn.style.display = "none";
      }
    }
  };
}
