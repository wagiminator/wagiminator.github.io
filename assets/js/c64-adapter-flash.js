/* ===================================================================
 * Firmware update for the C64 adapters
 * -------------------------------------------------------------------
 * Does what the adapters' flash-firmware.py scripts in
 * github.com/wagiminator/C64-Collection do, in the browser:
 *   DiskBuddy64, DumpMaster64, TapeBuddy64, TapeDump64: the CH340 of
 *     the adapter works as SerialUPDI programmer when the mode switch
 *     is set to UPDI (tinyupdi.py). The chip is erased, flashed,
 *     verified and the fuses are written and verified.
 *   DiskMaster64: a running DiskMaster64 is sent the command "b" and
 *     restarts in the CH552 USB bootloader, which is then flashed with
 *     chprog.py (WebUSB). Without a running firmware the BOOT button
 *     is held while plugging the adapter in.
 * Uses SerialLink (/assets/js/serial-link.js), UPDI
 * (/apps/serialupdi/updi.js), CHPROG (/apps/chprog/tables.js and
 * chprog.js), FIRMWARE (/assets/js/firmware.js) and the firmware files
 * in /assets/js/c64-adapter-firmware.js.
 * attach() connects the firmware panel of an app (element ids fw-*).
 * Global: C64_FLASH
 * =================================================================== */
(function (global) {
  "use strict";

  const CH340 = [{ usbVendorId: 0x1a86, usbProductId: 0x7523 }];

  // Fuses of all tinyAVR adapters (FIRMWARE_FUSES in flash-firmware.py):
  // 16 MHz oscillator, UPDI pin, BOD off, no boot section
  const FUSES = [[0, 0x00], [1, 0x00], [2, 0x01], [4, 0x00], [5, 0xc5], [6, 0x04], [7, 0x00], [8, 0x00]];

  // Microcontrollers the firmware is made for (FIRMWARE_TARGETS)
  const SPECS = {
    DiskBuddy64:  { method: "updi", mcus: ["ATtiny202", "ATtiny402", "ATtiny212", "ATtiny412"] },
    DumpMaster64: { method: "updi", mcus: ["ATtiny804", "ATtiny814", "ATtiny1604", "ATtiny1614"] },
    TapeBuddy64:  { method: "updi", mcus: ["ATtiny404", "ATtiny414", "ATtiny804", "ATtiny814", "ATtiny1604", "ATtiny1614"] },
    TapeDump64:   { method: "updi", mcus: ["ATtiny202", "ATtiny212", "ATtiny402", "ATtiny412"] },    // makefile
    DiskMaster64: { method: "ch55x", mcus: ["CH552"] },
  };

  class FlashError extends Error {}
  // The browser needs a new click before it may show the device list
  class NeedsClick extends Error {}

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fromBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  // Firmware versions that come with the app: [{ version, file, data }]
  function builtIn(kind) {
    const list = (global.C64_ADAPTER_FIRMWARE || {})[kind] || [];
    return list.map((f) => ({ version: f.version, file: f.file, size: f.size, data: fromBase64(f.data) }));
  }

  // Own BIN or HEX file -> { image, notes }; notes are warnings for the user
  function ownFile(kind, name, bytes) {
    const F = global.FIRMWARE;
    const fw = F.readFirmware(name, bytes);
    const r = F.buildImage(fw, 0, 0);
    if (r.errors.length) throw new FlashError(r.errors.join(" "));
    const notes = r.warnings.slice();
    // The firmware answers the identify command with its name
    const ident = Array.from(kind, (c) => c.charCodeAt(0));
    const has = (img) => { outer: for (let i = 0; i + ident.length <= img.length; i++) { for (let k = 0; k < ident.length; k++) if (img[i + k] !== ident[k]) continue outer; return true; } return false; };
    if (!has(r.image)) notes.push(`The file does not contain the name “${kind}”; it may be firmware for a different adapter.`);
    return { image: r.image, notes };
  }

  /* ---------- tinyAVR adapters: SerialUPDI over the adapter's CH340 ---------- */

  async function flashUpdi(port, kind, image, { log, progress } = {}) {
    log = log || (() => {});
    const spec = SPECS[kind];
    const U = global.UPDI;
    const prog = new U.Programmer(port);
    log("Connecting to the microcontroller over UPDI …");
    try {
      await prog.connect();
    } catch (e) {
      if (e && e.name === "NetworkError") throw new FlashError("The port could not be opened. Close other programs that use the adapter and try again.");
      const why = /No chip answers/.test(String(e && e.message)) ? "" : ` (${e.message || e})`;
      throw new FlashError(`The microcontroller does not answer. Is the mode switch of the ${kind} set to UPDI?${why}`);
    }
    try {
      if (prog.locked) {
        log("The chip is locked, unlocking with chip erase …");
        await prog.unlock();
      }
      const dev = await prog.detect();
      if (!spec.mcus.includes(dev.name)) throw new FlashError(`Found ${dev.name}, but the ${kind} firmware is made for the ${spec.mcus.join(", ")}.`);
      log(`Found ${dev.name}.`);
      if (image.length > prog.flashSize) throw new FlashError(`The firmware needs ${image.length.toLocaleString("en")} bytes, the ${dev.name} has ${prog.flashSize.toLocaleString("en")} bytes of flash.`);
      log("Erasing the chip …");
      await prog.erase();
      log(`Flashing ${image.length.toLocaleString("en")} bytes …`);
      await prog.flashData(image, (f) => progress && progress("write", f));
      log("Verifying …");
      await prog.verifyData(image, (f) => progress && progress("verify", f));
      log("Writing and verifying fuses …");
      for (const [n, v] of FUSES) {
        await prog.setFuse(n, v);
        await prog.verifyFuse(n, v);
      }
      await prog.exit();
    } catch (e) {
      try { await prog.exit(); } catch (x) { /* port may be gone */ }
      throw e;
    }
  }

  /* ---------- DiskMaster64: CH552 USB bootloader ---------- */

  const isBootloader = (d) => global.CHPROG.FILTERS.some((f) => d.vendorId === f.vendorId && d.productId === f.productId);

  // A bootloader the browser already may use (waits up to `ms` for it to appear)
  async function knownBootloader(ms) {
    const until = performance.now() + ms;
    for (;;) {
      const devs = (await navigator.usb.getDevices()).filter(isBootloader);
      if (devs.length) return devs[0];
      if (performance.now() >= until) return null;
      await sleep(200);
    }
  }

  // Ask the browser for the bootloader (needs a recent click)
  async function chooseBootloader() {
    try {
      return await navigator.usb.requestDevice({ filters: global.CHPROG.FILTERS });
    } catch (e) {
      if (e && e.name === "SecurityError") throw new NeedsClick();
      if (e && e.name === "NotFoundError") throw new FlashError("No bootloader was chosen. If the list was empty, the adapter is not in bootloader mode: hold BOOT while plugging it in.");
      throw e;
    }
  }

  async function flashCh55x(device, kind, image, { log, progress } = {}) {
    log = log || (() => {});
    const C = global.CHPROG;
    const link = new C.UsbLink(device);
    await link.open();
    try {
      const prog = await new C.Programmer(link).init();
      await C.program(prog, (p) => {
        if (!SPECS[kind].mcus.includes(p.chipName)) throw new FlashError(`Found ${p.chipName}, but the ${kind} firmware is made for the ${SPECS[kind].mcus.join(", ")}.`);
        return image;
      }, { log, progress });
    } finally {
      await link.close();
    }
  }

  /* ---------- Firmware panel ---------- */

  // opts: {
  //   kinds: adapter names offered,
  //   log(text, isError), isBusy(), setBusy(flag),
  //   current(): { kind, port, adapter } of the app's connection or null,
  //   release(): closes the app's connection (async)
  // }
  function attach(opts) {
    const $ = (id) => document.getElementById(id);
    const el = {
      kind: $("fw-adapter"), version: $("fw-version"), file: $("fw-file"), fileInfo: $("fw-file-info"),
      hint: $("fw-hint"), btn: $("fw-btn"), bar: $("fw-bar"), barFill: $("fw-bar").firstElementChild,
    };
    const st = { own: null, ownName: "", pending: null, running: false };

    const usable = (kind) => SPECS[kind].method === "updi" ? !!navigator.serial : !!navigator.usb;

    const HINTS = {
      updi: (k) => `Set the mode switch of the ${k} to UPDI, choose Flash firmware and select the adapter. Afterwards set the switch back to UART.`,
      ch55x: (k) => `A connected ${k} restarts in its bootloader by itself; otherwise hold BOOT while plugging it in. Choose Flash firmware and select the bootloader in the list the browser shows. Windows needs the WinUSB driver for it (Zadig).`,
    };

    function fillVersions() {
      const kind = el.kind.value;
      el.version.textContent = "";
      builtIn(kind).forEach((f, i) => el.version.add(new Option(`v${f.version}${i === 0 ? " (latest)" : ""}`, String(i))));
      el.version.add(new Option("Own file (.bin, .hex) …", "own"));
      el.version.value = "0";
      showFile();
      const spec = SPECS[kind];
      el.hint.textContent = HINTS[spec.method](kind) + (usable(kind) ? "" : ` This browser cannot do it (it needs ${spec.method === "updi" ? "Web Serial" : "WebUSB"}).`);
      update();
    }

    function showFile() {
      const own = el.version.value === "own";
      el.file.hidden = !own;
      el.fileInfo.hidden = !own || !st.own;
    }

    function image() {
      if (el.version.value === "own") return st.own;
      const f = builtIn(el.kind.value)[parseInt(el.version.value, 10)];
      return f ? f.data : null;
    }

    function update() {
      const ok = usable(el.kind.value) && !!image();
      el.btn.disabled = st.running || (!st.pending && (opts.isBusy() || !ok));
      el.btn.textContent = st.pending ? "Choose bootloader" : "Flash firmware";
      el.kind.disabled = el.version.disabled = st.running || !!st.pending;
    }

    function setProgress(phase, f) {
      el.bar.hidden = false;
      el.barFill.style.width = `${Math.round((phase === "verify" ? 50 + f * 50 : f * 50))}%`;
    }

    el.kind.addEventListener("change", () => { st.own = null; st.pending = null; fillVersions(); });
    el.version.addEventListener("change", () => { showFile(); update(); });
    el.file.addEventListener("change", async () => {
      const f = el.file.files[0];
      st.own = null;
      if (f) {
        try {
          const r = ownFile(el.kind.value, f.name, new Uint8Array(await f.arrayBuffer()));
          st.own = r.image;
          st.ownName = f.name;
          el.fileInfo.textContent = `${f.name}: ${r.image.length.toLocaleString("en")} bytes.` + (r.notes.length ? " " + r.notes.join(" ") : "");
          el.fileInfo.classList.toggle("warn", r.notes.length > 0);
        } catch (e) {
          el.fileInfo.textContent = `${f.name}: ${e.message || e}`;
          el.fileInfo.classList.add("warn");
          opts.log(`The firmware file could not be read: ${e.message || e}`, true);
        }
      }
      el.fileInfo.hidden = !f;
      update();
    });

    async function run(fn) {
      st.running = true;
      opts.setBusy(true);
      el.barFill.style.width = "0";
      update();
      try {
        await fn();
      } catch (e) {
        if (e instanceof NeedsClick) {
          opts.log("The adapter is in bootloader mode now. Click Choose bootloader and select it in the list.");
        } else {
          st.pending = null;
          opts.log(`Firmware update failed: ${e.message || e}`, true);
        }
      } finally {
        st.running = false;
        opts.setBusy(false);
        update();
      }
    }

    const label = () => el.version.value === "own" ? st.ownName : `firmware v${builtIn(el.kind.value)[parseInt(el.version.value, 10)].version}`;

    el.btn.addEventListener("click", () => {
      const kind = el.kind.value, data = image();
      if (st.pending) {
        // Second click: the browser may show the device list now
        const p = st.pending;
        return run(async () => {
          const dev = await chooseBootloader();
          st.pending = null;
          await flashCh55x(dev, p.kind, p.data, { log: opts.log, progress: setProgress });
        });
      }
      if (!data) return;
      const cur = opts.current();
      if (SPECS[kind].method === "updi") {
        return run(async () => {
          let port;
          if (cur && cur.port) {
            // The adapter is connected: flash through its port (it is the same USB device)
            await opts.release();
            if (cur.kind === kind) port = cur.port;
          }
          if (!port) {
            try {
              port = await navigator.serial.requestPort({ filters: CH340 });
            } catch (e) {
              throw new FlashError("No adapter was chosen.");
            }
          }
          opts.log(`Flashing ${label()} into the ${kind} …`);
          await flashUpdi(port, kind, data, { log: opts.log, progress: setProgress });
          opts.log(`Firmware written and verified. Set the mode switch of the ${kind} back to UART and connect it again.`);
        });
      }
      return run(async () => {
        opts.log(`Flashing ${label()} into the ${kind} …`);
        if (cur && cur.kind === kind && cur.adapter && cur.adapter.bootloader) {
          opts.log(`Restarting the ${kind} in bootloader mode …`);
          await cur.adapter.bootloader();
          await sleep(100);
          await opts.release();
        } else if (cur) {
          await opts.release();
        }
        let dev = await knownBootloader(cur && cur.kind === kind ? 2000 : 0);
        if (!dev) {
          st.pending = { kind, data };
          dev = await chooseBootloader();
          st.pending = null;
        }
        await flashCh55x(dev, kind, data, { log: opts.log, progress: setProgress });
      });
    });

    for (const k of opts.kinds) el.kind.add(new Option(k, k));
    fillVersions();

    return {
      update,
      // Preselect the adapter type (e.g. after connecting)
      select(kind) {
        if (st.running || st.pending || !opts.kinds.includes(kind) || el.kind.value === kind) return;
        el.kind.value = kind;
        st.own = null;
        fillVersions();
      },
    };
  }

  global.C64_FLASH = { SPECS, FUSES, CH340, FlashError, builtIn, ownFile, flashUpdi, flashCh55x, knownBootloader, attach };
})(typeof window !== "undefined" ? window : globalThis);
