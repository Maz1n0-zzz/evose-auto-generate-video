"""Giọng OmniVoice chạy trên máy cho `npm run video:voice`.

Bốn lệnh, mỗi lệnh nạp model MỘT lần cho cả lô:

  python omnivoice_lines.py gen <job.json> <result.json>
      job: {model, ref_wav, ref_text, steps, speed, items: [{id, text, out}]}
      Sinh giọng clone từ ref_wav cho từng mục, ghi wav 24 kHz vào `out`.

  python omnivoice_lines.py pick <job.json> <result.json>
      job: {asr_model, ctc_model, items: [{id, out, parts: [{orig, spoken, pause, cands: [wav]}]}]}
      Mỗi phần nghe mọi bản bằng Whisper và CTC, chấm điểm (cham.py), lấy bản cao nhất, cắt
      chỗ ngắt giữa câu, rồi ghép các phần của một dòng thành `out`.
      Trả {id: [{chon, diem, thieu, vap, lang_ms, nghe}, ...]}.

  python omnivoice_lines.py asr <job.json> <result.json>
      job: {asr_model, items: [{id, path}]}
      mlx-whisper word_timestamps, trả {id: {text, words: [[chữ, đầu, cuối], ...]}}.

  python omnivoice_lines.py check <job.json> <result.json>
      job: {ctc_model, items: [{id, spoken, path}]}
      CTC nghe lại bản xuất, trả {id: [cờ vấp, ...]}. Bản xuất phải sạch mới tính là xong.

Kết quả ghi ra file JSON, không in ra stdout, vì torch và mlx in cảnh báo lẫn vào.
"""
import contextlib
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


@contextlib.contextmanager
def atomic_path(path):
    """Ghi vào file tạm cùng thư mục, xong mới đổi tên. Hỏng giữa chừng thì file đích giữ nguyên.

    File tạm giữ đuôi của file đích, vì soundfile đoán định dạng theo đuôi.
    """
    base, ext = os.path.splitext(path)
    tmp = f"{base}.tmp{os.getpid()}{ext}"
    try:
        yield tmp
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def _write_json(path, data):
    with atomic_path(path) as tmp, open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)


def validate_pick_item(it):
    """Chặn từ đầu thứ làm lượt chọn bản sập giữa chừng hoặc ghi ra file lặng mà không báo."""
    if not it.get("parts"):
        raise ValueError(f"dòng {it.get('id')}: không có phần nào để đọc")
    for k, part in enumerate(it["parts"]):
        if not part.get("cands"):
            raise ValueError(f"dòng {it.get('id')} phần {k + 1}: không có bản sinh nào")
        if float(part.get("pause", 0)) < 0:
            raise ValueError(f"dòng {it.get('id')} phần {k + 1}: quãng nghỉ âm")


def choose(cands, scorer):
    """Chấm mọi bản, lấy điểm cao nhất. Một bản lỗi chỉ bị loại, không làm hỏng cả lô.

    scorer(cand) trả (điểm, tiếng, chi tiết). Trả (điểm, cand, tiếng, chi tiết).
    """
    best, errors = None, []
    for cand in cands:
        try:
            sc, y, info = scorer(cand)
        except Exception as e:  # một bản hỏng không được làm mất cả lô
            errors.append(f"{os.path.basename(cand)}: {e}")
            print(f"  ⚠ bỏ {os.path.basename(cand)}: {e}", file=sys.stderr, flush=True)
            continue
        if best is None or sc > best[0]:
            best = (sc, cand, y, info)
    if best is None:
        raise RuntimeError("mọi bản đều lỗi khi chấm: " + "; ".join(errors))
    return best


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
        wav = np.asarray(audio[0], dtype=np.float32).reshape(-1)
        if wav.size == 0:
            raise RuntimeError(f"{it['id']}: model sinh ra tiếng rỗng cho «{it['text']}»")
        with atomic_path(it["out"]) as tmp:
            sf.write(tmp, wav, 24000)
        g = time.time() - t1
        res["items"][it["id"]] = {"gen_s": round(g, 2), "audio_s": round(len(wav) / 24000, 2)}
        print(f"  omnivoice {it['id']}: {g:.1f}s sinh, {len(wav) / 24000:.1f}s tiếng", file=sys.stderr, flush=True)
    _write_json(out_path, res)


def _whisper(path, asr_model):
    import mlx_whisper

    return mlx_whisper.transcribe(path, path_or_hf_repo=asr_model, language="vi",
                                  word_timestamps=True, condition_on_previous_text=False)


class _Ctc:
    """wav2vec2 CTC: không có mô hình ngôn ngữ, nên giữ nguyên âm lặp và chỗ vấp."""

    def __init__(self, name):
        from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

        self.proc = Wav2Vec2Processor.from_pretrained(name)
        self.model = Wav2Vec2ForCTC.from_pretrained(name).eval()
        self.vocab = {v: k for k, v in self.proc.tokenizer.get_vocab().items()}

    def syllables(self, path):
        import librosa
        import numpy as np
        import torch

        x, _ = librosa.load(path, sr=16000, mono=True)
        x = x.astype(np.float32)
        with torch.no_grad():
            logits = self.model(self.proc(x, sampling_rate=16000, return_tensors="pt").input_values).logits[0]
        ids = logits.argmax(-1).tolist()
        step = len(x) / 16000 / max(len(ids), 1)
        syl, cur, start, prev = [], "", None, None
        for i, t in enumerate(ids):
            if t == prev:
                continue
            prev = t
            ch = self.vocab[t]
            if ch in ("<pad>", "<s>", "</s>", "<unk>"):
                continue
            if ch == "|":
                if cur:
                    syl.append([cur, round(start * step, 2), round(i * step, 2)])
                    cur = ""
                continue
            if not cur:
                start = i
            cur += ch
        if cur:
            syl.append([cur, round(start * step, 2), round(len(ids) * step, 2)])
        return syl


def pick(job, out_path):
    import numpy as np
    import soundfile as sf
    from cham import SR, score

    for it in job["items"]:
        validate_pick_item(it)
    ctc = _Ctc(job["ctc_model"])
    res = {}
    for it in job["items"]:
        clips, report = [], []
        for part in it["parts"]:
            def scorer(cand, part=part):
                x, sr = sf.read(cand, dtype="float32", always_2d=False)
                if sr != SR or x.ndim != 1 or x.size == 0:
                    raise ValueError(f"cần wav mono {SR} Hz có tiếng, nhận {sr} Hz, {x.ndim} chiều, {x.size} mẫu")
                heard = _whisper(cand, job["asr_model"])["text"].strip()
                return score(part["orig"], part["spoken"], heard, ctc.syllables(cand), x, sr)
            sc, cand, y, info = choose(part["cands"], scorer)
            clips += [y, np.zeros(int(SR * max(0.0, float(part.get("pause", 0)))), dtype=np.float32)]
            report.append({"chon": os.path.basename(cand), "diem": round(sc, 2), **info})
            print(f"  {it['id']}: chọn {os.path.basename(cand)}, điểm {sc:.1f}"
                  f"{', VẤP ' + '; '.join(info['vap']) if info['vap'] else ''}", file=sys.stderr, flush=True)
        with atomic_path(it["out"]) as tmp:
            sf.write(tmp, np.concatenate(clips[:-1]), SR)
        res[it["id"]] = report
    _write_json(out_path, res)


def asr(job, out_path):
    res = {}
    for it in job["items"]:
        r = _whisper(it["path"], job["asr_model"])
        words = [[w["word"].strip(), round(float(w["start"]), 3), round(float(w["end"]), 3)]
                 for s in r["segments"] for w in s.get("words", []) if w["word"].strip()]
        res[it["id"]] = {"text": r["text"].strip(), "words": words}
    _write_json(out_path, res)


def check(job, out_path):
    from cham import ctc_flags

    ctc = _Ctc(job["ctc_model"])
    res = {it["id"]: ctc_flags(it["spoken"], ctc.syllables(it["path"]))[0] for it in job["items"]}
    _write_json(out_path, res)


MODES = {"gen": gen, "pick": pick, "asr": asr, "check": check}

if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in MODES:
        sys.exit(f"Dùng: omnivoice_lines.py {'|'.join(MODES)} <job.json> <result.json>")
    with open(sys.argv[2], encoding="utf-8") as f:
        job = json.load(f)
    MODES[sys.argv[1]](job, sys.argv[3])
