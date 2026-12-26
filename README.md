# AI 应用与智能体开发

[阅读站点](https://ihong-he.github.io/ai-note/) · [飞书原始目录](https://ncnras7pzxy3.feishu.cn/wiki/Xr79wuytmiTfPGkUSVNcTxwMnid) · [构建记录](https://github.com/ihong-he/ai-note/actions/workflows/pages.yml)

[![AI 应用与智能体开发讲义首页，展示导航和七章课程目录](./assets/homepage.png)](https://ihong-he.github.io/ai-note/)

博学谷「阶段一 · VibeCoding 讲义」的 VitePress 阅读站。7 章与第 4 章的《作业-思路》共 8 篇。正文、代码、普通表格、插图、PDF、视频保存在仓库内。第 4、5 章中的两张电子表格和第 5 章中的两个画板保留飞书原文定位链接。第 3 章示例中的疑似密钥已遮盖。原讲义与素材的权利归原作者所有。

## 本地开发

使用 Node.js 22。首次运行请完整克隆仓库，以便一起取得原图和视频。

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

## 内容与维护

- content/index.json 决定目录顺序、父子关系和原文地址。每篇讲义的 JSON 保留原始内容块之间的关系。attachments.json 记录视频映射。
- scripts/render.mjs 在启动和构建前把内容块转成 Markdown，并检查块的覆盖情况。docs/lectures 为自动生成目录，直接改这里的文件会在下次构建时被覆盖。
- docs/public/media 保存按内容去重的媒体文件。docs/.vitepress 包含导航、搜索和图片预览。点击或聚焦图片后按 Enter 打开预览，方向键切换，Esc 关闭。
- 向 main 推送文档、内容、脚本、依赖或发布配置的修改，会触发 Publish VitePress。构建时核对文字、表格、代码块及媒体，发布后访问首页、全部讲义和抽样原图。
- 常规发布只读取已提交的快照。按需运行 Import public lectures 可从公开知识库重新导入，并向 main 写入快照。导入依赖飞书网页公开数据结构，若格式或访问权限改变需重新核验。由 GitHub Actions 默认令牌创建的提交不会触发另一个 push 工作流，导入完成后可手动运行 Publish VitePress 发布新快照。

## 完整性复查

[完整检查](https://github.com/ihong-he/ai-note/actions/workflows/audit.yml) 可通过 Run workflow 手动运行。它只读，不会修改课程快照。

- compare 重新读取飞书的“讲义”目录及子页面，在临时目录里下载图片和附件，逐项比较内容块与媒体文件。检查沿用导入时的密钥遮盖规则，嵌入画板、电子表格只核对文档内的引用。
- live 直接请求 Pages 上的讲义、所有去重图片、PDF 和视频。校验文件摘要，并逐帧解码图片。它会下载全套媒体，日常推送只进行轻量线上抽检。
- 每次构建都会按正文顺序检查文字和图片，检查合并单元格的行列跨度，以及正文中的网址是否保留为链接。不会访问第三方资料网址。
