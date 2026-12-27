"""Campanella clip 节点系列：基于原生 CLIP Text Encode 的快速换词编码器。

所有节点统一放在菜单分类 `Campanella clip` 下，拥有与原生 CLIP 文本编码器
完全一致的 `clip` 输入、`text` 多行文本与 `CONDITIONING` 输出；
前端通过下拉菜单把预设提示词覆盖写入 `text` 文本框，后端只负责编码文本。

后续新增同类选择器节点（如光影、镜头、画质等），只需继承
`CampanellaBaseTextEncode` 并加入 `__init__.py` 的映射即可。
"""

CAMPANELLA_CATEGORY = "Campanella clip"


class CampanellaBaseTextEncode:
    CATEGORY = CAMPANELLA_CATEGORY
    SEARCH_ALIASES = ["Campanella", "Campanella clip", "clip"]
    RETURN_TYPES = ("CONDITIONING",)
    FUNCTION = "encode"

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "text": ("STRING", {"multiline": True, "dynamicPrompts": True}),
                "clip": ("CLIP",),
            }
        }

    def encode(self, clip, text):
        if clip is None:
            raise RuntimeError(
                "ERROR: clip input is invalid: None\n\n"
                "If the clip is from a checkpoint loader node your checkpoint "
                "does not contain a valid clip or text encoder model."
            )
        tokens = clip.tokenize(text)
        return (clip.encode_from_tokens_scheduled(tokens),)


class CPMArtStyleTextEncode(CampanellaBaseTextEncode):
    """画风提示词选择器：左侧下拉选画风，右侧「新建模式」下拉新建/管理画风。"""
    SEARCH_ALIASES = [
        "Campanella", "Campanella clip", "clip",
        "画风", "画风提示词", "画风提示词选择器", "style",
    ]
