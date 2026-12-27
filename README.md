# CharacterPromptManager · 角色提示词管理器

[English](README_EN.md) | 简体中文

一个为 **ComfyUI** 打造的角色提示词管理面板：把角色、画风、图片 / 视频 / LoRA 提示词统一收进一个可拖动的悬浮面板，一键写入「角色文本编码器」节点或复制到剪贴板，不用再在画布、记事本和聊天记录之间来回切换。

- 🎭 **角色提示词**：按「区」分组管理角色，每个角色下有多条可独立编辑 / 复制 / 搜索的提示词块（默认「完全提示」「简单提示」）
- 🖼️ **图片提示词 / 🎬 视频提示词 / 🏷️ LoRA 触发词**：一体式卡片，上半正面、下半负面，可分别编辑、搜索、复制，也支持分区与拖放归组
- ⚡ **一键写入编码节点**：点击卡片上的按钮即可把提示词覆盖写入画布上的「角色文本编码器」，不会擅自新建节点
- 🎨 **Campanella clip 节点**：「角色文本编码器」与「画风提示词选择器」，用下拉框快速切换提示词
- 💾 **数据不怕丢**：数据存放在 ComfyUI 用户目录，原子写入 + 每日轮换备份 + 损坏自动回退，插件升级 / 重装不影响数据
- 🧩 **可选集成（第三方）**：若你的 ComfyUI 已安装 [WeiLin-ComfyUI-prompt-all-in-one](https://github.com/weilin9999/WeiLin-ComfyUI-prompt-all-in-one)（作者 **weilin9999**，**非本项目作者，也不属于本仓库**），角色提示词块可就地调用它的可视化 PromptUI 编辑；未安装时其余功能不受影响

> 已在 ComfyUI V-300 整合包（新版打包式前端）上测试。旧版前端的兼容性未验证；无需额外 Python 依赖。

---

## 安装

1. 进入 ComfyUI 的 `custom_nodes` 目录：

   ```bash
   cd <ComfyUI>/custom_nodes
   git clone https://github.com/campanella3829336159-netizen/CharacterPromptManager.git
   ```

2. 重启 ComfyUI，刷新浏览器页面即可。

更新版本：

```bash
cd <ComfyUI>/custom_nodes/CharacterPromptManager
git pull
```

> 也可以直接下载本仓库 ZIP，解压到 `custom_nodes/CharacterPromptManager/`。

### 可选依赖（第三方插件，非本仓库内容）

- **[WeiLin-ComfyUI-prompt-all-in-one](https://github.com/weilin9999/WeiLin-ComfyUI-prompt-all-in-one)**（作者：**weilin9999**）：这是一个**由其他作者独立开发和维护的第三方插件**，与本项目没有隶属或合作关系，本仓库也**不包含**它的任何代码或资源。
- 本项目只是在检测到它已安装时，「角色提示词」块的「可视化编辑」按钮会调用它的 PromptUI 界面，属于可选联动；**不安装它，本插件的其余功能完全不受影响**。如需安装或反馈 WeiLin 插件的问题，请前往其原仓库。在此感谢原作者的开源工作。

---

## 使用说明

### 悬浮面板

页面右下角会出现一个可拖动的 **「角色提示词」** 悬浮按钮，点击打开面板。面板可拖动、可随视口缩放，并记住上次退出时所在的页签。

面板顶部有显眼的 **「新建CLIP编码器」** 按钮：点击后会在画布中央新建一个「角色文本编码器」节点，并自动关闭面板方便连线。

面板内分四个页签：

| 页签 | 内容 |
| --- | --- |
| 角色提示词 | 按「区」分组管理角色；每个角色包含多个提示词「块」 |
| 图片提示词 | 图片用的正面 / 负面提示词卡片 |
| 视频提示词 | 视频用的正面 / 负面提示词卡片 |
| lora触发词 | LoRA 触发词卡片 |

每个页签都支持：新建区、拖放卡片归组、搜索（按 `/` 快速聚焦搜索框）、收藏、排序（按名称 / 最近使用 / 收藏 / 自定义）、界面音效开关（`Esc` 关闭面板或返回）。

### 术语约定

- **区**：存放提示词组的分组框（如「崩坏星穹铁道」「原神」）
- **块**：角色下一条条可独立编辑 / 复制的提示词（默认「完全提示」「简单提示」；旧数据中的「日常」「简单」会自动迁移改名）
- **分区**：「角色提示词」「图片提示词」「视频提示词」「lora触发词」四个页签区域

### 角色提示词

- 角色卡片上的 **「完全提示」「简单提示」** 按钮：把对应提示词覆盖写入画布上已有的「角色文本编码器」节点；若画布上没有该节点，会提示先新建。
- **「复制完全提示」「复制简单提示」** 按钮：直接复制到剪贴板。
- 卡片可拖入任意「区」内自动排版；区标题栏的 `+` 可直接在该区新建角色。
- 面板会把「完全提示 / 简单提示」写入最近写入或选中的「角色文本编码器」；在节点自己的下拉框里选择也同样生效。

---

## 节点

右键「添加节点」菜单下统一归入 **`Campanella clip`** 分类目录。

| 显示名 | 内部类型 | 说明 |
| --- | --- | --- |
| 角色文本编码器 | `CPMCharacterTextEncode` | 与原生 CLIP Text Encode 相同的 `clip` 输入与 `CONDITIONING` 输出；节点下方下拉栏左侧选角色、右侧选「完全提示 / 简单提示」，选择即覆盖写入文本框 |
| 画风提示词选择器 | `CPMArtStyleTextEncode` | 左侧为画风下拉（选择即覆盖文本框），右侧「新建模式」下拉提供「新建画风 / 编辑当前画风 / 删除当前画风」；左侧选中的画风 ID 随工作流保存，重新打开工作流会自动恢复显示（不会覆盖已保存的文本） |

**新建画风**：弹出编辑页（名称 + 提示词），支持 `Ctrl+Enter` 保存、`Esc` 取消；名称留空时自动取提示词前 16 字作为名称。保存后自动出现在下拉中并立即选中。

---

## 数据存储

所有用户数据都保存在 ComfyUI 用户目录，**不会写进插件目录**，因此升级 / 重装插件不影响已有数据：

| 文件 | 内容 | 备份 |
| --- | --- | --- |
| `<ComfyUI>/user/CharacterPromptManager/data.json` | 角色、图片提示词、视频提示词、LoRA 触发词及其分区 | 每日轮换，最多 5 份，存于 `backups/` |
| `<ComfyUI>/user/CharacterPromptManager/campanella_presets.json` | 画风预设（以及其他 `kind` 预设） | 每日轮换，最多 3 份，存于 `preset_backups/` |

写入方式为「写临时文件 → 原子替换」，读取时若主文件损坏会自动回退到最近一份有效备份，并自动规整非法条目，尽量避免数据丢失。

### HTTP 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/charmgr/data` | 读取全部面板数据 |
| `POST` | `/charmgr/data` | 全量保存面板数据 |
| `GET` | `/charmgr/presets/{kind}` | 读取某一类预设列表（如 `kind=style`） |
| `POST` | `/charmgr/presets/{kind}` | 新增或更新单条预设（按 `id` upsert） |
| `POST` | `/charmgr/presets/{kind}/delete` | 删除单条预设 |

---

## 目录结构

```
CharacterPromptManager/
├── __init__.py             # 入口：注册路由、节点映射、WEB_DIRECTORY
├── routes.py               # HTTP 路由
├── storage.py              # 主数据存储（原子写入 + 每日备份 + 损坏回退）
├── preset_store.py         # 通用预设存储（画风等，单条 upsert / delete）
├── node_clip.py            # 角色文本编码器节点
├── node_campanella.py      # Campanella clip 节点基类 + 画风提示词选择器
└── js/
    ├── main.js             # 悬浮面板前端 + 角色文本编码器联动
    ├── campanella_style.js # 画风提示词选择器前端
    └── sfx/                # 界面音效（Kenney CC0，内含 LICENSE.txt）
```

## 二次开发

新增同类「快速换词」CLIP 节点：继承 `node_campanella.CampanellaBaseTextEncode`，并在 `__init__.py` 的 `NODE_CLASS_MAPPINGS` / `NODE_DISPLAY_NAME_MAPPINGS` 中注册即可；预设可复用 `/charmgr/presets/{kind}` 接口（`kind` 仅允许小写字母、数字、下划线，如 `style`）。

---

## 许可证与致谢

- 本项目代码以 [MIT License](LICENSE) 开源。
- 界面音效来自 [Kenney — Interface Sounds](https://www.kenney.nl/)（CC0 1.0），详见 `js/sfx/LICENSE.txt`。
- 感谢 [weilin9999/WeiLin-ComfyUI-prompt-all-in-one](https://github.com/weilin9999/WeiLin-ComfyUI-prompt-all-in-one) 的作者 weilin9999：本插件仅以可选方式对接其可视化 PromptUI，该插件为第三方独立项目，相关界面与代码版权归原作者所有。
- 感谢 ComfyUI 社区与所有开源插件作者。