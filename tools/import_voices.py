#!/usr/bin/env python3
"""Turn the supplied voice recordings into the clips the farmer app plays (farmer/audio/<row>-<bn|en>.mp3).

The recordings are numbered 1 to 17 in the order of ORDER below ("bengali 7.wav", "english 7.wav"). Spelling of the
language does not matter: a name starting with "b" is Bangla, "e" is English. The recordings say the VOICE wording of
core/voice-scripts.js WITHOUT the pond name, so one clip serves every pond; the card shows which pond it is about.

Run:  python3 tools/import_voices.py "<folder with the .wav files>"      Needs ffmpeg and node on PATH.
To replace one message later, put only that file in a folder and run the same command: other clips are kept.
"""
import json, os, re, subprocess, sys

ORDER = ["do_warn", "do_crit_aer", "do_crit", "heat_do", "do_better", "ph_low_warn", "ph_low_crit", "ph_high_warn", "ph_high_crit",
         "t_low_warn", "t_low_crit", "t_high_warn", "t_high_crit", "off_urgent_do", "off_urgent", "dev_off", "phone_off"]
LOUD = -16.0  # LUFS: the recordings differ by about 8 dB, so every clip is brought to the same loudness
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "farmer", "audio")

def main(src):
    rows = json.loads(subprocess.check_output(["node", "-e", "console.log(JSON.stringify(require('./core/voice-scripts.js').SCRIPTS))"], cwd=ROOT))
    path = os.path.join(OUT, "manifest.json")
    man = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {"clips": {}}
    clips = man["clips"]
    for name in sorted(os.listdir(src)):
        m = re.match(r"([be])\w*\s*(\d+)\.wav$", name, re.I)
        if not m or not 1 <= int(m[2]) <= len(ORDER):
            print("SKIPPED, no matching message:", name); continue
        lang, sid = ("bn" if m[1].lower() == "b" else "en"), ORDER[int(m[2]) - 1]
        wav, out = os.path.join(src, name), "%s-%s.mp3" % (sid, lang)
        log = subprocess.run(["ffmpeg", "-nostats", "-hide_banner", "-i", wav, "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True, check=True).stderr
        gain = LOUD - float(json.loads(log[log.rindex("{"):log.rindex("}") + 1])["input_i"])
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af", "volume=%.2fdB,alimiter=limit=0.84:level=false" % gain, "-ac", "1", "-b:a", "64k", "-map_metadata", "-1", os.path.join(OUT, out)], check=True)
        sec = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(OUT, out)]))
        clips[out] = {"text": rows[sid]["vbn" if lang == "bn" else "ven"], "seconds": round(sec, 1), "source": name}
        print(out, "<-", name, "%.1f s, gain %+.1f dB" % (sec, gain))
    order = {"%s-%s.mp3" % (s, l): i for i, (s, l) in enumerate((s, l) for s in ORDER for l in ("bn", "en"))}
    man = {"voice": "Supplied voice recordings, Bangla and English, no pond name (Bangla and fisheries review still open)",
           "clips": dict(sorted(clips.items(), key=lambda kv: order.get(kv[0], 99)))}
    json.dump(man, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main(sys.argv[1])
