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

## 导出单篇讲义

打开讲义，点击标题上方收藏与专注阅读之间的下载图标，选择导出格式。导出内容与当前讲义一致，包含已应用的文字修订和原文链接。目录页只导出当前页及子页面链接。

| 格式 | 使用方法 |
| --- | --- |
| Markdown | 下载单个 `.md` 文件。图片使用站点的完整网址，查看图片需要联网。 |
| Markdown（含图片） | 下载 ZIP 后完整解压，让 `.md` 文件和 `images/` 目录保持在一起，即可离线查看正文和插图。视频和附件保留在线链接。 |
| PDF | 等待图片加载完成，在浏览器打印窗口选择「另存为 PDF」。默认使用 A4 纵向排版，隐藏导航、目录和操作按钮。可在打印设置中关闭浏览器附加的页眉和页脚。 |

ZIP 在浏览器中按需生成，同一张图只保存一次。图片下载失败时会自动重试两次，仍然失败则保留在线链接，并提示未打包的图片数量，可点击「重新导出」。

[导出脚本](scripts/export-markdown.mjs) 与站点共用润色后的内容块，生成独立的 `docs/public/exports/<slug>.md` 静态文件。普通表格使用 Markdown，合并单元格等复杂表格保留 HTML。该目录不参与 VitePress 页面编译，也无需提交。构建时会解析导出文件，逐篇核对代码块和图片地址。

## 讲义如何从 JSON 生成 Markdown

仓库用 JSON 保存飞书讲义快照，便于保留内容块的顺序、嵌套关系、行内格式和合并单元格等信息。启动开发服务器或构建站点时，项目先运行 [scripts/render.mjs](scripts/render.mjs) 生成 Markdown，再由 VitePress 读取这些文件。日常构建直接使用仓库中的快照，无需访问飞书。

以第一章 `chap01` 为例，转换过程分为三步。

1. **读取讲义**。脚本按 [content/index.json](content/index.json) 中的目录顺序和父子关系组织页面，根据文章标识 `slug` 找到 [content/chap01.json](content/chap01.json)。
2. **应用润色**。脚本按文章标识和内容块 ID 查找 [scripts/prose/](scripts/prose/) 中的修订。只有原文仍然匹配时，才在内存中替换对应的段落或列表项。重新导入后若原文已变，脚本会跳过该条修订并输出警告，快照保持不变。
3. **生成页面**。脚本递归遍历内容块，将标题和代码块转换成 Markdown，用内嵌 HTML 保留富文本、嵌套列表和合并表格等格式，并检查内容块是否遗漏。第一章写入 `docs/lectures/chap01.md`，各阶段的目录页则生成在 `docs/stages/` 下。

### 如何查看和修改讲义

| 命令 | 执行过程 |
| --- | --- |
| `npm run prepare:docs` | 单独执行 `node scripts/render.mjs`，生成 Markdown，方便检查转换结果 |
| `npm run dev` | npm 先通过 `predev` 生成 Markdown，再启动 VitePress 开发服务器 |
| `npm run build` | npm 先通过 `prebuild` 生成 Markdown，再构建静态站点并运行校验 |

**请勿直接修改生成的 Markdown。** [Git 忽略规则](.gitignore) 已排除 `docs/lectures/` 和 `docs/stages/`，因此在 GitHub 上看不到这些文件，下次生成时也会覆盖本地修改。

润色正文时，修改 `scripts/prose/` 中对应的修订记录，并同步更新行内格式范围。调整内容块的转换方式时，修改 `scripts/render.mjs`。开发服务器运行期间改动了这些文件，可以在另一个终端执行 `npm run prepare:docs` 重新生成页面。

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
- [content/index.json](content/index.json) 记录讲义顺序、父子关系和飞书原文地址。[content/attachments.json](content/attachments.json) 记录视频与本地文件的对应关系。
- docs/public/media 保存按内容去重的媒体文件。阶段二至五的部分静态插图按原尺寸转成 WebP，动图保留原格式。docs/.vitepress 包含导航、搜索和图片预览。点击或聚焦图片后按 Enter 打开预览，方向键切换，Esc 关闭。
- 向 main 推送文档、内容、脚本、依赖或发布配置的修改，会触发 Publish VitePress。构建时核对文字、表格、代码块及媒体，发布后访问首页、五个阶段目录、全部讲义和抽样图片。
- 常规发布只读取已提交的快照。按需运行 Import public lectures 可从公开知识库重新导入，并向 main 写入快照。导入依赖飞书网页公开数据结构，若格式或访问权限改变需重新核验。由 GitHub Actions 默认令牌创建的提交不会触发另一个 push 工作流，导入完成后可手动运行 Publish VitePress 发布新快照。

## 完整性复查

[完整检查](https://github.com/ihong-he/ai-note/actions/workflows/audit.yml) 可通过 Run workflow 手动运行。它只读，不会修改课程快照。

- compare 重新读取五个阶段的飞书目录及子页面，在临时目录里下载图片和附件，逐项比较内容块与媒体文件。检查沿用导入时的密钥遮盖规则，嵌入画板、电子表格只核对文档内的引用。
- live 直接请求 Pages 上的讲义、所有去重图片、PDF 和视频。校验文件摘要，并逐帧解码图片。它会下载全套媒体，日常推送只进行轻量线上抽检。
- 每次构建都会按正文顺序检查文字和图片，检查合并单元格的行列跨度，以及正文中的网址是否保留为链接。不会访问第三方资料网址。
