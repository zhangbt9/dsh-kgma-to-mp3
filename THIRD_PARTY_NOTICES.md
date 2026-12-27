# Third-party notices

This plugin bundles the following third-party components. They are not
affiliated with DeepSeek or KuGou.

## Project Unlock Music — KuGou WASM decipher

- Files: `lib/umc/loader.mjs`, `lib/umc/um_wasm_bg.wasm`
- Component: `@unlock-music/crypto` 0.1.12 (WASM KuGou decipher)
- Upstream: Project Unlock Music — https://git.unlock-music.dev/um/web
- License: dual licensed under MIT and Apache-2.0. The full texts are in
  `lib/umc/LICENSE-MIT` and `lib/umc/LICENSE-APACHE`.
- The files were obtained unmodified from the MIT-licensed
  `dsh-kugou-music` 0.1.3 npm package, which redistributes this component.

## FFmpeg 9.0.2 essentials build (Windows x64)

- File: `bin/ffmpeg-win32-x64.exe.gz` (gzip of the original Windows executable)
  On first use the plugin gunzips it to `.work/bin/ffmpeg-win32-x64.exe` and verifies the SHA-256 below.
- Version: `ffmpeg version 9.0.2-essentials_build-www.gyan.dev`
- Copyright: the FFmpeg developers — https://ffmpeg.org/
- Build source: https://www.gyan.dev/ffmpeg/builds/ (essentials static build)
- License: GNU GPL v3 or later (this build is compiled with `--enable-gpl
  --enable-version3`). The full GPLv3 text is in
  `lib/licenses/FFmpeg-GPLv3.txt`.
- Corresponding FFmpeg source: https://ffmpeg.org/releases/ffmpeg-9.0.2.tar.xz
  (source repository: https://github.com/FFmpeg/FFmpeg)
- Binary SHA-256: `3256173f3f8bffd7df12227c68adf68025edb1832273a9530688a7bb1ed8edec`
- Byte size: 105423872
- This executable was downloaded by `imageio-ffmpeg` 0.8.2 (BSD-2-Clause,
  copyright imageio contributors; see
  `lib/licenses/imageio-ffmpeg.BSD-2-Clause.txt`), which fetches the
  official gyan.dev Windows binary for its wheel.

## Notes

The plugin's own source code is licensed under the MIT License in `LICENSE`.
The bundled FFmpeg executable remains under GPLv3; its license applies to
that executable and not to the plugin's own source files.
