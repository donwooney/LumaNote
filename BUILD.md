# 2.6.0 Windows x64

基于 MarkText 0.24.0，保留上游许可。进入 source/marktext-0.24.0 根据 pnpm-lock.yaml 准备依赖，另在 pdfdeps 按锁文件准备 PDF 依赖。在 packages/desktop 运行 npm run build，在本目录运行 node assemble-luma.mjs 和 node brand.cjs。
本地组装沿用原工程目录约定，需另备相同版本 Windows x64 Electron 运行目录、../original.asar 和 ../v23/validation-runtime/marktext.exe，目标为 ../../outputs/LumaNote-2.6.0。运行目录可从配套 win-x64 ZIP 解压。源码包不含原始运行时、个人配置、依赖树与测试夹具。regress.mjs 与 bay-test.mjs 按本地工程的合成样本目录运行。
