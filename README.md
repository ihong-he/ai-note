# AI 应用与智能体开发

[阅读站点](https://ihong-he.github.io/ai-note/) · [飞书原始目录](https://ncnras7pzxy3.feishu.cn/wiki/ApOTwD6ObinVhBkOyY3cvjj3nJe) · [构建记录](https://github.com/ihong-he/ai-note/actions/workflows/pages.yml)

[![AI 应用与智能体开发讲义首页，展示导航和五个阶段](./assets/homepage.png)](https://ihong-he.github.io/ai-note/)

博学谷《AI 应用与智能体开发》前五个阶段的 VitePress 阅读站。首页可展开各阶段目录，讲义页可从侧边栏切换阶段，或用中文搜索查找知识点。原有阶段一讲义网址保持不变。

| 阶段 | 目录及内容页 | 插图引用 | 飞书 |
| --- | ---: | ---: | --- |
| [阶段一 VibeCoding讲义](https://ihong-he.github.io/ai-note/stages/1.html) | 8 | 560 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/Xr79wuytmiTfPGkUSVNcTxwMnid) |
| [阶段二AI应用全栈开发基础讲义](https://ihong-he.github.io/ai-note/stages/2.html) | 14 | 311 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/OtJvwyC2iiZaCukCqBYcKRPanHc) |
| [阶段三RAG智能体开发讲义](https://ihong-he.github.io/ai-note/stages/3.html) | 18 | 363 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/TsW2wHZfCiaqePkCBlncRWbSnjf) |
| [阶段四_AI工程化-基础讲义](https://ihong-he.github.io/ai-note/stages/4.html) | 48 | 302 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/WinXwYroPihDAzkLlkJcMAl3nkc) |
| [阶段五AI工程化-微服务智能体](https://ihong-he.github.io/ai-note/stages/5.html) | 46 | 1,031 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/ONeaw8tU2i7RLCkgC1Qcb1Jmnih) |
| **合计** | **134** | **2,567** | |

站内收录正文、代码、普通表格和插图。阶段二的「总结」、飞书电子表格、画板、嵌入网页及未归档附件保留原文链接。示例中的疑似密钥已遮盖。原讲义与素材的权利归原作者所有。

## 本地开发

使用 Node.js 22。首次运行请完整克隆仓库，以便一起取得图片和视频。

```sh
npm ci
npm run dev
```

访问终端显示的 /ai-note/ 路径。生产预览使用以下命令。

```sh
npm run build
python3 scripts/verify-text.py
npm run preview
```

## Algolia 全文搜索

发布任务从 VitePress 构建结果中提取阶段、页面标题、分节标题、正文和示例代码，搜索结果可以直接跳转到相应小节。索引默认为 `ai-note`。如需改名，在 GitHub Actions 的 Variables 中设置 `ALGOLIA_INDEX_NAME`。请使用空的专用索引，以免影响已有数据。

在 [Actions Secrets](https://github.com/ihong-he/ai-note/settings/secrets/actions) 分别保存以下配置。

| 名称 | 用途 |
| --- | --- |
| `ALGOLIA_APP_ID` | Algolia Application ID |
| `ALGOLIA_SEARCH_API_KEY` | 前端可见，仅允许搜索本站索引。请勿填入管理或写入密钥 |
| `ALGOLIA_WRITE_API_KEY` | 仅在同步步骤使用，限制到本站索引，允许 search、browse、addObject、deleteObject、settings 和 editSettings |

首次配置或更换密钥后，运行 [Publish VitePress](https://github.com/ihong-he/ai-note/actions/workflows/pages.yml)。后续构建只写入新增或变化的记录，验证五个阶段的示例查询后再移除失效记录。两把密钥都未设置时保留本地搜索。只填一把密钥或验证失败时，发布会停止，线上保留上一版。

## 内容与维护

- course/catalog.json 定义课程总入口、五个阶段及各自的飞书目录。course/navigation.mjs 为首页、侧边栏和阶段页提供统一的目录结构。
- content/index.json 决定目录顺序、父子关系和原文地址。每篇讲义的 JSON 保留原始内容块之间的关系。attachments.json 记录视频映射。
- scripts/render.mjs 在启动和构建前把内容块转成 Markdown，并检查块的覆盖情况。docs/lectures 和 docs/stages 为自动生成目录，直接改这里的文件会在下次构建时被覆盖。
- docs/public/media 保存按内容去重的媒体文件。阶段二至五的部分静态插图按原尺寸转成 WebP，动图保留原格式。docs/.vitepress 包含导航、搜索和图片预览。点击或聚焦图片后按 Enter 打开预览，方向键切换，Esc 关闭。
- 向 main 推送文档、内容、脚本、依赖或发布配置的修改，会触发 Publish VitePress。构建时核对文字、表格、代码块及媒体，发布后访问首页、五个阶段目录、全部讲义和抽样图片。
- 常规发布只读取已提交的快照。按需运行 Import public lectures 可从公开知识库重新导入，并向 main 写入快照。导入依赖飞书网页公开数据结构，若格式或访问权限改变需重新核验。由 GitHub Actions 默认令牌创建的提交不会触发另一个 push 工作流，导入完成后可手动运行 Publish VitePress 发布新快照。

## 完整性复查

[完整检查](https://github.com/ihong-he/ai-note/actions/workflows/audit.yml) 可通过 Run workflow 手动运行。它只读，不会修改课程快照。

- compare 重新读取五个阶段的飞书目录及子页面，在临时目录里下载图片和附件，逐项比较内容块与媒体文件。检查沿用导入时的密钥遮盖规则，嵌入画板、电子表格只核对文档内的引用。
- live 直接请求 Pages 上的讲义、所有去重图片、PDF 和视频。校验文件摘要，并逐帧解码图片。它会下载全套媒体，日常推送只进行轻量线上抽检。
- 每次构建都会按正文顺序检查文字和图片，检查合并单元格的行列跨度，以及正文中的网址是否保留为链接。不会访问第三方资料网址。
