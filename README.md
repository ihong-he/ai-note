# AI Note · AI 应用与智能体开发

想做一个能按预算安排行程的旅行助手，或是一个能引用合同原文的保险顾问？这里收录了博学谷《AI 应用与智能体开发》前五个阶段的讲义。你可以从第一个提示词学起，也可以直接打开项目，跟着代码把一个功能做出来。

**[进入讲义网站 →](https://ihong-he.github.io/ai-note/)**　·　[从第一课开始](https://ihong-he.github.io/ai-note/lectures/chap01.html)　·　[继续上次阅读](https://ihong-he.github.io/ai-note/history.html)

[![AI Note 首页，选择学习阶段后即可展开对应讲义](./assets/homepage.png)](https://ihong-he.github.io/ai-note/)

## 先挑一个你想做的项目

| 想做什么 | 从哪里开始 | 接着做什么 |
| --- | --- | --- |
| 🗺️ 旅游规划小助手 | [用 Coze 搭建工作流](https://ihong-he.github.io/ai-note/lectures/chap05.html)，把天数、预算和兴趣变成行程 | [学习循环结构](https://ihong-he.github.io/ai-note/lectures/chap06.html)，批量处理多条数据 |
| 💬 AI 智能伴侣 | [用 Python 和 FastAPI 实现对话](https://ihong-he.github.io/ai-note/lectures/s2-07.html)，让角色按设定回复 | [接入 MySQL](https://ihong-he.github.io/ai-note/lectures/s2-08.html)，再用 [SQLAlchemy 管理数据](https://ihong-he.github.io/ai-note/lectures/s2-09.html) |
| 📚 AI 保险顾问 | [让 Agent 调用业务工具](https://ihong-he.github.io/ai-note/lectures/s3-07.html)，回答保险产品问题 | [接入条款知识库](https://ihong-he.github.io/ai-note/lectures/s3-10.html)，让用户能核对回答的依据 |

## 试读一条完整的 RAG 学习路线

**用户问「这份保险的等待期是多久？」时，怎样让 AI 找到对应条款，并告诉用户答案出自哪里？**

1. [为什么模型会给出看似可信的错误答案？](https://ihong-he.github.io/ai-note/lectures/s3-08.html#llm的幻觉)　理解模型的知识边界，认识检索增强生成（RAG）。
2. [一份长合同该怎么切？](https://ihong-he.github.io/ai-note/lectures/s3-10.html#切分策略)　用较短的片段匹配问题，再取回完整条款，保留上下文。
3. [用户换了个说法，还能搜到原文吗？](https://ihong-he.github.io/ai-note/lectures/s3-09.html#混合检索)　看看 Milvus 怎样结合语义相似度和关键词来检索。
4. [怎样让用户核对出处？](https://ihong-he.github.io/ai-note/lectures/s3-10.html#rag的引用溯源-了解)　跟着保险顾问案例，把检索到的条款和最终回答关联起来。

## 五个阶段，按基础选择起点

| 阶段 | 主要内容 | 推荐入口 |
| --- | --- | --- |
| [一 · VibeCoding](https://ihong-he.github.io/ai-note/stages/1.html) | Claude Code、提示词工程、智能体与工作流 | [如何把需求写成提示词](https://ihong-he.github.io/ai-note/lectures/chap02.html) |
| [二 · AI 应用全栈开发基础](https://ihong-he.github.io/ai-note/stages/2.html) | Python、FastAPI、MySQL、SQLAlchemy | [从 Python 数据与运算学起](https://ihong-he.github.io/ai-note/lectures/s2-01.html) |
| [三 · RAG 智能体开发](https://ihong-he.github.io/ai-note/stages/3.html) | LangChain、Milvus、LangGraph、智能客服 | [用 LangGraph 编排工作流](https://ihong-he.github.io/ai-note/lectures/s3-11.html) |
| [四 · AI 工程化基础](https://ihong-he.github.io/ai-note/stages/4.html) | Java、Spring Boot、MyBatis-Plus、轻客管家 | [实现文件上传和登录校验](https://ihong-he.github.io/ai-note/lectures/s4-02-12.html) |
| [五 · 微服务智能体](https://ihong-he.github.io/ai-note/stages/5.html) | 黑马商城、智链云途、微服务治理与模型集成 | [用 BERT 和大模型识别寄件物品](https://ihong-he.github.io/ai-note/lectures/s5-02-01-04.html) |

## 在电脑上跟着写，在手机上接着读

| [阅读讲义](https://ihong-he.github.io/ai-note/lectures/chap01.html) | [阅读记录与收藏](https://ihong-he.github.io/ai-note/history.html) | [导出讲义](https://ihong-he.github.io/ai-note/lectures/chap01.html) |
| :---: | :---: | :---: |
| [![手机阅读界面，标题上方可调整字号或进入专注阅读](./assets/mobile-reader.png)](https://ihong-he.github.io/ai-note/lectures/chap01.html) | [![阅读历史显示上次阅读位置、进度和收藏状态](./assets/mobile-two-records.png)](https://ihong-he.github.io/ai-note/history.html) | [![导出菜单提供 Markdown、含图片的 ZIP 和 PDF](./assets/mobile-export.png)](https://ihong-he.github.io/ai-note/lectures/chap01.html) |
| 调整字号，点开插图看细节 | 回到上次读到的位置，收藏常用章节 | 下载 Markdown、离线图文包或打印为 PDF |

想查一个概念？在站内搜索框输入「混合检索」或「登录校验」，点击结果就能跳到对应小节。读长文时，打开标题上方的**专注阅读**即可收起导航和侧栏。

### 给自己定一个每天能完成的目标

打开 [打卡与统计](https://ihong-he.github.io/ai-note/activity.html)，从 15、30、45、60、120 分钟中选一个每日目标，默认 30 分钟。当天有效阅读时长达标后自动打卡。点击日历中的某一天，还能查看当天读过哪些文章、读了几次、花了多长时间。

[![打卡与统计示例，展示连续打卡天数、阅读趋势和单篇阅读时长](./assets/activity-populated.png)](https://ihong-he.github.io/ai-note/activity.html)

> **换设备时记得带上阅读进度。** 阅读记录、收藏和打卡数据保存在当前浏览器。换电脑、换手机或清理浏览器数据前，先在「打卡与统计」中导出数据，再到新设备上导入。上图为示例数据。

**[现在开始阅读第一课 →](https://ihong-he.github.io/ai-note/lectures/chap01.html)**　·　[浏览全部课程](https://ihong-he.github.io/ai-note/)　·　[我的收藏](https://ihong-he.github.io/ai-note/history.html#saved)

---

## 资料来源与使用说明

讲义来自[博学谷飞书课程总目录](https://ncnras7pzxy3.feishu.cn/wiki/ApOTwD6ObinVhBkOyY3cvjj3nJe)。原讲义与素材的权利归原作者所有。

<details>
<summary>查看各阶段飞书原文、收录范围和页面数量</summary>

| 阶段 | 目录及内容页 | 插图引用 | 飞书 |
| --- | ---: | ---: | --- |
| [阶段一 VibeCoding讲义](https://ihong-he.github.io/ai-note/stages/1.html) | 8 | 560 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/Xr79wuytmiTfPGkUSVNcTxwMnid) |
| [阶段二AI应用全栈开发基础讲义](https://ihong-he.github.io/ai-note/stages/2.html) | 14 | 311 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/OtJvwyC2iiZaCukCqBYcKRPanHc) |
| [阶段三RAG智能体开发讲义](https://ihong-he.github.io/ai-note/stages/3.html) | 18 | 363 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/TsW2wHZfCiaqePkCBlncRWbSnjf) |
| [阶段四_AI工程化-基础讲义](https://ihong-he.github.io/ai-note/stages/4.html) | 48 | 302 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/WinXwYroPihDAzkLlkJcMAl3nkc) |
| [阶段五AI工程化-微服务智能体](https://ihong-he.github.io/ai-note/stages/5.html) | 46 | 1,031 | [原目录](https://ncnras7pzxy3.feishu.cn/wiki/ONeaw8tU2i7RLCkgC1Qcb1Jmnih) |
| **合计** | **134** | **2,567** | |

站内收录正文、代码、普通表格和插图。阶段二的「总结」、飞书电子表格、画板、嵌入网页及未归档附件保留原文链接。示例中的疑似密钥已遮盖。

</details>

<details>
<summary>如何离线阅读、保存图片和打印 PDF</summary>

打开讲义，点击标题上方收藏与专注阅读之间的下载图标，选择导出格式。导出内容与当前讲义一致，包含已应用的文字修订和原文链接。目录页只导出当前页及子页面链接。

| 格式 | 使用方法 |
| --- | --- |
| Markdown | 下载单个 `.md` 文件。图片使用站点的完整网址，查看图片需要联网。 |
| Markdown（含图片） | 下载 ZIP 后完整解压，让 `.md` 文件和 `images/` 目录保持在一起，即可离线查看正文和插图。视频和附件保留在线链接。 |
| PDF | 等待图片加载完成，在浏览器打印窗口选择「另存为 PDF」。默认使用 A4 纵向排版，隐藏导航、目录和操作按钮。可在打印设置中关闭浏览器附加的页眉和页脚。 |

ZIP 在浏览器中按需生成，同一张图只保存一次。图片下载失败时会自动重试两次，仍然失败则保留在线链接，并提示未打包的图片数量，可点击「重新导出」。

</details>

<details>
<summary>开发与维护 · JSON 转 Markdown、本地运行、搜索配置、部署与校验</summary>

[查看 GitHub Actions 构建记录](https://github.com/ihong-he/ai-note/actions/workflows/pages.yml)

### 下载文件如何生成

[导出脚本](scripts/export-markdown.mjs) 与站点共用润色后的内容块，生成独立的 `docs/public/exports/<slug>.md` 静态文件。普通表格使用 Markdown，合并单元格等复杂表格保留 HTML。该目录不参与 VitePress 页面编译，也无需提交。构建时会解析导出文件，逐篇核对代码块和图片地址。

### 讲义如何从 JSON 生成 Markdown

仓库用 JSON 保存飞书讲义快照，便于保留内容块的顺序、嵌套关系、行内格式和合并单元格等信息。启动开发服务器或构建站点时，项目先运行 [scripts/render.mjs](scripts/render.mjs) 生成 Markdown，再由 VitePress 读取这些文件。日常构建直接使用仓库中的快照，无需访问飞书。

以第一章 `chap01` 为例，转换过程分为三步。

1. **读取讲义**。脚本按 [content/index.json](content/index.json) 中的目录顺序和父子关系组织页面，根据文章标识 `slug` 找到 [content/chap01.json](content/chap01.json)。
2. **应用润色**。脚本按文章标识和内容块 ID 查找 [scripts/prose/](scripts/prose/) 中的修订。只有原文仍然匹配时，才在内存中替换对应的段落或列表项。重新导入后若原文已变，脚本会跳过该条修订并输出警告，快照保持不变。
3. **生成页面**。脚本递归遍历内容块，将标题和代码块转换成 Markdown，用内嵌 HTML 保留富文本、嵌套列表和合并表格等格式，并检查内容块是否遗漏。第一章写入 `docs/lectures/chap01.md`，各阶段的目录页则生成在 `docs/stages/` 下。

#### 如何查看和修改讲义

| 命令 | 执行过程 |
| --- | --- |
| `npm run prepare:docs` | 单独执行 `node scripts/render.mjs`，生成 Markdown，方便检查转换结果 |
| `npm run dev` | npm 先通过 `predev` 生成 Markdown，再启动 VitePress 开发服务器 |
| `npm run build` | npm 先通过 `prebuild` 生成 Markdown，再构建静态站点并运行校验 |

**请勿直接修改生成的 Markdown。** [Git 忽略规则](.gitignore) 已排除 `docs/lectures/` 和 `docs/stages/`，因此在 GitHub 上看不到这些文件，下次生成时也会覆盖本地修改。

润色正文时，修改 `scripts/prose/` 中对应的修订记录，并同步更新行内格式范围。调整内容块的转换方式时，修改 `scripts/render.mjs`。开发服务器运行期间改动了这些文件，可以在另一个终端执行 `npm run prepare:docs` 重新生成页面。

### 本地开发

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

### Algolia 全文搜索

发布任务从 VitePress 构建结果中提取阶段、页面标题、分节标题、正文和示例代码，搜索结果可以直接跳转到相应小节。索引默认为 `ai-note`。如需改名，在 GitHub Actions 的 Variables 中设置 `ALGOLIA_INDEX_NAME`。请使用空的专用索引，以免影响已有数据。

在 [Actions Secrets](https://github.com/ihong-he/ai-note/settings/secrets/actions) 分别保存以下配置。

| 名称 | 用途 |
| --- | --- |
| `ALGOLIA_APP_ID` | Algolia Application ID |
| `ALGOLIA_SEARCH_API_KEY` | 前端可见，仅允许搜索本站索引。请勿填入管理或写入密钥 |
| `ALGOLIA_WRITE_API_KEY` | 仅在同步步骤使用，限制到本站索引，允许 search、browse、addObject、deleteObject、settings 和 editSettings |

首次配置或更换密钥后，运行 [Publish VitePress](https://github.com/ihong-he/ai-note/actions/workflows/pages.yml)。后续构建只写入新增或变化的记录，验证五个阶段的示例查询后再移除失效记录。两把密钥都未设置时保留本地搜索。只填一把密钥或验证失败时，发布会停止，线上保留上一版。

### 内容与维护

- course/catalog.json 定义课程总入口、五个阶段及各自的飞书目录。course/navigation.mjs 为首页、侧边栏和阶段页提供统一的目录结构。
- [content/index.json](content/index.json) 记录讲义顺序、父子关系和飞书原文地址。[content/attachments.json](content/attachments.json) 记录视频与本地文件的对应关系。
- docs/public/media 保存按内容去重的媒体文件。阶段二至五的部分静态插图按原尺寸转成 WebP，动图保留原格式。docs/.vitepress 包含导航、搜索和图片预览。点击或聚焦图片后按 Enter 打开预览，方向键切换，Esc 关闭。
- 向 main 推送文档、内容、脚本、依赖或发布配置的修改，会触发 Publish VitePress。构建时核对文字、表格、代码块及媒体，发布后访问首页、五个阶段目录、全部讲义和抽样图片。
- 常规发布只读取已提交的快照。按需运行 Import public lectures 可从公开知识库重新导入，并向 main 写入快照。导入依赖飞书网页公开数据结构，若格式或访问权限改变需重新核验。由 GitHub Actions 默认令牌创建的提交不会触发另一个 push 工作流，导入完成后可手动运行 Publish VitePress 发布新快照。

### 完整性复查

[完整检查](https://github.com/ihong-he/ai-note/actions/workflows/audit.yml) 可通过 Run workflow 手动运行。它只读，不会修改课程快照。

- compare 重新读取五个阶段的飞书目录及子页面，在临时目录里下载图片和附件，逐项比较内容块与媒体文件。检查沿用导入时的密钥遮盖规则，嵌入画板、电子表格只核对文档内的引用。
- live 直接请求 Pages 上的讲义、所有去重图片、PDF 和视频。校验文件摘要，并逐帧解码图片。它会下载全套媒体，日常推送只进行轻量线上抽检。
- 每次构建都会按正文顺序检查文字和图片，检查合并单元格的行列跨度，以及正文中的网址是否保留为链接。不会访问第三方资料网址。

</details>
