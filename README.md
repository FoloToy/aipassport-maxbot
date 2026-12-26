# MaxBot 表情与加载动画

- `index.html`：预览页，双击打开
- `loading.html`：独立加载页，`?theme=light|dark&motion=spin|flip|roll|orbit|bounce|shrink|scan|twist|sway|nod|draw&skin=solid|line|flat`
- `src/maxbot.js`：组件本体，零依赖（WebGL2，不支持时退回平面版）
- `export/<skin>/<theme>/`（不入库，运行 `node tools/export.mjs` 生成）：`.webp` 480px 透明底；`.gif` 240px 实底。平面款的绿光只在 GIF 里有

```html
<script src="maxbot.js"></script>
<max-bot expression="loading-spin" theme="auto" skin="solid"></max-bot>
```

`skin`：`solid` 立体实心，`line` 立体描边，`flat` 平面（同网站开屏，不需要 WebGL）。`loading-draw` 描边加载仅用于 `flat`。

`theme` 指页面背景的深浅，`auto` 依次看 `<html>` 的 `data-theme`、`light/dark` 类、系统设置。加 `follow` 会看向鼠标。

共 24 个表情、10 种加载动作（平面款另有 `draw`），名称见 `MaxBot.expressions`。圆眼为主，动作中会变成竖长、扁宽、眯缝、圆点等眼型。

`tools/check.html` 检查每段动画首尾相接、无跳变（在 Chrome 中打开）；`tools/sheet.html?skin=flat` 查看全部姿态。

改动作或配色后：`python3 tools/build.py` 更新预览页，`node tools/export.mjs [名称] [外观]` 重新导出（需要 Chrome、ffmpeg、img2webp）。
