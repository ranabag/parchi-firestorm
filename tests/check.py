"""Validate runtime and both local voices without using the network or mic."""

import io
import sys
import wave
from pathlib import Path

from server.speech import Speech

if __name__ == "__main__":
    print("Testing", sys.executable)
    voice = Speech()
    voice.load()
    if voice.status != "ready":
        raise SystemExit(voice.issue)
    assert voice.voices["en"].name == "en_lim_F"
    for lang, line in (("hi", "आपकी रसीद है?"), ("en", "Do you have your fee receipt?")):
        with wave.open(io.BytesIO(voice.say(line, lang))) as wav:
            assert wav.getnframes() > wav.getframerate() * 0.25
            print(lang, "synthesis ready", wav.getframerate(), "Hz")
        for i in range(6):
            assert (
                Path(__file__).resolve().parents[1] / "public" / "samples" / f"{lang}-{i}.wav"
            ).is_file()
    print("Whisper, Hindi, Indian English and both sets of demo clips are ready.")
