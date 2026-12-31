// Pictures and drawing contexts: what is kept on this side (see blend2d/blend2d.h)
#include <cstring>
#include "blend2d/blend2d.h"

int BLContext::now = -1;

int BLImage::page() const {
  if (is_empty()) return -1; Body& q = *b;
  if (q.id < 0) q.id = js_imgNew(q.w, q.h, !q.px.empty());                // pixels from here: a canvas the graphics card does not have to read back
  if (q.stale) {
    static std::vector<uint8_t> t; t.resize(q.px.size() * 4); uint8_t* o = t.data();
    for (uint32_t p : q.px) {                                             // the page wants colours that are not multiplied by their alpha
      uint32_t a = p >> 24; if (!a) { std::memset(o, 0, 4); o += 4; continue; }
      if (a == 255) { o[0] = p >> 16; o[1] = p >> 8; o[2] = p; o[3] = 255; o += 4; continue; }
      static uint32_t inv[256]; if (!inv[1]) for (int i = 1; i < 256; i++) inv[i] = (255 * 65536 + i / 2) / i; const uint32_t k = inv[a];
      auto un = [&](uint32_t v) { v = (v * k + 32768) >> 16; return (uint8_t)(v > 255 ? 255 : v); };
      o[0] = un(p >> 16 & 255); o[1] = un(p >> 8 & 255); o[2] = un(p & 255); o[3] = (uint8_t)a; o += 4;
    }
    js_imgPut(q.id, t.data(), q.w, q.h); q.stale = false;
  }
  q.blank = false; return q.id;
}
void BLImage::single() {                                                  // nobody else sees the change
  if (!b || (b.use_count() == 1 && !b->file)) return;
  auto n = std::make_shared<Body>(); n->w = b->w; n->h = b->h; n->blank = b->blank;
  if (!b->px.empty()) { n->px = b->px; n->stale = true; } else if (b->id >= 0) n->id = js_imgCopy(b->id, b->w, b->h);
  b = n;
}
int BLImage::target() { if (b && !b->own && !b->file) return b->id; single(); int i = page(); b->px.clear(); b->px.shrink_to_fit(); return i; }
BLResult BLImage::get_data(BLImageData* d) const {
  if (is_empty()) return BL_ERROR; Body& q = *b;
  if (q.px.empty()) {
    q.px.assign((size_t)q.w * q.h, 0);
    if (!q.blank && q.id >= 0) {
      js_imgGet(q.id, (uint8_t*)q.px.data(), q.w, q.h);
      for (uint32_t& p : q.px) { uint32_t a = p >> 24, r = p & 255, g = p >> 8 & 255, l = p >> 16 & 255; if (a != 255) { r = (r * a + 127) / 255; g = (g * a + 127) / 255; l = (l * a + 127) / 255; } p = a << 24 | r << 16 | g << 8 | l; }
    }
  }
  d->pixel_data = q.px.data(); d->stride = q.w * 4; d->size = {q.w, q.h}; return BL_SUCCESS;
}
BLResult BLImage::make_mutable(BLImageData* d) { if (is_empty()) return BL_ERROR; single(); BLResult r = get_data(d); b->stale = true; return r; }

void BLContext::begin(BLImage& i, const BLContextCreateInfo&) { end(); id = i.target(); if (id < 0) return; im = i; js_use(id); now = id; js_state(2); m = {}; dirty = true; stack.clear(); rule = 0; }
void BLContext::end() { if (id < 0) return; on(); js_state(3); now = -1; id = -1; im = BLImage(); }
void BLContext::save() { on(); js_state(0); stack.push_back(m); }
void BLContext::restore() { on(); js_state(1); if (!stack.empty()) { m = stack.back(); stack.pop_back(); } dirty = true; }
void BLContext::clear_all() { BLMatrix2D t = m; reset_transform(); go(); js_rect(2, 0, 0, im.width(), im.height()); m = t; dirty = true; }
void BLContext::fill_all(BLRgba32 c) { save(); reset_transform(); set_fill_style(c); go(); js_rect(0, 0, 0, im.width(), im.height()); restore(); }
void BLContext::blit(const BLImage& i, double sx, double sy, double sw, double sh, double dx, double dy, double dw, double dh, double device) { int p = i.page(); if (p < 0 || id < 0) return; go(); js_blit(p, sx, sy, sw, sh, dx, dy, dw, dh, device); }
