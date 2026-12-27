"""Campanella clip 生态：通用预设存储层（画风提示词、以及后续同类选择器预设）。

与角色面板的 data.json 完全分离，存放在：
    <ComfyUI>/user/CharacterPromptManager/campanella_presets.json

结构（kinds 下按类别 key 分组，例如 "style" 为画风）：
    {
      "version": 1,
      "kinds": {
        "style": [ {"id": "...", "name": "...", "content": "..."}, ... ]
      }
    }

特性：原子写入 + 每日轮换备份（最多 3 份）+ 主文件损坏回退备份 + 进程内锁。
服务端按单条 upsert / delete，避免多个浏览器或节点之间全量覆盖互相踩踏。
"""
import json
import os
import re
import shutil
import threading
import time
import uuid

import folder_paths

APP_DIR_NAME = "CharacterPromptManager"
PRESETS_FILENAME = "campanella_presets.json"
BACKUPS_DIRNAME = "preset_backups"
MAX_BACKUPS = 3

_KIND_RE = re.compile(r"^[a-z][a-z0-9_]{0,31}$")
_LOCK = threading.RLock()


def get_app_dir() -> str:
    return os.path.join(folder_paths.get_user_directory(), APP_DIR_NAME)


def get_presets_path() -> str:
    return os.path.join(get_app_dir(), PRESETS_FILENAME)


def get_backups_dir() -> str:
    return os.path.join(get_app_dir(), BACKUPS_DIRNAME)


def _backup_path(index: int) -> str:
    return os.path.join(get_backups_dir(), f"{PRESETS_FILENAME}.bak{index:02d}")


def is_valid_kind(kind) -> bool:
    return isinstance(kind, str) and bool(_KIND_RE.match(kind))


def _new_id() -> str:
    return uuid.uuid4().hex[:12]


def empty_data() -> dict:
    return {"version": 1, "kinds": {}}


def normalize(data) -> dict:
    """规整文件结构：只保留合法的类别与条目（id / name / content）。"""
    result = empty_data()
    if not isinstance(data, dict):
        return result
    raw_kinds = data.get("kinds")
    if not isinstance(raw_kinds, dict):
        return result

    for kind, raw_items in raw_kinds.items():
        if not is_valid_kind(kind) or not isinstance(raw_items, list):
            continue
        items = []
        seen_ids = set()
        for raw in raw_items:
            if not isinstance(raw, dict):
                continue
            item_id = raw.get("id")
            if not isinstance(item_id, str) or not item_id or item_id in seen_ids:
                item_id = _new_id()
            seen_ids.add(item_id)
            name = raw.get("name")
            content = raw.get("content")
            items.append({
                "id": item_id,
                "name": name.strip() if isinstance(name, str) else "",
                "content": content if isinstance(content, str) else "",
            })
        result["kinds"][kind] = items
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
    newest = _backup_path(1)
    if _is_valid_file(newest):
        try:
            mtime = os.path.getmtime(newest)
            if time.strftime("%Y-%m-%d", time.localtime(mtime)) == time.strftime("%Y-%m-%d"):
                return
        except Exception:
            pass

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

    data_path = get_presets_path()
    if _is_valid_file(data_path):
        os.makedirs(get_backups_dir(), exist_ok=True)
        try:
            shutil.copy2(data_path, newest)
            os.utime(newest, None)
        except Exception:
            pass


def _read_unlocked() -> dict:
    data_path = get_presets_path()
    if _is_valid_file(data_path):
        try:
            with open(data_path, "r", encoding="utf-8") as f:
                return normalize(json.load(f))
        except Exception as e:
            print(f"[CharacterPromptManager] 读取预设主文件失败: {e}")

    for i in range(1, MAX_BACKUPS + 1):
        candidate = _backup_path(i)
        if _is_valid_file(candidate):
            try:
                with open(candidate, "r", encoding="utf-8") as f:
                    print(f"[CharacterPromptManager] 已从备份恢复预设: {candidate}")
                    return normalize(json.load(f))
            except Exception:
                pass
    return empty_data()


def _save_unlocked(data: dict) -> bool:
    payload = normalize(data)
    os.makedirs(get_app_dir(), exist_ok=True)
    _daily_backup_if_needed()

    data_path = get_presets_path()
    tmp_path = f"{data_path}.{uuid.uuid4().hex}.tmp"
    try:
        with open(tmp_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(tmp_path, data_path)
        return True
    except Exception as e:
        print(f"[CharacterPromptManager] 保存预设失败: {e}")
        if os.path.isfile(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass
        return False


def list_items(kind: str) -> list:
    if not is_valid_kind(kind):
        return []
    with _LOCK:
        data = _read_unlocked()
        return [dict(x) for x in data["kinds"].get(kind, [])]


def upsert_item(kind: str, payload: dict):
    """新增或更新单条预设。返回 (ok, saved_item_or_none, items, error_msg)。"""
    if not is_valid_kind(kind):
        return False, None, [], "非法的预设类别"
    if not isinstance(payload, dict):
        return False, None, [], "请求体格式错误"

    name = payload.get("name")
    content = payload.get("content")
    name = name.strip() if isinstance(name, str) else ""
    content = content if isinstance(content, str) else ""
    # 名称为空时自动取提示词开头作为名字，保证一定能进左侧下拉找到
    if not name:
        compact = " ".join(content.split())
        name = (compact[:16] + "…") if len(compact) > 16 else (compact or "未命名画风")

    item_id = payload.get("id") if isinstance(payload.get("id"), str) else ""

    with _LOCK:
        data = _read_unlocked()
        items = data["kinds"].setdefault(kind, [])
        target = None
        if item_id:
            target = next((x for x in items if x["id"] == item_id), None)

        if target is not None:
            target["name"] = name
            target["content"] = content
            saved = target
        else:
            saved = {"id": _new_id(), "name": name, "content": content}
            items.append(saved)

        if not _save_unlocked(data):
            return False, None, [], "写入磁盘失败"
        return True, dict(saved), [dict(x) for x in items], ""


def delete_item(kind: str, item_id: str):
    """删除单条预设。返回 (ok, items, error_msg)。"""
    if not is_valid_kind(kind) or not item_id:
        return False, [], "参数不完整"

    with _LOCK:
        data = _read_unlocked()
        items = data["kinds"].get(kind, [])
        new_items = [x for x in items if x["id"] != item_id]
        data["kinds"][kind] = new_items
        if not _save_unlocked(data):
            return False, [], "写入磁盘失败"
        return True, [dict(x) for x in new_items], ""
