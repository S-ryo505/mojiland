"""Print every character the app can show, so the font can be cut down to just those."""
import os, glob

chars = set(chr(c) for c in range(0x20, 0x7F))
for path in glob.glob("www/*.html") + glob.glob("www/*.js"):
    if path.endswith("three.min.js"):
        continue
    chars.update(open(path, encoding="utf-8").read())
chars.update(os.environ.get("CHILD_NAME", ""))
chars.update("ぁあぃいぅうぇえぉおかがきぎくぐけげこごさざしじすずせぜそぞただちぢっつづてでとどなにぬねのはばぱひびぴふぶぷへべぺほぼぽまみむめもゃやゅゆょよらりるれろゎわをんー・！？、。「」")
print("".join(sorted(c for c in chars if c.isprintable())))
