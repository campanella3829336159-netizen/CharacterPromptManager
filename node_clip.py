"""自定义节点：角色文本编码器（CPMCharacterTextEncode）。

与原生 CLIP Text Encode 相同的 clip 输入与 conditioning 输出，
文本由前端填充（可从角色下拉框选择提示词块覆盖填入），后端只负责编码文本。
"""


class CPMCharacterTextEncode:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "text": ("STRING", {"multiline": True, "dynamicPrompts": True}),
                "clip": ("CLIP",),
            }
        }

    RETURN_TYPES = ("CONDITIONING",)
    FUNCTION = "encode"
    CATEGORY = "Campanella clip"
    SEARCH_ALIASES = [
        "Campanella", "Campanella clip", "clip",
        "角色", "角色提示词", "角色文本编码", "角色文本编码器",
    ]

    def encode(self, clip, text):
        if clip is None:
            raise RuntimeError(
                "ERROR: clip input is invalid: None\n\n"
                "If the clip is from a checkpoint loader node your checkpoint "
                "does not contain a valid clip or text encoder model."
            )
        tokens = clip.tokenize(text)
        return (clip.encode_from_tokens_scheduled(tokens),)
