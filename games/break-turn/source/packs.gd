extends SceneTree
# writes the files that are fetched when they are needed: one per aircraft, nation and landscape
#   godot --headless --path game --script packs.gd -- OUT
func _init() -> void:
	var out: String = OS.get_cmdline_user_args()[0]; var sets := {"w_land": ["assets/tex/fields.png"], "w_kanal": [], "w_fjord": [], "w_winter": ["assets/tex/fields_w.png"]}
	for w: String in ["kanal", "fjord", "winter"]:
		for k: String in ["h", "c", "b"]: sets["w_" + w].append("assets/world/%s_%s.bin" % [w, k])
	for f in DirAccess.get_files_at("res://assets/models"):
		if f.ends_with(".json"):
			var id := f.get_basename(); sets["a_" + id] = ["assets/tex/panel_%s.jpg" % id]
			for k: String in [".glb", "_c.glb", "_a.png", "_orm.png"]: sets["a_" + id].append("assets/models/" + id + k)
	for n: String in ["de", "uk", "us", "jp", "ru"]:
		sets["n_" + n] = ["assets/tex/wall_%s.jpg" % n, "assets/tex/dials_%s.png" % n]
		for i in range(1, 17): sets["n_" + n].append("assets/audio/v_%s%d.ogg" % [n, i])
	for s: String in sets:
		var p := PCKPacker.new(); p.pck_start(out.path_join(s + ".pck"))
		for f: String in sets[s]:
			if not f.ends_with(".bin"):
				var c := ConfigFile.new(); c.load("res://%s.import" % f); p.add_file("res://%s.import" % f, "res://%s.import" % f)
				for k in c.get_section_keys("remap"):
					if k.begins_with("path"): p.add_file(c.get_value("remap", k), c.get_value("remap", k))
			elif p.add_file("res://" + f, "res://" + f) != OK: push_error(f)
		p.flush()
	quit()
