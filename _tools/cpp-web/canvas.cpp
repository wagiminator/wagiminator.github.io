// The drawing context of the games (canvas.h) in the browser: it was made after the canvas in the first place, so most calls go straight there.
#include "canvas.h"
#include <cstdlib>
#include <cstring>

JS(text) double js_text(int what, int family, int weight, double size, int align, double x, double y, const char* s, int n);   // 0 measure, 1 fill, 2 stroke
JS(metrics) void js_metrics(int family, double* v);                       // ascent and descent of a font of size 1
JS(shadow) void js_shadow(uint32_t argb, double blur);
JS(has) int js_has(const char* name, int n);

static int hexv(char ch) { return ch >= '0' && ch <= '9' ? ch - '0' : ch >= 'a' && ch <= 'f' ? ch - 'a' + 10 : ch >= 'A' && ch <= 'F' ? ch - 'A' + 10 : 0; }
BLRgba32 css(const char* s) {                                             // #rgb and #rrggbb, more the games do not use
  if (!s || s[0] != '#') return BLRgba32(0); size_t n = std::strlen(s + 1);
  if (n == 3) return BLRgba32(hexv(s[1]) * 17, hexv(s[2]) * 17, hexv(s[3]) * 17, 255);
  return n >= 6 ? BLRgba32(hexv(s[1]) * 16 + hexv(s[2]), hexv(s[3]) * 16 + hexv(s[4]), hexv(s[5]) * 16 + hexv(s[6]), 255) : BLRgba32(0);
}
Grad linear(double x0, double y0, double x1, double y1) { Grad g; double v[4] = {x0, y0, x1, y1}; std::memcpy(g.g.v, v, sizeof v); return g; }
Grad radial(double x0, double y0, double r0, double x1, double y1, double r1) { Grad g; g.g.radial = true; double v[6] = {x0, y0, r0, x1, y1, r1}; std::memcpy(g.g.v, v, sizeof v); return g; }

// a file is known by its name, "img/title.jpg": the page has read them all before the game starts
BLArray<uint8_t> loadBytes(const std::string& path) {
  BLArray<uint8_t> a; size_t p = path.rfind("data/"); std::string n = p == std::string::npos ? path : path.substr(p + 5);
  if (js_has(n.data(), (int)n.size())) a.append_data((const uint8_t*)n.data(), n.size()); return a;
}
#ifndef FACES
#define FACES 3                                                            // display, sans and a hand; a fourth if the game has one
#endif
static double metric[4][2];
bool loadFonts(const std::string&) { for (int f = 0; f < FACES; f++) js_metrics(f, metric[f]); return true; }

void Canvas::begin(BLImage& img, double scale, int) { c.begin(img); target_ = &img; scale_ = scale; c.scale(scale, scale); st_ = State(); stack_.clear(); alpha_ = 1; }
void Canvas::end() { c.end(); }
#ifdef PIXELS
// what has been drawn so far, pixel by pixel: slow, only where the page cannot do an effect by itself (effects.js)
void Canvas::pixels(const std::function<void(uint32_t*, intptr_t, int, int)>& fn) {
  if (!target_) return; const int id = target_->page(), w = target_->width(), h = target_->height(); static std::vector<uint32_t> px; px.resize((size_t)w * h); js_imgGet(id, (uint8_t*)px.data(), w, h);
  auto turn = [] { for (uint32_t& p : px) p = 0xFF000000u | (p & 255) << 16 | (p & 0xFF00) | (p >> 16 & 255); }; turn(); fn(px.data(), w, w, h); turn(); js_imgPut(id, (const uint8_t*)px.data(), w, h);
}
void Canvas::rows(const std::function<void(uint32_t*, int, int, int)>& fn) { pixels([&](uint32_t* p, intptr_t row, int w, int h) { for (int y = 0; y < h; y++) fn(p + y * row, y, w, h); }); }
#endif
void Canvas::save() { st_.alpha = alpha_; stack_.push_back(st_); c.save(); }
void Canvas::restore() { if (stack_.empty()) return; st_ = stack_.back(); stack_.pop_back(); alpha_ = st_.alpha; c.restore(); }
void Canvas::comp(Comp op) { static const BLCompOp o[] = {BL_COMP_OP_SRC_OVER, BL_COMP_OP_PLUS, BL_COMP_OP_SRC_ATOP, BL_COMP_OP_DST_IN, BL_COMP_OP_MULTIPLY, BL_COMP_OP_DST_OUT}; c.set_comp_op(o[(int)op]); }
void Canvas::lineDash(std::initializer_list<double> d) { BLArray<double> a; for (double v : d) a.append(v); c.set_stroke_dash_array(a); }
void Canvas::lineTo(double x, double y) { if (path.is_empty()) path.move_to(x, y); else path.line_to(x, y); }
void Canvas::quadraticCurveTo(double cx, double cy, double x, double y) { path.quad_to(cx, cy, x, y); }
void Canvas::bezierCurveTo(double a, double b, double cx, double d, double x, double y) { path.cubic_to(a, b, cx, d, x, y); }
void Canvas::arc(double x, double y, double r, double a0, double a1, bool ccw) { path.put({BLPath::ARC, x, y, r, r, 0, a0, a1, (double)ccw}); }
void Canvas::ellipse(double x, double y, double rx, double ry, double rot, double a0, double a1) { path.put({BLPath::ARC, x, y, rx, ry, rot, a0, a1, 0}); }
void Canvas::roundRect(double x, double y, double w, double h, double r) { if (w < 0) x += w, w = -w; if (h < 0) y += h, h = -h; path.put({BLPath::ROUND, x, y, w, h, std::max(0.0, std::min(r, std::min(w, h) / 2))}); }
void Canvas::clipRect(double x, double y, double w, double h) { c.clip_to_rect(BLRect(x, y, w, h)); }

void Canvas::drawImage(const Img& im, double dx, double dy, double dw, double dh) {
  if (!im.ok() || dw == 0 || dh == 0) return; const BLMatrix2D& m = c.final_transform(); double device = std::fabs(dw) * std::hypot(m.m00, m.m01);
  if (dw > 0 && dh > 0) { c.blit(im.img, 0, 0, im.pw(), im.ph(), dx, dy, dw, dh, device); return; }
  c.save(); c.translate(dx, dy); c.scale(dw < 0 ? -1 : 1, dh < 0 ? -1 : 1); c.blit(im.img, 0, 0, im.pw(), im.ph(), 0, 0, std::fabs(dw), std::fabs(dh), device); c.restore();   // negative sizes mirror the picture
}
void Canvas::drawImage(const Img& im, double sx, double sy, double sw, double sh, double dx, double dy, double dw, double dh) { if (im.ok()) c.blit(im.img, sx, sy, sw, sh, dx, dy, dw, dh, 0); }

static int weightOf(Family f, int w) { return f != Family::Sans ? 400 : w >= 700 ? 700 : w >= 600 ? 600 : 500; }
double Canvas::measureText(const std::string& s) { return s.empty() ? 0 : js_text(0, (int)st_.fam, weightOf(st_.fam, st_.weight), st_.size, 0, 0, 0, s.data(), (int)s.size()); }
void Canvas::drawText(const std::string& s, double x, double y, bool stroke) {
  if (s.empty()) return; const double* f = metric[(int)st_.fam]; double by = st_.base == Baseline::Middle ? y + (f[0] - f[1]) / 2 * st_.size : st_.base == Baseline::Top ? y + f[0] * st_.size : y;
  c.go(); bool glow = !stroke && st_.shadowBlur > 0 && st_.shadowCol.a(); if (glow) js_shadow(st_.shadowCol.value, st_.shadowBlur * scale_);
  js_text(stroke ? 2 : 1, (int)st_.fam, weightOf(st_.fam, st_.weight), st_.size, (int)st_.align, x, by, s.data(), (int)s.size()); if (glow) js_shadow(0, 0);
}
void Canvas::fillText(const std::string& s, double x, double y) { drawText(s, x, y, false); }
void Canvas::strokeText(const std::string& s, double x, double y) { drawText(s, x, y, true); }
