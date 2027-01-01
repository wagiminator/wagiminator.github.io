// Sound in the browser for games whose music comes in five layers that fall silent one by one (Not Tired!). Takes the place of audio.cpp.
#include "audio.h"
#include <cmath>
#include <map>
#include <sstream>
#include <vector>
#include "blend2d/blend2d.h"
#include "core.h"
#include "store.h"
JS(song) void js_song(int deck, const char* names, int n, double fade);  // names of up to five pieces that run side by side, "" stops the deck
JS(gain) void js_gain(int deck, int part, double v);
JS(at) double js_at(int deck);                                            // seconds since the deck began to play, -1: not yet
JS(sfx) void js_sfx(const char* name, int n, double vol, double pan, double pitch);
JS(hush) void js_hush(const char* name, int n);
JS(loop) void js_loop(const char* name, int n, double vol);
JS(read) int js_read(const char* name, int n, char* out, int max);
namespace A {
float musicVol = 0.6f, sfxVol = 0.7f; bool muted = false, quiet = false;
enum { BAND = 0, FIVE, EXTRA }; static const double LOUD = 0.52;          // the same balance as in the native game
static double clock = 0; static std::map<std::string, double> lastSfx; static std::string piece; static float level = 1, extraLevel = 1;
static void setBand() { js_gain(BAND, 0, muted ? 0 : musicVol * level * 1.5f); js_gain(EXTRA, 0, muted ? 0 : musicVol * extraLevel * 1.5f); }
void music(const std::string& name, float lv) { level = lv; if (name != piece) { piece = name; js_song(BAND, name.data(), (int)name.size(), 0.6); } setBand(); }
void jingle(const std::string& name, float lv) { if (muted) return; extraLevel = lv; js_song(EXTRA, name.data(), (int)name.size(), 0.01); setBand(); }

/* ---------- a tune in five layers ---------- */
static const char* const LAYER[5] = {"_lead", "_deco", "_drum", "_bass", "_box"};
static std::string tune; static double bpm = 120, beats = 1, silent = 0; static int perBar = 4; static float want[5], now5[5], fiveVol = 1;
struct Chord { float at, len; int tone[3]; }; static std::vector<Chord> chords;
static void setFive() { for (int i = 0; i < 5; i++) js_gain(FIVE, i, muted ? 0 : now5[i] * musicVol * fiveVol * 1.35f); }
void layers(const std::string& name) {
  if (name == tune) return; tune = name; silent = 0; chords.clear(); bpm = 120; beats = 1; perBar = 4; for (int i = 0; i < 5; i++) want[i] = now5[i] = 0; std::string all;
  if (!name.empty()) {
    const std::string f = "music/" + name + ".cho"; std::string d(8192, 0); d.resize(js_read(f.data(), (int)f.size(), d.data(), (int)d.size())); std::istringstream in(d); in >> bpm >> perBar >> beats; Chord c; while (in >> c.at >> c.len >> c.tone[0] >> c.tone[1] >> c.tone[2]) chords.push_back(c);
    for (auto l : LAYER) all += (all.empty() ? "" : " ") + name + l; fiveVol = 1;
  }
  js_song(FIVE, all.data(), (int)all.size(), 0.01); setFive();
}
void mix(float lead, float deco, float drum, float bass, float box) { want[0] = lead; want[1] = deco; want[2] = drum; want[3] = bass; want[4] = box; }
void duck(float v) { if (v == fiveVol) return; fiveVol = v; setFive(); }
static double place() { const double a = tune.empty() ? -1 : js_at(FIVE); return a >= 0 ? a : silent; }
double beat() { return place() * bpm / 60; }
int bar() { return perBar; }
bool chord(double b, int tone[3]) { b = std::fmod(b, beats); for (auto& c : chords) if (b >= c.at - 1e-4 && b < c.at + c.len - 1e-4) { for (int i = 0; i < 3; i++) tone[i] = c.tone[i]; return true; } return false; }

/* ---------- effects and voices ---------- */
void sfx(const std::string& name, float vol, float pan, float pitch) {
  if (muted || quiet || sfxVol <= 0) return; const std::string key = name + std::to_string((int)(pitch * 64)); auto it = lastSfx.find(key); if (it != lastSfx.end() && clock - it->second < 0.03) return; lastSfx[key] = clock;
  std::string f = name.compare(0, 3, "../") == 0 ? name.substr(3) : "sfx/" + name; js_sfx(f.data(), (int)f.size(), U::clamp(vol, 0, 3) * sfxVol * LOUD, U::clamp(pan, -1, 1), pitch);
}
static std::string speaking;
void voice(const std::string& name) { if (!speaking.empty()) js_hush(speaking.data(), (int)speaking.size()); speaking = "voice/en/" + name; sfx("../" + speaking, 2.8f, 0, 1); }
struct Loop { float want = 0, now = 0; }; static std::map<std::string, Loop> loops;
void loop(const std::string& name, float vol) { loops[name].want = vol; }
static void windAndSo(float dt) { for (auto& [n, l] : loops) { if (l.now <= 0 && l.want <= 0) continue; l.now += U::clamp(l.want - l.now, -dt * 1.6f, dt * 1.6f); std::string f = "sfx/" + n; js_loop(f.data(), (int)f.size(), muted ? 0 : l.now * sfxVol); l.want = std::max(0.f, l.want - dt * 4); } }
void setMusicVol(float v) { musicVol = v; Store::set("musicVol", (double)v); setBand(); setFive(); }
void setSfxVol(float v) { sfxVol = v; Store::set("sfxVol", (double)v); }
bool toggleMute() { muted = !muted; setBand(); setFive(); return muted; }
void tick(float dt) { clock += dt; windAndSo(dt); silent = place() + dt; if (!tune.empty()) { for (int i = 0; i < 5; i++) now5[i] += U::clamp(want[i] - now5[i], -dt / 0.9f, dt / 0.9f); setFive(); } }
void pump(float) {}
bool init(const std::string&) { musicVol = (float)Store::getNum("musicVol", 0.6); sfxVol = (float)Store::getNum("sfxVol", SFX_VOL); return true; }
void suspend(bool) {}
void shutdown() {}
}  // namespace A
