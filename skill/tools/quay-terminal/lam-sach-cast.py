#!/usr/bin/env python3
"""
Dọn file .cast của asciinema trước khi dựng thành video.

    python3 -I lam-sach-cast.py <vào.cast> <ra.cast> <giây cắt cuối> ["a:b:hệ số,..."]

1. Quãng lặng giữa hai sự kiện terminal chặn tối đa 2 giây.
2. Đoạn a tới b (giây gốc) tua nhanh theo hệ số, vd "23.5:63.1:2" là tua 2 lần.
3. Bỏ mọi sự kiện sau <giây cắt cuối>.
4. Che đường dẫn thư mục nhà: "$HOME/abc" hiện thành "~/abc", tên người dùng không lên hình.
"""

import json
import os
import sys

MAX_GAP = 2.0


def main(argv: list[str]) -> int:
    if len(argv) < 3:
        print(__doc__, file=sys.stderr)
        return 2
    src, dst, end = argv[0], argv[1], float(argv[2])
    segs = [tuple(map(float, x.split(":"))) for x in argv[3].split(",")] if len(argv) > 3 and argv[3] else []
    home = os.path.expanduser("~")
    user = os.path.basename(home)
    lines = open(src, encoding="utf-8").read().splitlines()
    head = json.loads(lines[0])
    head.pop("command", None)
    head.pop("env", None)
    out = [json.dumps(head)]
    v3 = head.get("version") == 3  # bản 3 ghi khoảng cách tới sự kiện trước, bản 2 ghi giây tuyệt đối
    t = 0.0  # giây gốc
    prev = 0.0
    acc = 0.0  # giây sau khi dọn, dùng cho bản 2
    for raw in lines[1:]:
        if not raw.strip() or raw.startswith("#"):
            continue
        e = json.loads(raw)
        t = t + e[0] if v3 else e[0]
        if t > end:
            break
        d = min(t - prev, MAX_GAP)
        prev = t
        for a, b, f in segs:
            if a <= t <= b:
                d = d / f
        if e[1] == "o":
            e[2] = e[2].replace(home, "~").replace(user, "user")
        acc += d
        e[0] = round(d if v3 else acc, 4)
        out.append(json.dumps(e, ensure_ascii=False))
    open(dst, "w", encoding="utf-8").write("\n".join(out) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
