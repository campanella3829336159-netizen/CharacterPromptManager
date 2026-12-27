"""存储层：JSON 原子写入 + 每日轮换备份 + 损坏自动回退。

数据保存在 ComfyUI 用户目录下独立文件夹（不在插件目录内），
插件升级/重装不会影响已保存的角色与提示词数据。
"""
import json
import os
import shutil
import time
import uuid

import folder_paths

APP_DIR_NAME = "CharacterPromptManager"
DATA_FILENAME = "data.json"
MAX_BACKUPS = 5


def get_app_dir() -> str:
    """数据根目录：<ComfyUI>/user/CharacterPromptManager"""
    return os.path.join(folder_paths.get_user_directory(), APP_DIR_NAME)


def get_data_path() -> str:
    return os.path.join(get_app_dir(), DATA_FILENAME)


def get_backups_dir() -> str:
    return os.path.join(get_app_dir(), "backups")


def _backup_path(index: int) -> str:
    """第 index 号备份（1 起始）的完整路径。"""
    return os.path.join(get_backups_dir(), f"{DATA_FILENAME}.bak{index:02d}")


def empty_data() -> dict:
    return {
        "version": 6,
        "zones": [],
        "characters": [],
        "fullPrompts": [],
        "fullPromptZones": [],
        "videoPrompts": [],
        "videoPromptZones": [],
        "loraPrompts": [],
        "loraPromptZones": [],
    }


def _new_id() -> str:
    return uuid.uuid4().hex[:12]


def _color(value):
    if isinstance(value, str) and value.startswith("#") and len(value) == 7:
        return value
    return "#6d7cff"


def normalize(data) -> dict:
    """把外部数据规整成合法结构，缺失字段补齐，非法条目丢弃。"""
    if not isinstance(data, dict):
        return empty_data()

    result = {
        "version": 6,
        "zones": [],
        "characters": [],
        "fullPrompts": [],
        "fullPromptZones": [],
        "videoPrompts": [],
        "videoPromptZones": [],
        "loraPrompts": [],
        "loraPromptZones": [],
    }

    # 各类页签使用独立的区 ID 空间，旧版没有相应 zones 时自动补为空数组。
    for zone_key in ("zones", "fullPromptZones", "videoPromptZones", "loraPromptZones"):
        for raw_zone in data.get(zone_key, []) or []:
            if not isinstance(raw_zone, dict):
                continue
            name = raw_zone.get("name")
            if not isinstance(name, str) or not name.strip():
                continue
            result[zone_key].append({
                "id": raw_zone.get("id") if isinstance(raw_zone.get("id"), str) else _new_id(),
                "name": name.strip(),
                "color": _color(raw_zone.get("color")),
            })

    for raw_char in data.get("characters", []) or []:
        if not isinstance(raw_char, dict):
            continue
        # 角色名允许为空：新建流程先建卡、后命名，空名角色必须保留（否则会被静默丢弃）
        name = raw_char.get("name")
        if not isinstance(name, str):
            name = ""
        raw_blocks = [b for b in (raw_char.get("blocks", []) or []) if isinstance(b, dict)]
        existing_names = {
            b.get("name").strip() for b in raw_blocks
            if isinstance(b.get("name"), str) and b.get("name").strip()
        }
        rename_map = {"日常": "完全提示", "简单": "简单提示"}
        blocks = []
        for raw_block in raw_blocks:
            block_name = raw_block.get("name")
            if not isinstance(block_name, str) or not block_name.strip():
                block_name = "未命名"
            block_name = block_name.strip()
            target = rename_map.get(block_name)
            if target and target not in existing_names:
                existing_names.discard(block_name)
                existing_names.add(target)
                block_name = target
            content = raw_block.get("content")
            if not isinstance(content, str):
                content = ""
            blocks.append({
                "id": raw_block.get("id") if isinstance(raw_block.get("id"), str) else _new_id(),
                "name": block_name,
                "content": content,
            })
        result["characters"].append({
            "id": raw_char.get("id") if isinstance(raw_char.get("id"), str) else _new_id(),
            "name": name.strip(),
            "note": raw_char.get("note") if isinstance(raw_char.get("note"), str) else "",
            "lora": raw_char.get("lora") if isinstance(raw_char.get("lora"), str) else "",
            "zone": raw_char.get("zone") if (isinstance(raw_char.get("zone"), str) and raw_char.get("zone")) else None,
            "blocks": blocks,
        })

    # 图片提示词、视频提示词与 lora 触发词结构完全一致（可选标题 + 正面/负面内容 + 可选归组）。
    for fp_key in ("fullPrompts", "videoPrompts", "loraPrompts"):
        for raw_fp in data.get(fp_key, []) or []:
            if not isinstance(raw_fp, dict):
                continue
            # 标题允许为空：先建卡后命名，空条目必须保留（否则会被静默丢弃）
            name = raw_fp.get("name")
            if not isinstance(name, str):
                name = ""
            content = raw_fp.get("content")
            if not isinstance(content, str):
                content = ""
            negative = raw_fp.get("negative")
            if not isinstance(negative, str):
                negative = ""
            result[fp_key].append({
                "id": raw_fp.get("id") if isinstance(raw_fp.get("id"), str) else _new_id(),
                "name": name.strip(),
                "content": content,
                "negative": negative,
                "zone": raw_fp.get("zone") if (isinstance(raw_fp.get("zone"), str) and raw_fp.get("zone")) else None,
            })

    return result


def _is_valid_file(path: str) -> bool:
    if not os.path.isfile(path):
        return False
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return isinstance(data, dict)
    except Exception:
        return False


def _daily_backup_if_needed() -> None:
    """每天最多做一次轮换备份，避免同一会话产生大量重复副本。"""
    newest = _backup_path(1)
    if _is_valid_file(newest):
        try:
            mtime = os.path.getmtime(newest)
            if time.strftime("%Y-%m-%d", time.localtime(mtime)) == time.strftime("%Y-%m-%d"):
                return
        except Exception:
            pass

    # 轮换：01 -> 02 -> ... -> MAX，最旧弃用
    for i in range(MAX_BACKUPS, 1, -1):
        older = _backup_path(i)
        newer = _backup_path(i - 1)
        if os.path.isfile(older):
            try:
                os.remove(older)
            except Exception:
                pass
        if os.path.isfile(newer):
            try:
                shutil.copy2(newer, older)
            except Exception:
                pass

    data_path = get_data_path()
    if _is_valid_file(data_path):
        os.makedirs(get_backups_dir(), exist_ok=True)
        try:
            shutil.copy2(data_path, newest)
            os.utime(newest, None)
        except Exception:
            pass


def save(data: dict) -> bool:
    """规整 -> 每日备份 -> 原子写主文件。返回是否成功。"""
    payload = normalize(data)
    app_dir = get_app_dir()
    os.makedirs(app_dir, exist_ok=True)

    _daily_backup_if_needed()

    data_path = get_data_path()
    tmp_path = f"{data_path}.{uuid.uuid4().hex}.tmp"
    try:
        with open(tmp_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(tmp_path, data_path)
        return True
    except Exception as e:
        print(f"[CharacterPromptManager] 保存失败: {e}")
        if os.path.isfile(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass
        return False


def load_with_fallback() -> dict:
    """主文件可用则读主文件；损坏/缺失则依次回退到最近的备份。"""
    data_path = get_data_path()
    if _is_valid_file(data_path):
        try:
            with open(data_path, "r", encoding="utf-8") as f:
                return normalize(json.load(f))
        except Exception as e:
            print(f"[CharacterPromptManager] 读取主文件失败: {e}")

    for i in range(1, MAX_BACKUPS + 1):
        candidate = _backup_path(i)
        if not _is_valid_file(candidate):
            continue
        try:
            with open(candidate, "r", encoding="utf-8") as f:
                data = json.load(f)
            print(f"[CharacterPromptManager] 已从备份恢复数据: {candidate}")
            return normalize(data)
        except Exception as e:
            print(f"[CharacterPromptManager] 备份读取失败({candidate}): {e}")

    print("[CharacterPromptManager] 未找到有效数据，使用空库。")
    return empty_data()