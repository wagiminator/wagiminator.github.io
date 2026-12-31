// The part of Blend2D that the native games use, on top of the canvas of the browser (see README.md).
// Pictures and drawing contexts live on the page (platform.js); this side keeps the transformation, the path and the pixels it was asked for.
#pragma once
#include <cmath>
#include <cstdint>
#include <cstddef>
#include <memory>
#include <vector>

#define JS(name) extern "C" __attribute__((import_module("js"), import_name(#name)))
JS(use) void js_use(int id);                                          // the context that the following calls draw into
JS(state) void js_state(int what);                                    // 0 save, 1 restore, 2 a new picture begins, 3 it is done
JS(tf) void js_tf(double a, double b, double c, double d, double e, double f);
JS(alpha) void js_alpha(double a);
JS(comp) void js_comp(int op);
JS(smooth) void js_smooth(int on);
JS(color) void js_color(int stroke, uint32_t argb);
JS(grad) void js_grad(int stroke, int radial, const double* v, int stops, const float* stop);
JS(line) void js_line(double width, int cap, int join);
JS(dash) void js_dash(const double* v, int n);
JS(path) void js_path(const float* v, int n, double version);
JS(fill) void js_fill(int evenOdd);
JS(stroke) void js_stroke();
JS(clip) void js_clip(double x, double y, double w, double h);
JS(rect) void js_rect(int kind, double x, double y, double w, double h);   // 0 fill, 1 stroke, 2 clear
JS(blit) void js_blit(int id, double sx, double sy, double sw, double sh, double dx, double dy, double dw, double dh, double device);   // device: width on the screen, 0: as it is
JS(imgNew) int js_imgNew(int w, int h, int soft);
JS(imgFree) void js_imgFree(int id);
JS(imgLoad) int js_imgLoad(const uint8_t* name, int n, int* w, int* h);
JS(imgGet) void js_imgGet(int id, uint8_t* rgba, int w, int h);
JS(imgPut) void js_imgPut(int id, const uint8_t* rgba, int w, int h);
JS(imgCopy) int js_imgCopy(int id, int w, int h);

typedef uint32_t BLResult;
enum : uint32_t { BL_SUCCESS = 0, BL_ERROR = 1 };
enum BLFormat { BL_FORMAT_PRGB32 = 1 };
enum BLCompOp { BL_COMP_OP_SRC_OVER = 0, BL_COMP_OP_PLUS, BL_COMP_OP_SRC_ATOP, BL_COMP_OP_DST_IN, BL_COMP_OP_MULTIPLY, BL_COMP_OP_DST_OUT, BL_COMP_OP_SRC_COPY };
enum BLPatternQuality { BL_PATTERN_QUALITY_NEAREST = 0, BL_PATTERN_QUALITY_BILINEAR };
enum BLStrokeCap { BL_STROKE_CAP_BUTT = 0, BL_STROKE_CAP_SQUARE, BL_STROKE_CAP_ROUND };
enum BLStrokeJoin { BL_STROKE_JOIN_MITER_CLIP = 0, BL_STROKE_JOIN_BEVEL = 3, BL_STROKE_JOIN_ROUND = 4 };
enum BLFillRule { BL_FILL_RULE_NON_ZERO = 0, BL_FILL_RULE_EVEN_ODD };
inline void bl_runtime_init() {}

struct BLRgba32 {
  uint32_t value = 0;
  BLRgba32() = default;
  explicit BLRgba32(uint32_t v) : value(v) {}
  BLRgba32(uint32_t r, uint32_t g, uint32_t b, uint32_t a = 255) : value(a << 24 | r << 16 | g << 8 | b) {}
  uint32_t r() const { return value >> 16 & 255; } uint32_t g() const { return value >> 8 & 255; } uint32_t b() const { return value & 255; } uint32_t a() const { return value >> 24; }
};
struct BLPoint { double x = 0, y = 0; BLPoint() = default; BLPoint(double a, double b) : x(a), y(b) {} };
struct BLPointI { int x = 0, y = 0; BLPointI() = default; BLPointI(int a, int b) : x(a), y(b) {} };
struct BLRect { double x, y, w, h; BLRect(double a, double b, double c, double d) : x(a), y(b), w(c), h(d) {} };
struct BLRectI { int x, y, w, h; BLRectI(int a, int b, int c, int d) : x(a), y(b), w(c), h(d) {} };
struct BLSizeI { int w = 0, h = 0; };

struct BLMatrix2D {
  double m00 = 1, m01 = 0, m10 = 0, m11 = 1, m20 = 0, m21 = 0;
  BLMatrix2D() = default;
  BLMatrix2D(double a, double b, double c, double d, double e, double f) : m00(a), m01(b), m10(c), m11(d), m20(e), m21(f) {}
  static BLMatrix2D make_scaling(double x, double y) { return {x, 0, 0, y, 0, 0}; }
  BLPoint map_point(double x, double y) const { return {x * m00 + y * m10 + m20, x * m01 + y * m11 + m21}; }
  BLMatrix2D before(const BLMatrix2D& t) const {                      // t is applied first, then this
    return {t.m00 * m00 + t.m01 * m10, t.m00 * m01 + t.m01 * m11, t.m10 * m00 + t.m11 * m10, t.m10 * m01 + t.m11 * m11, t.m20 * m00 + t.m21 * m10 + m20, t.m20 * m01 + t.m21 * m11 + m21};
  }
};

template <class T> struct BLArray {
  std::vector<T> v;
  bool is_empty() const { return v.empty(); }
  void append(const T& t) { v.push_back(t); }
  void append_data(const T* p, size_t n) { v.insert(v.end(), p, p + n); }
  const T* data() const { return v.data(); }
  size_t size() const { return v.size(); }
};

struct BLImageData { void* pixel_data = nullptr; intptr_t stride = 0; BLSizeI size; };
// A picture: a canvas on the page or a file of the game. Its pixels come over here only when the game asks for them; if it changes them,
// they go back before the picture is drawn the next time. Copies share the picture until one of them is changed.
class BLImage {
 public:
  struct Body {
    int id = -1, w = 0, h = 0; bool own = true, blank = false, stale = false, file = false;   // blank: nothing drawn yet; stale: the page has old pixels
    std::vector<uint32_t> px;
    ~Body() { if (own && id >= 0) js_imgFree(id); }
  };
  std::shared_ptr<Body> b;
  BLImage() = default;
  BLImage(int w, int h, BLFormat f) { create(w, h, f); }
  static BLImage screen(int id, int w, int h) { BLImage i; i.b = std::make_shared<Body>(); i.b->id = id; i.b->w = w; i.b->h = h; i.b->own = false; return i; }
  bool is_empty() const { return !b || b->w <= 0; }
  int width() const { return b ? b->w : 0; }
  int height() const { return b ? b->h : 0; }
  BLResult create(int w, int h, BLFormat) { b = std::make_shared<Body>(); b->w = w; b->h = h; b->blank = true; return BL_SUCCESS; }
  void reset() { b.reset(); }
  void convert(BLFormat) {}
  BLResult read_from_data(const BLArray<uint8_t>& name) {             // the "data" is the name of the file, the page has already read it
    if (name.is_empty()) return BL_ERROR; int w = 0, h = 0, id = js_imgLoad(name.data(), (int)name.size(), &w, &h); if (id < 0) return BL_ERROR;
    b = std::make_shared<Body>(); b->id = id; b->w = w; b->h = h; b->own = false; b->file = true; return BL_SUCCESS;
  }
  int page() const;                                                   // its number on the page, with the newest pixels
  int target();                                                       // the same, to draw into it
  BLResult get_data(BLImageData* d) const;
  BLResult make_mutable(BLImageData* d);
 private:
  void single();
};

class BLGradient {
 public:
  bool radial = false; double v[6] = {}; std::vector<float> stops;   // offset, r, g, b, a
  void add_stop(double o, BLRgba32 c) { for (float f : {(float)o, (float)c.r(), (float)c.g(), (float)c.b(), c.a() / 255.f}) stops.push_back(f); }
};
struct BLPattern {};

class BLPath {
 public:
  enum { MOVE, LINE, QUAD, CUBIC, CLOSE, ARC, RECT, ROUND };
  std::vector<float> v; double version = 0;
  void changed() { static double n = 0; version = ++n; }
  void clear() { v.clear(); changed(); }
  bool is_empty() const { return v.empty(); }
  void put(std::initializer_list<double> l) { for (double d : l) v.push_back((float)d); changed(); }
  void move_to(double x, double y) { put({MOVE, x, y}); }
  void line_to(double x, double y) { put({LINE, x, y}); }
  void quad_to(double a, double b, double x, double y) { put({QUAD, a, b, x, y}); }
  void cubic_to(double a, double b, double c, double d, double x, double y) { put({CUBIC, a, b, c, d, x, y}); }
  void close() { if (!v.empty()) put({CLOSE}); }
  void add_rect(double x, double y, double w, double h) { put({RECT, x, y, w, h}); }
};

struct BLContextCreateInfo { uint32_t thread_count = 0; };
class BLContext {
 public:
  BLContext() = default;
  explicit BLContext(BLImage& i) { begin(i); }
  ~BLContext() { end(); }
  BLContext(const BLContext&) = delete;
  void begin(BLImage& i, const BLContextCreateInfo& = {});
  void end();
  void save(); void restore();
  void set_transform(const BLMatrix2D& t) { m = t; dirty = true; }
  void reset_transform() { m = {}; dirty = true; }
  void apply_transform(const BLMatrix2D& t) { m = m.before(t); dirty = true; }
  void translate(double x, double y) { m.m20 += x * m.m00 + y * m.m10; m.m21 += x * m.m01 + y * m.m11; dirty = true; }
  void scale(double x, double y) { m.m00 *= x; m.m01 *= x; m.m10 *= y; m.m11 *= y; dirty = true; }
  void rotate(double a) { double s = std::sin(a), c = std::cos(a); apply_transform({c, s, -s, c, 0, 0}); }
  const BLMatrix2D& user_transform() const { return m; }
  const BLMatrix2D& final_transform() const { return m; }
  void set_global_alpha(double a) { on(); js_alpha(a); }
  void set_comp_op(BLCompOp o) { on(); js_comp(o); }
  void set_pattern_quality(BLPatternQuality q) { on(); js_smooth(q); }
  void set_fill_style(BLRgba32 c) { on(); js_color(0, c.value); }
  void set_stroke_style(BLRgba32 c) { on(); js_color(1, c.value); }
  void set_fill_style(const BLGradient& g) { on(); js_grad(0, g.radial, g.v, (int)g.stops.size() / 5, g.stops.data()); }
  void set_stroke_style(const BLGradient& g) { on(); js_grad(1, g.radial, g.v, (int)g.stops.size() / 5, g.stops.data()); }
  void set_fill_style(const BLPattern&) {}
  void set_stroke_width(double w) { on(); js_line(w, -1, -1); }
  void set_stroke_caps(BLStrokeCap c) { on(); js_line(-1, c, -1); }
  void set_stroke_join(BLStrokeJoin j) { on(); js_line(-1, -1, j); }
  void set_stroke_dash_array(const BLArray<double>& a) { on(); js_dash(a.data(), (int)a.size()); }
  void set_fill_rule(BLFillRule r) { rule = r; }
  void fill_path(const BLPath& p) { go(); js_path(p.v.data(), (int)p.v.size(), p.version); js_fill(rule); }
  void stroke_path(const BLPath& p) { go(); js_path(p.v.data(), (int)p.v.size(), p.version); js_stroke(); }
  void fill_rect(const BLRect& r) { go(); js_rect(0, r.x, r.y, r.w, r.h); }
  void stroke_rect(const BLRect& r) { go(); js_rect(1, r.x, r.y, r.w, r.h); }
  void clear_rect(const BLRectI& r) { go(); js_rect(2, r.x, r.y, r.w, r.h); }
  void clear_all();
  void fill_all(BLRgba32 c);
  void clip_to_rect(const BLRect& r) { go(); js_clip(r.x, r.y, r.w, r.h); }
  void clip_to_rect(const BLRectI& r) { go(); js_clip(r.x, r.y, r.w, r.h); }
  void blit_image(const BLPoint& p, const BLImage& i) { blit(i, 0, 0, i.width(), i.height(), p.x, p.y, i.width(), i.height(), 0); }
  void blit_image(const BLPointI& p, const BLImage& i) { blit_image(BLPoint(p.x, p.y), i); }
  void blit_image(const BLPoint& p, const BLImage& i, const BLRectI& s) { blit(i, s.x, s.y, s.w, s.h, p.x, p.y, s.w, s.h, 0); }
  void blit_image(const BLRect& r, const BLImage& i) { blit(i, 0, 0, i.width(), i.height(), r.x, r.y, r.w, r.h, 0); }
  void blit_image(const BLRect& r, const BLImage& i, const BLRectI& s) { blit(i, s.x, s.y, s.w, s.h, r.x, r.y, r.w, r.h, 0); }
  void blit(const BLImage& i, double sx, double sy, double sw, double sh, double dx, double dy, double dw, double dh, double device);
  void go() { on(); if (dirty) { js_tf(m.m00, m.m01, m.m10, m.m11, m.m20, m.m21); dirty = false; } }   // ready to draw
 private:
  static int now; int id = -1, rule = 0; bool dirty = true; BLMatrix2D m; std::vector<BLMatrix2D> stack; BLImage im;
  void on() { if (now != id) { js_use(id); now = id; } }
  friend class BLImage;
};
