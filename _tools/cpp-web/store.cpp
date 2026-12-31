// Settings and results: one text in the storage of the browser, as in the settings.txt of the native games
#include "store.h"
#include <cstdio>
#include <cstdlib>
#include <map>
#include "blend2d/blend2d.h"
JS(load) int js_load(char* out, int max);
JS(save) void js_save(const char* s, int n);
namespace Store {
static std::map<std::string, std::string> kv;
static std::string esc(const std::string& s) { std::string o; for (char c : s) { if (c == '\\') o += "\\\\"; else if (c == '\n') o += "\\n"; else o += c; } return o; }
static std::string unesc(const std::string& s) { std::string o; for (size_t i = 0; i < s.size(); i++) { if (s[i] == '\\' && i + 1 < s.size()) { i++; o += s[i] == 'n' ? '\n' : s[i]; } else o += s[i]; } return o; }
static void save() { std::string out; for (auto& [k, v] : kv) out += k + '=' + esc(v) + '\n'; js_save(out.data(), (int)out.size()); }
void init(const std::string&) {
  std::string all(1 << 18, 0); all.resize(js_load(all.data(), (int)all.size()));
  for (size_t i = 0; i < all.size();) { size_t e = std::min(all.find('\n', i), all.size()); std::string l = all.substr(i, e - i); size_t p = l.find('='); if (p != std::string::npos) kv[l.substr(0, p)] = unesc(l.substr(p + 1)); i = e + 1; }
}
bool has(const std::string& k) { return kv.count(k) > 0; }
std::string getStr(const std::string& k, const std::string& d) { auto it = kv.find(k); return it == kv.end() ? d : it->second; }
double getNum(const std::string& k, double d) { auto it = kv.find(k); if (it == kv.end()) return d; char* e; double v = std::strtod(it->second.c_str(), &e); return e == it->second.c_str() ? d : v; }
bool getBool(const std::string& k, bool d) { auto it = kv.find(k); return it == kv.end() ? d : it->second == "true"; }
void set(const std::string& k, const std::string& v) { kv[k] = v; save(); }
void set(const std::string& k, double v) { char b[40]; std::snprintf(b, sizeof b, "%.15g", v); kv[k] = b; save(); }
std::vector<std::string> keys(const std::string& prefix) { std::vector<std::string> v; for (auto it = kv.lower_bound(prefix); it != kv.end() && it->first.compare(0, prefix.size(), prefix) == 0; ++it) v.push_back(it->first); return v; }
void drop(const std::string& k) { if (kv.erase(k)) save(); }
void setBool(const std::string& k, bool v) { kv[k] = v ? "true" : "false"; save(); }
}  // namespace Store
