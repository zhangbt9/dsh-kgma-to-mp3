# dsh-kgma-to-mp3 · 酷狗 KGMA 拖入即转 MP3

DeepSeek Harness（DSH）插件：把酷狗加密音频 `.kgma`（也支持 `.kgm`、`.kgg`）拖进对话窗口，插件在本机自动解密并转成 **320 kbps CBR MP3**，随即触发浏览器下载，同时在当前会话工作区的 `kgma-mp3/` 保存一份。

插件附带 Windows x64 FFmpeg 和纯 WASM 酷狗解密器，装好后无需另行安装 ffmpeg、Python 或 Node 包。

## 安装

- npm（推荐）：在 DSH 插件页安装，或执行 `dsh plugin --profile <你的 profile> add dsh-kgma-to-mp3`。包页：https://www.npmjs.com/package/dsh-kgma-to-mp3
- 本地目录：在 DSH 的 **Plugins → Add plugin** 中选择 `dsh-kgma-to-mp3` 目录；也可以解压 `dsh-kgma-to-mp3-1.0.0.zip` 后选择解压出的目录。

## 使用

1. 确认 **KGMA 转 MP3** 插件已启用。
2. 打开任意已有对话，把 `.kgma` 文件从资源管理器拖到对话窗口**任意位置**。输入框下方的 `拖入 KGMA 即可转 MP3` 提示出现时表示插件就绪。
3. 转换时显示上传进度与「正在解密并转码为 MP3」；完成后会自动下载 MP3，并显示来源格式、文件大小及「再次下载」按钮。
4. 也可以点击输入框下方的提示选择文件；转换过程中可点该任务的 × 取消，失败的任务可点「重试」，提示会一直保留，方便继续添加文件。一次拖入多个文件会逐个处理。

转换前后都不会改动原文件。完成后会请求浏览器开始下载；若浏览器拦截自动下载，点结果行上的「再次下载」即可。

## 支持的歌曲与格式

- **KGMA v3 / 旧版 KGM**：离线解密，不需要数据库密钥。
- **KGG v5（新版 KGMA 加密）**：从本机酷狗客户端数据库 `KGMusicV3.db` 的 `ShareFileItems` 表中读取该歌曲的 eKey 后解密，全部在本机完成。插件会自动寻找常见安装位置。若提示缺少 eKey，先在酷狗客户端播放一次这首歌或重新下载，让酷狗把 eKey 写入数据库，再回来重试。
- 解密后会识别 FLAC、MP3、WAV、M4A、Ogg、APE、WV、WMA、AIFF、CAF 等音频容器并交给 FFmpeg 处理。**无损源（FLAC 等）统一转为 320 kbps CBR、44.1 kHz、双声道 MP3**；如果解密结果本来就是 MP3，则原样保留、不重新编码，避免二次损失。
- 能保留源文件里的歌曲信息与内嵌封面，写入 ID3v2.3，并带无缝播放信息。
- `.kgm.flac` 这类「加密后缀 + 真实后缀」的文件名也支持。

> **关于“无损转成 MP3”**：MP3 是有损格式，不存在真正无损的 MP3。这里的“最高质量”指 LAME 320 kbps CBR（`compression_level 0`）。源音频的解密过程本身是逐位无损的；要保留完全无损的版本，请不要把转码后的 MP3 当作无损母带。24-bit/96 kHz 等源在编码时会被 LAME 支持的采样率与位深规格所限制。

已知边界：

- 当前没有验证/承诺 KGG v7 或未知的新版本文件头；遇到时会返回清晰的错误，不会伪造 MP3。
- Windows x64 安装包自带 FFmpeg；macOS / Linux 上插件会寻找 `PATH` 里的 `ffmpeg`（也可用环境变量指定）。`node:sqlite` 不可用的旧 Node 运行时无法读取 v5 eKey。
- 浏览器只把文件字节发送给本机 DSH Host 的 `/api/kgma-to-mp3/convert`；插件不访问外部网络、不向第三方上传数据。Host 只读取本机音频和 `KGMusicV3.db`。转换临时文件放在插件目录的 `.work/`（失败时回退系统临时目录），请求结束即清理。

## 输入/输出位置

- 浏览器：转换成功后自动下载，文件名由源文件名生成（如 `歌曲名.kgma` → `歌曲名.mp3`）。
- 工作区：Host 还会把同一份 MP3 写到当前会话工作目录下的 `kgma-mp3/<文件名>.mp3`，结果显示该绝对路径。
- 不写回、不改名、不删除原始 `.kgma`。

## 给智能体的工具

本插件同时注册 `kgma_to_mp3` 工具，适合“把 D:\\某处\\歌.kgma 转成 MP3”这类给了本地路径的请求：

| 参数 | 必填 | 说明 |
|---|---|---|
| `input_path` | 是 | 输入 KGMA/KGM/KGG 的本地路径（相对路径按当前会话工作目录解析）。 |
| `output_path` | 否 | 输出 MP3 路径；省略时写到输入文件旁边的同名 `.mp3`。 |
| `overwrite` | 否 | 目标已存在时是否覆盖，默认 `false`。 |

它与拖入 UI 共用同一套 `lib/convert.js` 转换核心。

## 可选环境变量

| 变量 | 用途 |
|---|---|
| `DSH_KGMA_KEY_DB` | 额外的 `KGMusicV3.db` 路径；多个路径用系统路径分隔符分隔。 |
| `DSH_KGMA_FFMPEG` | 指定 FFmpeg 可执行文件路径（默认 Windows x64 用内置的 `bin/ffmpeg-win32-x64.exe.gz`，首次使用时解压并校验到 `.work/bin/`）。 |
| `DSH_KGMA_MAX_BYTES` | 上传大小上限（字节），默认 512 MiB。 |
| `DSH_KGMA_TMPDIR` | 转码临时工作目录；默认插件目录下的 `.work/`。 |

## 实现说明

```
index.js              Host：认证流式路由 /api/kgma-to-mp3/convert、kgma_to_mp3 工具
client.js             Client：把「拖入 KGMA 即可转 MP3」注册到 conversation.composer.dock
lib/decrypt.js        UMC WASM 解密，支持旧版 KGMA/KGM 头及 v5（本地 eKey）
lib/kugou-keydb.js    KGMusicV3.db 内存解密、ShareFileItems eKey 查询、mtime 缓存
lib/ffmpeg.js         内置 FFmpeg 调用、320 kbps CBR、标签/封面、WAV/FLAC 等转码
lib/convert.js        拖入和工具共用的转换入口
lib/naming.js         支持的扩展名与安全输出文件名
lib/umc/              Project Unlock Music @unlock-music/crypto 0.1.12（MIT/Apache-2.0）
bin/                  FFmpeg 9.0.2 essentials 的 gzip 压缩版（Windows x64，GPLv3；首次使用时解压到 .work/bin/）
```

Client 在 document 的 capture 阶段只听 `.kgma/.kgm/.kgg` 的 drop，命中后阻止事件继续传到通用附件上传路径，并触发内置拖放遮罩的清理；普通文件、图片、文字拖放完全不受影响。上传使用 `XMLHttpRequest` 以获得真实进度；响应是二进制 MP3，文件名与元数据在响应头 `x-kgma-meta` 中。

## 开发与验证

```sh
node --check index.js
node --check client.js
node tests/smoke.mjs "<任意 .kgma / .kgg 文件路径>"
```

`tests/smoke.mjs` 会真实解密并调用内置 FFmpeg 生成 MP3。它可以指向任一 `.kgma` / `.kgg` 歌曲。测试依赖本机已安装酷狗（仅 v5/KGG 需要其本地数据库）；缺失 eKey 时会返回可操作的提示。

## 许可

插件自身代码采用 MIT License；第三方组件（Unlock Music WASM、FFmpeg）的许可与来源见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。FFmpeg 二进制依 GPLv3 分发。
