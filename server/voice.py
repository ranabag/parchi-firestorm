"""Indian English for Parchi. Runs Indic Tiny TTS graphs directly on CPU.
Model and dataset attribution in README.md. Only local model files are loaded.
"""

import json
import re
import textwrap

import numpy as np
import onnxruntime as ort


class IndianEnglish:
    def __init__(self, folder):
        self.cfg = json.loads((folder / "config.json").read_text(encoding="utf-8"))
        self.symbols = {
            v[2:]: n for n, v in enumerate(self.cfg["vocab"]["symbols"]) if v.startswith("c:")
        }
        self.name = self.cfg["voices"]["female"]
        self.speaker = self.cfg["ids"]["speakers"][self.name]
        opt = ort.SessionOptions()
        opt.intra_op_num_threads = 3
        opt.inter_op_num_threads = 1

        def graph(name):
            return ort.InferenceSession(
                str(folder / (name + ".onnx")), sess_options=opt, providers=["CPUExecutionProvider"]
            )

        self.encode = graph("text_encoder")
        self.flow = graph("flow_decoder")
        self.vocoder = graph("vocoder")

    def speak_line(self, line):
        cfg = self.cfg["synthesis"]
        values = [self.symbols[c] for c in line if c in self.symbols]
        tokens = np.zeros((1, len(values) * 2 + 1), dtype=np.int64)
        tokens[0, 1::2] = values

        def single(n):
            return np.array([n], dtype=np.int64)

        encoded, log_time, condition = self.encode.run(
            None,
            {
                "tokens": tokens,
                "token_lengths": single(tokens.size),
                "language": single(0),
                "speaker": single(self.speaker),
                "style": single(0),
            },
        )
        frame_ends = np.cumsum(
            np.ceil(np.exp(log_time)).reshape(-1) * cfg["length_scale"][self.name]
        )
        frames = int(frame_ends[-1])
        if not 1 < frames < 4500:
            raise ValueError("Unsupported line length")
        index = np.searchsorted(frame_ends, np.arange(frames), side="right")
        mean = np.pad(encoded[:, :, index], ((0, 0), (0, 0), (0, frames % 2)))
        mask = np.ones((1, 1, mean.shape[-1]), np.float32)
        mask[:, :, frames:] = 0
        x = (
            np.random.default_rng(12).standard_normal(mean.shape, dtype=np.float32)
            * cfg["temperature"]
        )
        steps = cfg["n_timesteps"]
        for i in range(steps):
            step = self.flow.run(
                None,
                {
                    "x": x,
                    "mask": mask,
                    "mu": mean,
                    "t": np.array([i / steps], np.float32),
                    "cond": condition,
                },
            )[0]
            x += step / steps
        offset, scale = self.cfg["mel_stats"]
        real, imaginary = self.vocoder.run(
            None, {"mel": (x[:, :, :frames] * scale + offset).astype(np.float32)}
        )
        spectral = real[0] + 1j * imaginary[0]
        n, hop = 1024, 256
        window = np.hanning(n + 1)[:-1]
        blocks = np.fft.irfft(spectral.T, n=n) * window
        samples = np.zeros(n + (frames - 1) * hop)
        energy = np.zeros_like(samples)
        weights = window**2
        for i, block in enumerate(blocks):
            segment = slice(i * hop, i * hop + n)
            samples[segment] += block
            energy[segment] += weights
        return (samples / np.maximum(energy, 1e-8))[n // 2 : -n // 2]

    def synthesize_wav(self, text, out):
        rate = self.cfg["sample_rate"]
        out.setparams((1, 2, rate, 0, "NONE", "NONE"))
        text = (
            text.replace("’", "'")
            .replace("‘", "'")
            .replace("marksheet", "mark sheet")
            .replace("Marksheet", "Mark sheet")
        )
        text = re.sub(
            r"\bR([123])\b", lambda m: "rule " + ["", "one", "two", "three"][int(m[1])], text
        )
        text = re.sub(
            r"\d",
            lambda m: (
                " "
                + ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][
                    int(m[0])
                ]
                + " "
            ),
            text,
        )
        lines = re.split(r"(?<=[.?!])\s+", " ".join(text.split()))
        audio = []
        for line in lines[:24]:
            for section in textwrap.wrap(line, 160):
                if not re.search("[a-zA-Z]", section):
                    continue
                if audio:
                    audio.append(np.zeros(int(0.19 * rate)))
                audio.append(self.speak_line(section))
        if not audio:
            raise ValueError("English text required")
        buf = np.concatenate(audio)
        buf *= 0.92 / max(0.08, float(np.abs(buf).max()))
        out.writeframes((np.clip(buf, -1, 1) * 32767).astype("<i2").tobytes())
