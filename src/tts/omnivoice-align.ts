/**
 * Phép tính thuần cho đường giọng OmniVoice chạy trên máy.
 *
 * OmniVoice không trả mốc từng ký tự như ElevenLabs, nên mốc chữ lấy từ
 * mlx-whisper (word_timestamps) chạy trên chính file giọng đã xử lý, rồi khớp
 * ngược về lời trong SCRIPT.md. Hai bên lệch nhau ở ba chỗ:
 *
 *   1. SCRIPT viết số bằng chữ ("hai nghìn không trăm hai mươi lăm"), Whisper
 *      trả chữ số ("2025"). Chữ số được đọc thành âm tiết rồi mới so.
 *   2. Whisper nghe sai tên riêng ("Replit" thành "Rếp-lít"). Chữ cùng vị trí
 *      vẫn cho mốc, vì sai ở mặt chữ chứ không sai ở thời điểm.
 *   3. Whisper bỏ sót hoặc thêm chữ. Chữ bị sót chia thời gian theo độ dài giữa
 *      hai mốc kề, chữ thừa thì bỏ.
 *
 * Khớp bằng quy hoạch động trên dãy âm tiết (kiểu khoảng cách sửa chuỗi), nên
 * một chữ lệch không kéo lệch cả câu.
 */

import { stripAudioTags } from "../utils/audio-tags.js";

/** Lời gửi cho OmniVoice. Thẻ cảm xúc kiểu `[warm]` bị máy đọc to nên phải bỏ. */
export function textForOmniVoice(text: string): string {
  return stripAudioTags(text);
}

export interface ScriptToken {
  /** Chữ hiển thị, còn dấu câu dính kèm (giống words của đường ElevenLabs). */
  text: string;
  /** Các âm tiết đã chuẩn hoá để so. */
  units: string[];
  /** `units` nối bằng dấu cách. */
  key: string;
}

export interface AsrWord {
  text: string;
  start: number;
  end: number;
}

export interface AlignedWord {
  text: string;
  s: number;
  e: number;
  how: "match" | "sub" | "interp";
}

export interface AlignStats {
  matched: number;
  substituted: number;
  interpolated: number;
}

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const SCALES = ["", "nghìn", "triệu", "tỷ"];

function readTwo(n: number, full: boolean): string[] {
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (t === 0) return full && u > 0 ? ["linh", DIGITS[u]] : u > 0 ? [DIGITS[u]] : [];
  const out = t === 1 ? ["mười"] : [DIGITS[t], "mươi"];
  if (u === 0) return out;
  if (u === 5) return [...out, "lăm"];
  if (u === 1 && t > 1) return [...out, "mốt"];
  return [...out, DIGITS[u]];
}

function readThree(n: number, full: boolean): string[] {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h === 0 && !full) return readTwo(rest, false);
  const head = [DIGITS[h], "trăm"];
  return rest === 0 ? head : [...head, ...readTwo(rest, true)];
}

/** Đọc một số nguyên không âm thành âm tiết tiếng Việt (cách đọc phổ thông). */
export function readNumberVi(n: number): string[] {
  if (!Number.isInteger(n) || n < 0) throw new Error(`readNumberVi: cần số nguyên không âm, nhận ${n}`);
  if (n === 0) return ["không"];
  const groups: number[] = [];
  for (let x = n; x > 0; x = Math.floor(x / 1000)) groups.push(x % 1000);
  if (groups.length > SCALES.length) return String(n).split("").map((d) => DIGITS[Number(d)]);
  const out: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const lead = i === groups.length - 1;
    out.push(...readThree(g, !lead));
    if (SCALES[i]) out.push(SCALES[i]);
  }
  return out;
}

/** Một cụm số kiểu 130, 1.000, 2,61 thành âm tiết. */
export function readNumeral(raw: string): string[] {
  if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) return readNumberVi(Number(raw.replace(/[.,]/g, "")));
  const dec = /^(\d+)[.,](\d{1,2})$/.exec(raw);
  if (dec) {
    const frac = dec[2].startsWith("0") ? dec[2].split("").map((d) => DIGITS[Number(d)]) : readNumberVi(Number(dec[2]));
    return [...readNumberVi(Number(dec[1])), "phẩy", ...frac];
  }
  if (/^\d+$/.test(raw)) {
    return raw.length > 12 ? raw.split("").map((d) => DIGITS[Number(d)]) : readNumberVi(Number(raw));
  }
  return raw.split(/[.,]/).filter(Boolean).flatMap((p) => readNumeral(p));
}

/** Một token (của Whisper hoặc SCRIPT) thành dãy âm tiết đã chuẩn hoá. */
export function expandAsrToken(text: string): string[] {
  const t = text.normalize("NFC").toLowerCase().trim();
  const pct = t.includes("%");
  // Giữ chữ, số, và dấu phân cách nằm GIỮA hai chữ số.
  const core = t.replace(/(?<!\d)[.,]|[.,](?!\d)/g, "").replace(/[^\p{L}\p{N}.,]/gu, "");
  const out: string[] = [];
  for (const m of core.matchAll(/(\d[\d.,]*)|(\p{L}+)/gu)) {
    if (m[1]) out.push(...readNumeral(m[1]));
    else out.push(m[2]);
  }
  if (pct && out.length) out.push("phần", "trăm");
  return out;
}

export function scriptTokens(text: string): ScriptToken[] {
  const out: ScriptToken[] = [];
  for (const m of textForOmniVoice(text).matchAll(/\S+/g)) {
    const units = expandAsrToken(m[0]);
    if (!units.length) continue;
    out.push({ text: m[0], units, key: units.join(" ") });
  }
  return out;
}

/** Biến thể đọc cùng nghĩa, nhất là khi đọc số. */
const CANON: Record<string, string> = { lẻ: "linh", ngàn: "nghìn", tư: "bốn", lăm: "năm", nhăm: "năm", mốt: "một", tỉ: "tỷ" };
const canon = (u: string) => CANON[u] ?? u;
const bare = (u: string) => u.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");

/** 0 trùng, 0.2 gần trùng (khác dấu hoặc biến thể), 1 khác hẳn. */
function unitCost(a: string, b: string): number {
  if (a === b) return 0;
  const ca = canon(a);
  const cb = canon(b);
  if (ca === cb) return 0.2;
  if (bare(ca) === bare(cb)) return 0.2;
  return 1;
}

const GAP = 1;

/**
 * Khớp lời SCRIPT với chữ Whisper. `bounds` là khoảng có tiếng nói của dòng,
 * dùng làm mép khi phải chia thời gian cho chữ không khớp được.
 */
export function alignWords(
  tokens: readonly ScriptToken[],
  asr: readonly AsrWord[],
  bounds: { start: number; end: number },
): { words: AlignedWord[]; stats: AlignStats } {
  const S: { u: string; tok: number }[] = [];
  tokens.forEach((t, i) => t.units.forEach((u) => S.push({ u, tok: i })));
  const W: { u: string; s: number; e: number }[] = [];
  for (const a of asr) {
    const units = expandAsrToken(a.text);
    const step = (a.end - a.start) / Math.max(1, units.length);
    units.forEach((u, k) => W.push({ u, s: a.start + k * step, e: a.start + (k + 1) * step }));
  }

  // Quy hoạch động: D[i][j] = chi phí khớp S[0..i) với W[0..j).
  const n = S.length;
  const m = W.length;
  const D: Float64Array[] = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) D[i][0] = i * GAP;
  for (let j = 1; j <= m; j++) D[0][j] = j * GAP;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      D[i][j] = Math.min(D[i - 1][j - 1] + unitCost(S[i - 1].u, W[j - 1].u), D[i - 1][j] + GAP, D[i][j - 1] + GAP);
    }
  }
  const hit: { s: number; e: number; exact: boolean }[][] = tokens.map(() => []);
  for (let i = n, j = m; i > 0 || j > 0; ) {
    if (i > 0 && j > 0) {
      const c = unitCost(S[i - 1].u, W[j - 1].u);
      if (Math.abs(D[i][j] - (D[i - 1][j - 1] + c)) < 1e-9) {
        hit[S[i - 1].tok].push({ s: W[j - 1].s, e: W[j - 1].e, exact: c < 1 });
        i--;
        j--;
        continue;
      }
    }
    if (i > 0 && Math.abs(D[i][j] - (D[i - 1][j] + GAP)) < 1e-9) i--;
    else j--;
  }

  const stats: AlignStats = { matched: 0, substituted: 0, interpolated: 0 };
  const words: (AlignedWord | null)[] = tokens.map((t, i) => {
    const h = hit[i];
    if (!h.length) return null;
    const exact = h.some((x) => x.exact);
    if (exact) stats.matched++;
    else stats.substituted++;
    return { text: t.text, s: Math.min(...h.map((x) => x.s)), e: Math.max(...h.map((x) => x.e)), how: exact ? "match" : "sub" };
  });

  // Giữ thứ tự thời gian: chữ sau không được bắt đầu trước chữ trước.
  let last = bounds.start;
  for (const wd of words) {
    if (!wd) continue;
    wd.s = Math.max(wd.s, last);
    wd.e = Math.max(wd.e, wd.s);
    last = wd.s;
  }

  // Chữ không khớp được: chia khoảng trống giữa hai mốc kề theo độ dài chữ.
  for (let i = 0; i < words.length; ) {
    if (words[i]) {
      i++;
      continue;
    }
    let k = i;
    while (k < words.length && !words[k]) k++;
    const lo = i > 0 ? words[i - 1]!.e : bounds.start;
    const hi = Math.max(lo, k < words.length ? words[k]!.s : bounds.end);
    const weights = tokens.slice(i, k).map((t) => Math.max(1, t.key.replace(/ /g, "").length));
    const total = weights.reduce((a, b) => a + b, 0);
    let at = lo;
    for (let x = i; x < k; x++) {
      const len = ((hi - lo) * weights[x - i]) / total;
      words[x] = { text: tokens[x].text, s: at, e: at + len, how: "interp" };
      at += len;
      stats.interpolated++;
    }
    i = k;
  }
  return { words: words as AlignedWord[], stats };
}

/** `--lines 5,6` hoặc `--lines 2-4,7` thành danh sách số khung, tăng dần, không trùng. */
export function parseLineSelection(arg: string): number[] {
  const parts = arg.split(",").map((s) => s.trim()).filter(Boolean);
  if (!parts.length) throw new Error("--lines rỗng (đúng: --lines 5,6 hoặc --lines 2-4)");
  const out = new Set<number>();
  for (const p of parts) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(p);
    if (!m) throw new Error(`--lines sai cú pháp ở "${p}" (đúng: 5,6 hoặc 2-4)`);
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (b < a) throw new Error(`--lines: khoảng ngược "${p}"`);
    for (let x = a; x <= b; x++) out.add(x);
  }
  return [...out].sort((x, y) => x - y);
}
