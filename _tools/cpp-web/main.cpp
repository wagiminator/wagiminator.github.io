// The main loop in the browser: the page (platform.js) calls frame() for every picture and hands over keys, pointer and gamepads.
// Takes the place of src/main.cpp of the native game. GAME is its namespace, SETUP makes its screens, AWAKE says when the screen must stay on.
#include <SDL3/SDL.h>
#include <cstdio>
#include <cstring>
#include <ctime>
#include <map>
#include <memory>
#include "audio.h"
#include "game.h"
#include "input.h"
#include "prof.h"
#include "states.h"
#include "store.h"
#define API(name) extern "C" __attribute__((export_name(#name)))
JS(now) double js_now();
JS(seed) double js_seed();
JS(full) int js_full(int toggle);
JS(cursor) void js_cursor(int on);
bool Prof::on = false; std::map<std::string, double> Prof::ms;
std::mt19937 U::rngEngine; float U::stepK = 1;
std::string U::fmt(double n) { long long v = (long long)std::floor(n); bool neg = v < 0; std::string s = std::to_string(neg ? -v : v), o; int k = 0; for (int i = (int)s.size() - 1; i >= 0; i--) { o.insert(o.begin(), s[i]); if (++k % 3 == 0 && i > 0) o.insert(o.begin(), ','); } return neg ? "-" + o : o; }
Uint64 SDL_GetTicksNS() { return (Uint64)(js_now() * 1e6); }
extern "C" { void* __cxa_allocate_exception(size_t) { std::abort(); } void __cxa_throw(void*, void*, void (*)(void*)) { std::abort(); } }   // out of memory: stop

namespace I = Input;
static std::map<std::string, std::unique_ptr<State>>& stateMap() { static std::map<std::string, std::unique_ptr<State>> m; return m; }
void registerState(const std::string& name, State* s) { stateMap()[name].reset(s); }
static State* cur = nullptr;
namespace Main {
std::string state = "title";
void setState(const std::string& name, const Arg& arg) { auto it = stateMap().find(name); if (it == stateMap().end()) return; state = name; cur = it->second.get(); cur->enter(arg); }
State* current() { return cur; }
State* get(const std::string& name) { auto it = stateMap().find(name); return it == stateMap().end() ? nullptr : it->second.get(); }
bool isFullscreen() { return js_full(0); }
void toggleFullscreen() { js_full(1); }
void quit() {}
void setCursor(bool on) { js_cursor(on); }
double clock() { return js_now() / 1000; }
struct Timer { float t; std::function<void()> fn; }; static std::vector<Timer> timers;
void later(float seconds, std::function<void()> fn) { timers.push_back({seconds, std::move(fn)}); }
void runTimers(float dt) { std::vector<std::function<void()>> due; for (size_t i = 0; i < timers.size();) { if ((timers[i].t -= dt) <= 0) { due.push_back(std::move(timers[i].fn)); timers.erase(timers.begin() + i); } else i++; } for (auto& f : due) f(); }
}  // namespace Main

/* ---------- gamepads ---------- */
static float padData[2 * 19]; static int padCount = 0; static SDL_Gamepad gamepads[2];
SDL_JoystickID* SDL_GetGamepads(int* n) { *n = padCount; auto* v = (SDL_JoystickID*)std::malloc(8); for (int i = 0; i < 2; i++) v[i] = i + 1; return v; }
SDL_Gamepad* SDL_OpenGamepad(SDL_JoystickID id) { gamepads[id - 1].number = id - 1; return &gamepads[id - 1]; }
void SDL_CloseGamepad(SDL_Gamepad*) {}
SDL_JoystickID SDL_GetGamepadID(SDL_Gamepad* g) { return g->number + 1; }
bool SDL_GetGamepadButton(SDL_Gamepad* g, SDL_GamepadButton b) { return b >= 0 && padData[g->number * 19 + b] > 0.5f; }
int SDL_GetGamepadAxis(SDL_Gamepad* g, SDL_GamepadAxis a) { float v = padData[g->number * 19 + (a == SDL_GAMEPAD_AXIS_LEFTX ? 17 : a == SDL_GAMEPAD_AXIS_LEFTY ? 18 : a == SDL_GAMEPAD_AXIS_LEFT_TRIGGER ? 6 : 7)]; return (int)(v * 32767); }
static void same(float x, float y, float& a, float& b) { a = x; b = y; }   // the page counts in pixels of the game already
API(pads) float* pads(int n) {                                            // n: how many are connected; their 17 buttons and 2 axes each go to the place that comes back
  for (int i = padCount; i < n; i++) { SDL_Event e; e.type = SDL_EVENT_GAMEPAD_ADDED; e.gdevice.which = i + 1; I::event(e, same); } for (int i = n; i < padCount; i++) { SDL_Event e; e.type = SDL_EVENT_GAMEPAD_REMOVED; e.gdevice.which = i + 1; I::event(e, same); }
  padCount = n; return padData;
}

/* ---------- keys and pointer ---------- */
static char word[256];
API(word_) char* word_() { return word; }                                 // the page writes texts here
static SDL_Scancode scan(const char* c) {
  static const std::map<std::string, SDL_Scancode> M = {{"ArrowUp", SDL_SCANCODE_UP}, {"ArrowDown", SDL_SCANCODE_DOWN}, {"ArrowLeft", SDL_SCANCODE_LEFT}, {"ArrowRight", SDL_SCANCODE_RIGHT}, {"Space", SDL_SCANCODE_SPACE}, {"Enter", SDL_SCANCODE_RETURN}, {"NumpadEnter", SDL_SCANCODE_KP_ENTER}, {"Escape", SDL_SCANCODE_ESCAPE}, {"Backspace", SDL_SCANCODE_BACKSPACE}, {"Tab", SDL_SCANCODE_TAB}, {"ShiftLeft", SDL_SCANCODE_LSHIFT}, {"ShiftRight", SDL_SCANCODE_RSHIFT}, {"ControlLeft", SDL_SCANCODE_LCTRL}, {"ControlRight", SDL_SCANCODE_RCTRL}, {"Digit0", SDL_SCANCODE_0},
    {"Numpad0", SDL_SCANCODE_KP_0}, {"Numpad1", SDL_SCANCODE_KP_1}, {"Numpad2", SDL_SCANCODE_KP_2}, {"Numpad3", SDL_SCANCODE_KP_3}, {"Numpad4", SDL_SCANCODE_KP_4}, {"Numpad5", SDL_SCANCODE_KP_5}, {"Numpad6", SDL_SCANCODE_KP_6}, {"Numpad8", SDL_SCANCODE_KP_8}};
  if (!std::strncmp(c, "Key", 3) && c[3] >= 'A' && c[3] <= 'Z') return (SDL_Scancode)(SDL_SCANCODE_A + c[3] - 'A'); if (!std::strncmp(c, "Digit", 5) && c[5] >= '1' && c[5] <= '9') return (SDL_Scancode)(SDL_SCANCODE_1 + c[5] - '1');
  auto it = M.find(c); return it == M.end() ? SDL_SCANCODE_UNKNOWN : it->second;
}
API(key) int key(int down, int repeat) { SDL_Event e; e.type = down ? SDL_EVENT_KEY_DOWN : SDL_EVENT_KEY_UP; e.key.scancode = scan(word); e.key.repeat = repeat; I::event(e, same); return e.key.scancode != SDL_SCANCODE_UNKNOWN; }
API(typed) void typed() { SDL_Event e; e.type = SDL_EVENT_TEXT_INPUT; e.text.text = word; I::event(e, same); }
API(mouse) void mouse(int what, double x, double y, int button) {         // 0 moved, 1 pressed, 2 released, 3 wheel (y), 4 left the picture, 5 a finger held for long: the right button
  if (what == 5) { I::mouse.x = (float)x; I::mouse.y = (float)y; I::mouse.moved = I::mouse.inside = I::mouse.rclicked = I::touch = true; I::lastDevice = "mouse"; return; }
  SDL_Event e; if (what == 0) { e.type = SDL_EVENT_MOUSE_MOTION; e.motion.x = (float)x; e.motion.y = (float)y; } else if (what < 3) { e.type = what == 1 ? SDL_EVENT_MOUSE_BUTTON_DOWN : SDL_EVENT_MOUSE_BUTTON_UP; e.button.x = (float)x; e.button.y = (float)y; e.button.button = button + 1; }
  else if (what == 3) { e.type = SDL_EVENT_MOUSE_WHEEL; e.wheel.y = (float)y; } else e.type = SDL_EVENT_WINDOW_MOUSE_LEAVE; I::event(e, same);
}
#ifndef FINGER
#define FINGER                                                            // a game with buttons for several fingers at once takes them from here
#endif
API(finger) void finger(int what, int id, double x, double y) { SDL_Event e; e.type = what == 0 ? SDL_EVENT_FINGER_MOTION : what == 1 ? SDL_EVENT_FINGER_DOWN : SDL_EVENT_FINGER_UP; e.tfinger.fingerID = id; e.tfinger.x = (float)x; e.tfinger.y = (float)y; if (what < 2 && !GAME::touchUI) GAME::touchUI = true; FINGER; I::event(e, same); }
API(blur) void blur() { GAME::pauseGame(); SDL_Event e; e.type = SDL_EVENT_WINDOW_FOCUS_LOST; I::event(e, same); }

#ifndef POINTER
#define POINTER GAME::UI::padPointer((float)dt)                         // the gamepad moves a pointer
#endif
/* ---------- one picture ---------- */
static BLImage frameIm, sceneIm; static Canvas canvas; static double acc = 0; static const double STEP = 1.0 / 60;
#ifdef LAYERED
static bool layers() { return cur && cur->layered(); } static void scene(Canvas& c) { cur->scene(c); }
#else
static bool layers() { return false; } static void scene(Canvas&) {}
#endif
API(start) void start(int touch) {
  U::rngEngine.seed((unsigned)(js_seed() * 4294967295.0)); GAME::touchUI = touch; if (touch) { I::touch = true; I::lastDevice = "mouse"; }
  Store::init(""); loadFonts(""); GAME::dataDir = "data"; GAME::english = true; GAME::UI::beginFrame(); SETUP; A::init(""); Main::setState("title");
}
// w, h: the picture in pixels of the screen; sw, sh: the scene below the texts, coarser on slow computers. Comes back: 1 drawn, 2 with a scene, 4 the screen must stay on, 8 a round is running
API(frame) int frame(double dt, int w, int h, int sw, int sh) {
  if (frameIm.width() != w || frameIm.height() != h) frameIm = BLImage::screen(0, w, h); if (sceneIm.width() != sw || sceneIm.height() != sh) sceneIm = BLImage::screen(1, sw, sh);
  if (dt > 0.25) dt = 0.25; if (dt < 0) dt = 0;
  I::poll((float)dt); POINTER; A::tick((float)dt); if (I::pressed.count("KeyF") || I::pressed.count("F11")) Main::toggleFullscreen(); if (I::pressed.count("KeyM")) A::toggleMute();
  if (cur) cur->input(dt);
  acc += dt; int n = 0; while (acc >= STEP * 0.98 && n < 6) { if (cur) cur->update(STEP); Main::runTimers((float)STEP); acc -= STEP; n++; } if (n == 6) acc = 0;
  int r = 0; const std::string& s = Main::state; if (AWAKE) r |= 4; if (PLAYING) r |= 8;
  if (n && cur) {
    const bool lay = layers(); r |= 1 | (lay ? 2 : 0);
    if (lay) { canvas.begin(sceneIm, (double)sw / GAME::W); canvas.c.fill_all(BLRgba32(0xFF000000)); canvas.clipRect(0, 0, GAME::W, GAME::H); scene(canvas); canvas.end(); }
    canvas.begin(frameIm, (double)w / GAME::W); if (lay) canvas.c.clear_all(); else canvas.c.fill_all(BLRgba32(0xFF000000));
    canvas.save(); GAME::UI::beginFrame(); canvas.clipRect(0, 0, GAME::W, GAME::H); cur->draw(canvas); GAME::UI::cursor(canvas); canvas.restore(); canvas.end();
  }
  I::endFrame(); return r;
}
/* ---------- for tests: where the game is, and how to put it somewhere else ---------- */
API(probe) const char* probe() { static std::string t; t = Main::state + " " + (GAME::Test::info ? GAME::Test::info() : ""); return t.c_str(); }
#ifndef PREPARE
#define PREPARE GAME::Test::level = level; GAME::Test::seed = seed
#endif
API(go) void go(int level, int seed, int bot) { PREPARE; GAME::Test::autoplay = bot; Main::setState(word, {"", "", level}); }
API(put) void put() { std::string v = word; size_t e = v.find('='); std::string k = v.substr(0, e); v.erase(0, e + 1); int n = std::atoi(v.c_str()); PLACE; Store::set(k, v); }
