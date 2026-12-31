// The part of SDL that the native games use, on top of the page (see README.md): events, gamepads, clock, saved settings.
#pragma once
#include <cstdint>
#include <cstddef>
#include <cstdlib>
typedef uint64_t Uint64; typedef uint32_t Uint32; typedef int64_t SDL_FingerID; typedef uint32_t SDL_JoystickID; typedef uint32_t SDL_WindowID;
enum SDL_Scancode { SDL_SCANCODE_UNKNOWN = 0, SDL_SCANCODE_A = 4, SDL_SCANCODE_Z = 29, SDL_SCANCODE_1 = 30, SDL_SCANCODE_9 = 38, SDL_SCANCODE_0 = 39, SDL_SCANCODE_RETURN, SDL_SCANCODE_ESCAPE, SDL_SCANCODE_BACKSPACE, SDL_SCANCODE_TAB, SDL_SCANCODE_SPACE,
  SDL_SCANCODE_UP, SDL_SCANCODE_DOWN, SDL_SCANCODE_LEFT, SDL_SCANCODE_RIGHT, SDL_SCANCODE_KP_ENTER, SDL_SCANCODE_AC_BACK, SDL_SCANCODE_LSHIFT, SDL_SCANCODE_RSHIFT, SDL_SCANCODE_LCTRL, SDL_SCANCODE_RCTRL, SDL_SCANCODE_F11,
  SDL_SCANCODE_KP_0, SDL_SCANCODE_KP_1, SDL_SCANCODE_KP_2, SDL_SCANCODE_KP_3, SDL_SCANCODE_KP_4, SDL_SCANCODE_KP_5, SDL_SCANCODE_KP_6, SDL_SCANCODE_KP_8 };
enum { SDL_KMOD_GUI = 1, SDL_KMOD_ALT = 2, SDL_BUTTON_LEFT = 1, SDL_BUTTON_MIDDLE = 2, SDL_BUTTON_RIGHT = 3 };
enum : Uint32 { SDL_EVENT_NONE, SDL_EVENT_KEY_DOWN, SDL_EVENT_KEY_UP, SDL_EVENT_TEXT_INPUT, SDL_EVENT_WINDOW_FOCUS_LOST, SDL_EVENT_WINDOW_MOUSE_LEAVE, SDL_EVENT_MOUSE_MOTION, SDL_EVENT_MOUSE_BUTTON_DOWN, SDL_EVENT_MOUSE_BUTTON_UP,
  SDL_EVENT_FINGER_DOWN, SDL_EVENT_FINGER_MOTION, SDL_EVENT_FINGER_UP, SDL_EVENT_FINGER_CANCELED, SDL_EVENT_MOUSE_WHEEL, SDL_EVENT_GAMEPAD_ADDED, SDL_EVENT_GAMEPAD_REMOVED };
struct SDL_Event {
  Uint32 type = 0;
  struct { SDL_Scancode scancode = SDL_SCANCODE_UNKNOWN; int mod = 0; bool repeat = false; } key;
  struct { const char* text = ""; } text;
  struct { float x = 0, y = 0; } motion;
  struct { float x = 0, y = 0; int button = 0; } button;
  struct { SDL_FingerID fingerID = 0; float x = 0, y = 0; SDL_WindowID windowID = 0; } tfinger;
  struct { float y = 0; } wheel;
  struct { SDL_JoystickID which = 0; } gdevice;
};
struct SDL_Window; inline SDL_Window* SDL_GetWindowFromID(SDL_WindowID) { return nullptr; } inline void SDL_GetWindowSize(SDL_Window*, int*, int*) {}
// gamepads in the standard mapping of the browser
enum SDL_GamepadButton { SDL_GAMEPAD_BUTTON_INVALID = -1, SDL_GAMEPAD_BUTTON_SOUTH = 0, SDL_GAMEPAD_BUTTON_EAST, SDL_GAMEPAD_BUTTON_WEST, SDL_GAMEPAD_BUTTON_NORTH, SDL_GAMEPAD_BUTTON_LEFT_SHOULDER, SDL_GAMEPAD_BUTTON_RIGHT_SHOULDER,
  SDL_GAMEPAD_BUTTON_BACK = 8, SDL_GAMEPAD_BUTTON_START, SDL_GAMEPAD_BUTTON_LEFT_STICK, SDL_GAMEPAD_BUTTON_RIGHT_STICK, SDL_GAMEPAD_BUTTON_DPAD_UP, SDL_GAMEPAD_BUTTON_DPAD_DOWN, SDL_GAMEPAD_BUTTON_DPAD_LEFT, SDL_GAMEPAD_BUTTON_DPAD_RIGHT, SDL_GAMEPAD_BUTTON_GUIDE };
enum SDL_GamepadAxis { SDL_GAMEPAD_AXIS_LEFTX, SDL_GAMEPAD_AXIS_LEFTY, SDL_GAMEPAD_AXIS_LEFT_TRIGGER, SDL_GAMEPAD_AXIS_RIGHT_TRIGGER };
struct SDL_Gamepad { int number; float buttons[17], axes[2]; };
SDL_JoystickID* SDL_GetGamepads(int* n);
SDL_Gamepad* SDL_OpenGamepad(SDL_JoystickID id);
void SDL_CloseGamepad(SDL_Gamepad*);
SDL_JoystickID SDL_GetGamepadID(SDL_Gamepad* g);
bool SDL_GetGamepadButton(SDL_Gamepad* g, SDL_GamepadButton b);
int SDL_GetGamepadAxis(SDL_Gamepad* g, SDL_GamepadAxis a);
Uint64 SDL_GetTicksNS();
inline Uint64 SDL_GetTicks() { return SDL_GetTicksNS() / 1000000; }
inline const char* SDL_getenv(const char*) { return nullptr; }
struct SDL_Locale { const char *language, *country; };
inline SDL_Locale** SDL_GetPreferredLocales(int* n) { *n = 0; return nullptr; }   // the browser versions are in English
inline void SDL_free(void* p) { std::free(p); }
