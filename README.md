# LoveAll

A minimalist Hugo theme for essays in English and Chinese. A tennis ball travels from the cover to the featured story.

LoveAll 是一款中英文写作主题。点一下扉页，小球会飞入本期选读的插画。页面自动适配系统深浅色和减少动态效果偏好。文章用 Markdown 编写，无需 Node.js 或前端构建步骤。

## 运行示例

使用 Hugo Extended 0.152.2 验证过。在目录名为 `LoveAll` 的仓库中运行：

```sh
git clone https://github.com/GreatEugenius/LoveAll.git
cd LoveAll/exampleSite
hugo server --themesDir ../.. --renderToMemory
```

打开 [扉页](http://localhost:1313/) 或 [直接阅读](http://localhost:1313/#read)。右上角的 ⓘ 可以进入阅读页，点击 × 回到扉页。也可以在首页顶部再次向上滚动、用手指向下拉或按 ↑ / Page Up 返回。中英双语站点点击地球图标切换语言，保留扉页或阅读页状态。悬停或用键盘聚焦时，地球会显示目标语言的字标。左上角站名始终回到文章首页。

## 安装到已有站点

在 Hugo 站点的 Git 仓库根目录运行：

```sh
git submodule add https://github.com/GreatEugenius/LoveAll.git themes/LoveAll
```

将站点的 `hugo.toml` 中的 `theme` 设为 `"LoveAll"`。下面是单语言站点的最小配置。中英文菜单、扉页文案和分类名称可以参考 [示例配置](exampleSite/hugo.toml)。

```toml
baseURL = "https://example.org/"
title = "Field Notes"
theme = "LoveAll"
defaultContentLanguage = "zh-cn"
hasCJKLanguage = true

[params]
  intro = "球场内外的笔记。"
  signature = "Field Notes"

[params.social]
  github = "your-handle"
  linkedin = "your-handle"
  telegram = "your-handle"
  email = "hello@example.org"
```

联系方式均可省略。添加 `content/about/index.md` 即可显示关于页面。导航默认使用已有的文章、标签、分类和关于页面，也可配置 Hugo 的 `menus.main`。

克隆包含主题的站点时运行 `git submodule update --init --recursive`。要升级主题，运行 `git submodule update --remote themes/LoveAll`，预览确认后在站点仓库提交子模块版本变更。

## 写作与选读

将文章放在 `content/posts/`。下面的 Markdown 文件可以直接保存为 `content/posts/first-serve.md`。

```markdown
+++
title = "第一发"
date = 2025-05-18
categories = ["随笔"]
tags = ["网球"]
scene = "tennis"
+++

早上七点，第一颗球落在发球线上。
```

- 中英文共用一个候选池。按中文原稿日期倒序，从两种语言均已发布、允许在首页显示的最近 3 篇非周记文章中随机选 1 篇。同一浏览器用原稿链接共用 24 小时缓存，刷新不会续期。过期或文章离开候选范围后，下次加载首页重新抽取，可能再次抽到同一篇。关闭 JavaScript 时显示最新一篇。
- 文章归档排除 `weeknotes` 分类，周记在首页和归档页都有独立入口。搜索与 RSS 仍包含两类内容。
- `featuredLanguage` 指定原稿语言，供排序、缓存和插画配置共用。禁止本地存储时显示最新候选。
- 近期文章自动排除选读。按标题换行后的实际高度计算可显示的篇数，并为「全部文章」和页脚保留空间。窗口宽度不超过 680px 时最多 3 篇，681–1023px 最多 5 篇，更宽时最多 8 篇。空间不足时保留前 2 篇并允许滚动。关闭 JavaScript 时最多 5 篇。摘要优先用 `description`，留空时取正文首段或纯文本。
- 原稿的 `illustration` 指向 `assets/` 中的自定义图片，优先级最高。未指定或图片缺失时可在原稿用 `scene = "book"` 选择动画。默认根据网球标签、阅读标签或阅读摘录标题、技术分类、投资标签依次匹配 `tennis`、`book`、`code`、`market`，其他文章使用 `plane`。
- 新增插画时，在 `layouts/_partials/scenes/` 下添加 SVG 内容，在 `scene.html` 注册 246 × 162 画布中的落点。沿用 `.trace` 和 `pathLength="1"` 就能逐笔绘制，虚线使用 `.trail`。特有动作在 `static/entry.js` 的 `motions` 表中定义选择器、关键帧、时长和可选错峰间隔，时间单位为毫秒。进入、悬停、键盘聚焦、取消和减少动态效果共用同一套逻辑。
- 标签或分类使用相同标识时自动配对。可在 `[languages.zh-cn.params.termNames]` 下设置显示名，如 `tennis = "网球"`。如果两种语言的标识各不相同，可在 `[languages.zh-cn.params.termTranslations]` 中设置 `"网球" = "tennis"`，在对应英文配置里设置反向映射。

## 搜索、RSS 与评论

在站点的 `hugo.toml` 中为首页添加 JSON 输出。如果已有 `[outputs]`，在原来的 `home` 列表中追加 `"JSON"` 即可。

```toml
[outputs]
  home = ["HTML", "RSS", "JSON"]
```

Hugo 为每种语言生成独立索引。点击右上角的放大镜，或按 `/`、`⌘ K`、`Ctrl K`，即可查找标题、摘要、正文、标签和分类。首次打开时才加载索引和随主题分发的 [Fuse.js 7.1.0](static/licenses/fuse-js.txt)。在文章头部设 `hiddenFromSearch = true` 可以将它排除在索引之外。

首页启用 RSS 输出后，点击页脚或关于页的 RSS 会通过 `feed:` 尝试打开默认阅读器。没有关联阅读器时，可右键或长按复制 HTTPS 链接，手动添加订阅。页面头部也提供自动发现链接。

首页订阅源按发布日期倒序收录当前语言的 `posts` 文章。要像示例站一样把每个订阅源的条目数限制为 10，在站点的 `hugo.toml` 中设置以下选项。设为 `-1` 可取消上限。

```toml
[services.rss]
  limit = 10
```

要接入评论，请在 [Giscus](https://giscus.app/zh-CN) 选择启用了 Discussions 的公开仓库和分类，从生成的脚本中复制以下四个值到站点配置。留空或省略此配置时不会加载评论服务。

```toml
[params.giscus]
  repo = "owner/repository"
  repoId = "替换为 data-repo-id"
  category = "Announcements"
  categoryId = "替换为 data-category-id"
```

评论显示在文章和关于页下方，界面语言随页面切换，配色跟随系统。讨论按网址路径关联，译文各自有独立的讨论。单页可在文章头部设置 `comments = false` 关闭评论。

## 调整外观

默认标签页图标是一颗网球。在站点的 `static/` 放入 `favicon.svg`、`favicon-96x96.png` 或 `favicon.ico` 即可覆盖它。主题也会自动引用同一目录中的 `apple-touch-icon.png` 和 `site.webmanifest`。

[样式表](static/journal.css) 顶部定义了浅色和暗色变量。浅色背景为 `#FBFAF9`，暗色背景为 `#191916`，红土色用于网球、链接和选读标记。站点可以通过同路径文件覆盖主题模板和静态资源。
