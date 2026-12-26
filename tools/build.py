"""把 src/page.html 与 src/maxbot.js 合成单文件 index.html（双击即可打开）。"""
from pathlib import Path
r = Path(__file__).resolve().parent.parent
page, js = (r/'src/page.html').read_text(), (r/'src/maxbot.js').read_text()
tag = '<script src="maxbot.js"></script>\n<script>'
assert tag in page
body = page.replace(tag, '<script>\n' + js + '</script>\n<script>')
(r/'dist').mkdir(exist_ok=True)
(r/'dist/maxbot-page.html').write_text(body)
(r/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style>\n' + body)
