// Sound in the browser: this side decides what is heard and how loud, the page plays it (platform.js: Web Audio, the music from its notes in a worker)
#include "audio.h"
#include <map>
#include "blend2d/blend2d.h"
#include "core.h"
#include "store.h"
JS(song) void js_song(int deck, const char* names, int n, double fade);  // names of up to three pieces that run side by side, "" stops the deck
JS(gain) void js_gain(int deck, int part, double v);
JS(sfx) void js_sfx(const char* name, int n, double vol, double pan, double pitch);
JS(hush) void js_hush(const char* name, int n);
JS(loop) void js_loop(const char* name, int n, double vol);
namespace A {
#ifndef SFX_GAIN                                                           // how loud effects and voices are in the native game
#define SFX_GAIN 1
#define VOICE_VOL 1.15f
#endif
float musicVol = 0.6f, sfxVol = 0.7f; bool muted = false, quiet = false;
static double clock = 0; static std::map<std::string, double> lastSfx; static std::string piece; static float level = 1;
static void setBand() { js_gain(0, 0, muted ? 0 : musicVol * level * 1.5f); }
void music(const std::string& name, float lv) { level = lv; if (name != piece) { piece = name; js_song(0, name.data(), (int)name.size(), name.empty() ? 0.8 : 0.6); } setBand(); }
static float want[3], now3[3]; static bool trioOn = false;
void band(const std::string& tune) { static std::string now; if (tune == now) return; now = tune; trioOn = !tune.empty(); for (int i = 0; i < 3; i++) now3[i] = want[i] = 0; std::string all = tune.empty() ? "" : tune + "_band " + tune + "_mouth " + tune + "_hush"; js_song(1, all.data(), (int)all.size(), trioOn ? 0.01 : 0.5); for (int i = 0; i < 3 && trioOn; i++) js_gain(1, i, 0); }
void mix(float a, float b, float c) { want[0] = a; want[1] = b; want[2] = c; }
static void mixing(float dt) { if (trioOn) for (int i = 0; i < 3; i++) { now3[i] += U::clamp(want[i] - now3[i], -dt * 9, dt * 9); js_gain(1, i, muted ? 0 : musicVol * now3[i] * 1.5f); } }
void sfx(const std::string& name, float vol, float pan, float pitch) {
  if (muted || quiet || sfxVol <= 0) return; auto it = lastSfx.find(name); if (it != lastSfx.end() && clock - it->second < 0.03) return; lastSfx[name] = clock;
  std::string f = name.compare(0, 3, "../") == 0 ? name.substr(3) : "sfx/" + name; js_sfx(f.data(), (int)f.size(), U::clamp(vol, 0, 3) * sfxVol * SFX_GAIN, U::clamp(pan, -1, 1), pitch);
}
static std::string speaking;
void voice(const std::string& name) { if (!speaking.empty()) js_hush(speaking.data(), (int)speaking.size()); speaking.clear(); if (name.empty()) return; speaking = "voice/en/" + name; sfx("../" + speaking, VOICE_VOL, 0, 1); }
struct Loop { float want = 0, now = 0; }; static std::map<std::string, Loop> loops;
void loop(const std::string& name, float vol) { loops[name].want = vol; }
static void windAndSo(float dt) { for (auto& [n, l] : loops) { if (l.now <= 0 && l.want <= 0) continue; l.now += U::clamp(l.want - l.now, -dt * 1.6f, dt * 1.6f); std::string f = "sfx/" + n; js_loop(f.data(), (int)f.size(), muted ? 0 : l.now * sfxVol); l.want = std::max(0.f, l.want - dt * 4); } }
void setMusicVol(float v) { musicVol = v; Store::set("musicVol", (double)v); setBand(); }
void setSfxVol(float v) { sfxVol = v; Store::set("sfxVol", (double)v); }
bool toggleMute() { muted = !muted; setBand(); return muted; }
void tick(float dt) { clock += dt; windAndSo(dt); mixing(dt); }
void pump(float) {}
bool init(const std::string&) { musicVol = (float)Store::getNum("musicVol", 0.6); sfxVol = (float)Store::getNum("sfxVol", SFX_VOL); return true; }
void suspend(bool) {}
void shutdown() {}
}  // namespace A
