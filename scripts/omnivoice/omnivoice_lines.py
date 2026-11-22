"""Giọng OmniVoice chạy trên máy cho `npm run video:voice` (TTS_PROVIDER=omnivoice).

Hai lệnh, mỗi lệnh nạp model MỘT lần cho cả lô:

  python omnivoice_lines.py gen <job.json> <result.json>
      job: {model, ref_wav, ref_text, steps, speed, items: [{id, text, out}]}
      Sinh giọng clone từ ref_wav cho từng dòng, ghi wav 24 kHz vào `out`.

  python omnivoice_lines.py asr <job.json> <result.json>
      job: {asr_model, items: [{id, path}]}
      mlx-whisper word_timestamps, trả {id: {text, words: [[chữ, đầu, cuối], ...]}}.

Kết quả ghi ra file JSON, không in ra stdout, vì torch và mlx in cảnh báo lẫn vào.
"""
import json
import sys
import time


def gen(job, out_path):
    import numpy as np
    import soundfile as sf
    import torch
    from omnivoice import OmniVoice

    dev = "mps" if torch.backends.mps.is_available() else "cpu"
    dtype = torch.float16 if dev == "mps" else torch.float32
    t0 = time.time()
    model = OmniVoice.from_pretrained(job["model"], device_map=dev, dtype=dtype)
    prompt = model.create_voice_clone_prompt(ref_audio=job["ref_wav"], ref_text=job["ref_text"])
    load_s = time.time() - t0
    res = {"device": dev, "load_s": round(load_s, 2), "items": {}}
    for it in job["items"]:
        t1 = time.time()
        audio = model.generate(text=it["text"], voice_clone_prompt=prompt,
                               num_step=int(job["steps"]), speed=float(job["speed"]))
        if dev == "mps":
            torch.mps.synchronize()
        wav = np.asarray(audio[0], dtype=np.float32)
        sf.write(it["out"], wav, 24000)
        g = time.time() - t1
        res["items"][it["id"]] = {"gen_s": round(g, 2), "audio_s": round(len(wav) / 24000, 2)}
        print(f"  omnivoice {it['id']}: {g:.1f}s sinh, {len(wav) / 24000:.1f}s tiếng", file=sys.stderr, flush=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False)


def asr(job, out_path):
    import mlx_whisper

    res = {}
    for it in job["items"]:
        r = mlx_whisper.transcribe(it["path"], path_or_hf_repo=job["asr_model"], language="vi",
                                   word_timestamps=True, condition_on_previous_text=False)
        words = [[w["word"].strip(), round(float(w["start"]), 3), round(float(w["end"]), 3)]
                 for s in r["segments"] for w in s.get("words", []) if w["word"].strip()]
        res[it["id"]] = {"text": r["text"].strip(), "words": words}
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False)


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in ("gen", "asr"):
        sys.exit("Dùng: omnivoice_lines.py gen|asr <job.json> <result.json>")
    with open(sys.argv[2], encoding="utf-8") as f:
        job = json.load(f)
    (gen if sys.argv[1] == "gen" else asr)(job, sys.argv[3])
