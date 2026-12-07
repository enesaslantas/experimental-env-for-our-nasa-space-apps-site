/* =========================================================
   Left Behind League · Advanced Simulation Systems (v3)
   1) Vehicle Info Proximity Interact Button (No Auto-Popup)
   2) Elevated Smooth Third-Person + Realistic Astronaut Helmet First-Person Camera
   3) Dynamic Dual-Bus Realistic Audio (Inside-Helmet FP vs Open-World TP)
   4) Fuel Canister + Animated Spacecraft Trunk (Bagaj) System
   5) Persistent Online 3D Base-Building System (Structures + Collision + Walkable Ramps/Floors)
   ========================================================= */

function angleLerp(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function injectSystemStyles(isMoon) {
  if (document.getElementById("lbl-sys-style")) return;
  const accent = isMoon ? "#7fb0ff" : "#ff9a5a";
  const border = isMoon ? "rgba(150,190,255,.45)" : "rgba(255,180,120,.45)";
  const bg = isMoon ? "rgba(6,10,20,.88)" : "rgba(22,10,6,.88)";
  const st = document.createElement("style");
  st.id = "lbl-sys-style";
  st.textContent = `
    /* 1. Arac Bilgi Etkilesim Dugmesi & Kart Kapatma */
    #vehInspectBtn{
      position:fixed;left:50%;bottom:108px;transform:translateX(-50%);z-index:27;
      display:none;padding:9px 18px;font:700 14px/1.2 "Segoe UI",system-ui,sans-serif;
      border-radius:999px;border:1.5px solid ${accent};background:${bg};color:#fff;
      cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.5);white-space:nowrap;
      touch-action:manipulation;transition:transform .12s,background .15s;
    }
    #vehInspectBtn:hover{transform:translateX(-50%) scale(1.04);background:rgba(40,60,110,.92)}
    #cardCloseBtn{
      position:absolute;top:8px;right:10px;width:30px;height:30px;border-radius:50%;
      border:1px solid ${border};background:rgba(255,255,255,.14);color:#fff;
      font:700 15px/1 sans-serif;cursor:pointer;display:grid;place-items:center;z-index:5;
    }
    #cardCloseBtn:hover{background:rgba(239,71,111,.78)}
    #card{position:fixed}

    /* 2. Kamera Modu & Insa Dugmeleri */
    #sysToolsBar{
      position:fixed;right:16px;bottom:76px;z-index:26;display:none;
      flex-direction:column;gap:7px;align-items:flex-end;pointer-events:auto;
    }
    .sys-pill{
      padding:8px 14px;font:700 13px/1.2 "Segoe UI",system-ui,sans-serif;
      border-radius:999px;border:1.5px solid ${border};background:${bg};color:#eef4ff;
      cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.42);white-space:nowrap;
      display:inline-flex;align-items:center;gap:6px;touch-action:manipulation;
      transition:transform .1s,background .15s,border-color .15s;
    }
    .sys-pill:hover{border-color:${accent};background:rgba(30,45,85,.92)}
    .sys-pill.on{background:${accent};color:#0b1026;border-color:#fff}
    body.mob-hud-on #sysToolsBar{
      right:auto;left:10px;bottom:auto;top:154px;align-items:flex-start;flex-direction:row;flex-wrap:wrap;max-width:190px;
    }
    body.mob-hud-on .sys-pill{padding:5px 9px;font-size:11px}

    /* 3. Gercekci Astronot Kaski (First-Person Visor Overlay) */
    #fpHelmetOverlay{
      position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;
      transition:opacity .26s ease;overflow:hidden;
    }
    #fpHelmetOverlay.on{opacity:1}
    #fpHelmetInner{
      position:absolute;inset:-26px;will-change:transform;
    }
    #fpHelmetOverlay .fp-rim-svg{
      position:absolute;inset:0;width:100%;height:100%;
    }
    #fpHelmetOverlay .fp-glare{
      position:absolute;inset:0;
      background:
        radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0,0,0,0) 60%, rgba(4,8,16,.46) 82%, rgba(2,4,8,.92) 100%),
        linear-gradient(128deg, rgba(185,220,255,.11) 0%, rgba(255,255,255,.03) 14%, rgba(255,255,255,0) 32%),
        radial-gradient(ellipse 55% 18% at 50% 10%, rgba(255,255,255,.07) 0%, rgba(255,255,255,0) 70%);
    }
    #fpHelmetOverlay .fp-breath{
      position:absolute;left:50%;bottom:4%;transform:translateX(-50%);
      width:54vw;height:20vh;border-radius:50%;
      background:radial-gradient(ellipse at 50% 80%, rgba(210,235,255,.22) 0%, rgba(190,220,255,.07) 48%, rgba(255,255,255,0) 75%);
      filter:blur(12px);opacity:0;transition:opacity .55s ease;
    }
    #fpHelmetOverlay .fp-hud-meta{
      position:absolute;bottom:22px;left:50%;transform:translateX(-50%);
      display:flex;gap:16px;font:600 10.5px/1 ui-monospace,Consolas,monospace;
      letter-spacing:1.2px;color:rgba(160,225,255,.72);text-shadow:0 0 8px rgba(80,190,255,.45);
      padding:4px 12px;border-radius:999px;background:rgba(4,10,22,.42);
      border:1px solid rgba(130,205,255,.25);
    }
    #fpHelmetOverlay .fp-crosshair{
      position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
      width:18px;height:18px;opacity:.42;
    }
    #fpHelmetOverlay .fp-crosshair::before,#fpHelmetOverlay .fp-crosshair::after{
      content:"";position:absolute;background:rgba(200,235,255,.85);
    }
    #fpHelmetOverlay .fp-crosshair::before{left:8px;top:2px;width:2px;height:14px}
    #fpHelmetOverlay .fp-crosshair::after{top:8px;left:2px;height:2px;width:14px}

    /* 4. Kargo / Bagaj / Bidon Etkilesim Cubugu */
    #cargoActions{
      position:fixed;left:50%;bottom:154px;transform:translateX(-50%);z-index:29;
      display:flex;gap:8px;flex-wrap:wrap;justify-content:center;pointer-events:none;max-width:92vw;
    }
    #cargoActions button{
      pointer-events:auto;padding:9px 16px;font:700 13.5px/1.2 "Segoe UI",system-ui,sans-serif;
      border-radius:999px;border:2px solid #ffd166;background:linear-gradient(135deg,#2a3b68,#152040);
      color:#fff;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.5);white-space:nowrap;
      touch-action:manipulation;
    }
    #cargoActions button.fuel{border-color:#4ade80;background:linear-gradient(135deg,#12825a,#0b4d37)}
    #cargoActions button.trunk{border-color:#7fe3ff;background:linear-gradient(135deg,#1f4f80,#112b4d)}
    #cargoCarryBadge{
      position:fixed;left:18px;top:144px;z-index:26;display:none;
      padding:6px 12px;border-radius:999px;background:rgba(180,45,35,.88);
      border:1.5px solid #ffd166;color:#fff;font:700 12px/1.2 "Segoe UI",system-ui,sans-serif;
      box-shadow:0 4px 14px rgba(0,0,0,.45);
    }
    #refuelBarWrap{
      position:fixed;left:50%;top:54%;transform:translate(-50%,-50%);z-index:32;
      display:none;width:230px;padding:10px 14px;border-radius:14px;
      background:rgba(8,14,28,.92);border:1.5px solid #4ade80;text-align:center;
      font:700 13px/1.3 "Segoe UI",system-ui,sans-serif;color:#d8ffe8;
    }
    #refuelBarTrack{height:10px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden;margin-top:7px}
    #refuelBarFill{height:100%;width:0%;background:linear-gradient(90deg,#ffd166,#4ade80)}
    body.mob-hud-on #vehInspectBtn{bottom:auto;top:114px;padding:7px 13px;font-size:12px}
    body.mob-hud-on #cargoActions{bottom:auto;top:154px}
    body.mob-hud-on #cargoActions button{padding:7px 12px;font-size:12px}
    body.mob-hud-on #cargoCarryBadge{top:194px;left:10px;font-size:11px;padding:4px 9px}

    /* 5. 3B Insa (Build) Paneli */
    #buildDock{
      position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:31;
      display:none;flex-direction:column;gap:8px;width:min(680px,95vw);
      background:rgba(8,12,24,.92);border:1.5px solid ${accent};border-radius:16px;
      padding:10px 12px;box-shadow:0 12px 34px rgba(0,0,0,.62);color:#fff;
      font-family:"Segoe UI",system-ui,sans-serif;pointer-events:auto;
    }
    #buildDock.on{display:flex}
    .bd-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    .bd-title{font-size:13px;font-weight:800;color:#ffd166;letter-spacing:.4px}
    .bd-actions{display:flex;gap:6px;flex-wrap:wrap}
    .bd-actions button{
      padding:5px 10px;border-radius:999px;border:1px solid rgba(150,190,255,.42);
      background:rgba(40,60,110,.6);color:#fff;font:700 12px/1.2 inherit;cursor:pointer;
      touch-action:manipulation;
    }
    .bd-actions button.place{background:#06d6a0;color:#08161a;border-color:#fff}
    .bd-actions button.del.on{background:#ef476f;border-color:#fff}
    .bd-grid{
      display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:thin;
    }
    .bd-item{
      flex:0 0 auto;min-width:70px;padding:6px 8px;border-radius:10px;
      border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);
      color:#e8f0ff;font:600 11px/1.2 inherit;cursor:pointer;text-align:center;
      display:flex;flex-direction:column;align-items:center;gap:3px;touch-action:manipulation;
    }
    .bd-item span.ic{font-size:18px;line-height:1}
    .bd-item.on{border-color:#ffd166;background:rgba(255,209,102,.22);color:#fff}
    .bd-hint{font-size:11px;opacity:.75}
    body.mob-hud-on #buildDock{bottom:168px;width:min(440px,92vw);padding:8px 10px}
    body.mob-hud-on #sysToolsBar{display:none !important}
    body.mob-hud-on #vehInspectBtn{top:auto;bottom:162px;padding:7px 14px;font-size:12px}
    body.mob-hud-on #cargoActions{top:auto;bottom:198px}
    body.mob-hud-on #cargoCarryBadge{top:94px;left:8px;font-size:10.5px;padding:4px 8px}

    /* 6. Canli Mini Radar + Tam Ekran Gezegen Haritasi (M) */
    #miniMapWrap{
      position:fixed;right:16px;top:62px;z-index:25;display:none;
      flex-direction:column;align-items:center;gap:4px;cursor:pointer;
      background:rgba(6,10,22,.84);border:1.5px solid ${border};border-radius:14px;
      padding:6px;box-shadow:0 8px 24px rgba(0,0,0,.5);user-select:none;
      touch-action:manipulation;transition:border-color .15s,transform .12s;
    }
    #miniMapWrap:hover{border-color:${accent};transform:scale(1.02)}
    #miniMapCanvas{width:146px;height:146px;border-radius:10px;display:block;background:#050814}
    #miniMapMeta{
      width:146px;display:flex;justify-content:space-between;align-items:center;
      font:700 10.5px/1.2 ui-monospace,Consolas,monospace;color:#cfe4ff;padding:0 2px;
    }
    #miniMapReg{
      max-width:146px;font:700 10.5px/1.2 "Segoe UI",system-ui,sans-serif;color:#ffd166;
      white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;
    }
    #wpBar{
      position:fixed;left:50%;top:54px;transform:translateX(-50%);z-index:24;display:none;
      padding:4px 12px;border-radius:999px;background:rgba(8,14,28,.85);
      border:1px solid #ffd166;color:#ffe699;font:700 11.5px/1.2 "Segoe UI",system-ui,sans-serif;
      white-space:nowrap;cursor:pointer;
    }
    body.mob-hud-on #miniMapWrap{display:none !important}
    body.mob-hud-on #wpBar{top:94px;font-size:10.5px;padding:3px 9px}

    #fullMapModal{
      position:fixed;inset:0;z-index:68;display:none;align-items:center;justify-content:center;
      background:rgba(4,7,16,.84);backdrop-filter:blur(6px);padding:12px;
      font-family:"Segoe UI",system-ui,sans-serif;color:#eef4ff;
    }
    #fullMapModal.on{display:flex}
    .fm-box{
      width:min(820px,96vw);max-height:90vh;overflow:auto;background:#0b1124;
      border:1.5px solid ${accent};border-radius:18px;padding:14px 16px;
      box-shadow:0 20px 60px rgba(0,0,0,.78);display:flex;flex-direction:column;gap:10px;
    }
    .fm-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .fm-head h2{margin:0;font-size:17px;color:#ffd166}
    .fm-close{
      width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.25);
      background:rgba(255,255,255,.08);color:#fff;font:700 15px/1 sans-serif;cursor:pointer;
    }
    .fm-close:hover{background:#ef476f}
    .fm-body{display:grid;grid-template-columns:1fr 245px;gap:12px;align-items:start}
    @media(max-width:720px){.fm-body{grid-template-columns:1fr}}
    #fullMapCanvas{
      width:100%;aspect-ratio:1/1;max-height:64vh;border-radius:12px;
      border:1px solid rgba(150,190,255,.32);background:#050814;cursor:crosshair;display:block;
    }
    .fm-side{display:flex;flex-direction:column;gap:10px;font-size:12px;max-height:64vh;overflow:auto}
    .fm-sec{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:8px 10px}
    .fm-sec h4{margin:0 0 6px;font-size:12px;color:#7fe3ff;text-transform:uppercase;letter-spacing:.5px}
    .fm-list{display:flex;flex-direction:column;gap:4px}
    .fm-item{
      display:flex;justify-content:space-between;align-items:center;gap:6px;
      padding:5px 7px;border-radius:8px;background:rgba(255,255,255,.05);
      border:1px solid transparent;color:#eef4ff;cursor:pointer;font:600 11.5px/1.2 inherit;text-align:left;
    }
    .fm-item:hover{border-color:${accent};background:rgba(127,176,255,.15)}
    .fm-item small{opacity:.75;font-variant-numeric:tabular-nums}
    .fm-leg{display:flex;flex-wrap:wrap;gap:8px;font-size:11px;opacity:.88}
    .fm-leg span{display:inline-flex;align-items:center;gap:4px}
    .fm-dot{width:8px;height:8px;border-radius:50%;display:inline-block}
  `;
  document.head.appendChild(st);
}

/* =========================================================
   A) GERCEKCI CIFT-MODLU SES MOTORU (1. Sahis Kask Ici vs 3. Sahis Dis Dunya)
   ========================================================= */
export function createAudioSystem({ isMoon, isMuted }) {
  let AC = null, noiseBuf = null, master = null;
  let fpGain = null, tpGain = null;
  let extFilter = null;
  let isFP = false;
  let windGain = null;
  let inited = false;

  function init() {
    if (inited) return;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain();
      master.gain.value = isMuted() ? 0 : 0.92;
      master.connect(AC.destination);

      noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.08 * w) / 1.08;
        d[i] = w * 0.6 + last * 1.4;
      }

      // --- FP BUS (Kask ici: yakin nefes, O2 fan, telsiz hisirtisi) ---
      fpGain = AC.createGain();
      fpGain.gain.value = isFP ? 1.0 : 0.0001;
      fpGain.connect(master);

      const humOsc = AC.createOscillator();
      humOsc.type = "triangle";
      humOsc.frequency.value = 108;
      const humLp = AC.createBiquadFilter();
      humLp.type = "lowpass"; humLp.frequency.value = 210;
      const humG = AC.createGain(); humG.gain.value = 0.022;
      humOsc.connect(humLp); humLp.connect(humG); humG.connect(fpGain);
      humOsc.start();

      const radioSrc = AC.createBufferSource();
      radioSrc.buffer = noiseBuf; radioSrc.loop = true;
      const radioHp = AC.createBiquadFilter();
      radioHp.type = "bandpass"; radioHp.frequency.value = 1850; radioHp.Q.value = 1.6;
      const radioG = AC.createGain(); radioG.gain.value = isMoon ? 0.022 : 0.014;
      radioSrc.connect(radioHp); radioHp.connect(radioG); radioG.connect(fpGain);
      radioSrc.start();

      const triggerBreath = () => {
        if (!AC || isMuted()) return;
        const t = AC.currentTime;
        const inh = AC.createBufferSource(); inh.buffer = noiseBuf;
        const f1 = AC.createBiquadFilter(); f1.type = "bandpass"; f1.frequency.value = 620; f1.Q.value = 1.5;
        const g1 = AC.createGain();
        g1.gain.setValueAtTime(0.0001, t);
        g1.gain.linearRampToValueAtTime(0.072, t + 0.65);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
        inh.connect(f1); f1.connect(g1); g1.connect(fpGain);
        inh.start(t, Math.random() * 0.5, 1.5);

        const exh = AC.createBufferSource(); exh.buffer = noiseBuf;
        const f2 = AC.createBiquadFilter(); f2.type = "bandpass"; f2.frequency.value = 460; f2.Q.value = 1.2;
        const g2 = AC.createGain();
        g2.gain.setValueAtTime(0.0001, t + 1.55);
        g2.gain.linearRampToValueAtTime(0.062, t + 2.15);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 3.15);
        exh.connect(f2); f2.connect(g2); g2.connect(fpGain);
        exh.start(t + 1.55, Math.random() * 0.5, 1.7);
      };
      setInterval(triggerBreath, 4100);
      setTimeout(triggerBreath, 400);

      // --- DIS DUNYA BUS (FP'de 360Hz boguk kask filtresi, TP'de 3200Hz acik ses) ---
      extFilter = AC.createBiquadFilter();
      extFilter.type = "lowpass";
      extFilter.frequency.value = isFP ? 360 : 3200;
      extFilter.Q.value = 0.8;
      extFilter.connect(master);

      tpGain = AC.createGain();
      tpGain.gain.value = isFP ? 0.34 : 1.0;
      tpGain.connect(extFilter);

      const ambSrc = AC.createBufferSource();
      ambSrc.buffer = noiseBuf; ambSrc.loop = true;
      const ambFilter = AC.createBiquadFilter();
      ambFilter.type = isMoon ? "lowpass" : "bandpass";
      ambFilter.frequency.value = isMoon ? 160 : 540;
      ambFilter.Q.value = isMoon ? 0.7 : 0.65;
      windGain = AC.createGain();
      windGain.gain.value = isMoon ? 0.008 : 0.11;
      ambSrc.connect(ambFilter); ambFilter.connect(windGain); windGain.connect(tpGain);
      ambSrc.start();

      if (!isMoon) {
        setInterval(() => {
          if (!AC) return;
          const now = AC.currentTime;
          windGain.gain.linearRampToValueAtTime(0.06 + Math.random() * 0.12, now + 2.4);
          ambFilter.frequency.linearRampToValueAtTime(380 + Math.random() * 380, now + 2.4);
        }, 2600);
      }

      inited = true;
    } catch (e) {
      console.warn("Audio init warning:", e);
    }
  }

  function setMuted(m) {
    if (master && AC) master.gain.setTargetAtTime(m ? 0 : 0.92, AC.currentTime, 0.04);
  }

  function setViewMode(fp) {
    if (isFP === !!fp) return;
    isFP = !!fp;
    if (!AC) return;
    const t = AC.currentTime;
    fpGain.gain.cancelScheduledValues(t);
    fpGain.gain.setValueAtTime(Math.max(0.0001, fpGain.gain.value), t);
    fpGain.gain.linearRampToValueAtTime(isFP ? 1.0 : 0.0001, t + 0.22);

    tpGain.gain.cancelScheduledValues(t);
    tpGain.gain.setValueAtTime(Math.max(0.0001, tpGain.gain.value), t);
    tpGain.gain.linearRampToValueAtTime(isFP ? 0.34 : 1.0, t + 0.22);

    extFilter.frequency.cancelScheduledValues(t);
    extFilter.frequency.setValueAtTime(Math.max(60, extFilter.frequency.value), t);
    extFilter.frequency.exponentialRampToValueAtTime(isFP ? 360 : 3200, t + 0.24);

    playClick(isFP ? 540 : 880, isFP ? 320 : 1240, 0.09);
  }

  function playClick(f0, f1, dur = 0.08, vol = 0.08) {
    if (!AC || isMuted()) return;
    const t = AC.currentTime;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function playFootstep(run) {
    if (!AC || isMuted()) return;
    const t = AC.currentTime;
    if (isFP) {
      const o = AC.createOscillator(), og = AC.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(run ? 115 : 88, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      og.gain.setValueAtTime(run ? 0.28 : 0.2, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(og); og.connect(master);
      o.start(t); o.stop(t + 0.18);

      const s = AC.createBufferSource(); s.buffer = noiseBuf;
      const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = run ? 260 : 180;
      const g = AC.createGain();
      g.gain.setValueAtTime(run ? 0.24 : 0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t, Math.random() * 1.2, 0.22);
    } else {
      const s = AC.createBufferSource(); s.buffer = noiseBuf;
      const f = AC.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = isMoon ? (run ? 520 : 380) : (run ? 1150 : 860);
      f.Q.value = isMoon ? 1.2 : 0.7;
      const g = AC.createGain();
      const amp = isMoon ? (run ? 0.14 : 0.09) : (run ? 0.34 : 0.24);
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (isMoon ? 0.15 : 0.22));
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t, Math.random() * 1.2, 0.25);
    }
  }

  function playTrunkServo(opening) {
    if (!AC || isMuted()) return;
    const t = AC.currentTime;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = "sawtooth";
    const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = isFP ? 320 : 900;
    o.frequency.setValueAtTime(opening ? 140 : 260, t);
    o.frequency.linearRampToValueAtTime(opening ? 280 : 120, t + 0.42);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.48);
  }

  function playCanisterClink() {
    playClick(760, 420, 0.09, 0.12);
    setTimeout(() => playClick(1120, 680, 0.06, 0.08), 55);
  }

  function playRefuelGlug() {
    if (!AC || isMuted()) return;
    const t = AC.currentTime;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(280 + Math.random() * 80, t);
    o.frequency.exponentialRampToValueAtTime(520 + Math.random() * 120, t + 0.13);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.16);
  }

  function playBuildSnap() { playClick(320, 640, 0.08, 0.12); }
  function playBuildDelete() { playClick(420, 140, 0.12, 0.11); }
  function playInspectChime() { playClick(660, 990, 0.1, 0.07); }

  return {
    init,
    setMuted,
    setViewMode,
    isFP: () => isFP,
    getContext: () => AC,
    getMaster: () => master,
    getNoiseBuf: () => noiseBuf,
    getExtFilter: () => extFilter,
    playFootstep,
    playTrunkServo,
    playCanisterClink,
    playRefuelGlug,
    playBuildSnap,
    playBuildDelete,
    playInspectChime
  };
}

/* =========================================================
   B) 3B YAKIT BIDONU & UZAY ARACI ANIMASYONLU BAGAJI (CARGO)
   ========================================================= */
export function buildFuelCanister(THREE) {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.42, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x222834, roughness: 0.6, metalness: 0.5 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.45, metalness: 0.2 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.18), red);
  body.position.y = 0.18; body.castShadow = true; g.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.055, 0.19), yellow);
  stripe.position.y = 0.19; g.add(stripe);

  const gauge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.195), glow);
  gauge.position.set(0.08, 0.19, 0); g.add(gauge);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.05), dark);
  handle.position.set(-0.02, 0.39, 0); g.add(handle);
  for (const sx of [-0.08, 0.04]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.06, 0.05), dark);
    post.position.set(sx, 0.37, 0); g.add(post);
  }

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.11, 10), yellow);
  spout.position.set(0.1, 0.40, 0); spout.rotation.z = -0.35; g.add(spout);

  return g;
}

export function attachTrunkToHeli(heliObj, THREE) {
  if (!heliObj || (heliObj.userData && heliObj.userData.trunkPivot)) return;
  const bay = new THREE.Group();
  bay.position.set(0, 1.02, -1.68);
  heliObj.add(bay);

  const hullM = new THREE.MeshStandardMaterial({ color: 0x222c42, roughness: 0.55, metalness: 0.45 });
  const innerM = new THREE.MeshStandardMaterial({ color: 0x101828, roughness: 0.85, metalness: 0.2 });
  const trimM = new THREE.MeshStandardMaterial({ color: 0xe8692b, roughness: 0.45, metalness: 0.25 });
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xf0efe9, roughness: 0.4, metalness: 0.22 });
  const ledM = new THREE.MeshBasicMaterial({ color: 0x7fe3ff });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.54), hullM);
  floor.position.set(0, -0.22, 0); bay.add(floor);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.54), whiteM);
  top.position.set(0, 0.22, 0); bay.add(top);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 0.05), innerM);
  frontWall.position.set(0, 0, 0.25); bay.add(frontWall);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.54), hullM);
    side.position.set(sx * 0.44, 0, 0); bay.add(side);
  }
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.03, 0.04), ledM);
  led.position.set(0, 0.18, 0.05); led.visible = false; bay.add(led);

  const slotCans = [];
  for (let i = 0; i < 2; i++) {
    const c = buildFuelCanister(THREE);
    c.scale.setScalar(0.88);
    c.position.set(i === 0 ? -0.21 : 0.21, -0.19, -0.02);
    c.visible = false;
    bay.add(c);
    slotCans.push(c);
  }

  const doorPivot = new THREE.Group();
  doorPivot.position.set(0, 0.22, -0.26);
  bay.add(doorPivot);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.44, 0.05), whiteM);
  doorPanel.position.set(0, -0.22, 0); doorPanel.castShadow = true; doorPivot.add(doorPanel);
  const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.06), trimM);
  doorTrim.position.set(0, -0.38, -0.01); doorPivot.add(doorTrim);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.07), hullM);
  handle.position.set(0, -0.30, -0.04); doorPivot.add(handle);

  heliObj.userData = heliObj.userData || {};
  heliObj.userData.trunkBay = bay;
  heliObj.userData.trunkPivot = doorPivot;
  heliObj.userData.trunkLed = led;
  heliObj.userData.trunkCans = slotCans;
  heliObj.userData.trunkAngle = 0;
}

export function animateHeliTrunk(heliObj, isOpen, canCount, dt) {
  if (!heliObj || !heliObj.userData || !heliObj.userData.trunkPivot) return;
  const target = isOpen ? 1.55 : 0;
  let cur = heliObj.userData.trunkAngle || 0;
  cur += (target - cur) * Math.min(1, dt * 8.5);
  heliObj.userData.trunkAngle = cur;
  heliObj.userData.trunkPivot.rotation.x = -cur;
  if (heliObj.userData.trunkLed) heliObj.userData.trunkLed.visible = cur > 0.15;
  const cans = heliObj.userData.trunkCans || [];
  for (let i = 0; i < cans.length; i++) {
    cans[i].visible = i < (canCount || 0);
  }
}

/* =========================================================
   C) 3B ONLINE KALICI INSA (BUILD) SISTEMI
   ========================================================= */
const BUILD_PIECES = [
  { id: "foundation", ic: "🟫", tr: "Zemin", en: "Floor", w: 4, h: 0.42, d: 4, walkable: true, solid: false },
  { id: "wall",       ic: "🧱", tr: "Duvar", en: "Wall", w: 4, h: 3.2, d: 0.34, walkable: false, solid: true },
  { id: "window",     ic: "🪟", tr: "Pencere", en: "Window", w: 4, h: 3.2, d: 0.34, walkable: false, solid: true },
  { id: "door",       ic: "🚪", tr: "Kapı", en: "Airlock", w: 4, h: 3.2, d: 0.34, walkable: false, solid: "door" },
  { id: "roof",       ic: "⬜", tr: "Çatı", en: "Roof", w: 4, h: 0.32, d: 4, walkable: true, solid: false },
  { id: "ramp",       ic: "📐", tr: "Rampa", en: "Ramp", w: 4, h: 3.2, d: 4, walkable: "ramp", solid: false },
  { id: "pillar",     ic: "🏛️", tr: "Kolon", en: "Pillar", w: 0.5, h: 3.2, d: 0.5, walkable: false, solid: true },
  { id: "dome",       ic: "🌐", tr: "Kubbe", en: "Dome", w: 4, h: 3.0, d: 4, walkable: false, solid: false },
  { id: "solar",      ic: "☀️", tr: "Panel", en: "Solar", w: 3.2, h: 1.8, d: 1.6, walkable: false, solid: true },
  { id: "lamp",         ic: "💡", tr: "Lamba", en: "Lamp", w: 0.5, h: 3.4, d: 0.5, walkable: false, solid: true },
  { id: "fuel_station", ic: "⛽", tr: "Benzin İst.", en: "Fuel Station", w: 4.4, h: 3.4, d: 4.4, walkable: false, solid: false, limitPerPlayer: 1 },
  { id: "spawn_pad",    ic: "🅿️", tr: "Araç Pisti", en: "Vehicle Pad", w: 5.2, h: 0.36, d: 5.2, walkable: true, solid: false, limitPerPlayer: 1 }
];

function createBuildPieceMesh(THREE, type, isMoon, ghost = false) {
  const g = new THREE.Group();
  const baseCol = isMoon ? 0xd9dde6 : 0xe8dfd5;
  const trimCol = isMoon ? 0x3b6fd6 : 0xe0642f;
  const metalCol = 0x525d73;

  const mkM = (c, r = 0.55, m = 0.3, extra = {}) => ghost
    ? new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.38, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });

  const mBase = mkM(baseCol, 0.52, 0.25);
  const mTrim = mkM(trimCol, 0.45, 0.28);
  const mMetal = mkM(metalCol, 0.42, 0.65);
  const mGlass = ghost
    ? mkM(0x7fe3ff)
    : new THREE.MeshStandardMaterial({ color: 0x8cd6ff, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.5, side: THREE.DoubleSide });

  const addM = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    if (!ghost) { o.castShadow = true; o.receiveShadow = true; }
    g.add(o);
    return o;
  };

  if (type === "foundation") {
    addM(new THREE.BoxGeometry(4, 0.42, 4), mMetal, 0, 0.21, 0);
    addM(new THREE.BoxGeometry(3.84, 0.06, 3.84), mBase, 0, 0.43, 0);
    addM(new THREE.BoxGeometry(4.04, 0.1, 0.14), mTrim, 0, 0.36, 1.98);
    addM(new THREE.BoxGeometry(4.04, 0.1, 0.14), mTrim, 0, 0.36, -1.98);
  } else if (type === "roof") {
    addM(new THREE.BoxGeometry(4, 0.32, 4), mBase, 0, 0.16, 0);
    addM(new THREE.BoxGeometry(4.06, 0.12, 4.06), mMetal, 0, 0.06, 0);
    addM(new THREE.BoxGeometry(3.5, 0.04, 3.5), mTrim, 0, 0.33, 0);
  } else if (type === "wall") {
    addM(new THREE.BoxGeometry(4, 3.2, 0.32), mBase, 0, 1.6, 0);
    addM(new THREE.BoxGeometry(4.04, 0.24, 0.38), mMetal, 0, 0.12, 0);
    addM(new THREE.BoxGeometry(4.04, 0.22, 0.38), mTrim, 0, 3.09, 0);
    for (const sx of [-1.85, 0, 1.85]) addM(new THREE.BoxGeometry(0.16, 3.2, 0.38), mMetal, sx, 1.6, 0);
  } else if (type === "window") {
    addM(new THREE.BoxGeometry(4, 1.0, 0.32), mBase, 0, 0.5, 0);
    addM(new THREE.BoxGeometry(4, 0.72, 0.32), mBase, 0, 2.84, 0);
    for (const sx of [-1.55, 1.55]) addM(new THREE.BoxGeometry(0.9, 1.48, 0.32), mBase, sx, 1.74, 0);
    addM(new THREE.BoxGeometry(2.2, 1.48, 0.08), mGlass, 0, 1.74, 0);
    addM(new THREE.BoxGeometry(2.26, 0.12, 0.38), mTrim, 0, 1.0, 0);
    addM(new THREE.BoxGeometry(2.26, 0.12, 0.38), mTrim, 0, 2.48, 0);
  } else if (type === "door") {
    for (const sx of [-1.4, 1.4]) addM(new THREE.BoxGeometry(1.2, 3.2, 0.32), mBase, sx, 1.6, 0);
    addM(new THREE.BoxGeometry(1.6, 0.85, 0.32), mBase, 0, 2.775, 0);
    for (const sx of [-0.82, 0.82]) addM(new THREE.BoxGeometry(0.14, 2.38, 0.4), mTrim, sx, 1.19, 0);
    addM(new THREE.BoxGeometry(1.8, 0.14, 0.4), mTrim, 0, 2.38, 0);
  } else if (type === "ramp") {
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const sh = t * 3.2;
      addM(new THREE.BoxGeometry(3.8, sh, 4 / steps + 0.04), i % 2 === 0 ? mMetal : mBase, 0, sh / 2, 2 - t * 4);
    }
    for (const sx of [-1.92, 1.92]) {
      addM(new THREE.BoxGeometry(0.12, 0.22, 5.15), mTrim, sx, 1.95, 0, Math.atan2(3.2, 4), 0, 0);
    }
  } else if (type === "pillar") {
    addM(new THREE.BoxGeometry(0.46, 3.2, 0.46), mMetal, 0, 1.6, 0);
    addM(new THREE.BoxGeometry(0.62, 0.24, 0.62), mTrim, 0, 0.12, 0);
    addM(new THREE.BoxGeometry(0.62, 0.24, 0.62), mTrim, 0, 3.08, 0);
  } else if (type === "dome") {
    addM(new THREE.SphereGeometry(2.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mGlass, 0, 0.1, 0);
    addM(new THREE.TorusGeometry(2.1, 0.1, 8, 28), mTrim, 0, 0.1, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < 4; i++) {
      addM(new THREE.TorusGeometry(2.12, 0.045, 6, 24, Math.PI), mMetal, 0, 0.1, 0, 0, (i * Math.PI) / 4, 0);
    }
  } else if (type === "solar") {
    addM(new THREE.CylinderGeometry(0.1, 0.16, 1.3, 12), mMetal, 0, 0.65, 0);
    addM(new THREE.BoxGeometry(0.7, 0.12, 0.7), mTrim, 0, 0.06, 0);
    const pv = ghost ? mBase : new THREE.MeshStandardMaterial({ color: 0x1d3b78, roughness: 0.25, metalness: 0.7 });
    addM(new THREE.BoxGeometry(3.1, 0.08, 1.5), pv, 0, 1.42, 0, -0.45, 0, 0);
  } else if (type === "lamp") {
    addM(new THREE.CylinderGeometry(0.08, 0.14, 3.2, 12), mMetal, 0, 1.6, 0);
    addM(new THREE.BoxGeometry(0.56, 0.14, 0.56), mTrim, 0, 0.07, 0);
    const bulbM = ghost ? mBase : new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
    addM(new THREE.SphereGeometry(0.24, 14, 10), bulbM, 0, 3.28, 0);
  } else if (type === "fuel_station") {
    const tankM = ghost ? mBase : new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.4, metalness: 0.35 });
    const glowM = ghost ? mBase : new THREE.MeshBasicMaterial({ color: 0x4ade80 });
    const pvM = ghost ? mBase : new THREE.MeshStandardMaterial({ color: 0x1d3b78, roughness: 0.25, metalness: 0.7 });
    addM(new THREE.BoxGeometry(4.4, 0.3, 4.4), mMetal, 0, 0.15, 0);
    addM(new THREE.BoxGeometry(4.48, 0.08, 0.16), mTrim, 0, 0.26, 2.2);
    addM(new THREE.BoxGeometry(4.48, 0.08, 0.16), mTrim, 0, 0.26, -2.2);
    for (const sx of [-1.25, -0.35]) {
      addM(new THREE.CylinderGeometry(0.42, 0.42, 2.3, 16), tankM, sx, 1.45, -1.05);
      addM(new THREE.SphereGeometry(0.42, 14, 10), mBase, sx, 2.6, -1.05);
      addM(new THREE.BoxGeometry(0.1, 1.2, 0.1), glowM, sx, 1.5, -0.62);
    }
    addM(new THREE.BoxGeometry(0.75, 1.55, 0.55), mBase, 1.2, 1.08, 0.85);
    addM(new THREE.BoxGeometry(0.54, 0.36, 0.06), glowM, 1.2, 1.48, 1.13);
    for (const sx of [-1.85, 1.85]) for (const sz of [-1.85, 1.85]) {
      addM(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 10), mMetal, sx, 1.7, sz);
    }
    addM(new THREE.BoxGeometry(4.4, 0.14, 4.4), pvM, 0, 3.25, 0);
    addM(new THREE.SphereGeometry(0.16, 10, 8), glowM, 0, 3.48, 0);
  } else if (type === "spawn_pad") {
    const cyanM = ghost ? mBase : new THREE.MeshBasicMaterial({ color: 0x7fe3ff });
    addM(new THREE.CylinderGeometry(2.75, 3.0, 0.34, 8), mMetal, 0, 0.17, 0);
    addM(new THREE.CylinderGeometry(2.35, 2.35, 0.06, 8), mBase, 0, 0.35, 0);
    addM(new THREE.TorusGeometry(2.2, 0.08, 8, 28), mTrim, 0, 0.37, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      addM(new THREE.CylinderGeometry(0.06, 0.09, 0.9, 8), mMetal, Math.cos(a) * 2.45, 0.65, Math.sin(a) * 2.45);
      addM(new THREE.SphereGeometry(0.11, 10, 8), cyanM, Math.cos(a) * 2.45, 1.15, Math.sin(a) * 2.45);
    }
    addM(new THREE.BoxGeometry(0.65, 1.45, 0.45), mMetal, 2.35, 0.9, 0);
    addM(new THREE.BoxGeometry(0.5, 0.34, 0.06), cyanM, 2.35, 1.32, 0.24);
  }
  return g;
}

/* =========================================================
   D) ANA SISTEM ENTEGRATORU: createSimulationEnhancements(ctx)
   ========================================================= */
export function createSimulationEnhancements(ctx) {
  injectSystemStyles(ctx.isMoon);

  const t = (tr, en) => (ctx.getLang() === "en" ? en : tr);
  const audio = createAudioSystem({
    isMoon: ctx.isMoon,
    isMuted: () => ctx.getMuted()
  });

  // --- 1. KASK OVERLAY (FIRST PERSON) ---
  const fpOverlay = document.createElement("div");
  fpOverlay.id = "fpHelmetOverlay";
  fpOverlay.innerHTML = `
    <div id="fpHelmetInner">
      <div class="fp-glare"></div>
      <svg class="fp-rim-svg" viewBox="0 0 1000 600" preserveAspectRatio="none">
        <path d="M0,0 H1000 V600 H0 Z M85,68 C250,24 750,24 915,68 C972,185 972,415 915,532 C740,576 260,576 85,532 C28,415 28,185 85,68 Z" fill="rgba(8,11,18,0.92)" fill-rule="evenodd"/>
        <path d="M85,68 C250,24 750,24 915,68 C972,185 972,415 915,532 C740,576 260,576 85,532 C28,415 28,185 85,68 Z" fill="none" stroke="rgba(160,210,255,0.28)" stroke-width="5"/>
        <path d="M120,84 C270,48 730,48 880,84" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2.5"/>
        <rect x="420" y="18" width="160" height="14" rx="7" fill="rgba(35,45,65,0.95)" stroke="rgba(140,190,255,0.35)" stroke-width="1.5"/>
        <rect x="430" y="566" width="140" height="18" rx="8" fill="rgba(24,30,44,0.96)" stroke="rgba(255,190,120,0.3)" stroke-width="1.5"/>
      </svg>
      <div class="fp-breath" id="fpBreathMist"></div>
      <div class="fp-crosshair"></div>
      <div class="fp-hud-meta" id="fpHudMeta">
        <span>EVA-1P</span>
        <span>O₂ 98%</span>
        <span>SUIT 4.3 PSI</span>
        <span id="fpHdg">HDG 000°</span>
      </div>
    </div>
  `;
  document.body.appendChild(fpOverlay);
  const fpInner = fpOverlay.querySelector("#fpHelmetInner");
  const fpBreath = fpOverlay.querySelector("#fpBreathMist");
  const fpHdg = fpOverlay.querySelector("#fpHdg");

  // --- 2. ARAC INCELEME BUTONU (AUTO POPUP KAPALI) ---
  const inspectBtn = document.createElement("button");
  inspectBtn.id = "vehInspectBtn";
  inspectBtn.type = "button";
  document.body.appendChild(inspectBtn);

  let inspectTarget = null;
  let inspectedVeh = null;

  function closeCard() {
    inspectedVeh = null;
    ctx.card.classList.remove("on");
  }

  function openCardFor(v) {
    if (!v) return;
    inspectedVeh = v;
    ctx.showCard(v);
    if (!ctx.card.querySelector("#cardCloseBtn")) {
      const cb = document.createElement("button");
      cb.id = "cardCloseBtn";
      cb.type = "button";
      cb.textContent = "✕";
      cb.onclick = closeCard;
      ctx.card.appendChild(cb);
    }
    ctx.card.classList.add("on");
    audio.playInspectChime();
    if (ctx.onInspectVehicle && v.id) ctx.onInspectVehicle(v.id);
  }

  inspectBtn.onclick = e => {
    e.stopPropagation();
    if (inspectTarget) openCardFor(inspectTarget);
  };

  // --- 3. SAG ALT ARAC CUBUGU (KAMERA + INSA) ---
  const toolsBar = document.createElement("div");
  toolsBar.id = "sysToolsBar";
  toolsBar.innerHTML = `
    <button type="button" class="sys-pill" id="btnMapToggle">🗺️ Harita (M)</button>
    <button type="button" class="sys-pill" id="btnCamToggle">👁️ 1. Şahıs (C)</button>
    <button type="button" class="sys-pill" id="btnBuildToggle">🏗️ İnşa Et (B)</button>
  `;
  document.body.appendChild(toolsBar);
  const btnMapToggle = toolsBar.querySelector("#btnMapToggle");
  const btnCamToggle = toolsBar.querySelector("#btnCamToggle");
  const btnBuildToggle = toolsBar.querySelector("#btnBuildToggle");

  ["pointerdown", "mousedown", "touchstart"].forEach(ev => {
    toolsBar.addEventListener(ev, e => e.stopPropagation());
    inspectBtn.addEventListener(ev, e => e.stopPropagation());
  });

  // --- 4. KAMERA DURUMU (ELEVATED SMOOTH TP + HELMET FP) ---
  const CAM = {
    mode: "tp",
    pos: new ctx.THREE.Vector3(),
    look: new ctx.THREE.Vector3(),
    ready: false,
    bodyYaw: 0,
    prevYaw: 0,
    fpShiftX: 0,
    landDip: 0,
    wasOnG: true
  };

  function toggleCamMode(forceMode = null) {
    const next = forceMode || (CAM.mode === "tp" ? "fp" : "tp");
    if (next === CAM.mode) return CAM.mode;
    CAM.mode = next;
    CAM.ready = false;
    const isFP = CAM.mode === "fp";
    audio.setViewMode(isFP);
    const _orb = ctx.getORB ? ctx.getORB() : null;
    if (isFP && _orb && _orb.on) {
      const ob = document.getElementById("orbBtn");
      if (ob) ob.click();
    }
    ctx.showFlash(isFP ? t("🪖 1. Şahıs Kask Görünümü", "🪖 First-Person Helmet View") : t("🎥 3. Şahıs Kamera", "🎥 Third-Person Camera"));
    refreshTexts();
    return CAM.mode;
  }

  btnCamToggle.onclick = () => {
    if (ctx.HELI.on) {
      const hb = document.getElementById("hbCam");
      if (hb) hb.click();
      return;
    }
    toggleCamMode();
  };

  // --- 5. YAKIT BIDONU & BAGAJ SISTEMI ---
  const cargoActions = document.createElement("div");
  cargoActions.id = "cargoActions";
  document.body.appendChild(cargoActions);

  const cargoCarryBadge = document.createElement("div");
  cargoCarryBadge.id = "cargoCarryBadge";
  document.body.appendChild(cargoCarryBadge);

  const refuelWrap = document.createElement("div");
  refuelWrap.id = "refuelBarWrap";
  refuelWrap.innerHTML = `<div id="refuelBarLbl">⛽ Yakıt Dolduruluyor…</div><div id="refuelBarTrack"><div id="refuelBarFill"></div></div>`;
  document.body.appendChild(refuelWrap);
  const refuelFill = refuelWrap.querySelector("#refuelBarFill");
  const refuelLbl = refuelWrap.querySelector("#refuelBarLbl");

  const CARGO = {
    carrying: false,
    handCan: buildFuelCanister(ctx.THREE),
    fpCan: buildFuelCanister(ctx.THREE),
    flyingCan: buildFuelCanister(ctx.THREE),
    flyAnim: null,
    refuelAnim: null,
    streamMesh: null,
    localTrunkOpen: false,
    localCanisters: 0
  };
  CARGO.handCan.scale.setScalar(0.88);
  CARGO.handCan.visible = false;
  ctx.scene.add(CARGO.handCan);

  CARGO.fpCan.scale.setScalar(0.68);
  CARGO.fpCan.visible = false;
  ctx.scene.add(CARGO.fpCan);

  CARGO.flyingCan.scale.setScalar(0.88);
  CARGO.flyingCan.visible = false;
  ctx.scene.add(CARGO.flyingCan);

  CARGO.streamMesh = new ctx.THREE.Mesh(
    new ctx.THREE.CylinderGeometry(0.025, 0.015, 0.65, 8),
    new ctx.THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.8 })
  );
  CARGO.streamMesh.visible = false;
  ctx.scene.add(CARGO.streamMesh);

  attachTrunkToHeli(ctx.HELI.obj, ctx.THREE);

  function startCanFlight(fromPos, toPos, onDone) {
    CARGO.flyingCan.visible = true;
    CARGO.flyAnim = { from: fromPos.clone(), to: toPos.clone(), t: 0, dur: 0.42, onDone };
  }

  function getHandWorldPos() {
    const out = new ctx.THREE.Vector3();
    const rx = Math.cos(CAM.bodyYaw), rz = -Math.sin(CAM.bodyYaw);
    const fx = -Math.sin(CAM.bodyYaw), fz = -Math.cos(CAM.bodyYaw);
    out.set(ctx.P.x + rx * 0.42 + fx * 0.34, ctx.P.y + 0.92, ctx.P.z + rz * 0.42 + fz * 0.34);
    return out;
  }

  function getTrunkWorldPos(heliObj) {
    const v = new ctx.THREE.Vector3(0, 1.02, -2.05);
    heliObj.updateMatrixWorld(true);
    return heliObj.localToWorld(v);
  }

  function findNearestLandedHeli() {
    const candidates = [];
    if (!ctx.HELI.on && ctx.HELI.landed && ctx.HELI.obj && ctx.HELI.obj.visible) {
      const tp = getTrunkWorldPos(ctx.HELI.obj);
      const dTrunk = Math.hypot(tp.x - ctx.P.x, tp.z - ctx.P.z);
      const dBody = Math.hypot(ctx.HELI.x - ctx.P.x, ctx.HELI.z - ctx.P.z);
      candidates.push({
        kind: "local",
        id: ctx.getActiveLocalHeliId ? ctx.getActiveLocalHeliId() : null,
        obj: ctx.HELI.obj,
        x: ctx.HELI.x, y: ctx.HELI.y, z: ctx.HELI.z,
        trunkPos: tp, dTrunk, dBody,
        getBatt: () => ctx.HELI.batt,
        setBatt: v => { ctx.HELI.batt = Math.min(1, v); },
        getOpen: () => CARGO.localTrunkOpen,
        setOpen: v => { CARGO.localTrunkOpen = !!v; },
        getCans: () => CARGO.localCanisters,
        setCans: v => { CARGO.localCanisters = Math.max(0, Math.min(2, v)); }
      });
    }
    const mp = ctx.getMP ? ctx.getMP() : null;
    if (mp && typeof mp.getSharedHelis === "function") {
      for (const sh of mp.getSharedHelis()) {
        if (sh.driverId || sh.heliAir || !sh.mesh || !sh.mesh.visible) continue;
        const tp = getTrunkWorldPos(sh.mesh);
        const dTrunk = Math.hypot(tp.x - ctx.P.x, tp.z - ctx.P.z);
        const dBody = Math.hypot(sh.x - ctx.P.x, sh.z - ctx.P.z);
        candidates.push({
          kind: "shared",
          id: sh.id,
          obj: sh.mesh,
          x: sh.x, y: sh.y, z: sh.z,
          trunkPos: tp, dTrunk, dBody,
          getBatt: () => sh.batt ?? 1,
          setBatt: v => mp.patchSharedVehicle(sh.id, { batt: Math.min(1, v) }),
          getOpen: () => !!sh.trunkOpen,
          setOpen: v => mp.patchSharedVehicle(sh.id, { trunkOpen: !!v }),
          getCans: () => sh.canisters || 0,
          setCans: v => mp.patchSharedVehicle(sh.id, { canisters: Math.max(0, Math.min(2, v)) })
        });
      }
    }
    candidates.sort((a, b) => a.dBody - b.dBody);
    return candidates[0] || null;
  }

  let activeCargoBtns = { key: "" };
  let activeCargoActions = {};

  function updateCargoUI() {
    const mp = ctx.getMP ? ctx.getMP() : null;
    const isPass = mp && mp.isPassenger && mp.isPassenger();
    const canAct = ctx.getStarted() && !ctx.HELI.on && !ctx.RIDE.on && !isPass && !CARGO.refuelAnim && !BUILD.on;

    cargoCarryBadge.style.display = CARGO.carrying && ctx.getStarted() ? "block" : "none";
    if (CARGO.carrying) {
      cargoCarryBadge.textContent = t("⛽ Elde: Yakıt Bidonu", "⛽ Holding: Fuel Canister");
    }

    if (!canAct) {
      if (activeCargoBtns.key !== "") {
        cargoActions.innerHTML = "";
        activeCargoBtns.key = "";
        activeCargoActions = {};
      }
      return;
    }

    const actions = [];
    let nearBase = false;
    if (ctx.BASES) {
      for (const b of ctx.BASES) {
        if (Math.hypot(b.x - ctx.P.x, b.z - ctx.P.z) < 10.5 || Math.hypot(b.padX - ctx.P.x, b.padZ - ctx.P.z) < 9.5) {
          nearBase = true; break;
        }
      }
    }
    if (!nearBase) {
      for (const [, b] of BUILD.pieces) {
        if (b.type === "fuel_station" && Math.hypot(b.x - ctx.P.x, b.z - ctx.P.z) < 6.5) {
          nearBase = true; break;
        }
      }
    }
    if (nearBase && !CARGO.carrying) {
      actions.push({
        id: "pickupBase",
        cls: "fuel",
        label: t("⛽ Yakıt Bidonu Al (E)", "⛽ Take Fuel Canister (E)"),
        fn: () => {
          CARGO.carrying = true;
          audio.playCanisterClink();
          if (ctx.onPickupCanister) ctx.onPickupCanister();
          ctx.showFlash(t("⛽ Yakıt bidonunu aldın! Uzay aracının bagajına koyabilirsin.", "⛽ Picked up a fuel canister! Store it in the spacecraft trunk."));
        }
      });
    }

    let nearSpawnPad = null;
    for (const [, b] of BUILD.pieces) {
      if (b.type === "spawn_pad" && Math.hypot(b.x - ctx.P.x, b.z - ctx.P.z) < 6.5) {
        nearSpawnPad = b; break;
      }
    }
    if (nearSpawnPad) {
      const nowMs = Date.now();
      const cdLeft = Math.max(0, Math.ceil((BUILD.lastPadSpawn + 12000 - nowMs) / 1000));
      actions.push({
        id: "padRover",
        cls: "trunk",
        label: cdLeft > 0 ? t(`🚙 Rover Pist (${cdLeft}s)`, `🚙 Spawn Rover (${cdLeft}s)`) : t("🚙 Pistte Rover Çıkar (Y)", "🚙 Spawn Rover on Pad (Y)"),
        fn: () => {
          if (Date.now() < BUILD.lastPadSpawn + 12000) return;
          BUILD.lastPadSpawn = Date.now();
          if (mp && mp.isConnected && mp.isConnected()) {
            const ok = mp.spawnVehicleAt("rover", nearSpawnPad.x, nearSpawnPad.z, nearSpawnPad.rot * (Math.PI / 2));
            if (ok) { audio.playBuildSnap(); ctx.showFlash(t("🚙 Kişisel pistinde Rover spawn edildi!", "🚙 Rover spawned on your pad!")); }
          } else if (ctx.onSoloPadSpawn) {
            ctx.onSoloPadSpawn("rover", nearSpawnPad.x, nearSpawnPad.z);
            audio.playBuildSnap();
          }
        }
      });
      actions.push({
        id: "padHeli",
        cls: "fuel",
        label: cdLeft > 0 ? t(`🚀 Kâşif-1 Pist (${cdLeft}s)`, `🚀 Spawn Ship (${cdLeft}s)`) : t("🚀 Pistte Kâşif-1 Çıkar (U)", "🚀 Spawn Explorer-1 on Pad (U)"),
        fn: () => {
          if (Date.now() < BUILD.lastPadSpawn + 12000) return;
          BUILD.lastPadSpawn = Date.now();
          if (mp && mp.isConnected && mp.isConnected()) {
            const ok = mp.spawnVehicleAt("heli", nearSpawnPad.x, nearSpawnPad.z, nearSpawnPad.rot * (Math.PI / 2));
            if (ok) { audio.playBuildSnap(); ctx.showFlash(t("🚀 Kişisel pistinde Kâşif-1 spawn edildi!", "🚀 Explorer-1 spawned on your pad!")); }
          } else if (ctx.onSoloPadSpawn) {
            ctx.onSoloPadSpawn("heli", nearSpawnPad.x, nearSpawnPad.z);
            audio.playBuildSnap();
          }
        }
      });
    }

    const h = findNearestLandedHeli();
    if (h) {
      if (h.dTrunk < 4.8) {
        const isOpen = h.getOpen();
        const cans = h.getCans();
        actions.push({
          id: "toggleTrunk",
          cls: "trunk",
          label: isOpen
            ? t(`🧳 Bagajı Kapat (T) [${cans}/2]`, `🧳 Close Trunk (T) [${cans}/2]`)
            : t(`🧳 Bagajı Aç (T) [${cans}/2]`, `🧳 Open Trunk (T) [${cans}/2]`),
          fn: () => {
            h.setOpen(!isOpen);
            audio.playTrunkServo(!isOpen);
            if (h.kind === "local" && h.id && mp && mp.patchSharedVehicle) {
              mp.patchSharedVehicle(h.id, { trunkOpen: !isOpen });
            }
          }
        });

        if (isOpen && CARGO.carrying && cans < 2) {
          actions.push({
            id: "putCan",
            cls: "",
            label: t("📥 Bagaja Bidon Koy (E)", "📥 Put Canister in Trunk (E)"),
            fn: () => {
              CARGO.carrying = false;
              audio.playCanisterClink();
              const nextC = cans + 1;
              startCanFlight(getHandWorldPos(), h.trunkPos, () => {
                h.setCans(nextC);
                if (h.kind === "local" && h.id && mp && mp.patchSharedVehicle) {
                  mp.patchSharedVehicle(h.id, { canisters: nextC });
                }
                ctx.showFlash(t(`📥 Bidon bagaja konuldu (${nextC}/2)`, `📥 Canister stored in trunk (${nextC}/2)`));
                if (ctx.onStoreOrRefuelCanister) ctx.onStoreOrRefuelCanister();
              });
            }
          });
        } else if (isOpen && !CARGO.carrying && cans > 0) {
          actions.push({
            id: "takeCan",
            cls: "",
            label: t("📤 Bagajdan Bidon Al (E)", "📤 Take Canister from Trunk (E)"),
            fn: () => {
              const nextC = cans - 1;
              h.setCans(nextC);
              if (h.kind === "local" && h.id && mp && mp.patchSharedVehicle) {
                mp.patchSharedVehicle(h.id, { canisters: nextC });
              }
              audio.playCanisterClink();
              startCanFlight(h.trunkPos, getHandWorldPos(), () => {
                CARGO.carrying = true;
                ctx.showFlash(t("📤 Yakıt bidonunu bagajdan aldın!", "📤 Took fuel canister from trunk!"));
              });
            }
          });
        }
      }

      if (h.dBody < 5.6 && CARGO.carrying && h.getBatt() < 0.98) {
        actions.push({
          id: "refuelCan",
          cls: "fuel",
          label: t(`⛽ Bidonla Yakıt Doldur (F) [${Math.round(h.getBatt() * 100)}%]`, `⛽ Refuel with Canister (F) [${Math.round(h.getBatt() * 100)}%]`),
          fn: () => {
            CARGO.refuelAnim = {
              target: h,
              t: 0,
              dur: 2.0,
              startBatt: h.getBatt(),
              endBatt: Math.min(1, h.getBatt() + 0.75),
              glugT: 0
            };
            refuelLbl.textContent = t("⛽ Bidonla Yakıt Dolduruluyor…", "⛽ Refueling from Canister…");
            refuelWrap.style.display = "block";
            audio.playRefuelGlug();
          }
        });
      }
    }

    const key = actions.map(a => a.id + ":" + a.label).join("|");
    if (key !== activeCargoBtns.key) {
      activeCargoBtns.key = key;
      activeCargoActions = {};
      cargoActions.innerHTML = "";
      for (const a of actions) {
        const b = document.createElement("button");
        b.type = "button";
        if (a.cls) b.className = a.cls;
        b.textContent = a.label;
        b.onclick = ev => { ev.stopPropagation(); a.fn(); };
        ["pointerdown", "mousedown", "touchstart"].forEach(ev => b.addEventListener(ev, e => e.stopPropagation()));
        cargoActions.appendChild(b);
        activeCargoActions[a.id] = a.fn;
      }
    }
  }

  // --- 6. KALICI ONLINE 3B INSA (BUILD) SISTEMI ---
  const myOwnerKey = (() => {
    try {
      let k = localStorage.getItem("lbl_owner_uid");
      if (!k) { k = "u_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36); localStorage.setItem("lbl_owner_uid", k); }
      return k;
    } catch (e) { return "u_anon"; }
  })();

  const BUILD = {
    on: false,
    deleteMode: false,
    selected: "foundation",
    rot: 0,
    levelOffset: 0,
    pieces: new Map(),
    ghost: null,
    ghostType: "",
    ghostPos: new ctx.THREE.Vector3(),
    ghostValid: true,
    deleteTargetId: null,
    lastPadSpawn: 0,
    localKey: "lbl-builds-" + (ctx.isMoon ? "moon" : "mars")
  };

  function countMyPiecesOfType(type) {
    let n = 0;
    for (const [, b] of BUILD.pieces) {
      if (b.type === type && b.ownerKey === myOwnerKey) n++;
    }
    return n;
  }

  const buildDock = document.createElement("div");
  buildDock.id = "buildDock";
  buildDock.innerHTML = `
    <div class="bd-top">
      <div class="bd-title" id="bdTitle">🏗️ Üs İnşa Modu</div>
      <div class="bd-actions">
        <button type="button" id="bdRot">🔄 Döndür (R)</button>
        <button type="button" id="bdLvlUp">⬆️ Kat+</button>
        <button type="button" id="bdLvlDn">⬇️ Kat-</button>
        <button type="button" id="bdDel" class="del">🗑️ Sil (X)</button>
        <button type="button" id="bdPlace" class="place">✅ Yerleştir</button>
        <button type="button" id="bdClose">✕</button>
      </div>
    </div>
    <div class="bd-grid" id="bdGrid"></div>
    <div class="bd-hint" id="bdHint">Tıkla / Enter: Yerleştir · R: Döndür · X: Silme Modu · B: Kapat (Yapıların kalıcı olarak kaydedilir)</div>
  `;
  document.body.appendChild(buildDock);
  ["pointerdown", "mousedown", "touchstart"].forEach(ev => {
    buildDock.addEventListener(ev, e => e.stopPropagation());
  });

  const bdGrid = buildDock.querySelector("#bdGrid");
  const bdDel = buildDock.querySelector("#bdDel");
  const bdPlace = buildDock.querySelector("#bdPlace");

  function renderBuildGrid() {
    bdGrid.innerHTML = BUILD_PIECES.map(p => {
      const lim = p.limitPerPlayer ? ` (${countMyPiecesOfType(p.id)}/${p.limitPerPlayer})` : "";
      return `<button type="button" class="bd-item ${BUILD.selected === p.id && !BUILD.deleteMode ? "on" : ""}" data-piece="${p.id}"><span class="ic">${p.ic}</span><span>${t(p.tr, p.en)}${lim}</span></button>`;
    }).join("");
    bdDel.classList.toggle("on", BUILD.deleteMode);
    bdPlace.textContent = BUILD.deleteMode ? t("🗑️ Seçiliyi Sil", "🗑️ Delete Target") : t("✅ Yerleştir", "✅ Place");
  }

  bdGrid.addEventListener("click", e => {
    const b = e.target.closest("[data-piece]");
    if (!b) return;
    BUILD.selected = b.dataset.piece;
    BUILD.deleteMode = false;
    rebuildGhost();
    renderBuildGrid();
  });

  function rebuildGhost() {
    if (BUILD.ghost) {
      ctx.scene.remove(BUILD.ghost);
      BUILD.ghost = null;
    }
    if (!BUILD.on || BUILD.deleteMode) return;
    BUILD.ghost = createBuildPieceMesh(ctx.THREE, BUILD.selected, ctx.isMoon, true);
    BUILD.ghostType = BUILD.selected;
    ctx.scene.add(BUILD.ghost);
  }

  function toggleBuildMode(force = null) {
    const next = force !== null ? !!force : !BUILD.on;
    if (next && (ctx.HELI.on || ctx.RIDE.on || (ctx.getMP() && ctx.getMP().isPassenger()))) {
      ctx.showFlash(t("İnşa etmek için önce araçtan in!", "Exit your vehicle before building!"));
      return;
    }
    BUILD.on = next;
    BUILD.deleteMode = false;
    buildDock.classList.toggle("on", BUILD.on);
    btnBuildToggle.classList.toggle("on", BUILD.on);
    if (BUILD.on) {
      rebuildGhost();
      renderBuildGrid();
    } else if (BUILD.ghost) {
      ctx.scene.remove(BUILD.ghost);
      BUILD.ghost = null;
    }
  }

  btnBuildToggle.onclick = () => toggleBuildMode();
  buildDock.querySelector("#bdClose").onclick = () => toggleBuildMode(false);
  buildDock.querySelector("#bdRot").onclick = () => { BUILD.rot = (BUILD.rot + 1) % 4; };
  buildDock.querySelector("#bdLvlUp").onclick = () => { BUILD.levelOffset = Math.min(4, BUILD.levelOffset + 1); };
  buildDock.querySelector("#bdLvlDn").onclick = () => { BUILD.levelOffset = Math.max(-1, BUILD.levelOffset - 1); };
  bdDel.onclick = () => {
    BUILD.deleteMode = !BUILD.deleteMode;
    rebuildGhost();
    renderBuildGrid();
  };
  bdPlace.onclick = () => {
    if (BUILD.deleteMode) deleteTargetedBuild();
    else placeCurrentBuild();
  };

  function getPieceSpec(type) {
    return BUILD_PIECES.find(p => p.id === type) || BUILD_PIECES[0];
  }

  function saveLocalBuildsCache() {
    try {
      const arr = {};
      for (const [id, b] of BUILD.pieces) {
        arr[id] = { type: b.type, x: b.x, y: b.y, z: b.z, rot: b.rot, owner: b.owner, ownerKey: b.ownerKey || "", ts: b.ts };
      }
      localStorage.setItem(BUILD.localKey, JSON.stringify(arr));
    } catch (e) {}
  }

  function addOrUpdateBuildMesh(id, data) {
    if (!data || !data.type) return;
    let rec = BUILD.pieces.get(id);
    if (rec) {
      rec.mesh.position.set(data.x, data.y, data.z);
      rec.mesh.rotation.y = (data.rot || 0) * (Math.PI / 2);
      return;
    }
    const mesh = createBuildPieceMesh(ctx.THREE, data.type, ctx.isMoon, false);
    mesh.position.set(data.x, data.y, data.z);
    mesh.rotation.y = (data.rot || 0) * (Math.PI / 2);
    ctx.scene.add(mesh);
    BUILD.pieces.set(id, {
      id, type: data.type, x: data.x, y: data.y, z: data.z,
      rot: data.rot || 0, owner: data.owner || "", ownerKey: data.ownerKey || "", ts: data.ts || Date.now(),
      mesh, spec: getPieceSpec(data.type)
    });
  }

  function removeBuildMesh(id) {
    const rec = BUILD.pieces.get(id);
    if (!rec) return;
    ctx.scene.remove(rec.mesh);
    BUILD.pieces.delete(id);
  }

  function applyRemoteBuilds(buildsMap) {
    const seen = new Set();
    for (const [id, data] of Object.entries(buildsMap || {})) {
      if (!data || !data.type) continue;
      seen.add(id);
      addOrUpdateBuildMesh(id, data);
    }
    for (const id of Array.from(BUILD.pieces.keys())) {
      if (!seen.has(id)) removeBuildMesh(id);
    }
    saveLocalBuildsCache();
  }

  try {
    const cached = JSON.parse(localStorage.getItem(BUILD.localKey) || "{}");
    for (const [id, d] of Object.entries(cached)) addOrUpdateBuildMesh(id, d);
  } catch (e) {}

  function computeGhostPlacement() {
    const dir = new ctx.THREE.Vector3(0, 0, -1).applyQuaternion(ctx.camera.quaternion);
    const dist = 6.2;
    const rawX = ctx.P.x + dir.x * dist;
    const rawZ = ctx.P.z + dir.z * dist;
    const gx = Math.round(rawX / 2) * 2;
    const gz = Math.round(rawZ / 2) * 2;
    const groundY = ctx.H(gx, gz);

    let snapY = groundY;
    for (const [, b] of BUILD.pieces) {
      if (b.type === "foundation" || b.type === "roof") {
        if (Math.abs(gx - b.x) <= 2.1 && Math.abs(gz - b.z) <= 2.1) {
          const topY = b.y + (b.type === "foundation" ? 0.42 : 0.32);
          if (topY > snapY) snapY = topY;
        }
      }
    }
    const finalY = snapY + BUILD.levelOffset * 3.2;

    let valid = true;
    for (const v of ctx.VEH) {
      if (Math.hypot(gx - v.x, gz - v.z) < v.r + 2.8) { valid = false; break; }
    }
    BUILD.ghostPos.set(gx, finalY, gz);
    BUILD.ghostValid = valid;
  }

  function placeCurrentBuild() {
    if (!BUILD.on || BUILD.deleteMode || !BUILD.ghostValid) {
      if (!BUILD.ghostValid) ctx.showFlash(t("NASA araçlarının üzerine inşa edilemez!", "Cannot build over NASA hardware!"));
      return;
    }
    const spec = getPieceSpec(BUILD.selected);
    if (spec.limitPerPlayer && countMyPiecesOfType(BUILD.selected) >= spec.limitPerPlayer) {
      ctx.showFlash(t(
        `Her oyuncunun yalnızca ${spec.limitPerPlayer} adet ${spec.tr} hakkı var! Yerini değiştirmek için eskisini sil (X).`,
        `Limit ${spec.limitPerPlayer} ${spec.en} per player! Delete your existing one (X) to move it.`
      ));
      return;
    }
    const id = "b_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    const mp = ctx.getMP ? ctx.getMP() : null;
    const data = {
      type: BUILD.selected,
      x: Math.round(BUILD.ghostPos.x * 100) / 100,
      y: Math.round(BUILD.ghostPos.y * 100) / 100,
      z: Math.round(BUILD.ghostPos.z * 100) / 100,
      rot: BUILD.rot,
      owner: ctx.getExplorerName ? ctx.getExplorerName() : "Kâşif",
      ownerKey: myOwnerKey,
      ts: Date.now()
    };
    addOrUpdateBuildMesh(id, data);
    saveLocalBuildsCache();
    audio.playBuildSnap();
    renderBuildGrid();
    if (ctx.onBuildPiece) ctx.onBuildPiece(BUILD.selected);
    if (mp && typeof mp.saveBuild === "function") mp.saveBuild(id, data);
  }

  function findDeleteTarget() {
    const dir = new ctx.THREE.Vector3(0, 0, -1).applyQuaternion(ctx.camera.quaternion);
    const probeX = ctx.P.x + dir.x * 5.2;
    const probeZ = ctx.P.z + dir.z * 5.2;
    let best = null, bd = 4.2;
    for (const [id, b] of BUILD.pieces) {
      const d = Math.hypot(b.x - probeX, b.z - probeZ);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }

  function deleteTargetedBuild() {
    const id = BUILD.deleteTargetId || findDeleteTarget();
    if (!id) {
      ctx.showFlash(t("Silmek için bir yapıya yaklaş ve bak.", "Look near a structure to delete it."));
      return;
    }
    removeBuildMesh(id);
    saveLocalBuildsCache();
    renderBuildGrid();
    audio.playBuildDelete();
    const mp = ctx.getMP ? ctx.getMP() : null;
    if (mp && typeof mp.deleteBuild === "function") mp.deleteBuild(id);
  }

  function getBuildSurfaceY(x, z, curY) {
    let best = -1e9;
    for (const [, b] of BUILD.pieces) {
      if (!b.spec.walkable) continue;
      const dx = x - b.x, dz = z - b.z;
      const a = -b.rot * (Math.PI / 2);
      const ca = Math.cos(a), sa = Math.sin(a);
      const lx = dx * ca - dz * sa;
      const lz = dx * sa + dz * ca;
      if (Math.abs(lx) > 2.08 || Math.abs(lz) > 2.08) continue;

      let sy = -1e9;
      if (b.spec.walkable === "ramp") {
        const u = Math.max(0, Math.min(1, (2 - lz) / 4));
        sy = b.y + u * 3.2;
      } else {
        sy = b.y + b.spec.h;
      }
      if (sy <= curY + 1.15 && sy > best) best = sy;
    }
    return best;
  }

  function resolveBuildCollisions(obj, radius) {
    for (const [, b] of BUILD.pieces) {
      if (!b.spec.solid) continue;
      if (obj.y > b.y + b.spec.h - 0.25 || obj.y + 1.65 < b.y + 0.15) continue;

      const dx = obj.x - b.x, dz = obj.z - b.z;
      const a = -b.rot * (Math.PI / 2);
      const ca = Math.cos(a), sa = Math.sin(a);
      let lx = dx * ca - dz * sa;
      let lz = dx * sa + dz * ca;

      const hw = b.spec.w / 2 + radius;
      const hd = b.spec.d / 2 + radius;
      if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
        if (b.spec.solid === "door" && Math.abs(lx) < 0.72 && obj.y < b.y + 2.2) continue;
        const ox = hw - Math.abs(lx);
        const oz = hd - Math.abs(lz);
        if (ox < oz) lx += (lx >= 0 ? ox : -ox);
        else lz += (lz >= 0 ? oz : -oz);

        const ia = b.rot * (Math.PI / 2);
        const ci = Math.cos(ia), si = Math.sin(ia);
        obj.x = b.x + (lx * ci - lz * si);
        obj.z = b.z + (lx * si + lz * ci);
      }
    }
  }

  // --- KLAVYE KISAYOLLARI ---
  window.addEventListener("keydown", e => {
    if (!ctx.getStarted()) return;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (ctx.getFuelLabOpen && ctx.getFuelLabOpen()) return;
    if (ctx.getIntroOpen && ctx.getIntroOpen()) return;

    if (e.code === "Escape") {
      if (fullMapOpen) { toggleMap(false); return; }
      if (ctx.card.classList.contains("on")) { closeCard(); return; }
      if (BUILD.on) { toggleBuildMode(false); return; }
    }
    if (e.code === "KeyM") {
      e.preventDefault();
      e.stopImmediatePropagation();
      toggleMap();
      return;
    }
    if ((e.code === "KeyC" || e.code === "KeyV") && !ctx.HELI.on) {
      e.preventDefault();
      toggleCamMode();
      return;
    }
    if (e.code === "KeyB") {
      e.preventDefault();
      toggleBuildMode();
      return;
    }
    if (BUILD.on) {
      if (e.code === "KeyR") { e.preventDefault(); BUILD.rot = (BUILD.rot + 1) % 4; return; }
      if (e.code === "KeyX") { e.preventDefault(); BUILD.deleteMode = !BUILD.deleteMode; rebuildGhost(); renderBuildGrid(); return; }
      if (e.code === "Enter") { e.preventDefault(); BUILD.deleteMode ? deleteTargetedBuild() : placeCurrentBuild(); return; }
      if (e.code === "PageUp") { e.preventDefault(); BUILD.levelOffset = Math.min(4, BUILD.levelOffset + 1); return; }
      if (e.code === "PageDown") { e.preventDefault(); BUILD.levelOffset = Math.max(-1, BUILD.levelOffset - 1); return; }
    }
    if (e.code === "KeyT" && activeCargoActions.toggleTrunk) {
      e.preventDefault(); activeCargoActions.toggleTrunk(); return;
    }
    if (e.code === "KeyF" && activeCargoActions.refuelCan) {
      e.preventDefault(); activeCargoActions.refuelCan(); return;
    }
    if (e.code === "KeyY" && activeCargoActions.padRover) {
      e.preventDefault(); activeCargoActions.padRover(); return;
    }
    if (e.code === "KeyU" && activeCargoActions.padHeli) {
      e.preventDefault(); activeCargoActions.padHeli(); return;
    }
    if (e.code === "KeyE") {
      if (activeCargoActions.putCan) { e.preventDefault(); activeCargoActions.putCan(); return; }
      if (activeCargoActions.takeCan) { e.preventDefault(); activeCargoActions.takeCan(); return; }
      if (activeCargoActions.pickupBase) { e.preventDefault(); activeCargoActions.pickupBase(); return; }
      if (inspectTarget && !ctx.card.classList.contains("on")) { e.preventDefault(); openCardFor(inspectTarget); return; }
    }
  });

  let pDownX = 0, pDownY = 0;
  ctx.canvas.addEventListener("pointerdown", e => { pDownX = e.clientX; pDownY = e.clientY; });
  ctx.canvas.addEventListener("pointerup", e => {
    if (!BUILD.on || !ctx.getStarted()) return;
    if (Math.hypot(e.clientX - pDownX, e.clientY - pDownY) < 8) {
      if (BUILD.deleteMode) deleteTargetedBuild();
      else placeCurrentBuild();
    }
  });


  // --- 7. CANLI RADAR + TAM EKRAN INTERAKTIF GEZEGEN HARITASI (M) ---
  const MAP_RANGE = 560;
  const MINI_RANGE = 240;
  let fullMapOpen = false;
  let waypoint = null;
  let lastRegionId = "";
  let mapDrawT = 0;

  const miniWrap = document.createElement("div");
  miniWrap.id = "miniMapWrap";
  miniWrap.title = "Haritayı büyüt (M)";
  miniWrap.innerHTML = `
    <canvas id="miniMapCanvas" width="180" height="180"></canvas>
    <div id="miniMapReg">🌕 Apollo Ovası</div>
    <div id="miniMapMeta"><span id="mmCoord">0, 0</span><span id="mmOnline">🟢 1</span></div>
  `;
  document.body.appendChild(miniWrap);
  const miniCv = miniWrap.querySelector("#miniMapCanvas");
  const miniCtx = miniCv.getContext("2d");
  const miniRegEl = miniWrap.querySelector("#miniMapReg");
  const mmCoordEl = miniWrap.querySelector("#mmCoord");
  const mmOnlineEl = miniWrap.querySelector("#mmOnline");

  const wpBar = document.createElement("div");
  wpBar.id = "wpBar";
  wpBar.title = "Hedefi temizlemek için tıkla";
  wpBar.onclick = () => { waypoint = null; wpBar.style.display = "none"; };
  document.body.appendChild(wpBar);

  const fullMapModal = document.createElement("div");
  fullMapModal.id = "fullMapModal";
  fullMapModal.innerHTML = `
    <div class="fm-box">
      <div class="fm-head">
        <h2 id="fmTitle">🗺️ Gezegen Haritası & Canlı Konumlar</h2>
        <button type="button" class="fm-close" id="fmClose">✕</button>
      </div>
      <div class="fm-body">
        <canvas id="fullMapCanvas" width="540" height="540"></canvas>
        <div class="fm-side">
          <div class="fm-sec">
            <h4 id="fmRegH">📍 Gezegen Bölgeleri</h4>
            <div class="fm-list" id="fmRegions"></div>
          </div>
          <div class="fm-sec">
            <h4 id="fmPlH">👥 Çevrimiçi Oyuncular</h4>
            <div class="fm-list" id="fmPlayers"></div>
          </div>
          <div class="fm-sec">
            <div class="fm-leg">
              <span><i class="fm-dot" style="background:#38bdf8"></i> ${t("Sen", "You")}</span>
              <span><i class="fm-dot" style="background:#4ade80"></i> ${t("Oyuncular", "Players")}</span>
              <span><i class="fm-dot" style="background:#ffd166"></i> ${t("NASA Araçları", "NASA Heroes")}</span>
              <span><i class="fm-dot" style="background:#f97316"></i> ${t("Yakıt Üssü", "Fuel Base")}</span>
              <span><i class="fm-dot" style="background:#e879f9"></i> ${t("Ortak Araç", "Shared Veh")}</span>
              <span><i class="fm-dot" style="background:#ef4444"></i> ${t("Yörünge Roketi", "Orbital Rocket")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(fullMapModal);
  const fullCv = fullMapModal.querySelector("#fullMapCanvas");
  const fullCtx = fullCv.getContext("2d");
  const fmRegionsEl = fullMapModal.querySelector("#fmRegions");
  const fmPlayersEl = fullMapModal.querySelector("#fmPlayers");

  [miniWrap, wpBar, fullMapModal].forEach(el => {
    ["pointerdown", "mousedown", "touchstart"].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
  });

  function getZones() {
    return (ctx.getZones ? ctx.getZones() : null) || [];
  }

  function detectCurrentZone(x, z) {
    const zones = getZones();
    let best = zones[0] || null;
    for (const zn of zones) {
      if (zn.r && Math.hypot(x - zn.x, z - zn.z) <= zn.r) {
        best = zn;
        if (zn.id !== "apollo" && zn.id !== "kumul") break;
      }
    }
    return best;
  }

  function setWaypoint(x, z, label) {
    waypoint = { x, z, label };
    ctx.showFlash(t(`🎯 Harita hedefi: ${label}`, `🎯 Waypoint set: ${label}`));
    if (fullMapOpen) drawMapCanvas(fullCtx, fullCv.width, fullCv.height, MAP_RANGE, 0, 0, true);
  }

  function populateFullMapLists() {
    const px = ctx.HELI.on ? ctx.HELI.x : ctx.P.x;
    const pz = ctx.HELI.on ? ctx.HELI.z : ctx.P.z;
    const zones = getZones();
    fmRegionsEl.innerHTML = zones.map(zn => {
      const d = Math.round(Math.hypot(zn.x - px, zn.z - pz));
      const nm = ctx.getLang() === "en" ? zn.en : zn.tr;
      return `<button type="button" class="fm-item" data-wx="${zn.x}" data-wz="${zn.z}" data-wl="${nm}"><span>${zn.em || "📍"} ${nm}</span><small>${d} m</small></button>`;
    }).join("");

    const mp = ctx.getMP ? ctx.getMP() : null;
    const rem = mp && mp.getRemotePlayersSnapshot ? mp.getRemotePlayersSnapshot() : [];
    const myName = ctx.getExplorerName ? ctx.getExplorerName() : t("Sen", "You");
    let ph = `<button type="button" class="fm-item" style="cursor:default"><span>🔵 ${myName} (${t("Sen", "You")})</span><small>${Math.round(px)}, ${Math.round(pz)}</small></button>`;
    for (const rp of rem) {
      const d = Math.round(Math.hypot(rp.x - px, rp.z - pz));
      const ic = rp.heli ? "🚁" : rp.ride ? "🚙" : rp.passenger ? "💺" : "🟢";
      ph += `<button type="button" class="fm-item" data-wx="${rp.x}" data-wz="${rp.z}" data-wl="${rp.name}"><span>${ic} ${rp.name}</span><small>${d} m</small></button>`;
    }
    fmPlayersEl.innerHTML = ph;
  }

  fullMapModal.addEventListener("click", e => {
    const it = e.target.closest("[data-wx]");
    if (it) { setWaypoint(Number(it.dataset.wx), Number(it.dataset.wz), it.dataset.wl); return; }
    if (e.target === fullMapModal) toggleMap(false);
  });

  fullCv.addEventListener("click", e => {
    const rect = fullCv.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const nz = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const wx = Math.round(nx * MAP_RANGE);
    const wz = Math.round(nz * MAP_RANGE);
    setWaypoint(wx, wz, `(${wx}, ${wz})`);
  });

  function toggleMap(force = null) {
    fullMapOpen = force !== null ? !!force : !fullMapOpen;
    fullMapModal.classList.toggle("on", fullMapOpen);
    btnMapToggle.classList.toggle("on", fullMapOpen);
    if (fullMapOpen) {
      populateFullMapLists();
      drawMapCanvas(fullCtx, fullCv.width, fullCv.height, MAP_RANGE, 0, 0, true);
    }
    return fullMapOpen;
  }

  miniWrap.onclick = () => toggleMap(true);
  btnMapToggle.onclick = () => toggleMap();
  fullMapModal.querySelector("#fmClose").onclick = () => toggleMap(false);

  function drawMapCanvas(c, W, H, range, centerX, centerZ, isFull) {
    c.fillStyle = ctx.isMoon ? "#070b17" : "#1c0b07";
    c.fillRect(0, 0, W, H);

    const toPx = (wx, wz) => [
      W * 0.5 + ((wx - centerX) / range) * (W * 0.46),
      H * 0.5 + ((wz - centerZ) / range) * (H * 0.46)
    ];

    c.strokeStyle = ctx.isMoon ? "rgba(130,170,255,0.11)" : "rgba(255,155,105,0.12)";
    c.lineWidth = 1;
    const step = isFull ? 100 : 80;
    const startX = Math.floor((centerX - range) / step) * step;
    const startZ = Math.floor((centerZ - range) / step) * step;
    for (let gx = startX; gx <= centerX + range; gx += step) {
      const [x] = toPx(gx, centerZ);
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
    }
    for (let gz = startZ; gz <= centerZ + range; gz += step) {
      const [, y] = toPx(centerX, gz);
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    }

    for (const zn of getZones()) {
      const [zx, zy] = toPx(zn.x, zn.z);
      const radPx = ((zn.r || 70) / range) * (W * 0.46);
      c.fillStyle = zn.fill || "rgba(127,176,255,0.12)";
      c.strokeStyle = zn.stroke || "rgba(127,176,255,0.45)";
      c.lineWidth = isFull ? 1.5 : 1;
      c.beginPath(); c.arc(zx, zy, Math.max(8, radPx), 0, Math.PI * 2); c.fill(); c.stroke();
      if (isFull || radPx > 14) {
        c.fillStyle = "rgba(255,245,215,0.88)";
        c.font = isFull ? "700 11px system-ui,sans-serif" : "700 9px system-ui,sans-serif";
        c.textAlign = "center";
        const nm = ctx.getLang() === "en" ? zn.en : zn.tr;
        c.fillText((zn.em ? zn.em + " " : "") + nm, zx, zy - (isFull ? 4 : 2));
      }
    }

    if (ctx.BASES) {
      for (const b of ctx.BASES) {
        const [bx, by] = toPx(b.padX, b.padZ);
        c.fillStyle = "#f97316";
        c.fillRect(bx - 4, by - 4, 8, 8);
      }
    }
    for (const [, b] of BUILD.pieces) {
      if (b.type === "fuel_station" || b.type === "spawn_pad") {
        const [bx, by] = toPx(b.x, b.z);
        c.fillStyle = b.type === "fuel_station" ? "#fb923c" : "#22d3ee";
        c.beginPath(); c.arc(bx, by, isFull ? 5 : 3.5, 0, Math.PI * 2); c.fill();
      }
    }

    const mp = ctx.getMP ? ctx.getMP() : null;
    if (mp && mp.getSharedVehiclesSnapshot) {
      for (const sv of mp.getSharedVehiclesSnapshot()) {
        const [vx, vy] = toPx(sv.x, sv.z);
        c.fillStyle = "#e879f9";
        c.beginPath(); c.arc(vx, vy, isFull ? 4.5 : 3, 0, Math.PI * 2); c.fill();
      }
    }

    for (const v of ctx.VEH) {
      const [vx, vy] = toPx(v.x, v.z);
      c.fillStyle = v.seen ? "#ffd166" : "rgba(255,209,102,0.4)";
      c.strokeStyle = "#ffd166";
      c.lineWidth = 1.2;
      c.beginPath(); c.arc(vx, vy, isFull ? 4.5 : 3, 0, Math.PI * 2);
      if (v.seen) c.fill(); else c.stroke();
      if (isFull) {
        c.fillStyle = "rgba(255,235,175,0.85)";
        c.font = "600 10px system-ui,sans-serif";
        c.textAlign = "left";
        c.fillText(v.n, vx + 6, vy + 3);
      }
    }

    const rPos = ctx.getRocketPos ? ctx.getRocketPos() : null;
    if (rPos) {
      const [rx, ry] = toPx(rPos.x, rPos.z);
      c.fillStyle = "#ef4444";
      c.beginPath(); c.arc(rx, ry, isFull ? 6.5 : 4.5, 0, Math.PI * 2); c.fill();
      if (isFull) {
        c.fillStyle = "#ff99a8";
        c.font = "700 10.5px system-ui,sans-serif";
        c.textAlign = "left";
        c.fillText("🚀 Roket", rx + 8, ry + 3);
      }
    }

    if (waypoint) {
      const [wx, wy] = toPx(waypoint.x, waypoint.z);
      c.strokeStyle = "#ffd166";
      c.lineWidth = 2;
      c.beginPath(); c.arc(wx, wy, isFull ? 9 : 6, 0, Math.PI * 2); c.stroke();
      const [px0, py0] = toPx(ctx.HELI.on ? ctx.HELI.x : ctx.P.x, ctx.HELI.on ? ctx.HELI.z : ctx.P.z);
      c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(px0, py0); c.lineTo(wx, wy); c.stroke();
      c.setLineDash([]);
    }

    const rem = mp && mp.getRemotePlayersSnapshot ? mp.getRemotePlayersSnapshot() : [];
    for (const rp of rem) {
      const [rx, ry] = toPx(rp.x, rp.z);
      c.fillStyle = "#4ade80";
      c.beginPath(); c.arc(rx, ry, isFull ? 5.5 : 4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#052e16"; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#bbf7d0";
      c.font = isFull ? "700 11px system-ui,sans-serif" : "700 9px system-ui,sans-serif";
      c.textAlign = "center";
      c.fillText(rp.name, rx, ry - 7);
    }

    const px = ctx.HELI.on ? ctx.HELI.x : ctx.P.x;
    const pz = ctx.HELI.on ? ctx.HELI.z : ctx.P.z;
    const pyaw = ctx.HELI.on ? ctx.HELI.yaw : ctx.P.yaw;
    const [mx, my] = toPx(px, pz);
    const dirAng = Math.atan2(-Math.cos(pyaw), -Math.sin(pyaw));
    c.save();
    c.translate(mx, my);
    c.rotate(dirAng);
    c.fillStyle = "rgba(56,189,248,0.22)";
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, isFull ? 28 : 20, -0.45, 0.45); c.closePath(); c.fill();
    c.fillStyle = "#38bdf8";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(8, 0); c.lineTo(-6, -5); c.lineTo(-3, 0); c.lineTo(-6, 5); c.closePath();
    c.fill(); c.stroke();
    c.restore();

    c.fillStyle = "rgba(255,255,255,0.6)";
    c.font = "800 10px monospace";
    c.textAlign = "center";
    c.fillText("N", W * 0.5, 12);
  }

  function refreshTexts() {
    const isFP = CAM.mode === "fp";
    btnMapToggle.textContent = t("🗺️ Harita (M)", "🗺️ Map (M)");
    btnCamToggle.textContent = isFP ? t("🎥 3. Şahıs (C)", "🎥 3rd Person (C)") : t("👁️ 1. Şahıs (C)", "👁️ 1st Person (C)");
    btnCamToggle.classList.toggle("on", isFP);
    btnBuildToggle.textContent = BUILD.on ? t("🏗️ İnşayı Kapat (B)", "🏗️ Exit Build (B)") : t("🏗️ İnşa Et (B)", "🏗️ Build (B)");
    const bt = buildDock.querySelector("#bdTitle");
    if (bt) bt.textContent = t("🏗️ Üs İnşa Modu", "🏗️ Base Build Mode");
    const br = buildDock.querySelector("#bdRot");
    if (br) br.textContent = t("🔄 Döndür (R)", "🔄 Rotate (R)");
    const bu = buildDock.querySelector("#bdLvlUp");
    if (bu) bu.textContent = t("⬆️ Kat+", "⬆️ Flr+");
    const bd = buildDock.querySelector("#bdLvlDn");
    if (bd) bd.textContent = t("⬇️ Kat-", "⬇️ Flr-");
    bdDel.textContent = t("🗑️ Sil (X)", "🗑️ Delete (X)");
    const bh = buildDock.querySelector("#bdHint");
    if (bh) bh.textContent = t("Tıkla / Enter: Yerleştir · R: Döndür · X: Sil · B: Kapat (Kalıcı olarak kaydedilir)", "Click / Enter: Place · R: Rotate · X: Delete · B: Close (Saved permanently)");
    renderBuildGrid();
  }

  refreshTexts();

  function updateCamera(dt, moving, run, fIn, sIn) {
    const P = ctx.P, KID = ctx.KID, RIDE = ctx.RIDE, HELI = ctx.HELI;
    const ORB = ctx.getORB ? ctx.getORB() : { on: false, a: 0, pitch: -0.22, down: false };
    const mp = ctx.getMP ? ctx.getMP() : null;
    const isPass = mp && mp.isPassenger && mp.isPassenger();

    toolsBar.style.display = ctx.getStarted() ? "flex" : "none";

    if (!CAM.wasOnG && P.onG) CAM.landDip = -0.18;
    CAM.wasOnG = P.onG;
    CAM.landDip += (0 - CAM.landDip) * Math.min(1, dt * 11);

    const showHelmet = ctx.getStarted() && !isPass && (
      (HELI.on && HELI.cam === 0) || (!HELI.on && CAM.mode === "fp")
    );
    fpOverlay.classList.toggle("on", showHelmet);
    audio.setViewMode(showHelmet);

    if (showHelmet) {
      const dYaw = angleLerp(0, P.yaw - CAM.prevYaw, 1);
      CAM.fpShiftX += (Math.max(-18, Math.min(18, dYaw * 140)) - CAM.fpShiftX) * Math.min(1, dt * 8);
      const bobY = P.onG && moving ? Math.sin(P.bob * 2) * 7 : 0;
      const bobX = P.onG && moving ? Math.cos(P.bob) * 4 : 0;
      fpInner.style.transform = `translate3d(${(CAM.fpShiftX + bobX).toFixed(1)}px, ${(bobY + CAM.landDip * 35).toFixed(1)}px, 0)`;

      const bp = (performance.now() % 4100) / 4100;
      fpBreath.style.opacity = (bp > 0.38 && bp < 0.78) ? String((Math.sin(((bp - 0.38) / 0.4) * Math.PI) * 0.85).toFixed(2)) : "0";

      const deg = ((Math.round((-P.yaw * 180) / Math.PI) % 360) + 360) % 360;
      fpHdg.textContent = "HDG " + String(deg).padStart(3, "0") + "°";
    }
    CAM.prevYaw = P.yaw;

    if (HELI.on || isPass || (ctx.isLaunching && ctx.isLaunching())) return;

    if (RIDE.on || CAM.mode === "fp") {
      CAM.bodyYaw = P.yaw;
    } else if (moving) {
      const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
      const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
      const vx = fx * fIn + rx * sIn;
      const vz = fz * fIn + rz * sIn;
      if (Math.hypot(vx, vz) > 0.05) {
        const moveYaw = Math.atan2(-vx, -vz);
        CAM.bodyYaw = angleLerp(CAM.bodyYaw, moveYaw, Math.min(1, dt * 11));
      } else {
        CAM.bodyYaw = angleLerp(CAM.bodyYaw, P.yaw, Math.min(1, dt * 10));
      }
    }

    if (CAM.mode === "fp") {
      KID.visible = false;
      const eyeH = RIDE.on ? 1.88 + RIDE.suspY : 1.56;
      const bobY = !RIDE.on && P.onG && moving ? Math.sin(P.bob * 2) * (run ? 0.048 : 0.028) : 0;
      const bobX = !RIDE.on && P.onG && moving ? Math.cos(P.bob) * (run ? 0.022 : 0.012) : 0;
      const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
      ctx.camera.position.set(
        P.x + rx * bobX,
        P.y + eyeH + bobY + CAM.landDip,
        P.z + rz * bobX
      );
      ctx.camera.rotation.order = "YXZ";
      const rollTilt = RIDE.on ? -RIDE.roll * 0.45 : (P.onG && moving ? Math.cos(P.bob) * 0.012 : 0);
      ctx.camera.rotation.set(P.pitch + (RIDE.on ? RIDE.pitch * 0.5 : 0), P.yaw, rollTilt);
      if (ctx.camera.fov !== 78) { ctx.camera.fov = 78; ctx.camera.updateProjectionMatrix(); }
    } else {
      KID.visible = true;
      if (!RIDE.on) KID.rotation.y = CAM.bodyYaw + Math.PI;

      if (ctx.keys && ctx.keys.KeyQ) ORB.a += dt * 1.9;
      if (ctx.keys && ctx.keys.KeyE && !activeCargoActions.pickupBase && !activeCargoActions.putCan && !activeCargoActions.takeCan && !inspectTarget) {
        ORB.a -= dt * 1.9;
      }
      if (ORB.on && !ORB.down) ORB.a += dt * 0.45;
      if (!ORB.on && !(ctx.keys && (ctx.keys.KeyQ || ctx.keys.KeyE))) {
        ORB.a = Math.atan2(Math.sin(ORB.a), Math.cos(ORB.a));
        ORB.a *= Math.max(0, 1 - dt * 3.0);
        if (Math.abs(ORB.a) < 0.002) ORB.a = 0;
      }

      const baseD = RIDE.on ? 5.2 : (run ? 6.2 : 5.3);
      const baseH = RIDE.on ? 2.55 : 2.65;
      const shoulder = RIDE.on || ORB.on ? 0 : 0.36;
      const orbAng = P.yaw + ORB.a;
      const pitchEff = ORB.on ? Math.max(-0.65, Math.min(0.45, -ORB.pitch)) : Math.max(-0.68, Math.min(0.85, P.pitch));

      const horizD = baseD * Math.cos(pitchEff * 0.52);
      const vertOff = baseH - Math.sin(pitchEff) * (baseD * 0.65);

      const rx = Math.cos(orbAng), rz = -Math.sin(orbAng);
      const tx = P.x + Math.sin(orbAng) * horizD + rx * shoulder;
      const tz = P.z + Math.cos(orbAng) * horizD + rz * shoulder;
      let ty = P.y + vertOff;

      const minG = Math.max(ctx.H(tx, tz), getBuildSurfaceY(tx, tz, ty)) + 0.65;
      if (ty < minG) ty = minG;

      const desiredPos = new ctx.THREE.Vector3(tx, ty, tz);
      const desiredLook = new ctx.THREE.Vector3(
        P.x + rx * (shoulder * 0.45),
        P.y + (RIDE.on ? 1.45 : 1.48) + Math.sin(pitchEff) * 1.4,
        P.z + rz * (shoulder * 0.45)
      );

      if (!CAM.ready) {
        CAM.pos.copy(desiredPos);
        CAM.look.copy(desiredLook);
        CAM.ready = true;
      } else {
        const smoothK = 1 - Math.exp(-(RIDE.on ? 7.5 : 9.2) * dt);
        CAM.pos.lerp(desiredPos, smoothK);
        CAM.look.lerp(desiredLook, 1 - Math.exp(-14 * dt));
      }

      ctx.camera.position.copy(CAM.pos);
      ctx.camera.lookAt(CAM.look);

      const targetFov = run ? 76 : (RIDE.on ? 74 : 70);
      if (Math.abs(ctx.camera.fov - targetFov) > 0.15) {
        ctx.camera.fov += (targetFov - ctx.camera.fov) * Math.min(1, dt * 6);
        ctx.camera.updateProjectionMatrix();
      }
    }
  }

  function tick(dt) {
    animateHeliTrunk(ctx.HELI.obj, CARGO.localTrunkOpen, CARGO.localCanisters, dt);

    const showHand = CARGO.carrying && ctx.getStarted() && !ctx.HELI.on && !ctx.RIDE.on && !CARGO.flyAnim;
    CARGO.handCan.visible = showHand && CAM.mode === "tp" && ctx.KID.visible;
    CARGO.fpCan.visible = showHand && CAM.mode === "fp";

    if (CARGO.handCan.visible) {
      const hp = getHandWorldPos();
      CARGO.handCan.position.copy(hp);
      CARGO.handCan.rotation.set(0, CAM.bodyYaw + Math.PI, 0);
      const ar = ctx.KID.userData && ctx.KID.userData.arms;
      if (ar && ar[1]) ar[1].sh.rotation.x = -0.65;
    }
    if (CARGO.fpCan.visible) {
      const off = new ctx.THREE.Vector3(0.32, -0.34 + Math.sin(ctx.P.bob * 2) * 0.015, -0.58);
      off.applyQuaternion(ctx.camera.quaternion).add(ctx.camera.position);
      CARGO.fpCan.position.copy(off);
      CARGO.fpCan.quaternion.copy(ctx.camera.quaternion);
      CARGO.fpCan.rotateY(-0.4);
    }

    if (CARGO.flyAnim) {
      const fa = CARGO.flyAnim;
      fa.t += dt;
      const u = Math.min(1, fa.t / fa.dur);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      CARGO.flyingCan.position.lerpVectors(fa.from, fa.to, ease);
      CARGO.flyingCan.position.y += Math.sin(u * Math.PI) * 0.55;
      CARGO.flyingCan.rotation.y += dt * 7;
      if (u >= 1) {
        CARGO.flyingCan.visible = false;
        const done = fa.onDone;
        CARGO.flyAnim = null;
        if (done) done();
      }
    }

    if (CARGO.refuelAnim) {
      const ra = CARGO.refuelAnim;
      ra.t += dt;
      ra.glugT -= dt;
      if (ra.glugT <= 0) { ra.glugT = 0.24; audio.playRefuelGlug(); }
      const u = Math.min(1, ra.t / ra.dur);
      const curBatt = ra.startBatt + (ra.endBatt - ra.startBatt) * u;
      ra.target.setBatt(curBatt);
      refuelFill.style.width = Math.round(u * 100) + "%";

      const hp = getHandWorldPos();
      CARGO.handCan.visible = true;
      CARGO.handCan.position.set(hp.x, hp.y + 0.28, hp.z);
      CARGO.handCan.rotation.set(0.75, Math.atan2(ra.target.x - ctx.P.x, ra.target.z - ctx.P.z), 0);
      CARGO.streamMesh.visible = true;
      CARGO.streamMesh.position.set(hp.x, hp.y - 0.05, hp.z);

      if (u >= 1) {
        CARGO.carrying = false;
        CARGO.streamMesh.visible = false;
        refuelWrap.style.display = "none";
        CARGO.refuelAnim = null;
        const mp = ctx.getMP ? ctx.getMP() : null;
        if (ra.target.kind === "local" && ra.target.id && mp && mp.patchSharedVehicle) {
          mp.patchSharedVehicle(ra.target.id, { batt: ra.endBatt });
        }
        ctx.showFlash(t(`⛽ Yakıt dolduruldu! (${Math.round(ra.endBatt * 100)}%)`, `⛽ Refueled! (${Math.round(ra.endBatt * 100)}%)`));
        if (ctx.onStoreOrRefuelCanister) ctx.onStoreOrRefuelCanister();
      }
    }

    updateCargoUI();

    miniWrap.style.display = ctx.getStarted() ? "flex" : "none";
    if (ctx.getStarted()) {
      mapDrawT += dt;
      if (mapDrawT >= 0.14) {
        mapDrawT = 0;
        const px = ctx.HELI.on ? ctx.HELI.x : ctx.P.x;
        const pz = ctx.HELI.on ? ctx.HELI.z : ctx.P.z;
        const curZ = detectCurrentZone(px, pz);
        if (curZ) {
          const zName = (curZ.em ? curZ.em + " " : "") + (ctx.getLang() === "en" ? curZ.en : curZ.tr);
          miniRegEl.textContent = zName;
          if (lastRegionId && lastRegionId !== curZ.id && ctx.onRegionChange) ctx.onRegionChange(curZ);
          lastRegionId = curZ.id;
        }
        mmCoordEl.textContent = `${Math.round(px)}, ${Math.round(pz)}`;
        const mp = ctx.getMP ? ctx.getMP() : null;
        const remN = mp && mp.getRemotePlayersSnapshot ? mp.getRemotePlayersSnapshot().length : 0;
        mmOnlineEl.textContent = `🟢 ${remN + 1}`;
        drawMapCanvas(miniCtx, miniCv.width, miniCv.height, MINI_RANGE, px, pz, false);
        if (fullMapOpen) {
          populateFullMapLists();
          drawMapCanvas(fullCtx, fullCv.width, fullCv.height, MAP_RANGE, 0, 0, true);
        }
        if (waypoint) {
          const wd = Math.round(Math.hypot(waypoint.x - px, waypoint.z - pz));
          if (wd < 10) {
            waypoint = null;
            wpBar.style.display = "none";
            ctx.showFlash(t("🎯 Hedefe ulaştın!", "🎯 Reached waypoint!"));
          } else {
            wpBar.style.display = "block";
            wpBar.textContent = `🎯 ${waypoint.label} · ${wd} m ✕`;
          }
        } else {
          wpBar.style.display = "none";
        }
      }
    }

    if (BUILD.on) {
      if (BUILD.deleteMode) {
        BUILD.deleteTargetId = findDeleteTarget();
        for (const [id, b] of BUILD.pieces) {
          b.mesh.scale.setScalar(id === BUILD.deleteTargetId ? 1.04 : 1.0);
        }
      } else {
        BUILD.deleteTargetId = null;
        if (!BUILD.ghost || BUILD.ghostType !== BUILD.selected) rebuildGhost();
        computeGhostPlacement();
        if (BUILD.ghost) {
          BUILD.ghost.position.copy(BUILD.ghostPos);
          BUILD.ghost.rotation.y = BUILD.rot * (Math.PI / 2);
          BUILD.ghost.traverse(o => {
            if (o.isMesh && o.material) o.material.color.setHex(BUILD.ghostValid ? 0x4ade80 : 0xef476f);
          });
        }
      }
    }
  }

  function updateVehicleInspect(near, nd, nextU, nu, found) {
    if (nd < 11 && near) {
      inspectTarget = near;
      if (inspectedVeh && inspectedVeh !== near) closeCard();
      if (!ctx.card.classList.contains("on")) {
        inspectBtn.textContent = t(`ℹ️ ${near.n} — Bilgi (E)`, `ℹ️ ${near.n} — Inspect (E)`);
        inspectBtn.style.display = "block";
      } else {
        inspectBtn.style.display = "none";
      }
      ctx.setHint(ctx.tx("hintNear").replace("%n", near.n));
    } else {
      inspectTarget = null;
      inspectBtn.style.display = "none";
      if (inspectedVeh && nd > 15) closeCard();
      if (nextU) {
        ctx.setHint(nu < 45 ? ctx.tx("hintVeryClose") : found === 0 ? ctx.tx("hintGo") : ctx.tx("hintMore"));
      } else {
        ctx.setHint(ctx.tx("hintDone"));
      }
    }
  }

  return {
    audio,
    toggleCamMode,
    getCamMode: () => CAM.mode,
    isFP: () => CAM.mode === "fp",
    toggleMap,
    isMapOpen: () => fullMapOpen,
    toggleBuildMode,
    isBuildMode: () => BUILD.on,
    isCarryingCan: () => CARGO.carrying,
    getLocalTrunkState: () => ({ trunkOpen: CARGO.localTrunkOpen, canisters: CARGO.localCanisters }),
    setLocalTrunkState: (open, cans) => {
      if (open !== undefined) CARGO.localTrunkOpen = !!open;
      if (cans !== undefined) CARGO.localCanisters = Math.max(0, Math.min(2, cans));
    },
    applyRemoteBuilds,
    getPersonalFuelStations: () => {
      const out = [];
      for (const [, b] of BUILD.pieces) {
        if (b.type === "fuel_station") out.push({ x: b.x, z: b.z, padX: b.x, padZ: b.z, name: (b.owner || "Kâşif") + " · Benzin İstasyonu", personal: true });
      }
      return out;
    },
    getBuildSurfaceY,
    resolveBuildCollisions,
    updateCamera,
    updateVehicleInspect,
    refreshTexts,
    tick
  };
}
