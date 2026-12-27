# CharacterPromptManager

[简体中文](README.md) | English

A character prompt manager panel for **ComfyUI**: keep character prompts, art-style prompts, image / video / LoRA prompts in one draggable floating panel, then write them into the "角色文本编码器" (character text encoder) node or copy them to the clipboard with one click — no more hopping between canvas, notepad and chat logs.

> Tested on ComfyUI V-300 bundle (packaged frontend). Older frontends are untested. No extra Python dependencies.

## Features

- 🎭 **Character prompts** — organize characters into "zones"; each character holds multiple independently editable / copyable prompt "blocks" (default: 完全提示 / 简单提示)
- 🖼️ **Image prompts / 🎬 Video prompts / 🏷️ LoRA trigger words** — unified cards with positive (top) and negative (bottom) halves, searchable, copyable, groupable by drag & drop
- ⚡ **One-click fill** — write a prompt straight into a character text encoder node on the canvas (never creates nodes behind your back)
- 🎨 **Campanella clip nodes** — `角色文本编码器` (character text encoder) and `画风提示词选择器` (art style prompt selector), switched with dropdowns
- 💾 **Data safe by design** — stored in ComfyUI's user directory with atomic writes, daily rotating backups and automatic corrupted-file fallback; survives plugin upgrades / reinstalls
- 🧩 **Optional integration (third-party)** — if [WeiLin-ComfyUI-prompt-all-in-one](https://github.com/weilin9999/WeiLin-ComfyUI-prompt-all-in-one) (by **weilin9999**, an independent third-party author — **not part of this project**) is already installed in your ComfyUI, prompt blocks can be edited in its visual PromptUI; nothing else depends on it

## Installation

1. Clone into ComfyUI's `custom_nodes` folder:

   ```bash
   cd <ComfyUI>/custom_nodes
   git clone https://github.com/campanella3829336159-netizen/CharacterPromptManager.git
   ```

2. Restart ComfyUI and refresh your browser.

To update: `git pull` inside the plugin folder and restart ComfyUI.

## Usage

- Click the draggable **「角色提示词」** floating button at the bottom-right corner to open the panel.
- The panel has four tabs: 角色提示词 / 图片提示词 / 视频提示词 / lora触发词. All tabs support searching (`/` focuses the search box), favorites, sorting, zones and drag & drop.
- The prominent **「新建CLIP编码器」** button on the panel header creates a character text encoder node in the center of the canvas and closes the panel so you can wire it up.
- On a character card, use **完全提示 / 简单提示** to overwrite the selected (or most recently used) character text encoder node, or the copy buttons to copy the prompt to the clipboard.

## Nodes

All nodes live under the **`Campanella clip`** category in the Add Node menu.

| Display name | Internal type | Description |
| --- | --- | --- |
| 角色文本编码器 | `CPMCharacterTextEncode` | Same `clip` input / `CONDITIONING` output as the native CLIP Text Encode. Bottom dropdowns: pick a character on the left and 完全提示 / 简单提示 on the right — the selection overwrites the text box |
| 画风提示词选择器 | `CPMArtStyleTextEncode` | Left dropdown lists saved art styles; the right "新建模式" dropdown lets you create / edit / delete a style. The selected style ID is saved with the workflow |

## Data storage

User data lives in ComfyUI's user directory — never inside the plugin folder:

| File | Content | Backups |
| --- | --- | --- |
| `<ComfyUI>/user/CharacterPromptManager/data.json` | Characters, image / video / LoRA prompts and zones | Daily rotating, up to 5 copies in `backups/` |
| `<ComfyUI>/user/CharacterPromptManager/campanella_presets.json` | Art-style presets (and other `kind`s) | Daily rotating, up to 3 copies in `preset_backups/` |

Writes are atomic (temp file → replace); a corrupted main file automatically falls back to the latest valid backup.

### HTTP endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/charmgr/data` | Read all panel data |
| `POST` | `/charmgr/data` | Save all panel data |
| `GET` | `/charmgr/presets/{kind}` | List presets of a kind (e.g. `style`) |
| `POST` | `/charmgr/presets/{kind}` | Upsert one preset (by `id`) |
| `POST` | `/charmgr/presets/{kind}/delete` | Delete one preset |

## License

- Code: [MIT License](LICENSE)
- UI sound effects: [Kenney — Interface Sounds](https://www.kenney.nl/) (CC0 1.0), see `js/sfx/LICENSE.txt`
- Optional integration: [WeiLin-ComfyUI-prompt-all-in-one](https://github.com/weilin9999/WeiLin-ComfyUI-prompt-all-in-one) is an independent third-party plugin by **weilin9999**. This repository does not include its code or assets; the only connection is an optional hand-off to its PromptUI when it is installed. All credit for that plugin goes to its author.