// The orchestra of the games (sources/src/music) in the browser: it renders pieces on sixteen decks and unpacks the sound effects. Runs in a worker.
#include "music/generator.h"
#include "music/parts.h"
#include "music/resample.h"
#include <cstdlib>
#include <cstring>
#define STB_VORBIS_HEADER_ONLY
#define STB_VORBIS_NO_STDIO
#include "stb_vorbis.c"
using namespace Gen;
namespace { const int DECKS = 16; std::unique_ptr<Resampler> deck[DECKS]; std::vector<float> out; double rate = 48000; std::string text; int ch = 0, hz = 0, frames = 0; }
extern "C" { void* __cxa_allocate_exception(size_t) { std::abort(); } void __cxa_throw(void*, void*, void (*)(void*)) { std::abort(); } }   // out of memory: stop
#define API(name) extern "C" __attribute__((export_name(#name)))
API(take) void* take(int n) { return std::malloc(n); }
API(give) void give(void* p) { std::free(p); }
API(setup) void setup(double r) { rate = r; }
API(file) void file(const char* name, const char* data, int n) { files()[name] = std::string(data, n); }
API(bank) int bank(const char* name) { bool ok = preload(name); std::string n = name; files().erase(n.substr(0, n.rfind('.')) + ".ogg"); return ok; }   // the packed samples are no longer needed
API(load) int load(int d, const char* name, const char* mark) { text.clear(); auto g = Gen::open(name, mark, &text); if (!g) return 0; deck[d] = std::make_unique<Resampler>(std::move(g), rate); return 1; }
API(drop) void drop(int d) { deck[d].reset(); }
API(message) const char* message() { return text.c_str(); }
API(render) float* render(int d, int n) { if (!deck[d]) return nullptr; out.assign(2 * n, 0.f); return deck[d]->mix(out.data(), out.data() + n, 1, n, 1) ? out.data() : nullptr; }   // first all of the left, then all of the right channel; nullptr when the piece is over
API(ogg) short* ogg(const unsigned char* p, int n) { short* v = nullptr; frames = stb_vorbis_decode_memory(p, n, &ch, &hz, &v); return frames > 0 ? v : nullptr; }
API(oggFrames) int oggFrames() { return frames; }
API(oggChannels) int oggChannels() { return ch; }
API(oggRate) int oggRate() { return hz; }
