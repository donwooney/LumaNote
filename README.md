# 星页 LumaNote

本地优先的中文 Markdown 编辑器，基于 [MarkText 0.24.0](https://github.com/marktext/marktext) 开发。日常写作只保留常用入口，需要时再展开排版、公式、表格和 PDF 工具。

**[下载 Windows x64 便携版](https://github.com/donwooney/LumaNote/releases/download/v2.6.0/LumaNote-2.6.0-win-x64.zip)**　·　[版本说明与校验值](https://github.com/donwooney/LumaNote/releases/tag/v2.6.0)　·　[构建说明](BUILD.md)

![星页分页预览，展示中文、数学公式和跨页表格](docs/preview.png)

## 快速开始

1. 将 ZIP 完整解压到可写目录，运行 **LumaNote.exe**。当前版本未做代码签名。
2. 打开本地 Markdown 文件或笔记库。按 Ctrl + P 快切文件，按 Ctrl + Shift + P 查找命令。
3. 在「＋ 插入」中添加公式、表格和图片。打开「文档 ⋯ → 排版」，选择写作、阅读或交稿。
4. 用「文档 ⋯ → 分页预览与导出 PDF」检查整页、页码和表头，再保存预览中的 PDF。

## 主要功能

- **中文排版**　中英文间距、标点避头尾、段落宽度和缩进可调。编辑区显示与打印参数可以分别设置。
- **公式与表格**　LaTeX 错误定位、列对齐、拖动列宽和跨页重复表头。列宽保存在本机。
- **PDF 对照阅读**　搜索、批注、框选和摘录回跳。批注默认保存在本机，可另存带批注的 PDF。回跳依赖本机文件记录。
- **笔记管理**　多库、收藏、标签、双链、图谱、历史快照和双栏对照。
- **可选 AI**　用户自行配置服务。发送之前请确认接收地址与内容。

## 数据与升级

笔记保留在原文件夹中。便携版的配置、批注及恢复数据存放在程序目录下的 `marktext-user-data`。升级前退出程序，分别备份文档、附件和配置。请勿把个人使用过的程序目录公开分享。

异常退出后会尝试恢复已写入恢复目录的主编辑器草稿。强制断电仍可能丢失最近输入。右栏临时草稿和 AI 结果请及时另存。加密 PDF 和整库 OCR 暂不支持。

## 源码与许可

- [桌面应用](source/marktext-0.24.0/packages/desktop) · [星页功能](source/marktext-0.24.0/packages/desktop/src/renderer/study) · [上游说明](source/marktext-0.24.0/README.md)
- 本仓库是独立衍生项目，与 MarkText 官方发行版分开维护。保留上游 [MIT 许可](LICENSE)。第三方组件按各自许可分发。
- 发行流程使用既有的 Windows 运行时和依赖。源码仓库不包含个人配置、编译缓存或完整运行时。
