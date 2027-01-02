# wagiminator.github.io

Personal page of wagiminator with links and small browser apps, published with GitHub Pages at <https://wagiminator.github.io/>. Web apps were built with Claude Opus 5.5.

## Structure

```
index.html              Start page: web apps, games, hardware projects with search, links
robots.txt, sitemap.xml  For search engines (sitemap written by _tools/seo.py)
assets/home/            Start page only: home.css, home.js (project search), favicon,
                        img/projects/ and img/games/ (480x300 WebP thumbnails)
assets/css/site.css     Shared styles and color tokens for the apps
assets/js/d64edit.js    Shared D64 disk library (editor and transfer app)
assets/js/serial-link.js  Shared Web Serial connection with timeouts (transfer apps)
assets/js/tap.js        Shared TAP tape library (read, write, decode, optimize)
assets/js/firmware.js   Shared BIN/HEX firmware file handling (programmer apps)
assets/js/c64-adapter-flash.js     Firmware update of the C64 adapters (disk and tape transfer apps)
assets/js/c64-adapter-firmware.js  Firmware files of the C64 adapters (written by _tools/c64-adapter-firmware.py)
assets/share/           Preview images (1200x630) for link previews and search results
_tools/                 seo.py (search engine tags, sitemap), share-images.js (preview images),
                        c64-adapter-firmware.py (C64 adapter firmware from the C64 Collection),
                        cpp-web/ (builds the native C++ games for the browser); not published
apps/
  _template/            Starting point for a new app (not published)
  d64-viewer/           C64 Disk Viewer
  d64-editor/           C64 Disk Editor
  d64-transfer/         C64 Disk Transfer
  tap-transfer/         C64 Tape Transfer
  cart-builder/         C64 Cartridge Builder
  c64-emulator/         C64 Emulator (CPU, VIC-II, SID, CIAs, 1541 drive, datasette)
  sid-player/           C64 SID Player (music player and analyser)
  sid-tracker/          C64 SID Tracker (composing SID music)
  pixel-studio/         C64 Pixel Studio (sprites, characters, levels, bitmaps)
  c64-assembler/        C64 Assembler (6502 editor, assembler and debugger)
  c64-packer/           C64 Packer (Exomizer and TSCrunch formats, tape images)
  gameconsole/          Game Console Flasher
  rvprog/               WCH RISC-V Programmer
  chprog/               WCH USB Programmer
  puyaisp/              PUYA ISP Programmer
  stm32isp/             STM32 ISP Programmer
  swdprog/              SWD Programmer
  serialupdi/           AVR Serial UPDI Programmer
  avrisp/               AVR ISP Programmer
  espflash/             ESP32/ESP8266 Flasher
  rpprog/               RP2040/RP2350 Programmer
  stcisp/               STC ISP Programmer
  tinypro/              XGecu Memory Programmer
  hex-editor/           Hex Editor (BIN, Intel HEX, S-record, UF2, ELF)
  serial-terminal/      Serial Terminal
  oscilloscope/         USB Oscilloscope (Hantek 6022BE/BL, DSO-6021, DSO-2020, DDS120)
  signal-analyzer/      Signal Analyzer (logic analyzer for Pico, CH32X033, FX2 and sound card)
  power-analyzer/       Power Analyzer (control program for the ATtiny814 Power Analyzer)
  power-profiler/       Power Profiler (for the Nordic Power Profiler Kit II)
  display-converter/    Display Converter (pictures and fonts for OLED, LCD, TFT and e-paper)
  calculators/          Electronics Calculators (regulators, resistors, MCU timing, PCB)
  mt3608-sepic/         redirect to the MT3608 calculator in calculators/
  gerber-viewer/        Gerber Viewer
  panelizer/            Gerber Panelizer
  interactive-bom/      Interactive BOM (parts list and board picture for hand soldering)
  stencil/              Solder Paste Stencil (3D-printable stencil from the paste layer)
games/
  x-fathom/             X-Fathom (underwater shoot'em-up with Amiga pixel art)
  primordia-2/          Primordia 2 (vertical shoot'em-up with Amiga pixel art)
  kumite-crown/         Kumite Crown (2D arcade fighting game)
  x-abyss/              X-Abyss (underwater shoot'em-up; not listed on the start page any more)
  primordia/            Primordia (vertical shoot'em-up; not listed on the start page any more)
  sunset-highway/       Sunset Highway (arcade road racer with pixel art)
  should-be-going/      Well, We Should Be Going (defence game against party guests who will not leave)
  garden-siege/         Garden Siege (tower-defense garden game; not listed on the start page any more)
  ironfall/             Ironfall (run-and-gun action platformer)
  dreamhop/             DREAMHOP (jump-and-run)
  deep-diner/           Deep Diner (eat-and-grow game)
  not-tired/            Not Tired! (platformer about putting monster children to bed, for one or two players)
  bubble-puff/          Bubble Puff (bubble-blowing platformer; not listed on the start page any more)
  magic-smoke/          Magic Smoke (logic puzzle on circuit boards)
  runway-rush/          Runway Rush (airport time-management game; not listed on the start page any more)
  dino-haven/           Dino Haven (dinosaur park builder)
  deep-time-hunter/     Deep Time Hunter (3D dinosaur hunting game)
  helix-diver/          Helix Diver (shoot 'em up inside the human body)
  break-turn/           Break Turn (3D dogfights of the Second World War)
  bedside-manor/        Bedside Manor (hospital management game)
  alien-armada/         Alien Armada (alien-invasion shooter)
  odd-steps/            Odd Steps (upside-down rhythm game in a desert)
  feather-frenzy/       Feather Frenzy (grouse-shooting arcade game; not listed on the start page any more)
  all-as-usual/         All as Usual (spot-the-difference game from the burglar's side)
  mossling-march/       Mossling March (Lemmings-style puzzle game; not listed on the start page any more)
  mole-mayhem/          Mole Mayhem (turn-based artillery game; not listed on the start page any more)
  nothing-on-tonight/   Nothing On Tonight (shooting gallery through a night of television)
  pearl-panic/          Pearl Panic (marble-shooting puzzle game; not listed on the start page any more)
  traps-and-manners/    Traps & Manners (3D comedy of thieves and traps)
  woolly-wallop/        Woolly Wallop (slingshot physics game; not listed on the start page any more)
  starlane-command/     Starlane Command (real-time fleet command game)
  starhaul/             Starhaul (3D space trading and combat game)
  aviation-general/     Aviation General (turn-based hex strategy game with helicopters)
  aviation-strike/      Aviation Strike (real-time strategy game with helicopters)
```

Every app lives in its own folder under `apps/` and is reachable at `https://wagiminator.github.io/apps/<app-name>/`. Apps are plain HTML, CSS and JavaScript without a build step and run entirely in the browser. Browser games live in the same way under `games/<game-name>/` and are listed under "Games" on the start page. Magic Smoke, Odd Steps, All as Usual, Not Tired!, Nothing On Tonight and Well, We Should Be Going are native C++ games compiled to WebAssembly; `_tools/cpp-web/` builds them from the sources in the [PC-Games repository](https://github.com/wagiminator/PC-Games).

## Adding a new app

1. Copy `apps/_template/` to `apps/<app-name>/` (lower case, words separated by `-`).
2. Replace the placeholder name and description in `index.html` and write the app in `app.js` and `style.css`. The `<title>` is what search results show: the app's name, then " – " and a few words people would search for (e.g. "ESP32/ESP8266 Flasher – flash ESP32 and ESP8266 in the browser"). The description meta tag is the snippet under it.
3. Add an entry to the matching group of the "Web apps" list in `/index.html` (copy a neighbouring `<li>` with its icon) and update the tool count and the group subtitle.
4. Make the preview image and the search engine data (with the local server running in the repository root, `python3 -m http.server 8123`):
   ```
   NODE_PATH=$(npm root -g) node _tools/share-images.js <app-name>
   python3 _tools/seo.py
   ```
   `seo.py` writes canonical URL, Open Graph/Twitter tags and JSON-LD (WebApplication, VideoGame, breadcrumbs) into every page between `<!-- seo -->` and `<!-- /seo -->`, and rewrites `sitemap.xml`. Run it again after changing a title or description. The same works for games.
5. Commit and push; GitHub Pages publishes the change within a minute or two.

Folders starting with `_` are not published by GitHub Pages (Jekyll), so the template and `_tools/` stay private.

## Apps

### C64 Disk Viewer

Turns a Commodore 64 disk image into a picture of the floppy disk. Every ring is a track (track 1 outside), every segment a sector, and every byte is drawn as eight radial stripes, one per bit. The picture can be downloaded as PNG (1024, 2048 or 4096 pixels, black or transparent background).

- Supports 35, 40 and 42 track images, with or without error info (174,848 to 206,114 bytes).
- Colors: file data green, BAM and directory blue, free sectors gray, read errors red, tracks without BAM yellow. Extra tracks 36 to 40 use a SpeedDOS or DolphinDOS BAM if one is found.
- Shows the directory in C64 style; selecting a file highlights its sectors.
- Files are read locally with the FileReader API; nothing is uploaded.

Code: `d64.js` parses and draws the image (no dependencies), `app.js` is the user interface.

### C64 Disk Editor

Edits Commodore 64 disk images: add and remove files, arrange the directory, add separator lines, defragment and save.

- Starts with an empty disk; New disk creates 35 or 40 track (SpeedDOS) images, Open loads an existing .d64 (35, 40 or 42 tracks).
- Add files by button or drag and drop; PC64 files (.P00, .S00, .U00) keep their C64 name. Files can be extracted again.
- New files are placed like the 1541 DOS does it: starting on the free track nearest to the directory track 18 where the whole file fits, then sector by sector with the chosen interleave (10 = 1541 standard).
- Directory: reorder by drag and drop, buttons or Alt+arrow keys; separator lines are DEL entries without data. Names can contain C64 graphics characters, the number of blocks shown for separators can be set freely.
- Defragment rewrites all PRG, SEQ and USR files so that each one lies on consecutive tracks next to the directory. REL files and used sectors that belong to no file (custom loaders, copy protection) stay where they are.
- Shows blocks free, directory usage, split files and a sector map of the whole disk. Undo and redo for every change.
- Saved images have no error info.

Code: `/assets/js/d64edit.js` is the disk library (no dependencies, also runs in Node.js), `app.js` is the user interface.

### C64 Disk Transfer

Reads, writes and formats real floppy disks in a 1541 or 1541-II drive through a [DiskBuddy64](https://github.com/wagiminator/C64-Collection/tree/master/C64_DiskBuddy64), [DiskMaster64](https://github.com/wagiminator/C64-Collection/tree/master/C64_DiskMaster64) or [DumpMaster64](https://github.com/wagiminator/C64-Collection/tree/master/C64_DumpMaster64) adapter.

- Uses the Web Serial API, which Chrome, Edge and Opera offer on desktop computers (not Firefox, Safari or iOS).
- The browser asks once which USB device to use (filtered to the adapters' USB ids). After that the app reconnects by itself, identifies the adapter by asking for its name and looks for drives 8 to 11, including the drive model.
- Read disk (optionally only sectors used in the BAM, error info for unreadable sectors), write disk (optionally with read-back verify), format disk (bump, demagnetize, verify) and read the directory. A sector map shows the progress; long operations can be stopped after the current track.
- A disk that was read can be downloaded or opened directly in the Disk Editor or Disk Viewer.
- Firmware update, as the adapters' `flash-firmware.py` does it: DiskBuddy64 and DumpMaster64 with the mode switch set to UPDI (their CH340 works as SerialUPDI programmer; flash, verify, fuses), DiskMaster64 through the CH552 USB bootloader (WebUSB; a connected DiskMaster64 is restarted in the bootloader by the command `b`). The current firmware of each adapter is built in; own BIN or HEX files can be flashed too.
- Not supported: the xu1541, which uses the OpenCBM USB protocol instead of a serial port.

Code: `adapter.js` is a port of the adapters' Python library (`software/pc/libs/adapter.py`) including both block transfer variants, `drivecode.js` contains the 6502 fast loaders that are uploaded into the drive, `app.js` is the user interface. The firmware update is in `/assets/js/c64-adapter-flash.js` and uses the programmers of the AVR Serial UPDI Programmer (`apps/serialupdi/updi.js`) and the WCH USB Programmer (`apps/chprog/`).

### C64 Tape Transfer

Reads cassettes from a Commodore Datasette into TAP files and writes TAP files back to tape through a [TapeBuddy64](https://github.com/wagiminator/C64-Collection/tree/master/C64_TapeBuddy64), [TapeDump64](https://github.com/wagiminator/C64-Collection/tree/master/C64_TapeDump64) (read only) or [DumpMaster64](https://github.com/wagiminator/C64-Collection/tree/master/C64_DumpMaster64). Opening, inspecting and optimizing TAP files also works without an adapter and in any browser.

- Uses the Web Serial API (Chrome, Edge, Opera on desktop). After the first connection the adapter is found and identified automatically.
- Pulse view: every pulse plotted by its length, live while reading and with a moving position mark while writing; zoom, drag and an overview of the whole tape. ROM loader pilot, header, data and damaged blocks are colored. Histogram of pulse lengths.
- Tape contents: files saved with the standard C64 ROM loader are decoded (name, type, addresses, size) and both copies are checked.
- Optimize (a subset of what [TAPClean](https://sourceforge.net/projects/tapclean/) does): remove glitches, join pauses, set ROM loader pulses to their ideal lengths, repair damaged ROM loader blocks from the other copy, and move the pulses of other loaders onto the centers of clearly separated length groups. Turbo loaders are not decoded individually.
- The Tapuino has no USB connection to a computer; TAP files prepared here can be copied to its SD card.
- Firmware update of the TapeBuddy64, TapeDump64 and DumpMaster64 with the mode switch set to UPDI, as `flash-firmware.py` does it (flash, verify, fuses); own BIN or HEX files can be flashed too.

Code: `/assets/js/tap.js` is the TAP library (no dependencies, also runs in Node.js), `tapeadapter.js` is a port of the adapters' Python tape scripts, `app.js` is the user interface. The firmware update is in `/assets/js/c64-adapter-flash.js` (with `apps/serialupdi/updi.js`).

### C64 Cartridge Builder

Builds cartridge images for the [64k/256k](https://github.com/wagiminator/C64-Collection/tree/master/C64_Cartridge_64k_256k) and [512k](https://github.com/wagiminator/C64-Collection/tree/master/C64_Cartridge_512k) Magic Desk cartridges from one or more PRG files. A JavaScript port of the Magic Desk Cartridge Generator by Žarko Živanov (`crtgen.py` v3.0 as included in the C64 Collection), GPL v3.

- EPROM sizes 64 KB (27C512), 128 KB (27C010), 256 KB (27C020), 512 KB (27C040) and 1 MB (27C080).
- Add PRG files (or PC64 .P00) by button or drag and drop; rename, set start addresses, reorder (drag and drop, buttons, Alt+arrow keys) and remove them. Up to 8 menus (F1/F3/F5/F7/F2/F4/F6/F8) with up to 62 programs each; a single program can start without a menu (Single PRG modification by Feandreu).
- Shows free space, used banks and the size of the menu area, warns about programs that load where the cartridge copy routine or the I/O area is, and previews the menu screen.
- Downloads a BIN file for the EPROM and a CRT file (Magic Desk, hardware type 19) for VICE and other emulators.
- Not covered: the simple 8k cartridge, which has no bank switching and needs ready-made 8 KB ROM images instead of PRG files.

Code: `cartgen.js` creates the image (no dependencies, also runs in Node.js), `menucode.js` contains the C64 menu programs (sources in `source/`), `preview.js` draws the menu preview, `app.js` is the user interface.

### C64 Emulator

A Commodore 64 (PAL) emulator written from scratch in plain JavaScript, no build step and no external libraries.

- 6510 CPU with all undocumented opcodes (passes Klaus Dormann's 6502 functional test), cycle-based VIC-II (bad lines, sprites with expansion, priorities and collisions, raster interrupts, border flip-flops, all graphics modes), two CIAs with timers and time-of-day clock, SID 6581/8580 with ADSR, ring modulation, sync and filter.
- Media: PRG, P00, D64 (35/40 tracks, with error bytes), G64, T64, TAP (version 0/1), CRT (normal 8K/16K/Ultimax, Ocean, Magic Desk, Fun Play, Super Games, System 3, Dinamic, Simons' BASIC, Epyx FastLoad, EasyFlash) and ZIP archives (several disks become a disk menu). Drop a file and it starts by itself.
- Links that start a program: `apps/c64-emulator/?file=<web address>` downloads the file (PRG, D64, CRT, TAP …) and starts it, e.g. from the README of a game repository. GitHub page links (`github.com/…/blob/…`) are turned into the raw file; other servers must allow cross-origin downloads (CORS).
- Real 1541 drive emulation (6502, both VIAs, GCR bit stream with SYNC and BYTE READY, stepper motor, writing) when the 1541 DOS ROM is loaded. Without it, a virtual drive is used: LOAD and SAVE go directly to the disk image, and the serial bus protocol, the command channel (`M-W`, `M-R`, `M-E`, `U3`-`U8`, status) and the DOS job queue are emulated in JavaScript, so drive code uploaded by a program runs on the emulated 1541 hardware and most drive-based fast loaders work. Changed disks can be downloaded as D64/G64.
- Datasette with PLAY/STOP/REWIND and motor control, for normal and turbo tapes. Programs in the standard KERNAL format are read from the TAP image at once; the tape then continues behind them, so turbo loaders read their data in real time.
- Keyboard mapped by character (type what you see), on-screen C64 keys, joystick on the numpad, the arrow keys or W/A/S/D, up to two gamepads, port swap, text pasting into the keyboard buffer.
- Sound through an AudioWorklet that also paces the emulation, fullscreen, warp mode, save/load state, sharp or smooth pixels, small border, and an option that keeps the screen saver off while the emulator runs.
- Monitor and debugger below the screen: break, step, step over, step out, next raster line, next frame and run to a selected line; breakpoints on addresses, memory reads and writes (also ranges) and raster lines, and optionally on IRQ, NMI, BRK and CPU jams. Disassembly with all undocumented opcodes and labels for the KERNAL jump table and the I/O registers, editable registers and flags, the stack with return addresses, memory with the C64 character set (editable), a VIC/CIA/SID overview, the last 4,096 executed instructions, and a VICE-style command line (`m`, `d`, `a`, `r`, `f`, `h`, `c`, `t`, `g`, `z`, `n`, `break`, `watch`, `save` and more). The checks around every instruction run only while the debugger is open.
- Sprite viewer: every sprite the VIC-II fetched in the last frame, also sprites reused further down the screen (multiplexing), with position, colours, mode and expansion; a collection of every different sprite image while a game runs; all 256 sprite slots of a VIC bank in hires or multicolour. Sprites (single, all collected or a whole bank) can be saved as PNG (1× to 8×, transparent), as raw 64-byte data or as assembler source.
- Character set viewer: the character sets the screen uses in this frame (also several, when a game switches them further down the screen) in the colours of the screen, with the characters in use marked and counted; any character set in memory or the character ROM in hires or multicolour. A character set or a single character can be saved as PNG, raw data, a .64c file with load address or assembler source.
- Music tools: record what the SID plays as a WAV file (also with the sound off), or rip the tune of the running program as a PSID file. The ripper follows the call stack of every SID write to find the play routine (the outermost subroutine that leads to all of them and does nothing else with the hardware), records what it executes, reads and writes and how often it is called, and saves the player memory right after a call together with a small init routine that restores the zero page, the SID registers and, for faster tunes, the CIA timer; the tune goes on from that moment.
- System ROMs: the free [MEGA65 Open ROMs](https://github.com/MEGA65/open-roms) (LGPL 3, in `roms/`) are built in. They run most games, but their BASIC is incomplete; a small bug in their serial output (`CIOUT`) is patched when they are loaded. The original KERNAL, BASIC, character and 1541 ROMs can be loaded once and are kept in the browser's IndexedDB; they are not part of this repository.

Code: `emu/cpu6502.js`, `emu/vic.js`, `emu/sid.js`, `emu/cia.js`, `emu/c64.js` (memory map, scheduler, fast loader), `emu/drive1541.js` (1541 with VIAs), `emu/media.js` (image formats, GCR), `emu/tape.js`, `emu/cart.js`, `emu/disasm.js` (disassembler and assembler); `app.js` is the user interface, `debugger.js` the monitor and debugger, `sprites.js` the sprite viewer, `charset.js` the character set viewer, `music.js` and `emu/sidrip.js` the WAV recorder and SID ripper. The emulator core also runs in Node.js.

### C64 SID Player

A player and analyser for C64 music (PSID and RSID files, versions 1 to 4), running the tunes on the C64 emulator core of the C64 Emulator app.

- PSID tunes are played like SIDPLAY does: the player calls their init and play routines on the screen interrupt (50/60 Hz) or the CIA timer. RSID tunes run in a full C64 environment (Open ROMs, CIAs, VIC-II) with their own interrupts, including BASIC programs. Tunes for two or three SIDs (PSID v3/v4) are supported; PAL and NTSC clocks, SID model 6581/8580 from the file or chosen by hand.
- A live oscilloscope for every voice (triggered on rising edges, about three periods wide), with note name, waveform, gate/sync/ring/test bits, pulse width, envelope level and ADSR; filter cutoff, resonance, mode and volume per chip.
- Keyboard view of the sounding notes, a tracker log with one row per play call (new notes, control register, ADSR, pulse width, filter), a register table that highlights changes, and a spectrum of the output.
- Mute and solo per voice (also for the WAV export), playlist with drag and drop, song selection, automatic advance after a set time, media keys, and WAV export of a chosen length.
- Includes "Blue Circuit", an original demo tune with its own small 6502 player (source and build script in `demo/`). No other music is part of the repository.

Code: `js/psid.js` (file format), `js/player.js` (machine, multi-SID routing, PSID driver, tick recording), `emu/` (CPU, VIC-II, CIAs and C64 core from the C64 Emulator; `sid.js` extended by single-voice outputs and muting), `app.js` (audio worklet, views, export).

### C64 SID Tracker

A tracker for composing music for the SID chip. The song runs as 6502 machine code on the C64 emulator core of the C64 SID Player, so what you hear in the browser is what the exported files play on a C64.

- Three voices with their own patterns (1–64 rows) and an order list of up to 100 positions with a pattern and a transpose per voice and a loop position; up to 128 patterns.
- Pattern editor with piano keys on the computer keyboard, hexadecimal entry for instrument, command and parameter, edit step, selection, copy, cut, paste, transpose, inserting and removing rows; an on-screen piano and keys for touch screens.
- Up to 31 instruments: ADSR with an envelope picture, hard restart, a wave program (waveform, sync, ring, test bit and a relative or fixed note for every frame, with stop or loop), pulse width with sweep between two limits, vibrato with delay, and the filter (low, band, high pass, resonance, cutoff, sweep).
- Commands: slide up and down, tone portamento, vibrato, attack/decay, sustain/release, waveform, arpeggio, pulse width, filter cutoff, resonance and type, volume, filter sweep, speed.
- Play the song, play from the cursor or loop one position; notes typed or played are heard right away. Changes made while the song plays are put in at the next row, and the sounding notes go on. Oscilloscope, mute and solo per voice; 6581 or 8580; 1–4 calls per frame.
- Export: PSID (.sid), the music with its load address (.prg, init and play address, no zero page used), a program to RUN on a C64 that plays the music from an interrupt, and WAV. Songs are kept in the browser and saved as JSON files. Includes the demo song "Harbour Lights".

Code: `driver/driver.asm` (the 6502 player, 64tass) and `driver/build.js` (assembles it twice and finds the bytes to relocate) make `js/driver.js`; `js/song.js` (song, file, undo), `js/build.js` (packed patterns, tables, relocation, .sid and .prg files), `js/engine.js` (audio, playing, notes from the keyboard, changes while playing, WAV), `js/demo.js` (instruments and demo song), `app.js` (user interface); `emu/`, `roms/`, `js/psid.js` and `js/player.js` come from the C64 SID Player.

### C64 Pixel Studio

A graphics editor for C64 programs: sprites, sprite objects, character sets, tiles, game levels and bitmaps in one project, with the colour rules of the VIC-II.

- Sprites: hires (24×21) and multicolour (12×21) with the shared multicolours, expand X/Y, up to 256 sprites; pen, line, rectangle, filled rectangle, ellipse, fill and colour picker with two mouse buttons, shift, flip, invert, copy and paste.
- Objects: several sprites on top of each other (for example a hires outline over a multicolour sprite, or a large figure made of four sprites), moved by mouse or keys, and frames for animations with a speed in screen frames; playback, the previous frame as onion skin, and the other sprites of the object shown while drawing one of them.
- Character set: 256 characters in hires or multicolour (colour per character, colours 8–15 multicolour like on the C64), shift, flip, rotate, invert, the C64 upper and lower case sets from the Open ROMs as a start, and a line of text to try them out.
- Tiles of 1×1 to 8×8 characters and a level (map) of up to 1024×1024 tiles, drawn with pen, line, rectangles and fill, with zoom, tile grid and the borders of C64 screens.
- Bitmaps: multicolour (160×200, background and three colours per 4×8 cell) and hires (320×200, two colours per 8×8 cell); painting keeps the limits of a cell (a new colour takes a free slot or replaces the least used one). The picture converter turns PNG, JPEG and other pictures into C64 bitmaps with fit, background, brightness, contrast and saturation, and no, ordered (Bayer) or error-diffusion (Floyd–Steinberg) dithering.
- Undo and redo for every change; the project is kept in the browser and saved as a JSON file.
- Export: sprites as raw data (64 bytes each, colour in byte 63), PRG with load address, SpritePad 1.x (.spd), assembler source and PNG; object tables as assembler source and frames as PNG; the character set as raw data, .64c with load address, colours, assembler source and PNG; tiles and levels as raw data (tile numbers, or screen codes and colours character by character), assembler source and PNG; bitmaps as Koala Painter (.koa), Art Studio (.aas), raw parts and PNG. Import reads the project, SpritePad 1.x, Koala and Art Studio pictures, pictures for the converter and raw data (sprites, characters, colours, tiles, level, with or without load address).

Code: `js/gfx.js` (C64 colours, pixel formats, bitmap colour rules), `js/model.js` (project, undo, project file), `js/editor.js` (pixel editor and tools), `js/formats.js` (file formats), `js/convert.js` (picture converter), `js/core.js` and `js/ui-*.js` (the views), `js/io.js` (export, import, converter dialog), `app.js` (tabs, keyboard); `roms/chargen.js` is the character ROM of the MEGA65 Open ROMs (LGPL-3.0).

### C64 Assembler

A 6502 assembler with an editor and a C64 next to it that runs the program.

- Editor: highlighting for instructions, undocumented opcodes, directives, labels, numbers and strings; line numbers, marks for errors and warnings, Tab and Shift+Tab to indent, auto-indent, Ctrl+/ to comment lines out; several files per project (`.include`) and binary files (`.binary`).
- Assembler (syntax close to 64tass): labels with or without colon, local labels (`_name`, `@name`), anonymous labels (`-`, `+`), constants, expressions with `<` and `>`, all 6502 addressing modes with zero page chosen by itself (`@w`/`@b` to force), the undocumented opcodes of the 6510, `.byte .word .text .screen .ascii .null .fill .align .basic .binary .include .if .elif .else .endif .macro .rept .for .logical .cpu .assert .error .warn`; several passes for labels defined later, a strict last pass with clear messages. It gives the same bytes as 64tass for the 6502 sources of this repository.
- The C64 (the core of the C64 Emulator, Open ROMs): Ctrl+Enter assembles and runs the program (RUN for a `.basic` line, else SYS), with screen, sound, keyboard and the number pad as joystick. Breakpoints by clicking a line number, pause, step, step over, step out; the source line of the PC is marked; registers, disassembly, memory, labels and listing in tabs.
- Quick reference in a floating window that stays open while typing: all instructions with addressing modes, opcodes, bytes, cycles and flags (and the undocumented opcodes); memory map, banking with $01, VIC-II banks, zero page and vectors; the KERNAL jump table with inputs and outputs; every register of the VIC-II, SID and both CIAs with the meaning of its bits, graphics modes and ADSR times; colours, PETSCII control codes, screen codes and the keyboard matrix; 17 code snippets (raster interrupts, joystick, sprites, sound, random numbers, bitmap mode, loading a file …) to insert. F1 looks up the word at the cursor (instruction, address, name or label); `+` inserts `NAME = $address`.
- Saves the program as .prg or .bin, labels for the VICE monitor, and the project as JSON; the project is kept in the browser. Five original examples (text, raster bars, a sprite, a tune, a scroller).

Code: `js/asm.js` (assembler), `js/editor.js` (code editor), `js/machine.js` (C64 with screen, sound, keyboard and debugger), `js/reference.js` (quick reference), `js/examples.js`, `app.js` (user interface); `emu/` and `roms/` are from the C64 Emulator.

### C64 Packer

Packs C64 programs in the browser. The result starts with RUN like the original, unpacks itself and starts the program.

- Two formats: the Exomizer 3 bit stream (protocol flags 39, packs smallest) and the TSCrunch byte format (unpacks fastest). Both are packed with an optimal parse; the TSCrunch packer is a port of the TSCrunch 1.3 encoder and gives the same bytes.
- Self-extracting PRG: a BASIC line SYS 2061, an unpacker that moves itself to $FC00 and the packed data right below it, unpacking in place with a safety check; programs up to $FBFF, also under the ROMs. Start with JMP to an address (a SYS line is found by itself) or with RUN for BASIC programs. Every result is unpacked on an emulated 6502 before saving, which also gives the unpack time.
- Packed data for own code: TSCrunch (like `tscrunch -p`), Exomizer raw forward and backwards (like `exomizer raw` and `exomizer raw -b`).
- Tape images (.tap) with a fast loader: a normal KERNAL file carries the loader in its header and starts it through the CHRIN vector after LOAD; the loader reads the program in turbo format (about 400 bytes per second) and starts it with JMP or RUN.
- A memory map shows where the program, the packed data and the unpacker are while unpacking.

Code: `js/tscrunch.js` and `js/exomizer.js` (the formats, packing and unpacking), `js/packer.js` (program analysis, in-place safety, self-extracting files, checks), `js/tap.js` (tape images), `js/cpu6502.js` (from the C64 Emulator), `app.js` (user interface); `asm/sfx.asm` (unpackers and start) and `asm/turbo.asm` (tape loader) for 64tass, built into `js/sfx.js` by `asm/build.js`. `js/LICENSE-tscrunch.txt` is the Apache 2.0 license of TSCrunch.

### Game Console Flasher

Flashes the games of the [CH32V003 Mini Game Console](https://github.com/wagiminator/CH32V003-GameConsole) through a WCH-LinkE (or compatible) connected to the console's PROG header (VCC, GND, DIO).

- Games: Tiny Invaders, Lander, Tris, Arkanoid, Pacman, Doom, Boulder, Bubble, Karate, Run and Shooter from the game console repository, and Tiny RPG by Sergey Smirnov ([CH32V003-TinyRPG](https://github.com/fatalists/CH32V003-TinyRPG)), each with a short description and two screenshots. The selected game is kept in the address (`#tiny_run`), so a game can be linked directly.
- The firmware binaries and screenshots are loaded from the repository of each game (branch main) at raw.githubusercontent.com, with the jsDelivr mirror as fallback, so new versions of the games show up without changing this app.
- The game is written and verified with the programmer of the WCH RISC-V Programmer; the app refuses to flash anything but a CH32V003. Needs Chrome, Edge or Opera on a desktop computer, with the same driver setup as the WCH RISC-V Programmer.

Code: `games.js` holds the list of games and loads the binaries, `app.js` is the user interface; `../rvprog/rvprog.js`, `../rvprog/tables.js` and `/assets/js/firmware.js` are shared with the WCH RISC-V Programmer.

### WCH RISC-V Programmer

Flashes WCH RISC-V microcontrollers through a WCH-LinkE (also WCH-LinkW, WCH-LinkB and compatible programmers). A JavaScript port of [rvprog](https://github.com/wagiminator/MCU-Flash-Tools) v1.12 (MIT License) using the WebUSB API.

- Chips: CH32V002-V007, CH32M007, CH32V103, CH32V203/205/208, CH32V303/305/307/317, CH32V406/407/467, CH32H415/416/417, CH32X033/035, CH32X305/315, CH32L103, CH32M103, CH32M030, CH641, CH643, CH645, CH565/569, CH571/573, CH581-585, CH591/592. Unknown packages of a known family are flashed with the family settings.
- Flash BIN and Intel HEX files (written and verified), read chip info, erase, unlock (remove read protection), unbrick (power-cycle erase), lock, PD7 as GPIO or reset pin (CH32V00x, CH32M007; the setting is kept when the read protection changes), and switch the WCH-Link between RISC-V and ARM mode.
- Needs Chrome, Edge or Opera on a desktop computer. Same driver setup as rvprog: WinUSB via Zadig on Windows, udev rules on Linux. After switching from ARM to RISC-V mode the browser asks once more for the device, as it appears with a new USB id.

Code: `rvprog.js` is the programmer, `/assets/js/firmware.js` reads BIN and HEX files, `tables.js` holds the flash loaders and chip tables taken from rvprog.py, `app.js` is the user interface.

### WCH USB Programmer

Flashes WCH microcontrollers over USB with their factory bootloader (version 2.x), without a programmer. A JavaScript port of [chprog](https://github.com/wagiminator/MCU-Flash-Tools) v2.6 (MIT License) using the WebUSB API.

- Chips: CH543-CH549, CH551-CH559, CH563-CH569, CH570-CH579, CH581-CH585, CH591/592, CH643, CH32F103/203/205/207/208, CH32V103/203/208/303/305/307/317, CH32X033/035, CH32L103. Unknown types of a known family are flashed with the family's default settings, as chprog does.
- Flash BIN and Intel HEX files: the code flash is erased, written and verified, then the chip restarts. Read-protected chips are unlocked first (as chprog does), which erases them. Connect and read chip info shows type, bootloader version, flash sizes and unique ID without changing anything.
- Needs Chrome, Edge or Opera on a desktop computer. Windows needs the WinUSB driver (Zadig; the libusb-win32 driver used by chprog does not work in browsers), Linux the udev rules from chprog.
- Firmware whose length is not a multiple of 8 is padded with 0xFF bytes (as chprog does).

Code: `chprog.js` is the programmer, `tables.js` holds the chip table taken from chprog.py, `app.js` is the user interface.

### PUYA ISP Programmer

Flashes PUYA PY32 microcontrollers through a USB-to-serial converter and the UART bootloader built into the chip. A JavaScript port of [puyaisp](https://github.com/wagiminator/MCU-Flash-Tools) v1.5 (MIT License) using the Web Serial API (115200 baud by default, 8E1) and, for chips with a USB HID bootloader, the WebHID API.

- Chips: PY32F002A/F003/F030 (bootloader PID 0x440), PY32F07x/F040 (PID 0x448) and PY32F403/F303 (PID 0x413); other PIDs can be flashed, but their option bytes are not read or changed. The PY32F002B and PY32L020 have no UART bootloader.
- Flash BIN and Intel HEX files to 0x08000000: the chip is erased, written, verified byte by byte and started. Optionally lock the chip and set the nRST pin as GPIO or RESET afterwards.
- Chip actions: read chip info (bootloader version, option bytes OPTR/SDKR/WRPR, read protection, nRST mode; the PY32F403/F303 has no configurable nRST pin), erase, unlock (removes the read protection and erases the chip), lock, nRST as GPIO or RESET, reset the option bytes.
- With a CH340X converter whose DTR and RTS lines are wired to BOOT0 and nRST, the bootloader is started and the chip reset automatically, using the same control-line sequence as puyaisp.
- Needs Chrome, Edge or Opera on a desktop computer.

Code: `puyaisp.js` is the programmer, `app.js` is the user interface; `/assets/js/serial-link.js` and `/assets/js/firmware.js` are shared with other apps.

### STM32 ISP Programmer

Flashes STM32 microcontrollers through a USB-to-serial converter and the factory UART bootloader (protocol of ST's AN3155). A JavaScript port of [stm32isp](https://github.com/wagiminator/MCU-Flash-Tools) v1.0 (MIT License) using the Web Serial API (115200 baud by default, 8E1; the bootloader detects the rate).

- Chips: the 71 lines of stm32isp: STM32C0 (C011/031/051/071/091/092), F0, F1 (low/medium/high/XL density, value and connectivity line), F2, F3, F4 (F401 to F479), F7, G0, G4, H5 (H503/563/573), H7 (H72x to H7B3), L0, L1 (all categories), L4 (L41x to L4Sx), L5, U5 (U535 to U5A9), WB and WL. The chip is recognized by the product ID of its bootloader, the flash size is read from the chip (if the register cannot be read, or the family has none, the largest member of the line is assumed).
- Flash BIN and Intel HEX files to 0x08000000: a locked chip is unlocked first, the chip is erased (mass erase; page by page on STM32L0/L1, which have no mass erase), padded to the programming width (8 bytes, 16 on H5/U5, 32 on H7), written in blocks of 256 bytes, verified byte by byte and started. Optionally lock the chip afterwards. On STM32C0/G0 the BOOT0 pin is enabled in the option bytes (nBOOT_SEL = 0) after flashing as stm32isp does (can be switched off).
- Chip actions: read chip info (bootloader version, product ID, commands, flash size, read protection, option bytes), erase, unlock (removes the read protection and erases the chip), lock (read protection level 1), read the flash into a BIN file, enable the BOOT0 pin (STM32C0/G0), remove the write protection.
- In addition to stm32isp, the Erase action on STM32L0/L1 erases all pages of the chip as read from its flash size register.
- With a converter whose RTS and DTR lines are wired to nRST and BOOT0, the bootloader is started and the chip reset automatically.
- Needs Chrome, Edge or Opera on a desktop computer.

Code: `stm32isp.js` is the programmer with the chip table, `app.js` is the user interface; `/assets/js/serial-link.js` and `/assets/js/firmware.js` are shared with other apps.

### SWD Programmer

Flashes STM32, PUYA PY32 and Microchip ATSAMD microcontrollers over SWD with a CMSIS-DAP (DAPLink, Raspberry Pi Debug Probe, WCH-LinkE in DAP mode …), ST-Link or SEGGER J-Link. A JavaScript port of [tinyOCD](https://github.com/wagiminator/MCU-Flash-Tools) v1.0 (MIT License) using the WebUSB API (CMSIS-DAP v2, ST-Link V2/V2-1/V3, J-Link) and the WebHID API (CMSIS-DAP v1). The flash memory is written by tinyOCD's generic flash loader, which runs in the RAM of the chip.

- Chips: the 81 STM32 lines of tinyOCD (C0, F0, F1, F2, F3, F4, F7, G0, G4, H5, H7, L0, L1, L4, L4+, L5, U0, U3, U5, WB, WBA, WL), PY32F002A/F003/F030, PY32F002B, PY32F071/F072 (and compatible, e.g. AIR001), ATSAMD09/10/11/20/21, ATSAMDA1, ATSAML21/22, ATSAMC20/21, ATSAMD51 and ATSAME51/53/54. The programmer is recognized from its USB descriptors, the chip from CPUID, DBGMCU_IDCODE or DSU DID; the flash size is read from the chip.
- Flash BIN and Intel HEX files (BIN files to 0x08000000 on STM32/PY32, to 0 on ATSAMD): a locked chip is unlocked first (can be switched off), the chip is erased, written, verified byte by byte, reset and started. Optionally enable the BOOT0 pin and lock the chip afterwards. Dual-bank chips (F1 XL, H7) are written bank by bank. A chip whose SWD pins are disabled is connected under reset (NRST).
- Chip actions: read chip info, erase, unlock (removes the read protection or the ATSAMD security bit and erases the chip), lock, enable the BOOT0 pin (option bytes nBOOT_SEL/nSWBOOT0/nBOOT1/BOOT_SEL as tinyOCD's `-B`), NRST pin as GPIO or reset pin (`-G`/`-R`), read the flash into a BIN file, SWD clock from 100 kHz to 8 MHz.
- In addition to tinyOCD: on ATSAMD chips with a bootloader protected by the BOOTPROT fuse (e.g. Arduino boards), firmware that starts after the bootloader (a HEX file, or a BIN file with the protected area empty) is written and verified around the bootloader instead of failing; the flash can be read into a file.
- Needs Chrome, Edge or Opera on a desktop computer. On Windows a J-Link needs the WinUSB driver (J-Link Configurator or Zadig); on Linux the udev rules shown in the app.

Code: `swd.js` holds the probes (CMSIS-DAP, ST-Link, J-Link), the target control, the flash drivers, the chip tables and the flash loader; `app.js` is the user interface; `/assets/js/firmware.js` is shared with other apps.

### AVR Serial UPDI Programmer

Programs all AVR microcontrollers with UPDI through a USB-to-serial converter on their UPDI pin (TXD and RXD joined through a 470 Ω to 1 kΩ resistor). A JavaScript port of [megaupdi](https://github.com/wagiminator/MCU-Flash-Tools) v1.0 (MIT License, based on TinyUPDI, pyupdi, pymcuprog and the serialupdi programmer of AVRDUDE) using the Web Serial API: double break at 300 baud, then UPDI at 230400 baud 8E2 (lower rates selectable).

- Chips: the 133 AVRs of megaupdi's device table, detected by their signature: tinyAVR 0/1/2-series (ATtiny202 to ATtiny3227), megaAVR 0-series (ATmega808 to ATmega4809), AVR DA (also DA-S), DB, DD, DU, EA, EB, EC, LA and SD. The NVM controller variant is taken from the System Information Block (P:0 with 16-bit addresses, P:2 to P:6 with 24-bit addresses).
- Flash BIN and Intel HEX files: chip erase, page or word writes as the NVM controller needs, verify. EEPROM and fuse sections in HEX files (0x810000 and up) are skipped with a note. EEPROM, user row, boot row and the lock bits of the AVR Dx/Ex/Lx/Sx are not programmed; high-voltage UPDI activation is not supported.
- Clock: chooses the 16 or 20 MHz oscillator (fuse OSCCFG) for every frequency megaupdi's `-t` accepts (oscillator divided by 1, 2, 4, 6, 8, 10, 12, 16, 24, 32, 48 or 64) on the families that select it by fuse (tinyAVR, megaAVR 0, AVR EA, EB, LA); only the oscillator bits of the fuse are changed.
- Fuses: reads and shows the fuses of the detected family with their meaning, writes and verifies the changed ones. Settings that turn the UPDI pin into a normal pin, lock the chip (LOCKBIT) or change PDICFG need a confirmation. Fuses and clock can be written together with the firmware.
- Read chip info shows type, family, signature, flash and page size, NVM controller, revision and (tinyAVR, megaAVR 0) serial number. Erase chip also unlocks a locked chip.
- Needs Chrome, Edge or Opera on a desktop computer.

Code: `updi.js` is the programmer with the device table, `app.js` is the user interface; `/assets/js/serial-link.js` and `/assets/js/firmware.js` are shared with other apps.

### AVR ISP Programmer

Programs classic AVR microcontrollers over ISP with a USBasp or a USBtinyISP. A JavaScript port of the relevant parts of [avrdude](https://github.com/avrdudes/avrdude) 8.3 (`usbasp.c`, `usbtiny.c`, and the memory algorithms of `avr.c`, `update.c` and `main.c`) using the WebUSB API. Because it is derived from avrdude, the files of this app (`apps/avrisp/`) are licensed under the GNU General Public License v2.0 or later.

- Chips: the 175 AVRs of avrdude.conf with ISP and paged flash (ATtiny, ATmega, AT90, ATA…), detected by their signature; chips that share a signature can be chosen. Not supported: TPI chips (ATtiny4/5/9/10/20/40), AVRs without paged flash (AT90S, ATtiny12/15/22, AT89S51/52) and UPDI/PDI chips.
- Flash BIN and Intel HEX files like `avrdude -U flash:w:file`: chip erase, paged write of all pages with data (partly used pages are filled with the chip's content), verify of every byte from the file. Trailing 0xFF bytes are skipped as avrdude does. Unlike avrdude, files larger than the flash are refused instead of being cut off silently.
- Chip erase, reading signature, fuses, lock bits and calibration.
- Fuse editor: every fuse and lock byte of the chip with its bit fields and their meanings (from avrdude's avrintel.c), factory defaults, writes like `avrdude -U lfuse:w:0x..:m` with read-back and verify. Settings that disable the reset pin, enable debugWIRE, select an external clock or lock the chip need a confirmation.
- ISP clock: USBasp SCK from 500 Hz to 3 MHz or automatic, USBtinyISP SCK period from 1 to 250 µs (like `-B`).
- Needs Chrome, Edge or Opera on a desktop computer; on Windows the programmer needs the WinUSB driver (Zadig), on Linux a udev rule.

Code: `avrisp.js` is the programmer, `parts.js` holds the part data generated from avrdude.conf, `fusebits.js` the fuse fields generated from avrintel.c, `app.js` is the user interface.

### ESP32/ESP8266 Flasher

Flashes Espressif chips through the serial download mode in their ROM, like `esptool --no-stub write-flash`, using the Web Serial API. Written after the serial protocol of esptool and [esptool-js](https://github.com/espressif/esptool-js) (Apache-2.0); no code is uploaded to the chip.

- Chips: ESP8266, ESP32, ESP32-S2, -S3, -C2, -C3, -C5, -C6, -C61, -H2 and -P4, detected from the security info (chip ID) or the magic register.
- Several BIN files at once (bootloader, partition table, boot_app0, program, or one merged image); the addresses are guessed from the file names and contents and can be edited. The bootloader address follows the chip (0x1000 on ESP32/S2, 0x2000 on C5/P4, 0x0 otherwise), and the program goes to 0x0 on the ESP8266. Files are checked for overlaps, flash size and chip type (from the image header).
- Each file is written in 1 KB blocks with checksums and verified with the MD5 sum the ROM computes (not on the ESP8266, whose ROM cannot do it). The ESP8266 erase-size bug is worked around as esptool does.
- Chip info: type, MAC address, JEDEC ID and size of the flash, secure boot and flash encryption. Erase the whole flash, restart the chip.
- Auto-reset into download mode with the DTR/RTS sequences of esptool, for converters with the usual two-transistor circuit and for the USB-Serial/JTAG port; or by hand. After connecting at 115200 baud the rate is switched (up to 2 Mbaud, not on the ESP8266 and the USB ports).

Code: `esp.js` is the protocol (SLIP, commands, chip table, MD5), `app.js` is the user interface; `/assets/js/serial-link.js` is shared with other apps.

### RP2040/RP2350 Programmer

Flashes the Raspberry Pi RP2040 and RP2350 over USB in BOOTSEL mode through the PICOBOOT interface of their boot ROM, as [picotool](https://github.com/raspberrypi/picotool) (BSD-3-Clause) does, using the WebUSB API.

- UF2, BIN (at a chosen offset) and Intel HEX files. UF2 files are checked against the chip (family IDs RP2040, RP2350 Arm/RISC-V, absolute, data); for universal UF2 files the image for the connected chip is taken, and the RP2350-E10 workaround block is skipped. Only the 4 KB sectors the file uses are erased; every byte is read back.
- Chip info: RP2040 or RP2350 with package, revision, chip ID, available cores, secure boot and debug state, flash size (from the address mirror, like picotool), and the binary info of the program on the chip (name, version, build date, SDK, board, pins). The binary info of a file is shown before flashing.
- Erase the whole flash, read it into a BIN or UF2 file, start the program (reboot), and restart a running board into BOOTSEL mode with the 1200 baud signal on its serial port.
- Needs Chrome, Edge or Opera on a desktop computer. On Windows the RP2040 needs the WinUSB driver for “RP2 Boot (Interface 1)” (Zadig); the RP2350 needs none. On Linux a udev rule for vendor 2e8a.

Code: `picoboot.js` is the protocol with the UF2 and binary info readers, `app.js` is the user interface; `/assets/js/firmware.js` reads HEX files.

### STC ISP Programmer

Flashes STC 8051 microcontrollers through a USB-to-serial converter and their serial bootloader. A JavaScript port of the STC10/11/12, STC15 and STC8 protocols of [stcgal](https://github.com/grigorig/stcgal) (MIT License) using the Web Serial API (2400 baud handshake, 8E1).

- Chips: STC10/11/12 (stc12 and stc12b protocols), STC15 (incl. IAP15/IRC15), STC8A/8F, STC8A8K-D, STC8H and STC8G; the model is identified from its ID in the model database of stcgal (`models.js`, 1,138 models). STC89/90, STC12C2052, the older STC15F10x/20x and the STC32 are recognised but not supported.
- Flash BIN and Intel HEX files: frequency trimming of the internal RC oscillator to the chosen clock (or the one set before), baud rate switch, erase, write in blocks, then the option bytes as the chip reported them with the new trim value. Chips running from a crystal keep it.
- Chip info: model, flash and EEPROM sizes, clock, bootloader version, wake-up timer, reference voltage, manufacturing date, option bytes and UID. Erase the chip.
- Power cycling by hand (the bootloader listens only after power-up) or through DTR or RTS of the converter switching the supply.

Code: `stc.js` is the programmer, `models.js` the model table generated from stcgal's models.py, `app.js` is the user interface; `/assets/js/serial-link.js` and `/assets/js/firmware.js` are shared with other apps.

### XGecu Memory Programmer

Reads, writes and verifies EPROMs, EEPROMs and flash memory with the XGecu TL866A, TL866CS, TL866II+ and T48 universal programmers. A JavaScript port of [tinyPro](https://github.com/wagiminator/MCU-Flash-Tools) v1.0, itself a port of the relevant parts of [minipro](https://gitlab.com/DavidGriffith/minipro) (programmer protocols of `tl866a.c`, `tl866iiplus.c` and `t48.c`, memory algorithms of `main.c`), using the WebUSB API. Because it is derived from minipro, the files of this app (`apps/tinypro/`) are licensed under the GNU General Public License v3.0 or later.

- Chips: all memory chips of minipro's infoic.xml (22,183 names for the TL866II+/T48, 12,735 for the TL866A/CS): parallel EPROMs, EEPROMs and flash, SPI flash, I2C and Microwire EEPROMs, DataFlash, FWH/LPC flash. Chips only supported by some programmers are marked. Not supported: MCUs, PLDs/GALs, logic tests, SRAM tests, NAND, ICSP and the T56 (which needs FPGA algorithm files).
- The programmer is detected from its system info (model, firmware with an update warning, T48 supply voltage). The chip is chosen with a search field with suggestions (part of the name, or `*`/`?` wildcards); an SPI flash is detected by its JEDEC ID (8 pin, then 16 pin), with the compatible names to choose from. The chip ID is checked when the chip has one (can be ignored).
- Shows how the chip goes into the ZIF socket: DIP chips at the top of the socket, next to the lever, with pin 1 in socket pin 1 (drawing with the socket pins used), package-to-DIP adapters for SOIC/SOP/TSSOP/WSON… and PLCC, and the XGecu adapter for TSOP/SOP44/SOP56 chips (checked on the TL866A/CS and TL866II+, as minipro does).
- Read (BIN file), write BIN or Intel HEX files (erase first if electrically erasable, padding to the write block with the blank value, verify-while-write status, then verify), verify, blank check, erase, write protection off before / on after writing, code or data memory.
- Needs Chrome, Edge or Opera on a desktop computer. On Windows the TL866II+ and T48 work with the XGecu driver, the TL866A/CS needs WinUSB (Zadig); on Linux the udev rules shown in the app.

Code: `tinypro.js` holds the programmer protocols, the memory operations and the chip database functions, `chips.js` the chip database (gzip and base64, generated from minipro's infoic.xml as in tinypro.py), `app.js` is the user interface; `/assets/js/firmware.js` is shared with other apps.

### Hex Editor

View and edit firmware files in the browser; nothing is uploaded.

- Formats: raw binary (at a chosen address), Intel HEX (all record types, checksums checked), Motorola S-record (S1–S3, start address), UF2 (with family ID) and ELF (32 and 64 bit, little and big endian). The format is detected from the content.
- ELF: the image shows the file bytes of the loadable segments at their load addresses (LMA), exactly as `objcopy -O binary/ihex` writes them, with sections (address, load address, size, flags) and symbols (functions and objects, clickable, underlined in the bytes, shown as `<symbol+offset>` in the status line). The *File* view shows the ELF file itself; both views change the same bytes, and *ELF (changed)* saves the patched file.
- Hex view with virtual scrolling (files of many MB), 8/16/32 bytes per row, a heading row per region with the gap before it, changed bytes marked. Overwrite in hex or text, selection with mouse or Shift+keys, undo/redo, fill the selection with a byte pattern, copy and paste as hex or text.
- Append a binary file as a new region, right after the last byte or at a chosen address (for example a bootloader, data or a second program), and save the combined image as HEX, BIN, S-record or UF2.
- Go to an address or a symbol; find hex bytes (with `??` wildcards) or text, forwards and backwards.
- Data inspector at the cursor: 8 to 64-bit integers, float, double, little or big endian, text, and the symbol a 32-bit value points to.
- Checksums of the selection or the saved regions: CRC-32, CRC-16/CCITT-FALSE, CRC-16/MODBUS, CRC-8, 8 and 32-bit sums, two's complement, XOR, SHA-256.
- Saving as binary (gaps filled), Intel HEX (16 or 32 bytes per line, with start address), S-record, UF2 (256-byte blocks, family for RP2040, RP2350, SAMD, ESP32, STM32, nRF52) or the changed ELF; only the ticked regions or only the selection.

Code: `js/formats.js` (readers and writers), `js/grid.js` (hex view and editing), `app.js` (user interface). No dependencies.

### Serial Terminal

Talks to a microcontroller through a USB-to-serial converter (CH340, CP210x, FTDI, PL2303) or a USB CDC device using the Web Serial API.

- Connection: baud rate (common rates to choose from or any value from 50 to 4,000,000), data bits, parity, stop bits and RTS/CTS flow control. Changing a setting while connected reopens the port. Known converters are named by their USB IDs.
- Control lines: DTR and RTS switches and a reset pulse for Arduino-style (DTR) and ESP32-style (RTS/DTR) auto reset circuits.
- Display: UTF-8 text (CR, LF and CR+LF start a new line, other control characters are shown by name, ANSI color codes are removed) or hex dump with ASCII column, optional timestamps, sent data in a different color. Switching the view redraws the received data. Keeps the last 10,000 lines; Save downloads them as a text file, Clear (Ctrl+L) empties the terminal.
- Send line: text with a selectable line ending (none, LF, CR, CR+LF) or hex bytes, Enter sends, ↑/↓ recall the last 50 sent lines.
- Settings and the send history are remembered in the browser. Needs Chrome, Edge or Opera on a desktop computer.

Code: `app.js` (no dependencies).

### USB Oscilloscope

An oscilloscope for the cheap two-channel USB scopes of the Hantek 6022 family over WebUSB (Chrome, Edge, Opera on the desktop): Hantek 6022BE and 6022BL, Hantek DSO-6021, Voltcraft DSO-2020 and (untested) SainSmart DDS120, with a simulator for trying it without a scope.

- Device: the scopes have a Cypress FX2 without firmware of its own; the open source firmware of [Hantek6022API](https://github.com/Ho-Ro/Hantek6022API) by Ho-Ro (also used by OpenHantek6022) is loaded into its RAM at every connect, after which the scope comes back as "OpenHantek" device. The firmware files in `fw/` are built from its source (GPL-3, licence texts and notes in `fw/`). Offsets and gains from the EEPROM of the scope are used; zero offsets of all ranges can be measured again and are kept in the browser.
- Acquisition: 20 mV … 5 V/div (probe 1× or 10×), DC/AC coupling (AC on the DDS120 and on modified Hantek scopes), 1 µs … 1 s/div; the sample rate follows the time base (up to 30 MS/s with one channel, 15 MS/s with two) or is chosen by hand. From 100 ms/div the display rolls.
- Trigger: software trigger with hysteresis and sub-sample placement on either channel, rising or falling, Auto, Normal and Single; level and trigger point can be dragged on the screen, as can the zero lines.
- Screen: 10 × 8 divisions, black or white background, min–max drawing for dense data and dots for single samples, over-range warning, two time cursors with ΔT, 1/ΔT and the voltages at the cursors, XY mode, spectrum (Hann window, dBV, peak frequency) of one channel with a selectable range.
- Measurements per channel: frequency, period, duty cycle, Vpp, minimum, maximum, mean, RMS and AC RMS. Auto set finds V/div, time/div and the trigger level.
- Files: the screen as CSV (time and volts) and as PNG.

Code: `js/hantek.js` (WebUSB, firmware upload, vendor requests, EEPROM, simulator), `js/scope.js` (acquisition, trigger, roll mode, measurements, FFT), `js/display.js` (screen), `app.js` (user interface). No dependencies.

### Signal Analyzer

A logic analyzer and simple oscilloscope in the browser for hardware that costs a few euros, with protocol decoders.

- Raspberry Pi Pico with the [sigrok-pico](https://github.com/pico-coder/sigrok-pico) firmware over Web Serial (the protocol of the raspberrypi-pico driver of libsigrok): up to 21 digital channels (GP2–GP22) and 3 analog inputs, sample rates from 5 kS/s to 120 MS/s into the Pico's memory, run-length coded transfer, streaming mode for triggered captures, check of the byte count.
- CH32X033 development board with its logic analyzer firmware (Development-Boards repository), which speaks the same protocol: 8 channels on PA0–PA7, sample rates of 48 MHz divided by an integer up to 4 MS/s (faster, the DMA of the CH32X033 misses samples), found by its USB ID (16C0:27DD) next to the Pico. Firmware that answers the extra command `n` with channel names (comma-separated, one per channel) gets its channels named and offers every channel count, so decoders find their lines by name.
- FX2 logic analyzers (the "24 MHz 8 channel" Saleae Logic clones with 0925:3881, Cypress FX2 boards with 04b4:8613 and 16 channels, sigrok fx2grok) over WebUSB: the app loads the [fx2lafw](https://sigrok.org/wiki/Fx2lafw) firmware into the chip as sigrok does (built from source, version 0.1.7, GPL; `apps/signal-analyzer/fw/`), then streams 20 kS/s to 24 MS/s (16 channels up to 12 MS/s) with up to 32 transfers in flight and warns when the computer could not keep up.
- Sound card over Web Audio: one or two analog channels at 44.1 to 192 kHz from any audio input.
- Trigger on a digital edge or level or an analog level crossing, with 0 to 75 % of the samples before the trigger; single captures or repeated ones like an oscilloscope.
- Waveform view for up to 100 million samples (block summaries for fast drawing): zoom with wheel, pinch or keys, pan by dragging, overview bar, time ruler relative to the trigger, two cursors that snap to edges with time difference and frequency, pulse width, period, frequency and duty cycle under the pointer. Channels can be renamed, recoloured (resistor colour code) and hidden; an analog channel becomes a digital one with a threshold and hysteresis.
- Decoders: UART (auto baud rate, 5–9 data bits, parity, stop bits, inverted, text lines), I²C (start, repeated start, stop, 7/8-bit addresses, ACK/NACK, transfers), SPI (modes 0–3, 4–32 bit words, chip select), 1-Wire (reset, presence, ROM commands including Search ROM, ROM codes, DS18B20 functions), WS2812/SK6812 (GRB, RGB, GRBW, RGBW with colour swatches), IR remote controls (NEC, Samsung, Sony SIRC 12/15/20, Philips RC-5; raw 38 kHz carrier is removed) and the C64 serial bus (IEC: LISTEN/TALK/OPEN/CLOSE/DATA under ATN, EOI, turnaround, file names, DOS commands with M-W/M-R/M-E and status on channel 15, LOAD address, missing devices and unacknowledged bytes). Results as rows in the view and as a filterable list; tested with captures from sigrok-dumps.
- Files: sigrok sessions (.sr, read and write, for PulseView and sigrok-cli), VCD and CSV (read and write), decoded data as text, the view as PNG. Eight generated demo signals.

Code: `js/capture.js` (data model and block summaries), `js/view.js` (waveform canvas), `js/sources.js` (Pico, FX2, sound card, trigger), `js/decoders.js`, `js/files.js` (ZIP, .sr, VCD, CSV), `js/demo.js`, `app.js` (user interface); no dependencies.

### Power Profiler

A web app for the Nordic Power Profiler Kit II (PPK2) over Web Serial (Chrome, Edge, Opera on the desktop), with a simulator for trying it without the kit.

- Device: source meter (0.8–5 V, power output on/off) or ampere meter mode; the calibration of the kit is read from its metadata and applied to every sample (ranges, offsets, gains, with the usual smoothing after range switches); lost samples are found by the sample counter and shown.
- Recording: 100 000 samples per second, or 10 000 … 10 per second as averages for long recordings (hours); a limit for the length with the memory it needs. Samples are kept in chunks with a pyramid of block summaries (min, max, sum, count and the logic bits), so any stretch is summed up at once.
- Chart: current as min–max band with the average line, linear or logarithmic; the logic inputs D0–D7 below; live view of the last seconds, zoom from hours down to single 10 µs samples, selection by dragging, overview bar.
- Statistics of the visible part and of the selection: duration, average, minimum, maximum, charge (C and mAh), energy; battery runtime for a capacity.
- Trigger: current above or below a level, or a logic input rising or falling; single (stops) or repeated, with window length and pre-trigger part.
- Files: recordings saved and opened as `.pprec` (gzip), CSV export of the selection or the visible part.
- Protocol: commands for metadata (0x19), mode (0x11), voltage (0x0D), power output (0x0C), start/stop (0x06/0x07); samples are 32-bit words with 14-bit ADC value, range, 6-bit counter and the 8 logic bits. Written after the open source PPK2 libraries; not an official Nordic tool.

Code: `js/ppk2.js` (Web Serial, protocol, calibration, simulator), `js/store.js` (recording with summaries), `js/chart.js` (chart), `app.js` (user interface). No dependencies.

### Power Analyzer

The control program for the [ATtiny814 Power Analyzer](https://github.com/wagiminator/ATtiny814-Power-Analyzer), an electronic load with two INA219 power sensors, in place of the Python/Tkinter program. Uses the Web Serial API (115200 baud, the text protocol of the firmware).

- Connection: finds the analyzer by its identification string and shows the firmware version. Live readings of both sensors (load side TEST-IN and supply side PWR-IN → PWR-OUT: voltage, current, power) a few times a second, and a constant current load to switch on and off.
- All test programs of the firmware with a wiring picture and the parameter limits of the firmware:
  - load test (voltage and power over current, maximum power, internal resistance)
  - voltage regulation (load steps, voltage range, load regulation)
  - efficiency test (efficiency over current, maximum efficiency)
  - low frequency ripple test
  - battery discharge (capacity, energy, duration; can be stopped)
  - long-term multimeter (energy, charge, minimum/maximum/average; can be stopped)
  - calibration, which works out the `ILCAL`/`ULCAL` factors from the readings of a multimeter
- Live chart with two value axes and a crosshair; measurements are kept in the browser, can be renamed, drawn on top of each other for comparison, saved as CSV (with a header) and as a picture with the results. CSV files of this app and of the Python program (tab separated, the test is recognized from the columns) can be opened.
- A simulated analyzer (a USB charger, a 12 V to 5 V converter and a lithium-ion cell behind the same firmware protocol) to try the app without hardware.

Code: `js/device.js` (serial line protocol and the simulator), `js/tests.js` (test programs and their results), `js/chart.js` (chart), `app.js` (user interface); no dependencies.

### Gerber Viewer

Shows the top and bottom side of a printed circuit board from its Gerber and drill files. Everything runs in the browser; no file is uploaded.

- Input: a ZIP archive (as exported by EasyEDA, KiCad, Eagle, Altium and others) or the single Gerber and drill files, by file dialog or drag and drop. Layers are recognized by Gerber X2 file attributes, by the usual file extensions (GTL, GBL, GTS, GBS, GTO, GBO, GKO, GM1, DRL, …) and by common file names; the assignment of every file can be corrected by hand.
- Reads Gerber RS-274X (standard and macro apertures, arcs, regions, polarity, step and repeat) and Excellon drill files (inch and metric, zero suppression, slots). The board shape comes from the outline layer; without one, the extents of all layers are used.
- Looks: solder mask color as offered by JLCPCB (green, purple, red, yellow, blue, white, black), silkscreen white or black (chosen to match the mask color automatically), surface finish HASL (tin), ENIG (gold) or bare copper. Copper under the solder mask shows as lighter traces, holes are see-through, the bottom side is shown as seen from below.
- Download: each side as a PNG with a transparent background at 300, 600 or 1200 dpi (limited to about 50 megapixels).

Code: `gerber.js` reads ZIP archives, recognizes layers, parses Gerber and Excellon files and draws the board, `app.js` is the user interface (no dependencies).

### Gerber Panelizer

Puts several boards, or copies of one board, onto a panel and writes the Gerber and Excellon files of the panel as ZIP.

- Input: the Gerber ZIP of each board (or its single files) from KiCad, EasyEDA, Eagle, Altium and others; layers are found by name and Gerber X2 attributes, plated and non-plated drill files stay apart, inner layers of multilayer boards are kept. A demo board is built in.
- Arrangement: copies and rotation (0°, 90°, 180°, 270°) per board, boards per row, spacing.
- Separation: tabs across the milled gap between the boards and to the frame (width, number per edge), found automatically along facing edges and reaching into boards of any shape; mouse bites (hole, pitch, offset into the board). Or V-score for rectangular boards: score lines in a file of their own, optionally on the outline layer as well.
- Frame: rails at top and bottom, left and right or all round, with three fiducials (copper dot and mask opening) and four non-plated tooling holes.
- Output: every command of the source files moved and rotated (apertures turned, aperture macros instantiated in mm and turned, arcs, regions, polarity, step and repeat), written as Gerber X2 in mm (`.GTL`, `.GBL`, `.GTS`, `.GBS`, `.GTO`, `.GBO`, `.GTP`, `.GBP`, `.G1`…, `.GKO`), Excellon for plated and non-plated holes and slots. The milling outline is the boundary of boards, tabs and frame.
- Preview: the panel is drawn from the generated files, read back with the parser of the Gerber Viewer; top or bottom, solder mask colour; warnings for boards without tab, rails too narrow, V-score with shaped boards.

Code: `js/panel.js` (reading Gerber commands, layout, tabs, mouse bites, outline, writers), `js/demo.js` (demo board), `app.js` (user interface); reading and drawing by `../gerber-viewer/gerber.js`. No other dependencies.

### Interactive BOM

A helper for soldering a board by hand, in the spirit of InteractiveHtmlBom: the bill of materials next to a picture of the board drawn from its Gerber files. Everything runs in the browser; no file is uploaded.

- Input: Gerber ZIP (or single Gerber and drill files), BOM (EasyEDA .tsv in UTF-16 or UTF-8, KiCad .csv, JLCPCB .csv) and pick-and-place file (EasyEDA, JLCPCB CPL, KiCad .pos/.csv, Eagle .mnt; mm, mil and inch), by file dialog or drag and drop. Designator ranges like `C5-C7` are expanded; a pick-and-place file whose origin does not match the Gerber files is moved onto the board.
- GitHub: a repository name (or link) is searched for Gerber ZIP, BOM and CPL files, which are matched by folder and file name; repositories with several boards offer a choice. `?repo=wagiminator/CH552-USB-OLED` (and `&board=`) opens a project directly.
- Parts list: filter, order (BOM, small parts first, most parts first, by designator), hide placed lines, LCSC part numbers as links. Choosing a line lights up its parts on the board and dims the rest; the view switches to the side the parts are on. Clicking a part on the board selects its line. Ticked lines and the progress are kept in the browser for each board.
- Board: top and bottom side (the bottom as seen from below), solder mask colour, designators, marks for placed parts, zoom and pan with wheel, drag and pinch.
- Teach mode for boards without a pick-and-place file: the app asks for one part after the other, the click snaps to the middle of the part's pads (found on the solder mask layer), with skip, undo and forget. The taught positions are kept in the browser and can be saved as a JLCPCB-style CPL file to put next to the BOM, where the GitHub loader finds it.
- Keys: ↑/↓ choose the line, Space ticks it, N next open line, T/B side, +/−/F zoom, Esc leaves the teach mode.
- Pick-and-place data for the boards of these projects comes with the app (`js/cpl-data.js`, 198 boards, made from the EasyEDA projects). It is found by the EasyEDA id in the Gerber header, so it is used for boards loaded from GitHub and for Gerber ZIPs opened from the computer. It also lists the boards of each repository, which the app uses when the GitHub API does not answer (rate limit).
- Download: the Gerber ZIP (the original, or a new ZIP of single files), the BOM and the positions as CPL file (JLCPCB format, with the taught positions). *A4 sheet* makes a PDF for the workbench: the board picture of both sides with the parts numbered and coloured by BOM line, and the parts list with boxes to tick, in the chosen order; long lists go into two columns.

Code: `js/parts.js` (BOM and pick-and-place readers, CPL writer, part sizes, GitHub search), `js/board.js` (pad finder, snapping, board view), `js/export.js` (ZIP and PDF writer, A4 sheet), `app.js` (user interface); the board is drawn by `../gerber-viewer/gerber.js`. No other dependencies.

### Solder Paste Stencil

Makes a solder paste stencil to print yourself from the Gerber files of a board, as STL, or as SVG for laser cutters and cutting plotters. Complements the Interactive BOM for soldering by hand.

- Input: the Gerber ZIP or the single files (KiCad, EasyEDA, Eagle, Altium …): paste layer of the top or bottom side, board outline, drill files for the pins. A demo board is built in.
- Openings: the paste layer is drawn finely (up to 40 pixels per mm) and traced again as smooth outlines, so overlapping shapes, aperture macros and clear polarity all come out right; they can be made larger or smaller per side. Openings narrower than 0.25 mm and pieces of stencil that would fall out are pointed out.
- Plate: thickness and border, a cut corner as orientation mark; the bottom stencil is made as seen from the bottom.
- Frame: a pocket in the shape of the board (its outline grown by a gap) or a rectangle, as high as the board, so the board lies in the pocket and the plate flat on it.
- Pins: in holes chosen by clicking (mounting holes are chosen at first), a little thinner than the hole, with a chamfer.
- Output: a closed, consistently oriented triangle mesh (plate and frame one body, pins on top), as it is printed: plate on the bed, frame and pins upwards. Views from above (as on the board) and in 3D (WebGL).

Code: `js/stencil.js` (tracing, polygon triangulation after the earcut algorithm of Mapbox, meshes, STL and SVG writers), `js/view3d.js` (WebGL view), `app.js` (user interface); reading Gerber files by `../gerber-viewer/gerber.js`. No other dependencies.

### Display Converter

Turns pictures, icons, animations and fonts into the bytes of small displays, as C/C++ array, MicroPython (`bytearray`, `framebuf`) or binary file.

- Pictures: PNG, JPEG, GIF, WebP, BMP, SVG by file, drag and drop or paste; several files, the tiles of a sprite sheet or the frames of an animated GIF (ImageDecoder) become frames, with a frame player. Sizes of common displays (SSD1306/SH1106 OLEDs from 64 × 32 to 128 × 64, SSD1327, SSD1322, PCD8544, ST7565, e-paper, ST7735, ST7789, ILI9341, icon sizes) or any size; fit, fill or stretch, rotation, mirroring, smooth or pixel-exact scaling, background.
- Formats: monochrome (vertical bytes for SSD1306/SH1106/PCD8544 pages, horizontal bytes with bit 7 or bit 0 at the left for Adafruit GFX, u8g2 and XBM), 4-bit greyscale, RGB332, RGB565 (byte order, optionally as 16-bit words) and RGB888. Brightness, contrast, invert, threshold and dithering (Floyd–Steinberg, Atkinson, Sierra Lite, Bayer 4 × 4 and 8 × 8).
- Preview as the display looks (white, blue, yellow-blue and yellow OLED, green LCD, e-paper) with zoom and pixel grid; monochrome pixels can be set and cleared by hand. Arrays can be read back for a look or for editing.
- Fonts: installed fonts or TTF/OTF/WOFF files, size, bold, italic, threshold; ASCII, Latin-1 or an own selection of characters. Output as fixed-width font (cell size from the font or set by hand, vertical or horizontal bytes, first/last or a table of the characters) or as Adafruit GFX font (bitmaps, glyph table, `GFXfont`). Sample text and all characters in the preview, with pixel editing.

Code: `js/convert.js` (scaling, dithering, byte layouts), `js/font.js` (drawing the characters), `js/export.js` (C, MicroPython, Adafruit GFX), `app.js` (user interface). No dependencies.

### Electronics Calculators

Small calculators for building the boards, in four groups (tabs); every calculator has its own link (`#feedback`, `#uart`, …), the values are kept in the browser, values can be typed as `4k7`, `100n`, `2u2`.

- Regulators and chargers: feedback divider of adjustable regulators with a chip list (MT3608, SX1308, SD8942, MP1584, MP2307, LM2596, LM2577, XL6009, MC34063, LM317, AMS1117) and the nearest resistor pairs of a series; it replaces the former MT3608 SEPIC calculator (`#mt3608`, the old address redirects). Charge current resistor of TP4056, TP4054/LTC4054, MCP73831, CN3058E and IP2312; heat and junction temperature of linear regulators; battery runtime with sleep current and charge time.
- Resistors and LEDs: LED series resistor (with power and package), current sense resistor of LED drivers (TPS61169, PT4115), voltage divider with ADC reading, nearest values and series/parallel pairs of the E6 … E96 series, colour code (4 and 5 bands, both ways, with picture) and SMD codes (3-digit, 4-digit, EIA-96, R notation, both ways).
- MCU timing: UART register values and baud rate error for classic AVR (UBRR, U2X), tinyAVR 0/1/2 and AVR Dx (BAUD, CLK2X), CH32V/CH32X/STM32/PY32 (BRR) and CH55x (TH1/SBAUD1), with a table of the common baud rates; prescaler and top value for timer and PWM frequencies (AVR Timer0/1/2, ATtiny85 Timer1, TCA0/TCB, CH32 timers, CH55x Timer 2) with error and PWM resolution; clock cycles and time.
- PCB and converters: trace width, resistance and voltage drop after IPC-2221, via current and number of vias, clearance for a voltage (IPC-2221 table 6-1), and duty cycle, inductor, peak currents and capacitors of buck, boost and SEPIC converters (with switching frequencies of common chips).

Code: `app.js` (no dependencies).

## Games

### X-Fathom

Underwater shoot'em-up as a homage to the Amiga classic X-Out (Rainbow Arts, 1990), the successor of X-Abyss. Amiga-style pixel art (one sprite pixel = two screen pixels, few colours per sprite), a sampled soundtrack in the style of late-80s tracker music, sampled sound effects and voice announcements.

- Eight stages with two parallax layers, rock textures and scenery each, and eight bosses whose eyes and cores follow your ship; the deep zone (stages 5–8) has faster enemies from every side and fixed obstacles.
- Trading post with an alien trader between the stages: four ship classes (Sprat, Marlin, Manta, Orca) with different speed, armour, damage and room for one to three satellites, four main weapons with four power levels, missiles, depth charges, rear and side guns, shield, armour, turbo, nova bombs, repairs and extra ships.
- Satellite bay: place the satellites freely around the ship with mouse, keyboard or gamepad; in flight the custom layout is one of six formations.
- Options for music, sound, voice, sampled or synthesized soundtrack, scanlines and screen shake; keyboard, mouse and gamepad controls, fullscreen mode (F); top 10 highscore list stored in the browser.

Code: `js/world.js` (stages, ship classes, weapons, satellites, enemies, bosses), `js/deep.js` (deep zone), `js/gfx.js` (sprites, parallax backgrounds, terrain, particles), `js/deepgfx.js` (deep zone themes and obstacles), `js/assets.js` (bitmaps and loader), `js/audio.js` and `js/sfx.js` (music, effects and voices), `js/ui.js` (screens, trading post, satellite bay, HUD), `js/main.js` (loading, main loop, scanlines); images in `assets/spr` and `assets/bg`, music in `assets/music`; see `games/x-fathom/README.md`.

### Primordia 2

Vertical shoot'em-up as a homage to the Amiga classic Xenon 2 Megablast (The Bitmap Brothers, 1989), the successor of Primordia. Amiga-style pixel art in a chrome-and-bone look (one sprite pixel = two screen pixels), a sampled breakbeat, hip-house and acid-house soundtrack, sampled sound effects and voice announcements.

- Eight stages through the ages of evolution (Primeval Ocean, Fossil Depths, Spore Jungle, Bio Core, Ice Age, Ember Age, Machine Age, Star Seed), each in two halves with a trading post in between and a boss at the end; painted backgrounds with a parallax layer, textured rock walls, fixed obstacles in the later ages.
- Eight bosses made of several parts: tentacles, snapping jaws, claw arms, tusks, turning gun turrets and a sliding reactor hatch.
- Trading post with Krix, the trader, who speaks his lines: blaster with five levels, side and rear shots, cannon, laser, homing missiles, electro balls, drones, mines, zapper, rapid fire, speed and armour, health, smart bombs, overdrive and extra lives; add-ons can be sold back for half the price. The add-ons are mounted visibly on the ship.
- HUD in the screens of a biomechanical cockpit console left and right of the playfield.
- Options for music, sound, voice, sampled or synthesized soundtrack, scanlines and screen shake; keyboard, mouse and gamepad controls, fullscreen mode (F); top 10 highscore list stored in the browser.

Code: `js/world.js` (stages, ship, add-ons, enemies, obstacles, bosses), `js/deep.js` (later ages), `js/gfx.js` (sprites, parallax backgrounds, walls, particles), `js/deepgfx.js` (later ages themes and obstacles), `js/assets.js` (bitmaps, loader and HUD screen positions), `js/audio.js` and `js/sfx.js` (music, effects and voices), `js/ui.js` (screens, trading post, HUD), `js/main.js` (loading, main loop, scanlines); images in `assets/spr` and `assets/bg`, music in `assets/music`; see `games/primordia-2/README.md`.

### Kumite Crown

2D arcade fighting game as a homage to the 16-bit fighting games of the early 1990s such as Street Fighter II (Capcom, 1991). Unlike the other games it uses pixel-art sprites, stage pictures, music and voice recordings stored as files; the screen is 640x360 pixels and is scaled up without smoothing.

- Eight fighters with two special moves each: Tora (karate, Japan), Valka (Norse brawler, Norway), Ginga (capoeira, Brazil), Batu (wrestler, Mongolia), Mirae (pop idol and taekwondo, Korea), Frida (ice princess, Sweden), Serafina (Venetian femme fatale, Italy) and Xenth (alien, origin unknown).
- Light and heavy punches and kicks, high, low and overhead attacks, blocking, throws, cancels into specials, hit stop, combo counter with damage scaling, knockdowns and dizzy.
- Eight stages with parallax layers, a cheering crowd, a raster-scrolled perspective floor and weather, each with its own soundtrack.
- Arcade mode against all other fighters and a final shadow of your own fighter, with score, bonuses and continues; versus mode for two players; CPU opponent with three difficulty levels.
- Announcer and fighter voices, punch, kick and impact sounds.
- Keyboard for two players, gamepad and touch controls, fullscreen mode (F), optional scanlines.

Code: `js/fighters.js` (fighters, moves, stages), `js/fighter.js` (state machine, motion commands, attacks, specials, throws), `js/fight.js` (rounds, hits, projectiles, effects, camera, HUD), `js/cpu.js` (CPU opponent), `js/stage.js` (parallax and raster floor), `js/audio.js` (images, music, effects and voices), `js/ui.js` (screens), `js/main.js` (main loop and scaling); see `games/kumite-crown/README.md`.

### X-Abyss

Not listed on the start page any more since X-Fathom took its place, but still playable at `games/x-abyss/`.

Underwater shoot'em-up as a homage to the Amiga classic X-Out (Rainbow Arts, 1990). All graphics are drawn by code, music and sound effects are synthesized with the Web Audio API.

- Eight stages, each with its own boss, and a shipyard between the stages. The first zone has Coral Shelf, Wreck Graveyard, Magma Vents and The Hive. The much harder deep zone has Trench Gate, Crystal Caverns, Frozen Rift and Abyss Core, with multi-layer parallax scrolling, faster and tougher enemies from every side, fixed obstacles and its own dark techno soundtrack. The shipyard offers four main weapons with four power levels, satellites with five formations, homing missiles, depth charges, rear and side guns, shield, armour, turbo engine, nova bombs, repairs and extra ships.
- Large particle explosions with shock waves, debris, smoke and bubbles; tracker-style soundtrack.
- Short voice announcements for power-ups, bosses and the end of a stage (Web Speech API, can be switched off).
- Keyboard, mouse and gamepad controls, fullscreen mode (F).
- Top 10 highscore list stored in the browser; entering a name is optional.

Code: `js/world.js` (stages, weapons, enemies, obstacles, bosses), `js/deep.js` (deep zone stages, enemies and bosses), `js/gfx.js` (sprites, backgrounds, particles), `js/deepgfx.js` (deep zone graphics), `js/audio.js` (music and sound), `js/ui.js` (screens, shipyard, HUD), `js/main.js` (main loop); see `games/x-abyss/README.md`.

### Primordia

Not listed on the start page any more since Primordia 2 took its place, but still playable at `games/primordia/`.

Vertical shoot'em-up as a homage to the Amiga classic Xenon 2 (The Bitmap Brothers, 1989). All graphics are drawn by code, music and sound effects are synthesized with the Web Audio API.

- Eight stages through the ages of evolution, each in two halves with a trading post in between and a boss at the end. The early ages are Primeval Ocean, Fossil Depths, Spore Jungle and Bio Core. The much harder later ages are Ice Age, Ember Age, Machine Age and Star Seed, with four parallax layers, faster and tougher enemies from the sides and from behind, fixed obstacles and their own synthwave and dark-synth soundtrack.
- Many add-ons that fire at the same time: blaster with five levels, side and rear shots, cannon, laser, homing missiles, electro balls, drones, mines, zapper, rapid fire, speed and armour; plus health, smart bombs, overdrive and extra lives. Add-ons can be sold back for half the price.
- Parallax scrolling with detailed backgrounds and walls, large particle explosions; breakbeat-style soundtrack.
- Short voice announcements for power-ups, bosses and the end of a stage (Web Speech API, can be switched off).
- Keyboard, mouse and gamepad controls, fullscreen mode (F).
- Top 10 highscore list stored in the browser; entering a name is optional.

Code: `js/world.js` (stages, ship, add-ons, enemies, obstacles, bosses), `js/deep.js` (later ages: stages, enemies and bosses), `js/gfx.js` (sprites, parallax layers, particles), `js/deepgfx.js` (later ages graphics), `js/audio.js` (music and sound), `js/ui.js` (screens, trading post, HUD), `js/main.js` (main loop); see `games/primordia/README.md`.

### Sunset Highway

Pseudo-3D arcade road racer as a homage to the 1986 arcade classic Out Run. The road is drawn by code; the convertible, the traffic, the roadside scenery, the landscape panoramas and the pictures are pixel art in the style of the mid-80s arcade racers, with a sampled radio soundtrack, sampled engine and effects and voices.

- Five rows of stages with a fork at the end of each: keep left or right to choose the next landscape. 15 stages in ten landscapes at day, sunset or night, and five different goals with their own little ending.
- Curves, hills, traffic, checkpoints with extended time, a time limit and a route map; the cars turn with the road and show their flanks, the convertible leans into the steering.
- Two gears with automatic or manual gearbox; three sampled radio stations to choose from at the dashboard (the synthesized tunes remain as an option), an engine sound that follows the revs.
- A driver and a passenger who comment on the drive (spoken and in speech bubbles) and get thrown out of the car in a crash; an announcer for start, checkpoints, goal and game over.
- Options for music, sound, voices, soundtrack, gearbox and scanlines; keyboard, mouse and gamepad controls (analog steering and triggers), fullscreen mode (F).
- Top 10 highscore list stored in the browser; entering a name is optional.

Code: `js/race.js` (route, track, pseudo-3D renderer, physics, traffic, the car and its passengers), `js/gfx.js` (sprites, landscapes, sky), `js/assets.js` (bitmaps and loader), `js/audio.js` and `js/sfx.js` (radio, engine, effects and voices), `js/ui.js` (screens, HUD, route map, goal scenes), `js/main.js` (loading, main loop, scanlines); images in `assets/spr` and `assets/bg`, music in `assets/music`; see `games/sunset-highway/README.md`.

### Well, We Should Be Going

An homage to the PC classic Plants vs. Zombies (2009), with voices. It is late, and nobody is leaving: guests stroll across the floor towards the best seats, and you put household remedies in their way until they are tired enough to go home by themselves.

- Six parties with 31 evenings: a garden party, an eightieth birthday, Christmas Eve, New Year's Eve on the roof, a castle and a coffee parlour between here and the hereafter, each with a rule of its own and an open end.
- Twenty-two guests with excuses of their own, and last guests who do not find the door.
- Thirteen remedies, among them holiday slides, a niece with a recorder, a yawning grandpa and a cuckoo clock; eight of them fit on the table, and there is one taxi per evening.
- The music says goodbye every eight bars and cannot leave either; with every guest who goes, the band gets smaller.
- Mouse, keyboard, touch and gamepad controls, fullscreen mode (F); progress is saved in the browser.
- The native C++ game from the PC-Games repository, compiled to WebAssembly.

See `games/should-be-going/README.md`.

### Garden Siege

Not listed on the start page any more since Well, We Should Be Going took its place, but still playable at `games/garden-siege/`.

Tower-defense garden game as a homage to the PC classic Plants vs. Zombies (PopCap Games, 2009). High-resolution painted sprites and backgrounds; the zombies are cut-out figures on a skeleton (moving jaw, knees and elbows by inverse kinematics) that shuffle, chew and hold their doors, newspapers, flags and ladders in their hands. Music and sound effects are synthesized with the Web Audio API; names and artwork are original.

- Adventure with 50 levels in five areas (Front Yard, Night Yard, Backyard Pool, Foggy Pool, Rooftop), special levels, conveyor-belt levels and the final fight against Dr. Zed and his robot.
- 48 plants (shooters, catapults, mushrooms that sleep by day, water and roof plants, instant-use plants and shop upgrades such as the Corn Cannon) and 29 zombie types, from the Walker to the Gargantuar with its Imp, with the rules of the original: sun, recharge, lawn mowers, huge waves, armour, screen doors, graves, ice trails, fog and the roof slope.
- 18 mini-games, Vasebreaker and "I, Zombie" puzzles, Survival in every area (normal, hard, endless with a Top 10 list), an almanac and a shop for seed slots, upgrades, pool and roof cleaners.
- Tracker-style soundtrack, sound effects and short voice announcements (Web Speech API, can be switched off).
- Mouse and touch, keyboard and gamepad controls, fullscreen mode (F); progress is saved in the browser.

Code: `js/plants.js` (plants), `js/zombies.js` (zombies and boss), `js/levels.js` (areas, levels, modes, waves, save game), `js/game.js` (board, rules, special modes), `js/draw.js` (vector drawing helpers), `js/gfx.js` (sprites, plant animation, backgrounds, boss), `js/rig.js` (zombie skeleton and poses), `js/sprites.js` and `assets/` (sprite atlas and backgrounds), `js/audio.js` (music, sound and voice), `js/ui.js` (screens), `js/db.js` (database of all systems), `js/main.js` (main loop); see `games/garden-siege/README.md`.

### Deep Diner

Comic underwater eat-and-grow game in the spirit of Feeding Frenzy. High-resolution painted sprites for the fish, the hazards, the sea floors, plants, the wreck, the icebergs and the start screen; the fish are drawn from parts so their tails wag and their mouths open. Water, light rays and caustics are drawn at runtime, music and sounds are synthesized with the Web Audio API.

- Five worlds with two levels each (Coral Reef, Kelp Forest, Sunken Ship, Frozen Sea, The Abyss).
- Eat smaller fish, avoid bigger ones and grow through three sizes; eat quickly in a row for a Feeding Frenzy.
- Many animated creatures from guppies to orcas, plus jellyfish, sea mines, oysters with pearls and a clawed frog that darts up from the sea floor for air or a small fish; a fully grown diner can catch it while it swims for big points.
- Spoken comments (Web Speech API, can be switched off), a song for every world.
- Mouse, keyboard and gamepad controls, fullscreen mode (F).
- Highscore list stored in the browser; entering a name is optional.

See `games/deep-diner/README.md`.

### Not Tired!

An homage to the arcade classic Bubble Bobble (1986) for one or two players, with voices. Two dormice cannot stop yawning, and yawning is catching: send the monster children of a whole house to sleep in snore bubbles, pop the bubbles, and they plop into bed.

- A hundred rooms on eight floors with trampolines, a toy train, soap on the floor, boards that keep time with the music, fans, little gravity and a dark attic.
- Ten kinds of children, each with an excuse of its own, and eight big ones.
- Two players on one computer or tablet: yawns that meet become a giant yawn, you can stand on each other's heads and hug each other awake.
- Pillow fights and dream rain in between, sixty dreams to collect, three stars in every room.
- The music falls asleep as well: with every child in bed an instrument goes quiet, and the sleepers snore in tune.
- Keyboard, touch and gamepad controls, fullscreen mode (F); progress is saved in the browser.
- The native C++ game from the PC-Games repository, compiled to WebAssembly.

See `games/not-tired/README.md`.

### Bubble Puff

Not listed on the start page any more since Not Tired! took its place, but still playable at `games/bubble-puff/`.

Cute bubble-blowing platform game in the spirit of Bubble Bobble. High-resolution painted sprites for the dragon (walking, jumping, blinking, blowing), the monsters (two-pose walk, flap and hop animations, red when angry), King Grumble, fruit, power-ups and shots, plus a painted start screen. Playfield and backgrounds are drawn at runtime, music and sounds are synthesized with the Web Audio API.

- 16 rounds in six areas, each with its own layouts, tiles, background and enemies, and a final battle against King Grumble.
- Two-player co-op on one keyboard or with two gamepads: a green and a blue dragon, shared score, own lives.
- Trap monsters in bubbles and pop them for chain reactions, fruit and EXTEND letters; ride on bubbles and fall through the floor to the top.
- Power-ups, a hurry-up timer and a skull ghost for dawdlers.
- Spoken comments (can be switched off); an original main theme in C64 style (three-voice chip synth with pulse-width modulation, arpeggio chords and filtered bass with drums).
- Keyboard, mouse and gamepad controls, fullscreen mode (F).
- Highscore list stored in the browser; entering a name is optional.

See `games/bubble-puff/README.md`.

### Magic Smoke

Logic puzzle in the spirit of Minesweeper, played on circuit boards: find the faulty parts without letting their smoke out. The neighbours of a part are not the ones nearby but those at the other ends of its traces. Painted workbench and devices, music for guitar, flute and accordion that is played live in the browser.

- Five orders from customers with peculiar devices, from the doorbell to the synthesizer, up to three stars each; LEDs that only know green and red, and diodes that look in one direction only.
- Every board can be solved by thinking; the hint button explains the next step and what follows from it.
- A board of the day that is the same for everybody, with days in a row, and new boards without end in three sizes with best times.
- Mouse, keyboard, touch (hold a part for the red tape) and gamepad controls, fullscreen mode (F); results are saved in the browser.
- The native C++ game from the PC-Games repository, compiled to WebAssembly.

See `games/magic-smoke/README.md`.

### Runway Rush

Not listed on the start page any more since Magic Smoke took its place, but still playable at `games/runway-rush/`.

Comic airport time-management game in the spirit of Airport Mania: First Flight. High-resolution painted planes with faces, buildings, icons, three airports and a painted start screen; runways and taxiways are drawn at runtime, music and sounds are synthesized with the Web Audio API.

- Twelve days at three airports (Meadow Field, Sunny Sands, Snowpeak Airport) that grow from day to day: fuel station, more gates, repair hangar, a second runway.
- Click a plane, then where it should go: runway, gate, fuel station, repair hangar and the runway again to take off; orders can be given ahead and runways and stations take a queue.
- Planes lose their hearts while they wait; colour-match bonus at the gates, combos for quick commands, goal and expert score per day, three tries.
- Airport shop with five upgrades, spoken comments (can be switched off), a song for every airport.
- Mouse, keyboard and gamepad controls (keyboard and gamepad move a pointer), fullscreen mode (F).
- Highscore list stored in the browser; entering a name is optional.

See `games/runway-rush/README.md`.

### Dino Haven

Isometric dinosaur park builder in the spirit of Jurassic Park: Operation Genesis. High-resolution painted buildings, plants, dinosaurs, guests and staff in one 2:1 isometric projection, a painted start screen, live animated water and beaches. A film orchestra plays the music live in the browser: quiet in the park, dramatic when a storm hits or a dinosaur breaks out.

- Campaign of eight islands with their own goals and twelve months each; every island brings new species and buildings. Sandbox mode with three island sizes, starting money up to unlimited and switchable rules.
- 24 prehistoric species from Gallimimus and Iguanodon to Diplodocus, Therizinosaurus and Giganotosaurus, with Permian creatures such as Gorgonopsid and Scutosaurus, each with its own needs for food, water, space, cover and herd; unhappy animals attack the fences and break out.
- An almanac with a painting, real data and facts for every species.
- DNA research with fossil expeditions, a hatchery, rangers, cleaners, vets and security staff, storms, illnesses, visiting travel writers and donors.
- Guests arrive by ferry and use twelve shops and attractions, from burger grill and playground to fossil exhibition, petting zoo and adventure village.
- Separate save slots for campaign and sandbox with monthly autosave; overlays for fences, animal comfort and guest mood.

See `games/dino-haven/README.md`.

### Deep Time Hunter

First-person 3D dinosaur hunting game in the spirit of Carnivores: Dinosaur Hunter. three.js (WebGL 2) with terrain, live water, sky and fog, swaying instanced plants and shadows; the animals are skinned and animated, with skeletons built after published measurements and a foot solver that keeps the feet planted.

- A walkable lodge of the time-travel agency Tempora Expeditions: map table, armoury, radio, archive, trophy hall with bronze statuettes and the time chamber.
- Hell Creek, 66 million years ago, with Edmontosaurus, Triceratops, Pachycephalosaurus, Ankylosaurus and Tyrannosaurus rex; ten assignments – photographs, clean kills, stalking, trophy sizes, long shots, darting and tissue samples – and new species as the scanner discovers them.
- Money, stars and ranks; bolt-action rifle, double rifle, dart rifle and camera, binoculars with range finder, scanner, calls, tree stand, flares and more. Fines for animals the agency has not released.
- Free hunt with chosen animals and time of day, and a sandbox with everything.
- Saving in the browser with export and import; music and sounds with distance reverb.

See `games/deep-time-hunter/README.md`.

### Helix Diver

Side-scrolling shoot 'em up in the spirit of D.N.A. Warrior (1989): a submarine shrunk to eight micrometres is injected into the body of the inventor of the HELIX nanites, to stop the rogue code Patch Zero before it reaches her brain stem. Amiga-style pixel art with parallax layers, and a soundtrack from a three-voice synthesizer in the style of the C64's SID chip.

- Eight stages – bloodstream, heart, lungs, liver, gut, lymph node, bone marrow and brain – each with its own creatures, mechanics, music and boss: a beating heart, valves that close the vessel in rhythm, breathing airways, peristaltic waves, swelling walls, struts of bone and nerve impulses.
- Creatures that behave like the body's own: bacteria that divide, phages that cling to the hull, cells that swallow the sub, antibodies that stick, and friendly gut flora that eat enemy shots.
- Supply capsule between the stages with four sub classes, weapons and nanobots to place freely around the hull; an ending with pictures, voices and credits.

See `games/helix-diver/README.md`.

### Break Turn

Arcade dogfights of the Second World War in 3D, the browser edition of the native game from the [PC-Games repository](https://github.com/wagiminator/PC-Games). No story, no missions, no take-off: choose nation, aircraft, enemies, wingmen, landscape and time of day, and the fight begins.

- 25 aircraft from five nations with their own speed, thrust, turning, roll, firepower and toughness; any nation can fight any other.
- Cockpit view with an instrument board of its own for every aircraft, and a chase view with a large gun sight.
- One to twelve enemies, up to eleven wingmen that take orders, four levels; after being shot down you carry on in the aircraft of a wingman.
- Channel coast, Norwegian fjords and the Ardennes in winter at four times of day.
- Radio calls in the language of each nation with English subtitles, five pieces of music, mouse, keyboard and gamepad controls, fullscreen (F11).

Code: made with Godot 4.6.2 and exported for the web (WebGL 2, single-threaded); `page.js` (loading, music, full screen, mouse), `engine/` and `data/` (engine, game and one file per aircraft, nation and landscape, compressed), `source/` (changes to the native game and the build script); see `games/break-turn/README.md`.

### Bedside Manor

Isometric hospital management game in the spirit of Theme Hospital: seven hospitals, each bigger and harder than the last, are turned into homes for the strangely ailing. Painted comic look; every doctor, nurse, cook, receptionist and handyman visibly works, patients walk, sit, eat, sleep and queue, every machine has its own animation, with announcements over the tannoy.

- Draw rooms and place their equipment yourself – desk, couch, scanner, cubicles – and decorate with plants, benches, radiators and drinks machines; GP's office, examination room, Brain-o-Scope, pharmacy, psychiatry, Sunlamp Studio, Snoot Shrinker, Thaw-o-Matic, Bubble Spa, Spin Doctor, Gravity Lab, Repaint Shop, two more diagnosis machines, ward and operating theatre, cafeteria, training room, toilets, staff room and a Research Lab that invents locked rooms and better treatments – 21 kinds of rooms.
- Hire doctors, surgeons, nurses, cooks, receptionists and handymen in several looks; they tire, lose morale, ask for pay rises, learn on courses or in class and rise from junior doctor to consultant. Bank loans, prices, a casebook with a price for every ailment, a guessing and break policy, yearly awards.
- Faxes bring emergencies, visiting dignitaries, epidemics to declare or cover up and earthquakes; 31 odd ailments from Polka Pox to Swallowed Alarm Clock and Topsy-Turvy; three difficulty levels.
- Sandbox mode with free choice of hospital size, starting money, patient stream, research and how often each kind of event happens.

See `games/bedside-manor/README.md`.

### DREAMHOP

Cute and cheeky comic jump-and-run as a homage to the 8- and 16-bit classics, above all The Great Giana Sisters (1987), with hand-drawn graphics, painted parallax scenery, a title picture, a story told in pictures and an ending. The heroine Lulu, all inhabitants of her dreams, levels, graphics and music are original.

- Fifteen hand-made levels in five worlds on a patchwork quilt, each with an idea of its own: a hill that wakes up, a stampede of sheep, windmill sails, a cave without light, a mine cart ride, diving, icing slides with loops, a giant rolling candy ball, rising strawberry milk, blocks that swap with every jump, gravity upside down, a clockwork, moon hops, a flight on a pillow and a castle full of tricks. All of it was checked with the game's own rules: every star, gem and ledge can be reached.
- 24 kinds of animated enemies and five big bosses: Grumpy Toadstool, Mole King Rockbert, the Bubblegum Blob, Jolly Jack and The Nightmare.
- Blanket cape for gliding, star wand, dream bubble and more; three sleeping stars in every level, secret rooms, beanstalks and rabbit holes.
- A track for every level in seamless loops, sampled sound effects and voices; optional scanlines.
- Keyboard, mouse and gamepad controls, fullscreen mode (F). Levels already reached can be chosen on the map.
- Top 10 highscore list stored in the browser; entering a name is optional.

Code: `js/core.js` (rules, movement), `js/things.js` (items, contraptions, enemies), `js/bosses.js` (bosses), `js/levels.js` (level builder, levels), `js/gfx.js` (sprites, particles, scenery), `js/game.js` (camera, picture), `js/audio.js`, `js/music.js` and `js/sfx.js` (sound), `js/ui.js` (screens, HUD), `js/main.js` (main loop); see `games/dreamhop/README.md`.

### Odd Steps

Rhythm game turned upside down: something enormous listens below the desert and learns how you walk, so whoever keeps time gets eaten. Painted deserts and figures that are bent on a grid in every frame, music that has no beat on purpose, played live in the browser.

- One button, one step: only the pause between two steps counts. Rings in the sand show what the listener expects from your last pauses and your habits.
- Eight crossings with rules of their own – booming sand, a feast with treacherously good music, quicksand, a sandstorm, a canyon that answers, a goat that comes along – and a last one where everything is the other way round.
- An open desert without end, a desert of the day that is the same for everybody, three levels of difficulty, and three ways to play: with rings, with rings that only flash up, or by ear alone.
- Keyboard, mouse, touch and gamepad controls, fullscreen mode (F); results are saved in the browser.
- The native C++ game from the PC-Games repository, compiled to WebAssembly.

See `games/odd-steps/README.md`.

### Feather Frenzy

Not listed on the start page any more since Odd Steps took its place, but still playable at `games/feather-frenzy/`.

Grouse-shooting arcade game as a homage to the PC classic Moorhuhn (Witan Entertainment / Phenomedia, 1999), with eight different hunting grounds instead of one. All graphics are drawn by code, music and sound effects are synthesized with the Web Audio API; names and artwork are original.

- Eight levels (Highland Moor, Sunny Farmyard, Deep Pine Forest, Silver Lake, Castle Ruins, Snowy Valley, Autumn Village, Moonlit Moor), each a panorama three screens wide with three parallax layers; move the crosshair to the screen edge to scroll.
- 90 seconds per round and a shotgun with 8 shells (right click to reload). Far grouse are worth 25 points, middle ones 10, near ones 5; grouse peeking out of hiding places, a huge grouse flying past the camera, golden grouse, a plane with a banner, a balloon with a parachuting grouse, a rowing boat, ski gondolas and shooting stars give extra points.
- Hidden bonus targets in every level (windmill, signpost, scarecrow, weathervane, tractor, beehive, lighthouse, banners, a suit of armour, snowmen, church bell and clock, pumpkins …), trees that flush out grouse, animals that cost points when hit, falling snow and leaves, and a night level lit only by your lamp.
- A goal score unlocks the next level; a Top 10 high score table per level with name entry.
- Tracker-style soundtrack for every level, sound effects and short voice announcements (Web Speech API, can be switched off).
- Mouse and touch, keyboard and gamepad controls, fullscreen mode (F); progress and scores are saved in the browser.

Code: `js/scenes.js` (levels, layers, props), `js/birds.js` (grouse, animals and other sprites), `js/game.js` (round, shooting, scoring, HUD), `js/draw.js` (drawing and landscape helpers), `js/audio.js` (music, sound and voice), `js/ui.js` (screens), `js/db.js` (database of all systems), `js/main.js` (main loop); see `games/feather-frenzy/README.md`.

### All as Usual

Spot-the-difference game played from the other side, with voices: hang from the window frame with one endlessly long arm, swap the golden egg for a potato and the general for a walrus, and hope that nobody notices. Everybody only remembers what they saw last, so small steps lead far.

- Four homes whose owners see badly in a way of their own: short-sighted, with a parrot that tells on you, in the dark, or without glasses.
- 32 treasures and 64 stand-ins; how alike two things look is measured on the pictures themselves.
- A band plays as long as the gramophone is there; afterwards the burglar has to make the music himself.
- An order of the day that is the same for everybody, a catalogue to fill, three levels of difficulty and a finale.
- Mouse, keyboard, touch and gamepad controls, fullscreen mode (F); results are saved in the browser.
- The native C++ game from the PC-Games repository, compiled to WebAssembly.

See `games/all-as-usual/README.md`.

### Mossling March

Not listed on the start page any more since All as Usual took its place, but still playable at `games/mossling-march/`.

Puzzle game as a homage to the classic Lemmings (DMA Design / Psygnosis, 1991). Little round moss sprites with a sprout on their heads march out of a hollow log and walk straight on; give them jobs so that enough of them reach the round door. All graphics are drawn by code, music and sound effects are synthesized with the Web Audio API; names, characters and levels are original.

- Eight jobs, each with a clear icon and label in the panel: climber, floater, bomber, blocker, builder (bridge), basher, miner and digger.
- Destructible terrain: every cell can be dug, bashed, mined or blown away – except steel; stone with arrows only gives way in their direction; long falls, water and lava are deadly.
- Twenty levels in four ratings with their own landscapes (meadow, forest, crystal caves, frost peaks); each level gives a number of mosslings, the share to bring home, a limited set of jobs, a release rate and a clock. A double click on the bomb button blows up everyone.
- Scrolling playfield with minimap, pause and fast forward, level previews, best result per level; completing a level unlocks the next.
- Tracker-style soundtrack for every landscape, sound effects and a few voice lines (Web Speech API, can be switched off).
- Mouse and touch, keyboard and gamepad controls, fullscreen mode (F); progress is saved in the browser.

Code: `js/terrain.js` (destructible terrain), `js/sprites.js` (mosslings, hatch and door), `js/game.js` (simulation and jobs), `js/levels.js` (levels), `js/play.js` (playfield, job panel, minimap, input), `js/draw.js` (drawing helpers and widgets), `js/audio.js` (music, sound and voice), `js/ui.js` (screens), `js/db.js` (database of all systems), `js/main.js` (main loop); see `games/mossling-march/README.md`.

### Mole Mayhem

Turn-based artillery game as a homage to the classic Worms (Team17, 1995). Teams of round, pink-nosed moles in coloured helmets fight on a crumbling island. All graphics are drawn by code, music and sound effects are synthesized with the Web Audio API; names and characters are original.

- Destructible islands generated from noise in four landscapes (meadow, desert, arctic, volcano) with caves, floating rocks, barrels and optional mines; every blast tears a crater and throws moles around; falls hurt and the sea is deadly.
- Two to four teams with two to six moles each, played by humans on one device or by computer players at three levels; a turn clock with a short retreat after firing, wind that changes every turn, crates with health or weapons, and sudden death with a rising sea.
- Seventeen weapons and tools: bazooka, homing missile, grenade, cluster bomb, shotgun, baseball bat, dynamite, mine, air strike, drill, blowtorch, girder, teleport, jetpack, grappling hook, skip turn and surrender.
- Computer players fly every possible shot with the game's own physics, weigh damage to rivals against damage to their own team and aim with a level-dependent error.
- Tracker-style soundtracks for every landscape and for sudden death, sound effects and short voice calls (Web Speech API, can be switched off).
- Keyboard, mouse, touch (on-screen buttons) and gamepad controls, zoom, drag the map to look around, fullscreen mode (F).

Code: `js/terrain.js` (island generator, textures, craters), `js/moles.js` (moles, weapons, objects), `js/game.js` (turns, physics, weapons, explosions), `js/ai.js` (computer players), `js/play.js` (camera, HUD, weapon menu, controls), `js/draw.js` (drawing helpers and widgets), `js/audio.js` (music, sound and voice), `js/ui.js` (screens), `js/db.js` (database of all systems), `js/main.js` (main loop); see `games/mole-mayhem/README.md`.

### Nothing On Tonight

A shooting gallery in the spirit of the PC classic Moorhuhn (1999) for people who cannot sleep, with voices. It is seven minutes past three in the morning, there is nothing on, and the only weapon in the house is the remote control.

- Eight programmes of a minute and a half, and none of them is like the others: wild concert grands in the steppe, a weather forecast with falling grannies, a tenor who dies in fourteen farewells, teleshopping where every hit makes two of it, an art gallery that repaints the whole picture, live from the moon on strings, a murder in the dining car, and the close of transmission.
- What is shot out of one programme turns up in the next.
- Five forbidden buttons: silent film, rewind, subtitles that fall on people, fast forward, and a picture in the picture.
- More than a hundred surprises to discover, and a hen that has no business here.
- Mouse, touch, keyboard and gamepad controls, fullscreen mode (F); the night is saved in the browser after every programme.
- The native C++ game from the PC-Games repository, compiled to WebAssembly.

See `games/nothing-on-tonight/README.md`.

### Pearl Panic

Not listed on the start page any more since Nothing On Tonight took its place, but still playable at `games/pearl-panic/`.

Marble-shooting puzzle game as a homage to the classic Zuma (PopCap, 2003). Chains of pearls roll along winding grooves towards a giant clam; Puff the pufferfish spits pearls into the chains, and three or more of the same colour pop. All graphics are drawn by code, music and sound effects are synthesized with the Web Audio API; names and characters are original.

- 20 levels in four worlds (Coral Reef, Kelp Forest, Sunken Ruins, The Abyss) with spirals, snakes, starfish swirls, square mazes and levels with two chains; later worlds bring more colours and faster chains.
- Chain reactions: when a gap closes with the same colour on both sides, the front part rolls back, and a new match counts as a combo; Puff only offers colours that are still on the board.
- Power pearls (slow down, reverse, sharp eye with a laser sight, blast), gold coins and an extra life every 10,000 points.
- Up to three stars per level (cleared, no life lost, ace time), clear, time and perfect bonuses; best scores and stars are saved in the browser, and every cleared level unlocks the next.
- Tracker-style soundtrack for every world, a fast tune when the chain gets close to the clam, sound effects and short voice calls (Web Speech API, can be switched off).
- Mouse, touch, keyboard and gamepad controls, fullscreen mode (F); every pearl colour also carries its own symbol.

Code: `js/levels.js` (track shapes, worlds, levels), `js/game.js` (chains, shots, matches, combos, power pearls), `js/sprites.js` (pearls, Puff, clam, backdrops, grooves), `js/play.js` (level screen, HUD, controls), `js/draw.js` (drawing helpers and widgets), `js/audio.js` (music, sound and voice), `js/ui.js` (screens), `js/db.js` (database of all systems), `js/main.js` (main loop); see `games/pearl-panic/README.md`.

### Traps & Manners

3D comedy of thieves and traps for one or two players in the spirit of Spy vs. Spy (First Star Software, 1984), the browser edition of the native game from the [PC-Games repository](https://github.com/wagiminator/PC-Games). A badger and a stoat plunder the same party on the same evening: search the furniture, hide the loot in the laundry hampers, leave surprises for the rival and keep your countenance in front of the guests.

- Eleven traps for furniture, doors and floors that push the victim from one into the next; long chains pay best.
- Guests, a butler and good manners: bows, slaps without witnesses, poisonous compliments with them, and a bar of suspicion.
- Four places (manor, ship, museum, train), five events, a treasure at eleven and a morning paper with the photos of the night.
- Two players on one screen with a split view, or alone against a rival with three levels; a season of four evenings and a rehearsal.
- Spoken butler and thieves, six pieces of music, keyboard, mouse and gamepad controls, fullscreen (F11).

Code: made with Godot 4.6.2 and exported for the web (WebGL 2, single-threaded); `page.js` (loading, music, full screen), `engine/` and `data/` (engine and game, compressed), `source/` (changes to the native game and the build script); see `games/traps-and-manners/README.md`.

### Woolly Wallop

Slingshot physics game as a homage to the slingshot games of the early smartphone era such as Angry Birds (Rovio, 2009). A flock of sheep strikes back: load a sheep into the slingshot, pull back and send it flying into the forts of the wolves; a level is won once every wolf is out. All graphics are drawn by code, music and sound effects are synthesized with the Web Audio API; names, characters and tunes are original.

- A small rigid-body physics engine of its own (boxes and circles, sequential impulses with warm starting, friction, bounce, sleeping bodies); towers sway, topple and collapse, and every impact deals damage according to its strength.
- Five kinds of sheep with tricks in flight: Woolly, Lambkins (split into three), Zoomer (burst of speed), Boomer (thunderclap) and the heavy Bruiser (stomp).
- Forts of ice, wood and stone, exploding firework crates, and pups, wolves and a tough alpha.
- 20 levels in four landscapes (Green Meadow, Autumn Woods, Snowy Peaks, Dusk Farm), each one solved by a test bot.
- Points for broken blocks, damage, wolves and every sheep left over, up to three stars per level; best scores and stars are saved in the browser, and every cleared level unlocks the next.
- Camera that shows the whole level while aiming and follows the flying sheep, a trajectory guide and the trail of the last shot.
- Tracker-style soundtrack for every landscape, bleating sheep and crashing blocks, short voice calls (Web Speech API, can be switched off).
- Mouse, touch, keyboard and gamepad controls, fullscreen mode (F).

Code: `js/physics.js` (rigid-body engine), `js/levels.js` (materials, sheep and wolves, landscapes, levels), `js/game.js` (slingshot, flight, tricks, damage, scoring), `js/sprites.js` (flock, wolves, blocks, landscapes), `js/play.js` (level screen, camera, HUD, controls), `js/draw.js` (drawing helpers and widgets), `js/audio.js` (music, sound and voice), `js/ui.js` (screens), `js/db.js` (database of all systems), `js/main.js` (main loop); see `games/woolly-wallop/README.md`.

### Ironfall

Run-and-gun action platformer as a homage to the C64/Amiga classic Turrican (Rainbow Arts, 1990), with pixel-art graphics, a title picture, a sampled soundtrack and optional CRT scanlines.

- Twelve large, labyrinthine stages in six worlds: over and under a canyon, up a mountain, down a chasm, through a flooded temple, diving through a sunken city, a living hive, a foundry and an assembly tower, a jetpack flight through the reactor tunnel and the way up into the machine core. Six bosses that fill the screen: Iron Fist, Crystal Widow, Hive Mind, Titan Walker and the Overmind.
- Map of everything seen so far (Tab), switches and gates, lifts, fans, conveyor belts, presses, force fields, crumbling ledges, hidden blocks, false walls, secret chambers and tunnels for the gyroscope. All ledges, items, lifts and switches were checked with the game's own physics: everything can be reached.
- Five main weapons with four power levels (Spread Shot, Laser, Rebound, Flamer, Homing), the rotating lightning beam, power lines and the gyroscope; 46 animated enemy types, many of them at home in one stage only.
- Sampled soundtrack in seamless loops with a track for every stage, the bosses and the ending (or the synthesized tracker version), sampled sound effects and a recorded announcer.
- Keyboard, mouse (360° aiming) and gamepad controls, fullscreen mode (F). Stages already reached can be chosen in the title menu.
- Top 10 highscore list stored in the browser; entering a name is optional.

Code: `js/phys.js` (tiles, movement, collisions), `js/maps.js` (the maps), `js/levels.js` (worlds, stages), `js/game.js` (player, weapons, stage flow), `js/enemies.js` and `js/bestiary.js` (enemy types), `js/bosses.js` (bosses), `js/themes.js` (backdrops, tiles, liquids), `js/sprites.js` (suit, items, projectiles), `js/gfx.js` (sprites, particles), `js/audio.js` and `js/sfx.js` (music, sound and voice), `js/ui.js` (screens, HUD, map), `js/main.js` (main loop); see `games/ironfall/README.md`.

### Alien Armada

Retro alien-invasion shooter in the spirit of Space Invaders, with detailed pixel graphics and techno music. All graphics, music and sounds are generated at runtime.

- Five worlds with animated backgrounds, three waves each and a mothership with several attack patterns.
- Marching formation with the classic four-note beat, destructible bunkers, a mystery UFO and extra lives.
- Power-ups: double shot, rapid fire, shield, laser beam and bomb.
- Spoken announcements (can be switched off), a techno track for every world.
- Keyboard, mouse and gamepad controls, fullscreen mode (F).
- Highscore list stored in the browser; entering a name is optional.

See `games/alien-armada/README.md`.

### Starlane Command

Real-time fleet command game as a homage to SPACECOM (Flow Combine / 11 bit studios, 2014). All graphics are drawn by code, music and sound effects are synthesized with the Web Audio API; names, missions and artwork are original.

- Star systems linked by starlanes: shipyards build ships, mining colonies send supply convoys to the nearest shipyard, repair docks mend damaged ships, outposts are stepping stones; every system has a garrison.
- Three fleet types, shown as triangles with a stripe for their role: battle fleets fight other fleets, siege fleets break shields and battle stations and can raze a system for good, invasion fleets defeat the garrison and capture the system.
- Supply builds ships and buys shields and battle stations; enemy fleets seize convoys that pass through their system; orders are final, and fleets stop only where enemy ships or a station block the lane. Pause at any time, or play at 2× or 4× speed.
- A campaign of eight operations (take a sector, deliver supply, first contact, hold a choke point, raze enemy mines, two fronts, a fortified gauntlet, a final battle against three powers) and skirmishes against one to three computer commanders on generated maps in three sizes and three difficulty levels.
- Tracker-style soundtrack, sound effects and short voice reports (Web Speech API, can be switched off).
- Mouse and touch (drag to send fleets), keyboard and gamepad controls, fullscreen mode (F); progress is saved in the browser.

Code: `js/game.js` (simulation), `js/ai.js` (computer commanders), `js/maps.js` (operations and map generator), `js/play.js` (tactical map, command panel, orders), `js/draw.js` (display style and widgets), `js/audio.js` (music, sound and voice), `js/ui.js` (screens), `js/db.js` (database of all systems), `js/main.js` (main loop); see `games/starlane-command/README.md`.

### Starhaul

3D space trading and combat game as a homage to the 8-bit classic Elite (Acornsoft, 1984). Trade between star systems, fight pirates, earn a combat rating and work your way up to a better ship. Rendered with three.js (WebGL) with low-poly models, so it also runs on modest computers; names, ships and music are original.

- Eight galaxies with 256 star systems each, every one with its own economy, government, tech level and description; 3D planets with painted surfaces, clouds, atmosphere, rings and moons, a star, a sky with nebulae and a rotating orbital station.
- Trading with 17 commodities (some of them illegal), seven ships to buy and a full set of equipment: four kinds of lasers, missiles, E.C.M., cargo bay, fuel scoops, escape pod, energy bomb, docking computer and a galactic hyperdrive.
- Pirates, police, bounty hunters, traders, asteroids and an alien hive ship; pirates come rarely and alone at first and grow bolder with the combat rating and the flight time.
- In-system jump drive, hyperspace with the occasional misjump, docking by hand into the spinning slot or by docking computer.
- Combat rating from Harmless to LEGEND, legal status with fines and bounty hunters, automatic saving when docked, a backup save and a highscore list.
- More than 45 minutes of orchestral and chamber music that follows the flight: calm pieces while cruising, tension when an enemy closes in, dramatic pieces in a fight, a theme for the aliens, waltzes for docking; plus engine hum and sound effects.
- Keyboard, mouse and gamepad controls, three graphics settings, fullscreen mode (F).

Code: `src/galaxy.js` (galaxies, systems, markets, ranks), `src/ships.js` (ships, equipment, 3D models), `src/planet.js` (planets, rings and moons), `src/world.js` (renderer, star systems, effects), `src/flight.js` (flight model, AI, weapons, docking, encounters), `src/state.js` (commander, saving, highscores), `src/hud.js` (cockpit HUD and scanner), `src/ui.js` (screens), `src/main.js` (main loop), bundled with three.js into `js/starhaul.js` by `build.sh`; `js/audio.js` (music and sound); see `games/starhaul/README.md`.

### Aviation General

Turn-based hex strategy game as a homage to Panzer General (SSI, 1994), set in a fictional conflict in 2031 with the focus on helicopters. A tutorial battle teaches the game; winning it unlocks four campaigns – Germany, Russia, the USA and China – of ten battles each, the last two of them elite battles. The photo maps, ground textures, title picture and unit pictures were made with an image generator (Higgsfield), every map photo from a layout plan of the battle's terrain data so picture and rules agree; rotors are drawn by code and all sound is synthesized with the Web Audio API. Name, scenario and artwork are original; unit values are game abstractions, and the game has no connection to any manufacturer or armed force.

- Hex map with terrain that matters: Go / Slow Go / No Go for tracked, wheeled and foot units, four height levels, line of sight blocked by forests, towns and ridges, rivers crossed only at bridges and fords or by amphibious vehicles.
- Attack helicopters (Tiger, H145M LKH with Spike ER2, Ka-52M, AH-64E, Z-10ME …) with pop-up attacks, fuel and ammunition, rearmed and refuelled at a FARP where they are open to artillery and drones.
- Layered air defence that fires on every aircraft and drone it can see; overlays show its reach, and flight paths turn orange or red where they are in danger.
- Air assault with transport helicopters, Fallschirmjäger jumping from a transport aircraft once per battle, and long range attack UAVs that strike any reconnoitred enemy once per turn, route around known air defence and can saturate it (at most 5 drones downed per system).
- Engineers, hidden and scattered minefields, mine clearing, bridge layers and bridges blown by the enemy; loitering munitions and reconnaissance drones; infantry that digs in.
- Computer opponent that knows only what its units spot and attacks or defends along a cost map across bridges, fords and mine lanes.
- 32 generated campaign battles on maps from 27 × 18 to 36 × 23 hexes, attacks and defences, with prestige for reinforcements carried over between battles; automatic saving at the start of every turn.
- A database of every system with its picture, ranges in hexes and how to play it.
- A synthesized sound for every weapon system with an outdoor echo.
- Mouse, touch, keyboard and gamepad controls, fullscreen mode.

Code: `js/data.js` (nations, unit types), `js/rules.js` (movement, line of sight, combat, air defence, logistics, air assault, specials), `js/maps.js` (tutorial battle), `js/campaign.js` (campaign map generator and orders of battle), `js/ai.js` (computer opponent), `js/play.js` (map screen, side panel, coach, animations), `js/draw.js` (map, units, drawing helpers), `js/audio.js` (weapon sounds and music), `js/ui.js` (screens), `js/db.js` (database of all systems), `js/util.js` (helpers), `js/main.js` (main loop); see `games/aviation-general/README.md`.

### Aviation Strike

Real-time strategy game in the spirit of Sudden Strike (Fireglow / CDV, 2000), set in the same fictional conflict of 2031 as Aviation General, with the focus on helicopters. A tutorial battle with a coach teaches the game; winning it unlocks four campaigns – Germany, Russia, the USA and China – of eight battles each. The photo maps (each made from the layout plan of its battle, so picture and rules agree), the top-down sprite atlas and the radio calls of the soldiers were made with Higgsfield (GPT Image 2.6, ElevenLabs v4); rotors are turned by code. Name, scenario and artwork are original; unit values are game abstractions, and the game has no connection to any manufacturer or armed force.

- Real time with pause on an 8 m grid: Go / Slow Go / No Go for tracked, wheeled and foot units, heights, line of sight blocked by forests, houses and ridges, rivers crossed at bridges and fords, villages with houses that artillery can destroy, fog of war.
- Attack helicopters that fly low behind cover and pop up to fire, with fuel and ammunition, serviced on the four pads of a FARP that packs up and follows the front by land.
- Air assault with transport helicopters, paratroopers from a transport aircraft once per battle, attack UAVs and reconnaissance drones; layered air defence that reaches less far against helicopters in low-level flight.
- Tanks with turning turrets, IFVs, infantry that digs in, howitzers and rocket launchers firing at what the spotters see, counter-battery radar, experience stars.
- Computer opponent that knows only what its units spot, holds the objectives, counter-attacks with a tank reserve and flies attack helicopter sorties from its own FARP.
- 32 campaign battles, attacks and defences against waves, with a core force whose survivors and their experience carry over.
- Soldiers who answer orders and report contact, losses and objectives over the radio in the language of their army (German, Russian, English, Mandarin); the enemy shouts in his.
- A database of every system with its picture, real top speed and real weapon ranges.
- 3D view with sky, haze and cloud shadows, trees, grass and water, explosions and smoke from a fluid simulation, an opening flight, a camera behind the unit, sound that comes from its place and music that follows the fighting; quality levels from *high* to *minimal*, chosen by the measured frame rate, and a 2D view.
- Mouse, touch, keyboard and gamepad controls, fullscreen mode.

The photo maps, the sprite atlas and the voices are loaded from the Higgsfield CDN unless they are in `games/aviation-strike/assets/` (`tools/get-assets.sh` or `.ps1` copies them there).

Code: `js/data.js` (weapons, unit types, real ranges), `js/map.js` (terrain grid, tutorial), `js/sim.js` (path finding, movement, spotting, weapons, helicopters, FARP, air assault, specials, objectives), `js/campaign.js` (campaign battles and core force), `js/ai.js` (computer commander), `js/audio.js` (weapon sounds, loops, voices), `js/assets.js` (Higgsfield pictures), `js/draw.js` (map, sprites, effects), `js/render3d.js`, `js/env3d.js`, `js/flora3d.js`, `js/fx3d.js` (3D view), `js/hud.js` (battle display), `js/play.js` (battle screen), `js/tutorial.js` (coach), `js/ui.js` (screens), `js/db.js` (database), `js/util.js` (helpers, input), `js/main.js` (main loop); see `games/aviation-strike/README.md`.

## Start page

The start page is plain static HTML; `assets/home/home.js` only filters the hardware project list. To add a hardware project, copy one `<li class="proj">` block in the matching category of `index.html`, change the link, name, chip (`<span class="part">`), description, `data-fam` (microcontroller family used by the drop-down) and `data-s` (lower-case search words), and add a 480x300 WebP picture to `assets/home/img/projects/`. Then update the counts in the category heading and the category button. A search can be linked directly, e.g. `https://wagiminator.github.io/?q=usb-c` or `?mcu=CH32V003`.
