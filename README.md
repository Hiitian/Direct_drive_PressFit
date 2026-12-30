# Direct_drive_PressFit

**本末动力 Direct Drive · 轴孔过盈配合计算器**

输入轴型、润滑状态、尺寸公差和材料，估算最大与最小滑动压入力、起滑扭矩，并分别检查轴和轮毂的屈服风险。

[打开单文件 HTML 的下载页](./out/轴孔过盈配合计算器.html) · [计算模型](./src/model.js) · [材料与摩擦系数](./src/data.json)

## 直接使用

在 GitHub 上打开上方下载页，点击 **Download raw file**，用 Edge 或 Chrome 打开下载的 HTML。计算、示意图和本地材料检索均可离线使用。

1. 选择实心圆轴、空心圆轴或 D 形轴，并设置润滑状态。
2. 按图纸输入轴和孔的公称尺寸、上偏差、下偏差、轮毂等效外径及有效配合长度，单位均为 mm。零偏差填 0。空心轴还需内径，D 形轴还需两侧扁位跨距。
3. 分别选择轴和孔的材料。可按中英文名称、牌号或状态检索，输入数值可覆盖默认参数，清空后恢复默认。
4. 读取两组极限配合的结果。压入力可选 kgf、N、kN，扭矩可选 N·m、kgf·m、kgf·cm。

使用内置 P06 算例时，可用下表快速核对构建结果。

| 工况 | 直径过盈量 | 滑动压入力 | 起滑扭矩 |
| --- | ---: | ---: | ---: |
| 轴上限与孔下限 | 29 μm | 214.89 kgf | 4.215 N·m |
| 轴下限与孔上限 | 6 μm | 43.90 kgf | 0.864 N·m |

按弹性接触模型估算，D 形轴按有效接触弧计算起滑扭矩。扁位接触后的承载能力另列在明细中。发生屈服或扁位干涉时，需结合实际工况校核。

## 本地开发

建议使用 Node.js 22 或更高版本。在仓库根目录运行以下命令，无需安装第三方依赖。

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 在 http://127.0.0.1:5173 预览。编辑源文件后刷新页面 |
| `npm run build` | 将代码、材料数据和示意图合并到 `out/` 下的单文件 HTML |
| `npm test` | 重建并检查基准算例、单位换算、查询、导入、属性恢复与 HTML 保存 |
| `npm run test:all` | 加跑全部轴孔材料配对、三种轴型和两种润滑状态 |

## 维护指南

| 要修改的内容 | 文件 |
| --- | --- |
| 压入力、起滑扭矩、屈服初筛和尺寸校验 | [model.js](src/model.js) |
| 默认算例、摩擦系数组合与基础材料 | [data.json](src/data.json) |
| 材料记录与在线链接 | [stock.json](src/stock.json)、[profiles.json](src/profiles.json)、[variants.json](src/variants.json) |
| 中英文搜索、属性解析、导入与保存 | [library.js](src/library.js)、[paste.js](src/paste.js)、[reader.js](src/reader.js)、[storage.js](src/storage.js) |
| 页面、交互与配合图 | [layout.html](src/layout.html)、[style.css](src/style.css)、[ui.js](src/ui.js)、[events.js](src/events.js)、[dialogs.js](src/dialogs.js)、[diagram.js](src/diagram.js)、[parts](src/parts/) |
| 单文件打包与回归测试 | [build.mjs](build.mjs)、[tests](tests/) |

- 修改代码后运行 `npm test`，将源码与重新生成的 HTML 一起提交。直接改动构建产物会在下次打包时被覆盖。
- 增加材料可在 `stock.json` 的 `extra` 数组中添加独立记录。填写名称、状态、摩擦分组、来源、弹性模量 `e`（GPa）、泊松比 `nu`、屈服参考值 `sy`（MPa，未知填 `null`）。检查去重后的条数，更新 tests/verify_search.mjs 中的条数基准并运行全量测试。
- 个人材料可在页面中导入。使用下载的含自定义材料副本，或明确授权写回本地文件。提交前重新构建，避免把个人数据带入公共仓库。

## 数据说明

初版内置 830 组可计算的材料参数，其中 707 组有强度参考值。不同状态可对应同一牌号。本地检索包含自定义材料。在线入口通过 [MatWeb](https://www.matweb.com/) 查询或打开资料页，使用时需要联网。

基础公式和摩擦系数来自《轴孔压入力估算与屈服初筛》引用修复版，部分弹性参数来自《有限元分析用的材料属性表》。部分材料记录来自 [Space Mushroom](https://spacemushroom.com/)，依据 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 筛选、换算、翻译与整理。各条记录的具体来源和参考状态可在材料库中查看。
