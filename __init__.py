"""角色提示词管理器 CharacterPromptManager

悬浮按钮形式、仅 ComfyUI 运行时出现的前端面板插件：
- 「角色提示词」分区：角色分块（每个角色下多个可独立复制的提示词块）
- 「完整提示词」分区：存放写好的整条提示词
数据以 JSON 落盘到 ComfyUI 用户目录，原子写入 + 每日备份 + 损坏回退。

术语约定：
- 区   ：存放提示词组的地方（zones，页面上的分组框）
- 块   ：提示词组（blocks，角色下一条条可独立复制/编辑的提示词）
- 分区 ：「角色提示词」与「完整提示词」两个页签区域的差别
"""
import server

from .routes import register_routes
from .node_clip import CPMCharacterTextEncode
from .node_campanella import CPMArtStyleTextEncode

# 注册后端路由
register_routes(server.PromptServer.instance)

# 自定义节点（统一归入菜单分类 Campanella clip）
NODE_CLASS_MAPPINGS = {
    "CPMCharacterTextEncode": CPMCharacterTextEncode,
    "CPMArtStyleTextEncode": CPMArtStyleTextEncode,
}
NODE_DISPLAY_NAME_MAPPINGS = {
    "CPMCharacterTextEncode": "角色文本编码器",
    "CPMArtStyleTextEncode": "画风提示词选择器",
}

# 前端 JS 目录（ComfyUI 前端据此打包加载）
WEB_DIRECTORY = "./js"

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]

print("[CharacterPromptManager] 已加载：角色提示词管理器（悬浮面板）")