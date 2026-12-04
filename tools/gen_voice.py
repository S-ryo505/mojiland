"""Turn every line the app says into a small voice file with a running VOICEVOX engine.

usage: python3 gen_voice.py lines.json www/voice
env:   VOICE_ID (VOICEVOX style id, default 3 = ずんだもん ノーマル), VOICE_SPEED, VOICE_PITCH, VOICE_INTONATION
Writes www/voice/v/NNN.ogg and www/voice/index.json ({"credit", "speaker", "lines": {spoken text: file}}).
"""
import json, os, subprocess, sys, tempfile, time, urllib.parse, urllib.request

BASE = "http://localhost:50021"
lines = json.load(open(sys.argv[1], encoding="utf-8"))
out = sys.argv[2]
speaker = int(os.environ.get("VOICE_ID") or 3)
speed = float(os.environ.get("VOICE_SPEED") or 0.95)
pitch = float(os.environ.get("VOICE_PITCH") or 0.0)
inton = float(os.environ.get("VOICE_INTONATION") or 1.25)


def call(path, data=None, ctype=None):
    req = urllib.request.Request(BASE + path, data=data, method="POST" if data is not None or "audio_query" in path else "GET")
    if ctype:
        req.add_header("Content-Type", ctype)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


for _ in range(120):  # the engine needs a while to start
    try:
        call("/version")
        break
    except Exception:
        time.sleep(3)
else:
    sys.exit("VOICEVOX engine did not start")

name = "VOICEVOX"
try:
    for s in json.loads(call("/speakers")):
        for st in s["styles"]:
            if st["id"] == speaker:
                name = s["name"]
except Exception:
    pass

os.makedirs(os.path.join(out, "v"), exist_ok=True)
mapping, failed = {}, 0
tmp = tempfile.mkdtemp()
for i, text in enumerate(lines):
    try:
        q = json.loads(call("/audio_query?" + urllib.parse.urlencode({"text": text, "speaker": speaker})))
        q.update(speedScale=speed, pitchScale=pitch, intonationScale=inton, volumeScale=1.2,
                 prePhonemeLength=0.05, postPhonemeLength=0.12)
        wav = call(f"/synthesis?speaker={speaker}", json.dumps(q).encode(), "application/json")
        src = os.path.join(tmp, "a.wav")
        open(src, "wb").write(wav)
        rel = f"v/{i:03d}.ogg"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-ac", "1", "-c:a", "libopus", "-b:a", "40k",
                        os.path.join(out, rel)], check=True)
        mapping[text] = rel
    except Exception as e:  # a line that fails falls back to the tablet's own speech
        failed += 1
        print("skip:", text, e)

json.dump({"credit": "VOICEVOX:" + name, "speaker": speaker, "lines": mapping},
          open(os.path.join(out, "index.json"), "w", encoding="utf-8"), ensure_ascii=False)
print(f"voice: {len(mapping)} lines, {failed} skipped, credit VOICEVOX:{name}")
