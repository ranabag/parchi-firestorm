"""One-time model installer. Only public model files go over the network."""

import concurrent.futures
import hashlib
import json
import os
import shutil
import time
import urllib.request
from pathlib import Path

ROOT = Path(
    os.environ.get(
        "PARCHI_HOME",
        Path.home() / "AppData" / "Local" / "Parchi"
        if os.name == "nt"
        else Path.home() / ".local" / "share" / "parchi",
    )
)
MODELS = ROOT / "models"
REPOS = {
    "asr": (
        "Systran/faster-whisper-small",
        ["config.json", "model.bin", "tokenizer.json", "vocabulary.txt"],
    ),
    "hi": (
        "rhasspy/piper-voices",
        [
            "hi/hi_IN/priyamvada/medium/hi_IN-priyamvada-medium.onnx" + suffix
            for suffix in ("", ".json")
        ],
    ),
    "en_IN": (
        "sulabhkatiyar/indic-tiny-tts-english",
        [
            "config.json",
            "LICENSE.md",
            "onnx/onnx_manifest.json",
            "onnx/text_encoder.onnx",
            "onnx/flow_decoder.onnx",
            "onnx/vocoder.onnx",
        ],
    ),
}
REVISIONS = {
    "Systran/faster-whisper-small": "536b0662742c02347bc0e980a01041f333bce120",
    "rhasspy/piper-voices": "58a8b9408e89ae616f72cdef2df05ebce43aa58d",
    "sulabhkatiyar/indic-tiny-tts-english": "c2b1dd7607a2198483a7373a4d861e6663cc1c7c",
}


def get(url, offset=0):
    headers = {"User-Agent": "ParchiSetup/1.0"}
    if offset:
        headers["Range"] = f"bytes={offset}-"
    return urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=180)


def sha(file):
    with file.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def fetch(item):
    repo, rev, name, dst, h, size = item
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists() and dst.stat().st_size == size and (not h or sha(dst) == h):
        return
    part = dst.with_suffix(dst.suffix + ".partial")
    for tries in range(3):
        try:
            offset = part.stat().st_size if part.exists() and part.stat().st_size < size else 0
            url = f"https://huggingface.co/{repo}/resolve/{rev}/{name}?download=true"
            with (
                get(url, offset) as response,
                part.open("ab" if offset and response.status == 206 else "wb") as output,
            ):
                shutil.copyfileobj(response, output, 1024 * 1024)
            if part.stat().st_size != size or (h and sha(part) != h):
                raise ValueError("Model download does not match the repository metadata")
            part.replace(dst)
            print("Verified", dst.name, size, flush=True)
            return
        except (OSError, ValueError) as e:
            print(name, str(e)[:125], flush=True)
            if tries == 2:
                raise
            time.sleep(3 + tries)


def install():
    metadata = {}
    batch = []
    for kind, (repo, names) in REPOS.items():
        if repo not in metadata:
            with get(
                f"https://huggingface.co/api/models/{repo}/revision/{REVISIONS[repo]}?blobs=true"
            ) as r:
                metadata[repo] = json.load(r)
        ref = metadata[repo]
        print(repo, ref["sha"], flush=True)
        for name in names:
            rec = next(f for f in ref["siblings"] if f["rfilename"] == name)
            batch.append(
                (
                    repo,
                    ref["sha"],
                    name,
                    MODELS / kind / Path(name).name,
                    rec.get("lfs", {}).get("sha256"),
                    rec["size"],
                )
            )
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        list(pool.map(fetch, batch))
    (MODELS / "revisions.json").write_text(
        json.dumps({k: v["sha"] for k, v in metadata.items()}, indent=2)
    )


if __name__ == "__main__":
    install()
