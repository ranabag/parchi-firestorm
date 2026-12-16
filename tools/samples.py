"""Build local, synthetic demo recordings. Never accesses the microphone."""

import json
import sys
from pathlib import Path
from urllib.request import Request, urlopen

from tests.voice import cases

HOST = "http://127.0.0.1:8773"
ROOT = Path(__file__).resolve().parents[1]
folder = ROOT / "public" / "samples"
folder.mkdir(exist_ok=True)


def invoke(endpoint, payload, lang):
    headers = {"Origin": HOST, "X-Parchi": "1", "X-Language": lang}
    with urlopen(
        Request(HOST + "/api/" + endpoint, data=payload, headers=headers), timeout=60
    ) as res:
        return res.read()


if __name__ == "__main__":
    saved = ROOT / "tests" / "demo.json"
    partial = "--update" in sys.argv and saved.exists()
    checks = json.loads(saved.read_text(encoding="utf8")) if partial else {}
    for lang, lines in cases.items():
        if not partial:
            checks[lang] = []
        for index, line in enumerate(lines):
            output = folder / f"{lang}-{index}.wav" if index < 6 else None
            if (
                partial
                and f"{lang}-{index}" not in sys.argv[1:]
                and not (lang == "hi" and index == 5 and "hi-1" in sys.argv)
            ):
                continue
            if index == 5 and lang == "hi":
                audio = (folder / "hi-1.wav").read_bytes()
            elif (
                output
                and output.is_file()
                and lang not in sys.argv[1:]
                and f"{lang}-{index}" not in sys.argv[1:]
            ):
                audio = output.read_bytes()
            else:
                audio = invoke("say", line.encode("utf-8"), lang)
            heard = json.loads(invoke("hear", audio, lang))
            print(lang, index, heard, flush=True)
            if output:
                output.write_bytes(audio)
            if partial:
                checks[lang][index] = heard
            else:
                checks[lang].append(heard)
    saved.write_text(json.dumps(checks, ensure_ascii=False, indent=2), encoding="utf-8")
