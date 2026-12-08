#!/usr/bin/env python3
"""Generate the draft Bangla voice clips used by the farmer app (farmer/audio/*.mp3).

DRAFT VOICE: these clips are synthesised with eSpeak NG (Bangla voice 'bn'), so they sound robotic. They exist to
demonstrate the workflow offline. Replace them with a native-speaker recording, and have the wording reviewed,
before any real farmer hears them (same file names, no code change).

Run:  pip install espeakng-loader && apt/ffmpeg available  ->  python3 tools/make_clips.py
Needs: ffmpeg and node on PATH. Wording comes from core/voice-scripts.js. Output: farmer/audio/<script id>-<pond number>.mp3 and farmer/audio/manifest.json
"""
import ctypes, json, os, struct, subprocess, tempfile, wave
import espeakng_loader as e

NUM = {"103": "একশো তিন", "142": "একশো বিয়াল্লিশ"}  # pond numbers spoken as words (ponds shown in the farmer app)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
# one source of wording: core/voice-scripts.js (also shown as the written text in both apps)
SCR = json.loads(subprocess.check_output(["node", "-e", "const V=require('./core/voice-scripts.js');console.log(JSON.stringify({s:V.SCRIPTS,p:V.CLIP_PONDS}))"], cwd=ROOT))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "farmer", "audio")

lib = ctypes.CDLL(e.get_library_path())
sr = lib.espeak_Initialize(2, 0, e.get_data_path().encode(), 0)
lib.espeak_SetVoiceByName.argtypes = [ctypes.c_char_p]
assert lib.espeak_SetVoiceByName(b"bn") == 0, "Bangla voice not available"
lib.espeak_SetParameter(1, 130, 0)  # speaking rate, slower than default
buf = []
CB = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.c_void_p)
def _cb(w, n, ev):
    if w and n > 0: buf.extend(w[i] for i in range(n))
    return 0
_keep = CB(_cb); lib.espeak_SetSynthCallback(_keep)

def synth(text, mp3):
    buf.clear(); b = text.encode("utf-8")
    lib.espeak_Synth(b, len(b) + 1, 0, 0, 0, 1, None, None); lib.espeak_Synchronize()
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as t: wav = t.name
    w = wave.open(wav, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes(struct.pack("<%dh" % len(buf), *buf)); w.close()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-ac", "1", "-b:a", "24k", mp3], check=True)
    os.unlink(wav)
    return len(buf) / sr

os.makedirs(OUT, exist_ok=True)
man = {"voice": "eSpeak NG bn (synthetic draft, needs native recording and wording review)", "clips": {}}
for old in os.listdir(OUT):
    if old.endswith(".mp3"): os.unlink(os.path.join(OUT, old))
for sid, sc in SCR["s"].items():
    if sc.get("noPond") or not sc.get("trigger"): continue
    for num in SCR["p"]:
        name = "%s-%s.mp3" % (sid, num)
        text = NUM[num] + " নম্বর পুকুর। " + sc["vbn"]   # the VOICE wording, pond name first (pond-wide: no place in front)
        sec = synth(text, os.path.join(OUT, name))
        man["clips"][name] = {"text": text, "seconds": round(sec, 1)}
        print(name, round(sec, 1), "s")
json.dump(man, open(os.path.join(OUT, "manifest.json"), "w"), ensure_ascii=False, indent=1)
