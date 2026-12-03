#!/usr/bin/env python3
"""Generate the draft Bangla voice clips used by the farmer app (farmer/audio/*.mp3).

DRAFT VOICE: these clips are synthesised with eSpeak NG (Bangla voice 'bn'), so they sound robotic. They exist to
demonstrate the workflow offline. Replace them with a native-speaker recording, and have the wording reviewed,
before any real farmer hears them (same file names, no code change).

Run:  pip install espeakng-loader && apt/ffmpeg available  ->  python3 tools/make_clips.py
Needs: ffmpeg on PATH. Output: farmer/audio/<kind>-<pond number>.mp3 and farmer/audio/manifest.json
"""
import ctypes, json, os, struct, subprocess, tempfile, wave
import espeakng_loader as e

NUM = {"103": "একশো তিন", "142": "একশো বিয়াল্লিশ"}  # pond numbers spoken as words (ponds shown in the farmer app)
KINDS = {  # kind -> sentence; {n} = pond number. One short next step each; no treatment advice.
    "offline": "{n} নম্বর পুকুরের যন্ত্র থেকে নতুন তথ্য আসছে না। সাহায্য পেতে ফোনের চিহ্নে চাপ দিন।",
    "oxygen": "{n} নম্বর পুকুরে অক্সিজেন খুব কম। এখনই পুকুরে গিয়ে দেখুন।",
}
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
for kind, tpl in KINDS.items():
    for num, words in NUM.items():
        name = "%s-%s.mp3" % (kind, num); text = tpl.replace("{n}", words)
        sec = synth(text, os.path.join(OUT, name))
        man["clips"][name] = {"text": text, "seconds": round(sec, 1)}
        print(name, round(sec, 1), "s")
json.dump(man, open(os.path.join(OUT, "manifest.json"), "w"), ensure_ascii=False, indent=1)
