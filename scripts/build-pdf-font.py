#!/usr/bin/env python3
"""PDF 用の日本語フォントサブセットを作る（Noto Sans CJK JP / SIL OFL）。
使う文字: リポジトリ内の文言から収集した文字 + ひらがな・カタカナ・記号 + JIS 第1水準漢字。
出力: public/fonts/noto-sans-jp-subset.otf と public/fonts/noto-sans-jp-subset.json（Unicode→GID）。
"""
import glob, json, re, sys
from fontTools.ttLib import TTFont, TTCollection
from fontTools import subset

SRC = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
chars = set()
for pat in ("i18n/*.json", "modules/**/*.ts", "components/**/*.tsx", "app/**/*.tsx", "docs/**/*.md"):
    for f in glob.glob(pat, recursive=True):
        chars |= {c for c in open(f, encoding="utf-8").read() if ord(c) > 0x7e}
chars |= {chr(c) for c in range(0x3000, 0x3100)} | {chr(c) for c in range(0xff01, 0xff5f)} | {chr(c) for c in range(0xff61, 0xffa0)}
chars |= set("…–—‘’“”•・※→←↑↓±×÷≤≥≠°′″○●△▲□■◇◆★☆✓")
for row in range(0x30, 0x50):  # JIS X 0208 第1水準（区16〜47）
    for cell in range(0xa1, 0xff):
        try: chars.add(bytes([row + 0x80, cell]).decode("euc_jp"))
        except UnicodeDecodeError: pass
chars = {c for c in chars if c.isprintable()}

coll = TTCollection(SRC)
font = next(f for f in coll.fonts if "JP" in f["name"].getDebugName(1))
opts = subset.Options(); opts.layout_features = []; opts.name_IDs = [0, 1, 2, 3, 4, 5, 6]; opts.notdef_outline = True; opts.hinting = False; opts.glyph_names = False
s = subset.Subsetter(opts); s.populate(text="".join(sorted(chars))); s.subset(font)
font.save("public/fonts/noto-sans-jp-subset.otf")
f2 = TTFont("public/fonts/noto-sans-jp-subset.otf")
order = f2.getGlyphOrder(); cmap = f2.getBestCmap()
json.dump({str(cp): order.index(g) for cp, g in cmap.items()}, open("public/fonts/noto-sans-jp-subset.json", "w"))
print(len(cmap), "chars")
