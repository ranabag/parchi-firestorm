"""Render a fixed list of practice replies locally. No student recordings or live answers."""

import hashlib
import io
import json
import subprocess
from pathlib import Path

from server.speech import MODELS, Speech


def encode(wav, dst):
    import av

    with av.open(io.BytesIO(wav)) as src, av.open(str(dst), "w", format="mp3") as out:
        track = out.add_stream("libmp3lame", rate=24000)
        track.cctx.layout = "mono"
        track.cctx.bit_rate = 64000
        for f in src.decode(audio=0):
            for p in track.encode(f):
                out.mux(p)
        for p in track.encode(None):
            out.mux(p)
    with av.open(str(dst)) as stream:
        assert next(stream.decode(audio=0)).samples > 0


def build():
    from piper_tts import PiperVoice

    from server.voice import IndianEnglish

    root = Path(__file__).resolve().parents[1]
    public = root / "public"
    pack = public / "clips"
    pack.mkdir(exist_ok=True)
    prompts = json.loads(subprocess.check_output(["node", "tools/context.cjs"], cwd=root))
    samples = json.loads((root / "tests/demo.json").read_text(encoding="utf8"))
    tts = Speech()
    clips = {}
    for lang, lines in prompts.items():
        clips[lang] = {}
        for line in lines:
            name = lang + "-" + hashlib.sha256(line.encode()).hexdigest()[:12] + ".mp3"
            if not (pack / name).exists():
                if lang not in tts.voices:
                    tts.voices[lang] = (
                        PiperVoice.load(str(MODELS / "hi" / "hi_IN-priyamvada-medium.onnx"))
                        if lang == "hi"
                        else IndianEnglish(MODELS / "en_IN")
                    )
                encode(tts.say(line, lang), pack / name)
            clips[lang][line] = name
        print(lang, len(lines), "recordings ready")
    examples = {lang: [item["text"] for item in rows[:6]] for lang, rows in samples.items()}
    payload = json.dumps({"clips": clips, "examples": examples}, ensure_ascii=False)
    (public / "clips.js").write_text(
        "const speechPack=" + payload + ";\n", encoding="utf8", newline="\n"
    )
    used = {f for group in clips.values() for f in group.values()}
    for extra in sorted(pack.glob("*.mp3")):
        if extra.name not in used:
            print("Unused recording:", extra.name)


if __name__ == "__main__":
    build()
