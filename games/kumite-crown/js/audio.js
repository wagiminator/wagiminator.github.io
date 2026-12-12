/* Kumite Crown: image loading, music, sound effects and voices.
   Everything is played with plain <audio> elements, so the game also runs when index.html is opened from disk. */
"use strict";

(function (KC) {
  const U = KC.U;
  const IDS = KC.ROSTER.map((r) => r.id);
  const IMAGES = [];
  for (const f of IDS) for (const p of ["", "_alt", "_shadow"]) IMAGES.push(f + p);
  for (let i = 1; i < KC.STAGES.length; i++) for (const l of ["far", "mid", "floor"]) IMAGES.push(`stage${i}_${l}`);
  IMAGES.push("fx", "fx2", "logo", "title", "portraits");

  const MUSIC = ["mus_title", "mus_win"].concat(KC.STAGES.slice(1).map((s) => s.music));
  const SFX = { lp: 4, hp: 3, lk: 4, hk: 3, swL: 4, swH: 3, block: 4, fall: 2, land: 2, jump: 2, fire: 2, phit: 2, smash: 2, spin: 2, charge: 1, grab: 2, slam: 1, ko: 1, dizzy: 1, tick: 1, cursor: 3, select: 2, cheer: 1 };
  const ANN = ["round1", "round2", "round3", "final", "fight", "ko", "perfect", "youwin", "youlose", "timeover", "draw", "title", "choose",
    "gameover", "continue", "shadow", "champion", "doubleko"].concat(IDS);
  const VOICE = ["atk", "heavy", "hurt", "ko", "s1", "s2", "win"];

  const Assets = (KC.Assets = { img: {}, loaded: 0, total: 0, fx: null });
  Assets.load = function (onProgress, onDone) {
    const list = IMAGES.slice();
    Assets.total = list.length;
    let left = list.length;
    const done = () => { Assets.loaded++; onProgress && onProgress(Assets.loaded / Assets.total); if (--left === 0) { buildFx(); onDone(); } };
    for (const name of list) {
      const im = new Image();
      im.onload = done;
      im.onerror = () => { console.warn("missing image", name); done(); };
      im.src = "img/" + name + ".png";
      Assets.img[name] = im;
    }
    Audio.prepare();
  };
  function buildFx() {
    const d = KC.DATA.fx;
    if (d && Assets.img.fx && Assets.img.fx.width) Assets.fx = Object.assign({ img: Assets.img.fx, img2: Assets.img.fx2 }, d);
  }

  const Settings = (KC.Settings = Object.assign({ music: 7, sfx: 8, voice: 8, shake: true, scanlines: true, difficulty: 1, rounds: 2, timer: true }, KC.Store.get("settings", {})));
  Settings.save = () => KC.Store.set("settings", { music: Settings.music, sfx: Settings.sfx, voice: Settings.voice, shake: Settings.shake, scanlines: Settings.scanlines, difficulty: Settings.difficulty, rounds: Settings.rounds, timer: Settings.timer });

  const Audio = (KC.Audio = { ready: false, muted: KC.Store.get("muted", false) });
  const pools = {}, music = {}, voices = {};
  let curMusic = null, curMusicName = null, annEl = null;
  const sideEl = [null, null];

  function mk(src, vol) { const a = new window.Audio(); a.preload = "auto"; a.src = src; a.volume = vol; return a; }
  Audio.prepare = function () {
    for (const m of MUSIC) { music[m] = mk("snd/" + m + ".mp3", 0.6); music[m].loop = m !== "mus_win"; }
    for (const s in SFX) { pools[s] = []; for (let i = 0; i < SFX[s]; i++) pools[s].push(mk("snd/sfx_" + s + ".mp3", 0.8)); }
    for (const a of ANN) voices["ann_" + a] = mk("snd/ann_" + a + ".mp3", 1);
    for (const f of IDS) for (const v of VOICE) voices[f + "_" + v] = mk("snd/" + f + "_" + v + ".mp3", 1);
  };
  Audio.init = function () {
    if (Audio.ready) return;
    Audio.ready = true;
    // touching every element once inside the user gesture unlocks playback on mobile browsers
    const all = [...Object.values(music), ...Object.values(voices), ...Object.values(pools).flat()];
    for (const a of all) { try { const v = a.volume; a.volume = 0; const p = a.play(); if (p && p.then) p.then(() => { a.pause(); a.currentTime = 0; a.volume = v; }).catch(() => { a.volume = v; }); } catch (e) { /* ignore */ } }
    if (Audio.pendingMusic) { const m = Audio.pendingMusic; Audio.pendingMusic = null; setTimeout(() => Audio.music(m), 120); }
  };
  const vol = (k) => (Audio.muted ? 0 : Settings[k] / 10);
  function play(a, v) {
    try { a.currentTime = 0; } catch (e) { /* not loaded yet */ }
    a.volume = U.clamp(v, 0, 1);
    const p = a.play(); if (p && p.catch) p.catch(() => {});
  }
  Audio.music = function (name) {
    if (!Audio.ready) { Audio.pendingMusic = name; return; }
    if (curMusicName === name && curMusic && !curMusic.paused) return;
    Audio.musicStop();
    const a = music[name]; if (!a) return;
    curMusic = a; curMusicName = name;
    play(a, vol("music") * 0.55);
  };
  Audio.musicStop = function () { if (curMusic) { curMusic.pause(); } curMusic = null; curMusicName = null; };
  Audio.sfxMusic = function (name) { const a = music[name]; if (a && Audio.ready) { Audio.musicStop(); curMusic = a; curMusicName = name; play(a, vol("music") * 0.6); } };
  Audio.updateVolumes = function () { if (curMusic) curMusic.volume = vol("music") * 0.55; };
  Audio.sfx = function (name, v = 1) {
    if (!Audio.ready) return;
    const p = pools[name]; if (!p) return;
    let a = p.find((x) => x.paused || x.ended);
    if (!a) { a = p[0]; p.push(p.shift()); }
    play(a, vol("sfx") * v * 0.8);
  };
  Audio.voice = function (name, side) {
    if (!Audio.ready) return;
    const a = voices[name]; if (!a) return;
    if (side == null) { if (annEl && annEl !== a) annEl.pause(); annEl = a; play(a, vol("voice")); return; }
    if (sideEl[side] && sideEl[side] !== a) sideEl[side].pause();
    sideEl[side] = a;
    play(a, vol("voice") * 0.9);
  };
  Audio.toggleMute = function () { Audio.muted = !Audio.muted; KC.Store.set("muted", Audio.muted); Audio.updateVolumes(); };
})(window.KC);
