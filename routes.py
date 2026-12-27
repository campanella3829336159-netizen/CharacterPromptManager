"""HTTP 路由：全量读写数据 + Campanella 通用预设单条增删接口。"""
from aiohttp import web

from . import storage
from . import preset_store


def register_routes(prompt_server) -> None:
    routes = prompt_server.routes

    @routes.get("/charmgr/data")
    async def get_data(_request):
        return web.json_response(storage.load_with_fallback())

    @routes.post("/charmgr/data")
    async def save_data(request):
        try:
            payload = await request.json()
        except Exception:
            return web.json_response({"ok": False, "error": "请求体不是合法 JSON"}, status=400)

        ok = storage.save(payload)
        return web.json_response({"ok": ok})

    # ---- Campanella clip 生态：通用预设（如 kind=style 画风）----
    @routes.get("/charmgr/presets/{kind}")
    async def get_presets(request):
        kind = request.match_info.get("kind", "")
        if not preset_store.is_valid_kind(kind):
            return web.json_response({"ok": False, "error": "非法的预设类别"}, status=400)
        return web.json_response({"ok": True, "kind": kind, "items": preset_store.list_items(kind)})

    @routes.post("/charmgr/presets/{kind}")
    async def upsert_preset(request):
        kind = request.match_info.get("kind", "")
        try:
            payload = await request.json()
        except Exception:
            return web.json_response({"ok": False, "error": "请求体不是合法 JSON"}, status=400)

        ok, item, items, err = preset_store.upsert_item(kind, payload)
        if not ok:
            return web.json_response({"ok": False, "error": err}, status=400)
        return web.json_response({"ok": True, "item": item, "items": items})

    @routes.post("/charmgr/presets/{kind}/delete")
    async def delete_preset(request):
        kind = request.match_info.get("kind", "")
        try:
            payload = await request.json()
        except Exception:
            return web.json_response({"ok": False, "error": "请求体不是合法 JSON"}, status=400)

        item_id = payload.get("id") if isinstance(payload, dict) else ""
        ok, items, err = preset_store.delete_item(kind, item_id)
        if not ok:
            return web.json_response({"ok": False, "error": err}, status=400)
        return web.json_response({"ok": True, "items": items})
