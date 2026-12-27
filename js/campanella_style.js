import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

/* ============================================================
 * Campanella clip 生态 —— 画风提示词选择器（CPMArtStyleTextEncode）
 *
 * 布局与「角色文本编码器」一致：上方多行文本框（text），下方一条下拉栏：
 *   左侧下拉：已保存的画风列表（选择即覆盖写入 text 文本框）
 *   右侧下拉：新建模式（新建画风 / 编辑当前画风 / 删除当前画风）
 * 「新建画风」直接在画布上弹出独立编辑页，保存后自动出现在左侧下拉并填入文本。
 * 预设存放在后端独立 JSON（/charmgr/presets/style），全画布节点实时共享。
 * ============================================================ */

const STYLE_NODE_TYPE = "CPMArtStyleTextEncode";
const PRESETS_API = "/charmgr/presets/style";

const NODE_ROW_MIN_SIZE = [400, 220];
const DEFAULT_NODE_SIZE = [400, 280];

let styleCache = [];
let styleCacheVersion = 0;   // 单调递增，防止慢响应的旧 GET 覆盖刚保存的新列表
let fetchPromise = null;

/* ---------- 工具 ---------- */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function isMuted() {
  try { return localStorage.getItem("cpm-sfx-muted") === "1"; } catch (_) { return false; }
}

const SFX_FILES = {
  click: "click_003.wav",
  open: "open_001.wav",
  close: "close_001.wav",
  ok: "confirmation_001.wav",
  error: "error_001.wav",
  tick: "tick_001.wav",
};
const SFX_VOL = { click: 0.16, open: 0.2, close: 0.16, ok: 0.24, error: 0.2, tick: 0.14 };
function playSfx(name) {
  if (isMuted() || !SFX_FILES[name]) return;
  try {
    const url = new URL("./sfx/" + SFX_FILES[name], import.meta.url).href;
    const a = new Audio(url);
    a.volume = SFX_VOL[name] ?? 0.18;
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
  } catch (_) {}
}

function sortStyles(list) {
  return [...(list || [])].sort((a, b) => {
    const an = (a && a.name) || "";
    const bn = (b && b.name) || "";
    return an.localeCompare(bn, "zh-CN", { sensitivity: "base" });
  });
}

function findStyleById(id) {
  if (!id) return null;
  return styleCache.find((s) => s.id === id) || null;
}

function markCanvasDirty() {
  if (app.canvas && app.canvas.setDirty) app.canvas.setDirty(true, true);
}

function writeNodeText(node, text) {
  if (!node || !node.widgets) return;
  const w = node.widgets.find((x) => x.name === "text");
  if (w) w.value = text ?? "";
  markCanvasDirty();
}

/* ---------- 画布级悬浮提示（即使主面板未打开也可见） ---------- */
function ensureToastWrap() {
  let wrap = document.getElementById("cps-toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.id = "cps-toast-wrap";
    wrap.className = "cps-toast-wrap";
    document.body.appendChild(wrap);
  }
  return wrap;
}

function showNodeToast(msg, ok = true) {
  const wrap = ensureToastWrap();
  while (wrap.children.length >= 3) wrap.firstElementChild.remove();
  const t = document.createElement("div");
  t.className = "cps-toast" + (ok ? "" : " err");
  t.innerHTML = `<span class="cps-toast-dot"></span><span>${esc(msg)}</span>`;
  wrap.appendChild(t);
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("show")));
  setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 240);
  }, 2600);
}

/* ---------- 预设数据拉取 ---------- */
function fetchStyles(force = false) {
  if (fetchPromise && !force) return fetchPromise;
  const startVer = styleCacheVersion;
  fetchPromise = (async () => {
    try {
      const resp = await api.fetchApi(PRESETS_API, { cache: "no-store" });
      const data = await resp.json();
      if (data && data.ok && Array.isArray(data.items) && startVer === styleCacheVersion) {
        styleCache = data.items;
        refreshAllStyleNodesDropdowns();
      }
    } catch (e) {
      console.error("[CampanellaStyle] 拉取画风列表失败", e);
    } finally {
      fetchPromise = null;
    }
  })();
  return fetchPromise;
}

function fillStyleSelectOptions(sel, keepValue) {
  const items = sortStyles(styleCache);
  const cur = keepValue !== undefined ? keepValue : sel.value;
  sel.innerHTML = "";

  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = items.length ? "选择画风…" : "暂无画风 · 右侧新建";
  sel.appendChild(ph);

  for (const s of items) {
    const opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = s.name || "未命名画风";
    sel.appendChild(opt);
  }

  sel.value = (cur && items.some((s) => s.id === cur)) ? cur : "";
}

function refreshAllStyleNodesDropdowns() {
  for (const n of allStyleNodes()) {
    if (typeof n._cpsSyncDropdowns === "function") n._cpsSyncDropdowns();
  }
}

function allStyleNodes() {
  if (!app.graph || !app.graph._nodes) return [];
  return app.graph._nodes.filter((n) => n.type === STYLE_NODE_TYPE);
}

/* ---------- 节点界面 ---------- */
function setupStyleNodeUI(node) {
  if (node._cpsSetupDone) return;
  node._cpsSetupDone = true;

  if (node.size) node.size = DEFAULT_NODE_SIZE;

  const row = document.createElement("div");
  row.className = "cps-node-row";
  row.style.cssText = "display:flex;align-items:center;gap:6px;width:100%;padding:2px 4px;box-sizing:border-box;";
  row.title = "左侧选择画风即覆盖上方文本框；右侧「新建模式」可新建/编辑/删除画风";

  // 左侧下拉：画风列表（复用原节点的配色 class，自动跟随星空/琥珀主题）
  const styleSelect = document.createElement("select");
  styleSelect.className = "cpm-node-sel cpm-node-sel-char cps-style-select";
  styleSelect.style.cssText = "flex:1.3;min-width:0;height:26px;font-size:12px;border-radius:6px;padding:0 6px;cursor:pointer;background:#1e2860;color:#eef1ff;border:1px solid #4b5cb0;outline:none;";

  // 右侧下拉：新建模式（替代原节点的 完全提示 / 简单提示）
  const modeSelect = document.createElement("select");
  modeSelect.className = "cpm-node-sel cpm-node-sel-mode cps-mode-select";
  modeSelect.style.cssText = "flex:1;min-width:0;height:26px;font-size:12px;border-radius:6px;padding:0 6px;cursor:pointer;background:#1e2860;color:#74e6bc;border:1px solid #4b5cb0;outline:none;";
  const modeOptions = [
    ["", "新建模式"],
    ["new", "新建画风"],
    ["edit", "编辑当前画风"],
    ["delete", "删除当前画风"],
  ];
  for (const [v, label] of modeOptions) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = label;
    modeSelect.appendChild(opt);
  }
  modeSelect.value = "";

  fillStyleSelectOptions(styleSelect, "");

  // 左侧选择画风 → 覆盖写入文本框
  styleSelect.addEventListener("change", () => {
    const item = findStyleById(styleSelect.value);
    node._cpsStyleId = item ? item.id : "";
    if (item) {
      writeNodeText(node, item.content || "");
      playSfx("tick");
    }
  });

  // 右侧「新建模式」→ 执行动作后复位为「新建模式」占位项
  modeSelect.addEventListener("change", () => {
    const action = modeSelect.value;
    modeSelect.value = "";
    if (!action) return;
    playSfx("click");

    if (action === "new") {
      openStyleEditorModal(node, null);
      return;
    }

    const item = findStyleById(styleSelect.value);
    if (!item) {
      showNodeToast("请先在左侧下拉选择一个画风，再执行该操作", false);
      playSfx("error");
      return;
    }
    if (action === "edit") {
      openStyleEditorModal(node, item);
    } else if (action === "delete") {
      openStyleDeleteConfirm(item);
    }
  });

  // 下拉交互不触发画布拖动 / 快捷键；点开左下拉时顺手同步最新列表
  const stopProp = (e) => e.stopPropagation();
  for (const el of [row, styleSelect, modeSelect]) {
    el.addEventListener("mousedown", stopProp);
    el.addEventListener("pointerdown", stopProp);
    el.addEventListener("dblclick", stopProp);
    el.addEventListener("keydown", (e) => { if (e.key !== "Escape") e.stopPropagation(); });
  }
  styleSelect.addEventListener("mousedown", () => {
    fetchStyles(true);
  }, true);

  row.appendChild(styleSelect);
  row.appendChild(modeSelect);

  node.addDOMWidget("cps_selector_row", "CPMStyleSelectorRow", row, {
    serialize: false,
    hideOnZoom: false,
    minNodeSize: NODE_ROW_MIN_SIZE,
    getMinHeight: () => 34,
    getMaxHeight: () => 34,
  });

  node._cpsStyleSelect = styleSelect;
  node._cpsStyleId = "";

  // 仅同步下拉选项与选中项显示，绝不改动 text 文本框（保护工作流保存的文本）
  node._cpsSyncDropdowns = () => {
    fillStyleSelectOptions(styleSelect, styleSelect.value);
  };
  node._cpsRestoreSelection = (savedId) => {
    node._cpsStyleId = savedId || "";
    fillStyleSelectOptions(styleSelect, savedId || "");
  };

  // 节点创建后立即尝试拉取列表，填充左侧下拉
  fetchStyles(false).then(() => node._cpsSyncDropdowns());
}

/* ---------- 独立编辑页面（新建 / 编辑画风） ---------- */
let activeModal = null;

function closeActiveModal() {
  if (!activeModal) return;
  const m = activeModal;
  activeModal = null;
  document.removeEventListener("keydown", m.onKeyDown, true);
  if (m.overlay && m.overlay.parentNode) m.overlay.remove();
  playSfx("close");
}

function buildModalShell({ zIndex, boxClass, title, subtitle }) {
  if (activeModal) closeActiveModal();

  const overlay = document.createElement("div");
  overlay.className = "cps-overlay";
  overlay.style.zIndex = String(zIndex);
  overlay.innerHTML = `
    <div class="cps-box ${boxClass || ""}" role="dialog" aria-modal="true">
      <div class="cps-head">
        <span class="cps-head-dot"></span>
        <div class="cps-head-titles">
          <div class="cps-head-title">${esc(title)}</div>
          ${subtitle ? `<div class="cps-head-sub">${esc(subtitle)}</div>` : ""}
        </div>
        <input class="cps-name-input" type="text" spellcheck="false" placeholder="输入画风名称，如：赛博朋克 / 水彩手绘" style="display:none" />
        <button type="button" class="cps-icon-btn cps-close-btn" title="关闭（Esc）" aria-label="关闭">✕</button>
      </div>
      <div class="cps-body-slot"></div>
      <div class="cps-foot">
        <span class="cps-hint">Ctrl + Enter 保存 · Esc 取消</span>
        <span class="cps-spacer"></span>
        <button type="button" class="cps-btn ghost" data-cps-act="cancel">取消</button>
        <button type="button" class="cps-btn primary" data-cps-act="ok">保存</button>
      </div>
    </div>`;

  for (const evt of ["mousedown", "pointerdown", "dblclick", "wheel", "contextmenu"]) {
    overlay.addEventListener(evt, (e) => e.stopPropagation());
  }
  overlay.addEventListener("mousedown", (e) => {
    if (e.target === overlay) closeActiveModal();
  });
  overlay.querySelector(".cps-close-btn").addEventListener("click", () => closeActiveModal());
  overlay.querySelector('[data-cps-act="cancel"]').addEventListener("click", () => closeActiveModal());

  const onKeyDown = (e) => {
    if (!activeModal || activeModal.overlay !== overlay) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeActiveModal();
    }
  };
  document.addEventListener("keydown", onKeyDown, true);
  document.body.appendChild(overlay);

  activeModal = { overlay, onKeyDown };
  playSfx("open");
  return overlay;
}

function openStyleEditorModal(node, existingItem) {
  const isEdit = !!(existingItem && existingItem.id);
  const item = existingItem || { id: "", name: "", content: "" };

  // 自定义头部：标题 + 名称输入框并排，下方大文本编辑区
  const overlay = buildModalShell({
    zIndex: 2147483100,
    boxClass: "cps-editor-box",
    title: isEdit ? "编辑画风" : "新建画风",
    subtitle: isEdit ? "修改后保存，所有左侧下拉中的画风列表会同步更新" : "保存后会自动加入左侧下拉菜单，并覆盖填入当前节点文本框",
  });
  const box = overlay.querySelector(".cps-box");
  const headTitles = box.querySelector(".cps-head-titles");
  const nameInput = box.querySelector(".cps-name-input");

  headTitles.style.flex = "0 0 auto";
  nameInput.style.display = "block";
  nameInput.value = item.name || "";

  const bodySlot = box.querySelector(".cps-body-slot");
  bodySlot.innerHTML = `
    <div class="cps-editor-body">
      <div class="cps-editor-label-row">
        <label for="cps-style-content-ta">画风提示词（CLIP 文本内容）</label>
        <span class="cps-count-hint"></span>
      </div>
      <textarea id="cps-style-content-ta" class="cps-content-ta" spellcheck="false" placeholder="输入画风提示词，例如：&#10;watercolor painting, soft pastel colors, delicate brush strokes, paper texture, dreamy atmosphere"></textarea>
      <div class="cps-tip-line">提示：未填写名称时会自动取提示词开头作为名称。提示词支持换行与权重语法。</div>
    </div>`;
  // 标签里的 for 需要真实 id，避免重复节点多个弹窗无冲突（同时只允许一个弹窗）
  const ta = box.querySelector(".cps-content-ta");
  ta.value = item.content || "";
  const countHint = box.querySelector(".cps-count-hint");
  const updateCount = () => {
    const len = ta.value.length;
    const words = ta.value.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean).length;
    countHint.textContent = `${words} 段 · ${len} 字符`;
  };
  ta.addEventListener("input", updateCount);
  updateCount();

  let saving = false;
  const okBtn = box.querySelector('[data-cps-act="ok"]');
  const cancelBtn = box.querySelector('[data-cps-act="cancel"]');
  okBtn.textContent = isEdit ? "保存修改" : "保存并应用";

  const doSave = async () => {
    if (saving) return;
    const name = nameInput.value.trim();
    const content = ta.value;
    if (!name && !content.trim()) {
      showNodeToast("请填写画风名称或提示词内容", false);
      playSfx("error");
      nameInput.focus();
      return;
    }

    saving = true;
    okBtn.disabled = true;
    cancelBtn.disabled = true;
    okBtn.textContent = "保存中…";

    try {
      const body = { name, content };
      if (isEdit) body.id = item.id;
      const resp = await api.fetchApi(PRESETS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (!resp.ok || !data || !data.ok || !data.item) {
        throw new Error((data && data.error) || "保存失败");
      }

      styleCacheVersion += 1;
      styleCache = Array.isArray(data.items) ? data.items : [...styleCache, data.item];
      const saved = data.item;

      // 刷新全画布画风下拉，并将当前节点定位到新画风、写入文本
      refreshAllStyleNodesDropdowns();
      if (node && node._cpsStyleSelect) {
        node._cpsStyleSelect.value = saved.id;
        node._cpsStyleId = saved.id;
      }
      if (node) writeNodeText(node, saved.content || "");

      closeActiveModal();
      playSfx("ok");
      showNodeToast(
        isEdit
          ? `已保存画风「${saved.name}」，并更新文本框内容`
          : `已新建画风「${saved.name}」，已可在左侧下拉中找到`
      );
    } catch (e) {
      console.error("[CampanellaStyle] 保存画风失败", e);
      showNodeToast(`保存失败：${e && e.message ? e.message : "网络或服务异常"}`, false);
      playSfx("error");
      saving = false;
      okBtn.disabled = false;
      cancelBtn.disabled = false;
      okBtn.textContent = isEdit ? "保存修改" : "保存并应用";
    }
  };

  okBtn.addEventListener("click", doSave);
  activeModal.onKeyDown = (e) => {
    if (!activeModal || activeModal.overlay !== overlay) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeActiveModal();
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      doSave();
    }
  };

  setTimeout(() => {
    if (!isEdit) {
      nameInput.focus();
    } else {
      ta.focus();
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (_) {}
    }
  }, 30);
}

function openStyleDeleteConfirm(item) {
  const overlay = buildModalShell({
    zIndex: 2147483200,
    boxClass: "cps-confirm-box",
    title: "删除画风",
  });
  overlay.querySelector(".cps-hint").textContent = "删除后左侧下拉不再显示该项";
  const bodySlot = overlay.querySelector(".cps-body-slot");
  bodySlot.innerHTML = `
    <div class="cps-confirm-body">
      <p>确定删除画风 <strong>「${esc(item.name || "未命名画风")}」</strong> 吗？</p>
      <div class="cps-confirm-preview">${esc((item.content || "").slice(0, 160) || "（空提示词）")}</div>
      <p class="cps-tip-line">节点文本框里已经填入的内容会保留，不会被清空。</p>
    </div>`;
  const okBtn = overlay.querySelector('[data-cps-act="ok"]');
  okBtn.textContent = "删除";
  okBtn.classList.add("danger");
  overlay.querySelector(".cps-head-dot").classList.add("danger");

  let deleting = false;
  okBtn.addEventListener("click", async () => {
    if (deleting) return;
    deleting = true;
    okBtn.disabled = true;
    okBtn.textContent = "删除中…";
    try {
      const resp = await api.fetchApi(`${PRESETS_API}/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      const data = await resp.json();
      if (!resp.ok || !data || !data.ok) {
        throw new Error((data && data.error) || "删除失败");
      }
      styleCacheVersion += 1;
      styleCache = Array.isArray(data.items) ? data.items : styleCache.filter((x) => x.id !== item.id);
      refreshAllStyleNodesDropdowns();
      closeActiveModal();
      playSfx("ok");
      showNodeToast(`已删除画风「${item.name || "未命名画风"}」（文本框内容已保留）`);
    } catch (e) {
      console.error("[CampanellaStyle] 删除画风失败", e);
      showNodeToast(`删除失败：${e && e.message ? e.message : "网络或服务异常"}`, false);
      playSfx("error");
      deleting = false;
      okBtn.disabled = false;
      okBtn.textContent = "删除";
    }
  });
  setTimeout(() => okBtn.focus(), 30);
}

/* ---------- 样式（星空默认 + 琥珀主题自适应） ---------- */
const STYLE_CSS = `
.cps-toast-wrap{position:fixed;right:24px;bottom:156px;z-index:2147483400;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;font-family:inherit;}
.cps-toast{display:flex;align-items:center;gap:9px;max-width:min(460px,84vw);padding:10px 14px;border-radius:10px;background:rgba(30,39,88,.96);border:1px solid #5b6cc4;box-shadow:0 12px 32px rgba(0,0,0,.45);color:#eef1f8;font-size:12.5px;font-weight:500;opacity:0;transform:translateY(10px) scale(.98);transition:opacity 200ms cubic-bezier(.23,1,.32,1),transform 220ms cubic-bezier(.23,1,.32,1);}
.cps-toast.show{opacity:1;transform:translateY(0) scale(1);}
.cps-toast.err{border-color:#ff6b7b;background:rgba(72,24,40,.97);}
.cps-toast-dot{width:7px;height:7px;border-radius:50%;background:#74e6bc;flex:none;}
.cps-toast.err .cps-toast-dot{background:#ff6b7b;}

.cps-overlay{position:fixed;inset:0;display:grid;place-items:center;background:rgba(6,8,12,.72);backdrop-filter:blur(4px);padding:24px;font-family:inherit;color:#eef1f8;animation:cps-fade-in 150ms ease-out;}
@keyframes cps-fade-in{from{opacity:0;}to{opacity:1;}}
.cps-box{width:min(460px,94vw);display:flex;flex-direction:column;background:linear-gradient(160deg,#222e6a,#192250);border:1px solid rgba(139,123,255,.55);border-radius:15px;box-shadow:0 0 50px rgba(99,102,241,.3),0 28px 80px rgba(0,0,0,.65);overflow:hidden;max-height:92vh;}
.cps-editor-box{width:min(900px,94vw);height:min(680px,88vh);}
.cps-head{display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid rgba(255,255,255,.08);background:#202c5e;}
.cps-head-dot{width:9px;height:9px;border-radius:50%;background:#4cc9f0;box-shadow:0 0 8px rgba(76,201,240,.7);flex:none;}
.cps-head-dot.danger{background:#ff6b7b;box-shadow:0 0 8px rgba(255,107,123,.7);}
.cps-head-titles{display:flex;flex-direction:column;gap:2px;min-width:0;}
.cps-head-title{font-size:14px;font-weight:700;color:#eef1ff;white-space:nowrap;}
.cps-head-sub{font-size:11px;color:#b8c3e8;white-space:nowrap;}
.cps-name-input{flex:1;min-width:0;height:34px;padding:0 12px;border-radius:8px;border:1px solid #4b5cb0;background:#0e173a;color:#eef1ff;font-size:13px;font-weight:600;outline:none;transition:border-color .15s ease;}
.cps-name-input:focus{border-color:#74e6bc;}
.cps-icon-btn{width:30px;height:30px;border-radius:8px;border:1px solid transparent;background:rgba(255,255,255,.06);color:#cfd8ff;cursor:pointer;font-size:14px;flex:none;transition:background .15s ease,color .15s ease;}
.cps-icon-btn:hover{background:rgba(255,107,123,.2);color:#ff9aa6;}
.cps-body-slot{flex:1;min-height:0;display:flex;flex-direction:column;}
.cps-editor-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:16px 20px 14px;}
.cps-editor-label-row{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:600;color:#a8f0d2;}
.cps-count-hint{font-size:11.5px;font-weight:400;color:#b8c3e8;}
.cps-content-ta{flex:1;min-height:0;width:100%;box-sizing:border-box;resize:none;padding:14px 15px;border-radius:10px;border:1px solid #4b5cb0;background:#0e173a;color:#e4eaff;font-size:13.5px;line-height:1.75;font-family:ui-monospace,"Cascadia Code","JetBrains Mono",Consolas,monospace;outline:none;transition:border-color .15s ease;}
.cps-content-ta:focus{border-color:#74e6bc;}
.cps-tip-line{margin:0;font-size:11.5px;color:#b8c3e8;line-height:1.6;}
.cps-foot{display:flex;align-items:center;gap:10px;padding:12px 18px;border-top:1px solid rgba(255,255,255,.08);background:#202c5e;}
.cps-hint{font-size:11px;color:#b8c3e8;}
.cps-spacer{flex:1;}
.cps-btn{height:34px;padding:0 18px;border-radius:8px;font-size:12.5px;font-weight:600;cursor:pointer;border:1px solid transparent;transition:filter .15s ease,opacity .15s ease,transform .12s ease;font-family:inherit;}
.cps-btn:active{transform:translateY(1px);}
.cps-btn:disabled{opacity:.55;cursor:wait;}
.cps-btn.ghost{background:rgba(255,255,255,.07);border-color:#4b5cb0;color:#dde4ff;}
.cps-btn.ghost:hover{background:rgba(255,255,255,.13);}
.cps-btn.primary{background:linear-gradient(135deg,#4cc9f0,#3fd3a3);color:#0b1d28;}
.cps-btn.primary:hover{filter:brightness(1.08);}
.cps-btn.primary.danger{background:#ff6b7b;color:#2a0d12;}
.cps-confirm-body{padding:20px 22px 18px;display:flex;flex-direction:column;gap:12px;}
.cps-confirm-body p{margin:0;font-size:13.5px;line-height:1.6;color:#eef1ff;}
.cps-confirm-preview{padding:10px 12px;border-radius:8px;background:rgba(10,16,40,.5);border:1px solid rgba(139,123,255,.25);font-size:12px;color:#c9d3f5;line-height:1.6;max-height:120px;overflow:auto;word-break:break-word;}

html.cpm-theme-amber .cps-toast{background:rgba(30,36,50,.96);border-color:#39445c;}
html.cpm-theme-amber .cps-box{background:#161b25;border-color:#313b52;box-shadow:0 28px 80px rgba(0,0,0,.65);}
html.cpm-theme-amber .cps-head,html.cpm-theme-amber .cps-foot{background:#1a202d;border-color:#283042;}
html.cpm-theme-amber .cps-head-title{color:#eceff6;}
html.cpm-theme-amber .cps-head-sub,html.cpm-theme-amber .cps-hint,html.cpm-theme-amber .cps-tip-line{color:#939cb2;}
html.cpm-theme-amber .cps-head-dot{background:#e7b45c;box-shadow:none;}
html.cpm-theme-amber .cps-name-input,html.cpm-theme-amber .cps-content-ta{background:#0f131b;border-color:#36405a;color:#eceff6;}
html.cpm-theme-amber .cps-name-input:focus,html.cpm-theme-amber .cps-content-ta:focus{border-color:rgba(231,180,92,.65);}
html.cpm-theme-amber .cps-editor-label-row{color:#dcb26a;}
html.cpm-theme-amber .cps-count-hint{color:#939cb2;}
html.cpm-theme-amber .cps-btn.ghost{background:#1d2330;border-color:#36405a;color:#d6dbe8;}
html.cpm-theme-amber .cps-btn.ghost:hover{background:#252c3d;}
html.cpm-theme-amber .cps-btn.primary{background:#e7b45c;color:#1e170a;}
html.cpm-theme-amber .cps-btn.primary.danger{background:#ff6b7b;color:#2a0d12;}
html.cpm-theme-amber .cps-confirm-body p{color:#eceff6;}
html.cpm-theme-amber .cps-confirm-preview{background:#11151d;border-color:#283042;color:#c4c9d6;}
`;

function injectStyle() {
  if (document.getElementById("cps-style")) return;
  const style = document.createElement("style");
  style.id = "cps-style";
  style.textContent = STYLE_CSS;
  document.head.appendChild(style);
}

/* ---------- 注册扩展 ---------- */
app.registerExtension({
  name: "CampanellaClip.ArtStyleSelector",
  async setup() {
    injectStyle();
    fetchStyles(false);
  },
  async beforeRegisterNodeDef(nodeType, nodeData) {
    if (!nodeData || nodeData.name !== STYLE_NODE_TYPE) return;

    const origOnNodeCreated = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function () {
      if (origOnNodeCreated) origOnNodeCreated.apply(this, arguments);
      setupStyleNodeUI(this);
    };

    const origOnConfigure = nodeType.prototype.onConfigure;
    nodeType.prototype.onConfigure = function (info) {
      if (origOnConfigure) origOnConfigure.apply(this, arguments);
      const savedId = info && typeof info.cpsStyleId === "string" ? info.cpsStyleId : "";
      this._cpsStyleId = savedId;
      if (typeof this._cpsRestoreSelection === "function") {
        this._cpsRestoreSelection(savedId);
      }
      fetchStyles(true).then(() => {
        // 列表拉回来后只恢复选中项显示，不覆盖 text 工作流文本
        if (this._cpsStyleSelect && savedId && !this._cpsStyleSelect.value) {
          this._cpsRestoreSelection(savedId);
        } else if (typeof this._cpsSyncDropdowns === "function") {
          this._cpsSyncDropdowns();
        }
      });
      markCanvasDirty();
    };

    const origOnSerialize = nodeType.prototype.onSerialize;
    nodeType.prototype.onSerialize = function (o) {
      if (origOnSerialize) origOnSerialize.apply(this, arguments);
      o.cpsStyleId = this._cpsStyleSelect ? this._cpsStyleSelect.value : (this._cpsStyleId || "");
    };
  },
});
