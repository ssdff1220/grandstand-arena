# Grandstand Arena · 看台直播竞技场

六人团队开发的 3D 观赛空间。观众可以和朋友坐进同一间虚拟影厅，边看直播边发弹幕、用语音接梗。

**我负责弹幕与语音互动。** 比赛中，观众想跟上队友的梗，又不想低头打字或被弹幕挡住比分。我把搜索、发送和显示设置放在观赛画面内，让观众可以一直看着大屏操作。

[查看我的 9 次提交](https://github.com/ssdff1220/grandstand-arena/compare/f12dac8...05d027f) · [个人模块源码](https://github.com/ssdff1220/grandstand-arena/tree/feature/danmu-voice) · [团队最终版](https://github.com/1120648424-crypto/grandstand-arena/tree/579a6e723b73cb6216b8c9d3d906887741335059) · [运行说明](#本地体验)

![实际操作演示，搜索康康，发送我从山中来，调整弹幕透明度和范围](docs/showcase/demo.gif)

*团队最终版实录 · 打开「热梗」 → 搜索「康康」 → 点击「我从山中来」 → 调整弹幕范围。GIF 无声，运行项目可听到语音。*

## 我做了什么

| 观众需求 | 我的实现 | 代码 |
| --- | --- | --- |
| 只记得选手名字，想快速找到一句梗 | 整理 77 条快捷弹幕，支持别名、关键词、分类筛选。最近发送的 12 条去重后保存在本机。 | [搜索与历史记录](https://github.com/ssdff1220/grandstand-arena/blob/05d027f/dist/app.js#L96-L186) |
| 发一句话时，想带上熟悉的声音 | 将 22 条弹幕与音频文件关联，区分原声和合成语音。语音音量和静音可独立控制。 | [语音映射与播放](https://github.com/ssdff1220/grandstand-arena/blob/05d027f/dist/app.js#L57-L95) |
| 想看观众反应，又不想挡住比赛 | 提供全屏、半屏、三分之一屏三种范围，可调字号、透明度，也可关闭飘屏。 | [显示设置](https://github.com/ssdff1220/grandstand-arena/commit/dfb60bf) |

| 按人名查找语音弹幕 | 让出比赛画面 |
| --- | --- |
| ![搜索康康后的快捷弹幕列表](docs/showcase/search.jpg) | ![弹幕范围、字号、透明度和音量设置](docs/showcase/settings.jpg) |

## 团队项目

![第三人称视角下的电竞观赛厅](docs/showcase/venue.jpg)

团队共同完成了直播接入、虚拟角色、3D 场馆、多人房间和赛事中心。我的开发分支是 [feature/danmu-voice](https://github.com/ssdff1220/grandstand-arena/tree/feature/danmu-voice)，主要使用 JavaScript、HTML、CSS、浏览器 Audio API 和 localStorage。项目使用 Three.js 渲染场馆，Node.js 提供房间服务。

## 本地体验

本仓库的 main 保留早期项目代码和[原开发说明](docs/development.md)。要复现上面的演示，请使用团队最终版。安装 Node.js 18 或更高版本后运行以下命令。

```bash
git clone --branch "最终版" --single-branch https://github.com/1120648424-crypto/grandstand-arena.git grandstand-demo
cd grandstand-demo
node server.mjs
```

打开 [本地观赛厅](http://127.0.0.1:4173/)，选择直播平台并填写正在直播的房间号，点击「进入公共厅」。在下方打开「热梗」，搜索「康康」即可体验。直播画面取决于平台的嵌入权限和开播状态。
