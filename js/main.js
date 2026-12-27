import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

/* ============================================================
 * 角色提示词管理器 CharacterPromptManager —— 前端面板
 * 悬浮按钮（可拖动）→ 弹窗 → 双分区
 *  - 角色提示词页：分组划分 + 角色拖入组内自动排版（非自由画布）
 *  - 完整提示词页：写好的整条提示词
 *
 * 术语约定（与用户对齐）：
 *  - 区   ：存放提示词组的地方（zones，页面上的分组框）
 *  - 块   ：提示词组（blocks，角色下一条条可独立复制/编辑的提示词）
 *  - 分区 ：「角色提示词」与「完整提示词」两个页签区域的差别（顶部 tab）
 * ============================================================ */

const API_PATH = "/charmgr/data";
const FAB_POS_KEY = "cpm-fab-pos";
const VIEW_KEY = "cpm-last-view";

// 持久化当前页签（角色列表/角色详情/图片提示词/视频提示词），下次打开自动恢复。
function saveView(view) {
  try { localStorage.setItem(VIEW_KEY, view); } catch (_) {}
}
function loadView() {
  try { return localStorage.getItem(VIEW_KEY); } catch (_) { return null; }
}

/* ---------- 图标 ---------- */
const ICONS = {
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-7.5 9a7.5 7.5 0 0 1 15 0"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  frame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 3v18"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3Z"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.3 9.3a2 2 0 0 0 2.8 0l7.2-7.2a2 2 0 0 0 0-2.8L12 2Z"/><circle cx="7" cy="7" r="1.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6M16 9l6 6"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z"/></svg>',
  palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a10 10 0 1 1 10-10c0 2.2-1.8 4-4 4h-2.2a2.3 2.3 0 0 0-1.8 3.7c.4.5.6 1 .6 1.5a.8.8 0 0 1-.8.8Z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="14.5" cy="7.5" r="1"/><circle cx="16.5" cy="11.5" r="1"/></svg>',
  sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
};
function icon(name) { return `<span class="cpm-i">${ICONS[name] || ""}</span>`; }

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

/* ---------- 颜色 ---------- */
const ZONE_COLORS = ["#e7b45c", "#6d7cff", "#37d39e", "#ff8f5c", "#ff6b7b", "#4cc9f0", "#b18cff", "#9ad84c"];

/* ---------- 界面偏好持久化（localStorage，不改后端数据结构） ---------- */
const UI_PREFS_KEY = "cpm-ui-prefs-v1";
function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(UI_PREFS_KEY) || "{}") || {}; } catch (_) { return {}; }
}
function writePrefs(prefs) {
  try { localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs)); } catch (_) {}
}
const savedPrefs = loadPrefs();

/* ---------- 界面音效（Kenney CC0，存于 js/sfx/，通过 import.meta.url 定位） ---------- */
const SFX = {
  muted: (() => { try { return localStorage.getItem("cpm-sfx-muted") === "1"; } catch (_) { return false; } })(),
  files: {
    click: "click_003.wav",
    open: "open_001.wav",
    close: "close_001.wav",
    ok: "confirmation_001.wav",
    error: "error_001.wav",
    drop: "drop_001.wav",
    toggle: "toggle_001.wav",
    select: "select_001.wav",
    tick: "tick_001.wav",
  },
  volumes: { click: 0.16, open: 0.22, close: 0.18, ok: 0.26, error: 0.2, drop: 0.26, toggle: 0.24, select: 0.18, tick: 0.14 },
  urls: {},
  pool: {},
  init() {
    try {
      for (const [k, f] of Object.entries(this.files)) {
        const url = new URL("./sfx/" + f, import.meta.url).href;
        this.urls[k] = url;
        const a = new Audio(url);
        a.preload = "auto";
        this.pool[k] = a;
      }
    } catch (_) {}
  },
  play(name) {
    if (this.muted) return;
    const url = this.urls[name];
    if (!url) return;
    try {
      const base = this.pool[name];
      const a = base && base.paused ? base : new Audio(url);
      a.volume = this.volumes[name] ?? 0.2;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  },
  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem("cpm-sfx-muted", this.muted ? "1" : "0"); } catch (_) {}
    updateSoundBtn();
    if (!this.muted) this.play("toggle");
  },
};
function updateSoundBtn() {
  const btn = modalEl && modalEl.querySelector('[data-action="toggle-sound"]');
  if (!btn) return;
  btn.innerHTML = icon(SFX.muted ? "mute" : "sound");
  btn.title = SFX.muted ? "音效已静音（点击开启）" : "界面音效已开启（点击静音）";
  btn.classList.toggle("is-muted", SFX.muted);
}
function motionReduced() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; }
}
function isFinePointer() {
  try { return window.matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (_) { return true; }
}

/* ---------- 状态 ---------- */
const S = {
  data: { version: 6, zones: [], characters: [], fullPrompts: [], fullPromptZones: [], videoPrompts: [], videoPromptZones: [], loraPrompts: [], loraPromptZones: [] },
  view: "characters",     // characters | character | fullprompts | videoprompts | loraprompts
  charId: null,
  searchChar: "",
  searchFp: "",
  searchVp: "",
  searchLp: "",
  statusTimer: null,
  weilinEditing: null,   // {randomID, charId, blockId} WeiLin PromptUI 正在编辑的块
  weilinHiding: false,   // 我们发起 WeiLin 编辑时隐藏了面板（收尾兜底标志）
  prefs: {
    favs: (savedPrefs.favs && typeof savedPrefs.favs === "object") ? savedPrefs.favs : {},
    collapsedZones: (savedPrefs.collapsedZones && typeof savedPrefs.collapsedZones === "object") ? savedPrefs.collapsedZones : {},
    sortChar: ["name", "recent", "fav", "custom"].includes(savedPrefs.sortChar) ? savedPrefs.sortChar : "name",
    recent: (savedPrefs.recent && typeof savedPrefs.recent === "object") ? savedPrefs.recent : {},
    theme: ["starry", "amber", "pink", "blue"].includes(savedPrefs.theme) ? savedPrefs.theme : "starry",
  },
  favOnly: { char: false, fp: false, vp: false, lp: false }, // 只看收藏（会话内，不跨重启残留）
  negOpen: new Set(),      // 空负面提示词被手动展开过的卡片 key（P:id）
  scrollTops: {},          // 各视图记忆滚动位置
};
function savePrefs() {
  writePrefs(S.prefs);
}
function isFav(key) { return Boolean(S.prefs.favs[key]); }
function toggleFav(key) {
  if (S.prefs.favs[key]) delete S.prefs.favs[key];
  else S.prefs.favs[key] = true;
  savePrefs();
}
function touchRecentChar(charId) {
  if (!charId) return;
  S.prefs.recent[charId] = Date.now();
  savePrefs();
}
function favKeyForPrompt(kind, id) { return `${kind}:${id}`; }
function zoneFoldKey(kind, zid) { return `${kind}:${zid ?? ""}`; }
function isZoneFolded(kind, zid) { return Boolean(S.prefs.collapsedZones[zoneFoldKey(kind, zid)]); }
function toggleZoneFold(kind, zid) {
  const k = zoneFoldKey(kind, zid);
  if (S.prefs.collapsedZones[k]) delete S.prefs.collapsedZones[k];
  else S.prefs.collapsedZones[k] = true;
  savePrefs();
}
function tagCount(text) {
  return String(text || "").split(/[,，\n]+/).map((s) => s.trim()).filter(Boolean).length;
}
function hashHue(str) {
  let h = 0;
  const s = String(str || "cpm");
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return (h * 7) % 360;
}
// 单字印章式 monogram：去掉与分组同名的游戏前缀（如「原神夏洛蒂」→「夏」）
function charMonogram(c) {
  let n = String(c.name || "").trim();
  const z = c.zone ? findZone(c.zone) : null;
  if (z && z.name && n.startsWith(z.name) && n.length > z.name.length) {
    n = n.slice(z.name.length).trim();
  }
  if (!n) return "·";
  if (/[\u4e00-\u9fa5]/.test(n[0])) return n[0];
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return n.slice(0, 2).toUpperCase();
}
function zoneColorOf(zid, kind = "char") {
  const arr = kind === "char" ? S.data.zones
    : kind === "vp" ? S.data.videoPromptZones
    : kind === "lp" ? S.data.loraPromptZones : S.data.fullPromptZones;
  const z = zid ? arr.find((x) => x.id === zid) : null;
  return z && z.color ? z.color : "#5c667d";
}
let persistTimer = null;
function persistDebounced() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => persist(), 800);
}
let dragCharId = null;
let dragZoneId = null;       // 正在拖动的区 ID（调整区顺序）
let dragPromptKind = null;   // "fp" | "vp" | "lp"
let dragPromptId = null;

function uid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function currentChar() { return S.data.characters.find((c) => c.id === S.charId) || null; }
function findChar(id) { return S.data.characters.find((c) => c.id === id); }
function findFp(id) { return S.data.fullPrompts.find((f) => f.id === id); }
function findVp(id) { return S.data.videoPrompts.find((f) => f.id === id); }
function findLp(id) { return S.data.loraPrompts.find((f) => f.id === id); }
function findZone(id) { return S.data.zones.find((z) => z.id === id); }
function findFpZone(id) { return S.data.fullPromptZones.find((z) => z.id === id); }
function findVpZone(id) { return S.data.videoPromptZones.find((z) => z.id === id); }
function findLpZone(id) { return S.data.loraPromptZones.find((z) => z.id === id); }
function findBlock(char, id) { return char.blocks.find((b) => b.id === id); }
// 块名称规范化：旧名「日常」→「完全提示」，「简单」→「简单提示」
const LEGACY_BLOCK_NAME_MAP = { "日常": "完全提示", "简单": "简单提示" };
function canonicalBlockName(name) {
  const n = String(name || "").trim();
  return LEGACY_BLOCK_NAME_MAP[n] || n;
}
function migrateLegacyBlockNames(char) {
  if (!char || !Array.isArray(char.blocks)) return false;
  let changed = false;
  for (const b of char.blocks) {
    const cur = String(b.name || "").trim();
    const target = canonicalBlockName(cur);
    if (target !== cur && !char.blocks.some((x) => x !== b && String(x.name || "").trim() === target)) {
      b.name = target;
      changed = true;
    }
  }
  return changed;
}
function findCharBlock(char, blockName) {
  if (!char || !Array.isArray(char.blocks)) return null;
  const target = canonicalBlockName(blockName);
  return char.blocks.find((x) => canonicalBlockName(x.name) === target) || null;
}
function zoneCount(zid) { return S.data.characters.filter((c) => c.zone === zid).length; }

// 中文按拼音、英文按首字母排序；空名称始终排在最后，不改变原始数据顺序。
const NAME_COLLATOR = new Intl.Collator(["zh-CN-u-co-pinyin", "zh-CN", "en"], {
  numeric: true,
  sensitivity: "base",
});
function compareNamed(a, b) {
  const an = String(a.name || "").trim();
  const bn = String(b.name || "").trim();
  if (!an && bn) return 1;
  if (an && !bn) return -1;
  return NAME_COLLATOR.compare(an, bn) || String(a.id || "").localeCompare(String(b.id || ""));
}
function sortedByName(items) { return [...items].sort(compareNamed); }
function sortCharsList(items) {
  const mode = S.prefs.sortChar;
  if (mode === "custom") return [...items]; // 自定义：保持 S.data.characters 数组相对顺序
  if (mode === "fav") {
    return [...items].sort((a, b) => Number(isFav(b.id)) - Number(isFav(a.id)) || compareNamed(a, b));
  }
  if (mode === "recent") {
    return [...items].sort((a, b) => {
      const ra = S.prefs.recent[a.id] || 0, rb = S.prefs.recent[b.id] || 0;
      if (ra || rb) return rb - ra || compareNamed(a, b);
      return compareNamed(a, b);
    });
  }
  return sortedByName(items);
}
function charsIn(zid) { return sortCharsList(S.data.characters.filter((c) => c.zone === zid)); }
function sortedZonesForBoard() {
  return S.prefs.sortChar === "custom" ? [...S.data.zones] : sortedByName(S.data.zones);
}
// 把当前画面上的视觉顺序冻结进底层数组顺序（不改动角色归属 zone），作为自定义顺序基线。
// 这样在收藏优先/名称排序下手动拖动时，切到自定义的瞬间其它卡片不会乱跳，只移动被拖动的那张。
function freezeVisualOrderToCustom() {
  if (S.prefs.sortChar !== "custom") S.data.zones = sortedByName(S.data.zones);
  const buckets = new Map();
  const keyOf = (zid) => zid || "__ungrouped__";
  for (const c of S.data.characters) {
    const k = keyOf(c.zone || null);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(c);
  }
  const ordered = [];
  const drain = (zid) => {
    const k = keyOf(zid);
    const list = buckets.get(k);
    if (!list) return;
    for (const c of sortCharsList(list)) ordered.push(c);
    buckets.delete(k);
  };
  for (const z of S.data.zones) drain(z.id);
  drain(null);
  for (const list of buckets.values()) for (const c of sortCharsList(list)) ordered.push(c);
  S.data.characters = ordered;
}
// 从当前界面控件读取排序下拉 label，供提示文案使用
function sortModeLabel(mode) {
  return { name: "按名称排序", recent: "最近使用优先", fav: "收藏优先", custom: "自定义排序" }[mode] || mode;
}
function favSorted(items, kindPrefix) {
  return sortedByName(items).sort((a, b) => Number(isFav(favKeyForPrompt(kindPrefix, b.id))) - Number(isFav(favKeyForPrompt(kindPrefix, a.id))));
}
function fpsIn(zid) { return sortedByName(S.data.fullPrompts.filter((f) => (f.zone || null) === zid)); }
function vpsIn(zid) { return sortedByName(S.data.videoPrompts.filter((f) => (f.zone || null) === zid)); }
function lpsIn(zid) { return sortedByName(S.data.loraPrompts.filter((f) => (f.zone || null) === zid)); }

/* ============================================================
 * 样式
 * ============================================================ */
const STYLE = `
.cpm-modal,.cpm-fab,.cpm-peek,.cpm-ctxmenu{--bg:#162055;--panel:#1c2766;--surface:#233074;--card:#1f2b66;--card-2:#28387e;--line:#3a4c99;--line-soft:#2f3f84;--ink:#f2f5ff;--muted:#aab8ea;--faint:#7f92cc;--accent:#8b7bff;--accent-hi:#c4b5fd;--accent-soft:rgba(139,123,255,.18);--load:#3fd3a3;--load-soft:rgba(63,211,163,.15);--danger:#ff6b7b;--ease-out:cubic-bezier(0.23,1,0.32,1);--ease-in-out:cubic-bezier(0.77,0,0.175,1);}
.cpm-modal button,.cpm-fab{font-family:inherit;}
.cpm-modal button:focus-visible,.cpm-fab:focus-visible,.cpm-modal input:focus-visible,.cpm-modal select:focus-visible{outline:2px solid rgba(139,123,255,.75);outline-offset:2px;}

/* 悬浮入口：深色玻璃胶囊 + 黄铜点缀 */
.cpm-fab{position:fixed;right:26px;bottom:96px;z-index:2147483000;display:flex;align-items:center;gap:9px;padding:11px 17px;border:1px solid rgba(199,210,254,.8);border-radius:999px;cursor:grab;color:#ffffff;font-size:13.5px;font-weight:700;letter-spacing:.4px;background:linear-gradient(125deg,#3b82f6 0%,#6366f1 42%,#a855f7 78%,#d946ef 100%);box-shadow:0 0 24px rgba(99,102,241,.7),0 0 48px rgba(168,85,247,.32),0 12px 28px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .16s var(--ease-out,cubic-bezier(.23,1,.32,1)),box-shadow .18s ease;touch-action:none;user-select:none;}
.cpm-fab:active{cursor:grabbing;transform:scale(.97);}
@media (hover:hover) and (pointer:fine){.cpm-fab:hover{transform:translateY(-2px) scale(1.03);box-shadow:0 0 32px rgba(99,102,241,.85),0 0 70px rgba(217,70,239,.45),0 16px 32px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.4);}}
.cpm-fab .cpm-i{width:17px;height:17px;color:#ffffff;filter:drop-shadow(0 0 4px rgba(255,255,255,.6));}.cpm-fab .cpm-i svg{width:100%;height:100%;display:block;}
.cpm-fab-count{font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;background:rgba(255,255,255,.24);color:#fff;font-variant-numeric:tabular-nums;}

/* 主窗口 */
.cpm-modal{position:fixed;z-index:2147483001;top:50%;left:50%;transform:translate(-50%,-50%);width:min(1760px,97vw);height:min(1000px,94vh);display:flex;flex-direction:column;overflow:hidden;background-color:#17205a;background-image:radial-gradient(circle 1.3px at 22px 30px, rgba(255,255,255,.55) 60%, transparent 100%),radial-gradient(circle 1px at 120px 88px, rgba(196,220,255,.5) 60%, transparent 100%),radial-gradient(circle 1.6px at 210px 140px, rgba(165,243,252,.45) 60%, transparent 100%),radial-gradient(ellipse 65% 50% at 8% 0%, rgba(124,92,255,.42), transparent 68%),radial-gradient(ellipse 60% 45% at 95% 4%, rgba(56,189,248,.32), transparent 68%),radial-gradient(ellipse 70% 55% at 88% 100%, rgba(192,88,255,.28), transparent 70%),radial-gradient(ellipse 55% 50% at 0% 100%, rgba(59,130,246,.28), transparent 70%),linear-gradient(150deg, #1a2563 0%, #251b5e 45%, #12306b 100%);background-repeat:repeat,repeat,repeat,no-repeat,no-repeat,no-repeat,no-repeat,no-repeat;background-size:190px 150px,260px 210px,340px 270px,auto,auto,auto,auto,auto;background-position:0 0,70px 60px,20px 110px,0 0,0 0,0 0,0 0,0 0;color:var(--ink);border:1.5px solid rgba(147,133,255,.72);border-radius:16px;box-shadow:0 0 0 1px rgba(56,189,248,.3),0 0 45px rgba(99,102,241,.42),0 0 110px rgba(168,85,247,.22),0 32px 90px rgba(0,0,0,.72);}
.cpm-head{display:flex;align-items:center;gap:12px;padding:14px 20px 12px;border-bottom:1px solid rgba(139,123,255,.26);background:linear-gradient(90deg, rgba(76,68,210,.38), rgba(56,130,248,.18) 50%, rgba(168,85,247,.28));backdrop-filter:blur(6px);cursor:grab;user-select:none;touch-action:none;}
.cpm-head:active{cursor:grabbing;}
.cpm-head .cpm-title{pointer-events:none;}
.cpm-head .cpm-x,.cpm-head .cpm-head-btn{cursor:pointer;pointer-events:auto;}
.cpm-head .cpm-logo{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:#ffffff;background:linear-gradient(135deg,#38bdf8,#6366f1,#c026d3);box-shadow:0 0 18px rgba(99,102,241,.55),inset 0 1px 0 rgba(255,255,255,.35);}
.cpm-head .cpm-logo .cpm-i{width:19px;height:19px;}.cpm-head .cpm-logo svg{width:100%;height:100%;display:block;}
.cpm-title{font-size:15px;font-weight:700;flex:1;letter-spacing:.3px;}.cpm-title small{display:block;margin-top:2px;font-size:11px;font-weight:400;color:var(--muted);letter-spacing:.2px;}
.cpm-head-btn,.cpm-x{width:32px;height:32px;border-radius:8px;border:1px solid transparent;cursor:pointer;display:grid;place-items:center;color:var(--muted);background:transparent;transition:background-color .15s ease,color .15s ease,border-color .15s ease,transform .14s var(--ease-out);}
.cpm-head-btn:active,.cpm-x:active{transform:scale(.95);}
.cpm-head-btn:hover,.cpm-x:hover{background:#263370;color:var(--ink);}
.cpm-head-btn.is-muted{color:#8b7bff;background:rgba(139,123,255,.08);border-color:rgba(139,123,255,.25);}
.cpm-newclip-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 16px;border-radius:10px;border:1px solid rgba(110,255,206,.85);cursor:pointer;font-size:13px;font-weight:800;letter-spacing:.3px;color:#04231b;background:linear-gradient(120deg,#34f5c5 0%,#38bdf8 100%);box-shadow:0 0 20px rgba(52,245,197,.5),0 4px 14px rgba(56,189,248,.35),inset 0 1px 0 rgba(255,255,255,.5);transition:filter .15s ease,transform .14s var(--ease-out),box-shadow .18s ease;flex:none;white-space:nowrap;user-select:none;}
.cpm-newclip-btn:hover{filter:brightness(1.08);transform:translateY(-1px);box-shadow:0 0 28px rgba(52,245,197,.7),0 6px 18px rgba(56,189,248,.45),inset 0 1px 0 rgba(255,255,255,.6);}
.cpm-newclip-btn:active{transform:scale(.96);}
.cpm-newclip-btn .cpm-i{width:16px;height:16px;}.cpm-newclip-btn svg{width:100%;height:100%;display:block;}

/* 角色卡右键菜单 */
.cpm-ctxmenu{position:fixed;z-index:2147483020;width:216px;padding:6px;border-radius:12px;background:linear-gradient(155deg,rgba(34,46,108,.98),rgba(24,28,74,.98));border:1px solid rgba(139,123,255,.6);box-shadow:0 0 26px rgba(99,102,241,.38),0 18px 46px rgba(0,0,0,.62);color:var(--ink);font-family:inherit;user-select:none;backdrop-filter:blur(10px);box-sizing:border-box;}
.cpm-ctxmenu[hidden]{display:none!important;}
.cpm-ctx-title{padding:6px 10px 8px;margin-bottom:4px;font-size:11.5px;font-weight:700;color:var(--muted);border-bottom:1px solid rgba(255,255,255,.08);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cpm-ctx-item{display:flex;align-items:center;gap:9px;width:100%;height:36px;padding:0 11px;border:none;border-radius:8px;background:transparent;color:#e8edff;font-size:12.5px;font-weight:600;cursor:pointer;text-align:left;box-sizing:border-box;font-family:inherit;transition:background-color .13s ease,color .13s ease,transform .12s ease;}
.cpm-ctx-item .cpm-i{width:15px;height:15px;flex:none;color:#a5b4fc;}
.cpm-ctx-item svg{width:100%;height:100%;display:block;}
.cpm-ctx-item:hover{background:linear-gradient(90deg,rgba(99,102,241,.34),rgba(56,189,248,.18));color:#ffffff;}
.cpm-ctx-item:active{transform:scale(.98);}
.cpm-ctx-item.copy .cpm-i{color:#5eead4;}
.cpm-ctx-item.danger{color:#ff9aa5;}
.cpm-ctx-item.danger .cpm-i{color:#ff6b7b;}
.cpm-ctx-item.danger:hover{background:rgba(255,107,123,.18);color:#ffd6db;}
.cpm-ctx-sep{height:1px;margin:5px 6px;background:rgba(255,255,255,.09);}
.cpm-theme-amber .cpm-ctxmenu{background:rgba(24,29,40,.98);border-color:rgba(231,180,92,.45);box-shadow:0 18px 46px rgba(0,0,0,.6);}
.cpm-theme-amber .cpm-ctx-item:hover{background:rgba(231,180,92,.16);color:#f3ca7d;}
.cpm-theme-amber .cpm-ctx-item.danger:hover{background:rgba(255,107,123,.16);color:#ffd6db;}
.cpm-x .cpm-i,.cpm-head-btn .cpm-i{width:17px;height:17px;}.cpm-x svg,.cpm-head-btn svg{width:100%;height:100%;display:block;}

/* 分段页签：滑块跟随 */
.cpm-nav{position:relative;display:flex;gap:6px;margin:14px 20px 0;padding:4px;background:rgba(15,23,66,.78);border:1px solid rgba(139,123,255,.28);border-radius:12px;flex:none;box-shadow:inset 0 2px 8px rgba(5,10,30,.35);}
.cpm-nav-glider{position:absolute;left:0;top:0;border-radius:9px;background:linear-gradient(115deg,#3b82f6 0%,#7c3aed 55%,#c026d3 100%);box-shadow:0 4px 20px rgba(124,58,237,.6),0 0 14px rgba(56,189,248,.35),inset 0 1px 0 rgba(255,255,255,.32);pointer-events:none;transition:transform 240ms var(--ease-out),opacity 150ms ease;}
.cpm-tab{flex:1;position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 12px;border-radius:9px;border:none;background:transparent;color:var(--muted);cursor:pointer;font-size:13px;font-weight:600;transition:color .16s ease,transform .14s var(--ease-out);}
.cpm-tab .cpm-i{width:16px;height:16px;}.cpm-tab svg{width:100%;height:100%;display:block;}
.cpm-tab:active{transform:scale(.985);}
.cpm-tab:hover{color:var(--ink);}
.cpm-tab.active{color:#ffffff;text-shadow:0 1px 6px rgba(30,20,90,.4);}
.cpm-tab-count{font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:999px;background:rgba(255,255,255,.07);color:inherit;opacity:.85;font-variant-numeric:tabular-nums;}

.cpm-body{flex:1;overflow:hidden;padding:14px 20px 12px;display:flex;flex-direction:column;background-image:radial-gradient(rgba(200,215,255,.09) 1px,transparent 1px);background-size:24px 24px;}
.cpm-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;flex:none;}
.cpm-search-wrap{flex:1;min-width:200px;position:relative;display:flex;align-items:center;}
.cpm-search-wrap>.cpm-i{position:absolute;left:11px;width:15px;height:15px;color:var(--faint);pointer-events:none;}
.cpm-search-wrap>.cpm-i svg{width:100%;height:100%;display:block;}
.cpm-search{width:100%;box-sizing:border-box;padding:9px 64px 9px 34px;border-radius:9px;border:1px solid var(--line);background:#182350;color:var(--ink);font-size:13px;outline:none;transition:border-color .15s ease,box-shadow .15s ease;}
.cpm-search:focus{border-color:rgba(139,123,255,.65);box-shadow:0 0 0 3px rgba(139,123,255,.1);}
.cpm-search::placeholder{color:var(--faint);}
.cpm-search-clear{position:absolute;right:36px;width:22px;height:22px;border:none;border-radius:6px;background:transparent;color:var(--muted);cursor:pointer;display:grid;place-items:center;}
.cpm-search-clear:hover{color:var(--ink);background:#2a376e;}.cpm-search-clear[hidden]{display:none;}
.cpm-search-clear .cpm-i{width:12px;height:12px;}.cpm-search-clear svg{width:100%;height:100%;display:block;}
.cpm-kbd{position:absolute;right:9px;font-size:10px;color:var(--faint);border:1px solid var(--line);border-radius:4px;padding:1px 5px;pointer-events:none;background:#131d44;}
.cpm-chip{display:inline-flex;align-items:center;gap:5px;height:36px;padding:0 12px;border-radius:9px;border:1px solid var(--line);background:#182350;color:var(--muted);font-size:12px;font-weight:600;cursor:pointer;transition:background-color .15s ease,color .15s ease,border-color .15s ease,transform .14s var(--ease-out);}
.cpm-chip:active{transform:scale(.97);}
.cpm-chip .cpm-i{width:14px;height:14px;}.cpm-chip svg{width:100%;height:100%;display:block;}
.cpm-chip.active{color:#c4b5fd;border-color:rgba(139,123,255,.5);background:rgba(139,123,255,.12);}
.cpm-chip.active .cpm-i{color:#8b7bff;}
.cpm-select{height:36px;padding:0 10px;border-radius:9px;border:1px solid var(--line);background:#182350;color:#d6dbe8;font-size:12px;cursor:pointer;outline:none;transition:border-color .15s ease;}
.cpm-select:hover{border-color:#3b465e;}
.cpm-match-hint{font-size:11.5px;color:var(--faint);font-variant-numeric:tabular-nums;padding:0 2px;white-space:nowrap;}

.cpm-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;height:36px;padding:0 14px;border-radius:9px;border:1px solid rgba(167,139,250,.55);cursor:pointer;font-size:12.5px;font-weight:700;color:#ffffff;background:linear-gradient(135deg,#4f7dff,#8b5cf6);box-shadow:0 4px 16px rgba(109,92,255,.38),inset 0 1px 0 rgba(255,255,255,.22);transition:filter .15s ease,border-color .15s ease,color .15s ease,box-shadow .18s ease,transform .14s var(--ease-out);}
.cpm-btn:active{transform:scale(.97);}
@media (hover:hover) and (pointer:fine){.cpm-btn:hover{filter:brightness(1.06);transform:translateY(-1px);}.cpm-btn:active{transform:scale(.97);}}
.cpm-btn .cpm-i{width:15px;height:15px;}.cpm-btn svg{width:100%;height:100%;display:block;}
.cpm-btn.ghost{background:rgba(37,49,102,.85);border-color:var(--line);color:#dbe4ff;}
.cpm-btn.ghost:hover{border-color:#7c8ee8;}
.cpm-btn.outline{background:transparent;border-color:var(--line);color:#cfd5e4;}
.cpm-btn.outline:hover{border-color:rgba(129,212,250,.65);color:#e0f2fe;background:rgba(56,189,248,.14);box-shadow:0 0 14px rgba(56,189,248,.18);}

.cpm-scroll{flex:1;overflow:auto;min-height:0;scrollbar-width:thin;scrollbar-color:#4a5aa8 transparent;padding-right:2px;}

/* 角色区 */
.cpm-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;}
.cpm-group{min-width:0;display:flex;flex-direction:column;border:1px solid color-mix(in srgb,var(--gc,#8b7bff) 50%,#28387e);border-radius:13px;background:rgba(20,29,74,.78);overflow:hidden;box-shadow:0 10px 26px rgba(6,10,35,.32),inset 0 1px 0 rgba(255,255,255,.04);transition:border-color .15s ease,box-shadow .15s ease;backdrop-filter:blur(4px);}
.cpm-group.ungrouped{border-style:dashed;border-color:#323b50;}
.cpm-group-h{display:flex;align-items:center;gap:8px;padding:10px 12px;background:color-mix(in srgb,var(--gc,#8b7bff) 7%,#161f4a);border-bottom:1px solid rgba(255,255,255,.05);}
.cpm-group.folded .cpm-group-h{border-bottom-color:transparent;}
.cpm-zone-fold{width:24px;height:24px;flex:none;border:none;border-radius:6px;background:transparent;color:var(--muted);cursor:pointer;display:grid;place-items:center;transition:transform .2s var(--ease-out),background-color .15s ease,color .15s ease;}
.cpm-zone-fold .cpm-i{width:14px;height:14px;}.cpm-zone-fold svg{width:100%;height:100%;display:block;}
.cpm-zone-fold:hover{background:rgba(255,255,255,.06);color:var(--ink);}
.cpm-group.folded .cpm-zone-fold{transform:rotate(-90deg);}
.cpm-zone-dot{width:10px;height:10px;border-radius:50%;background:var(--gc,#8b7bff);box-shadow:0 0 0 3px color-mix(in srgb,var(--gc,#8b7bff) 18%,transparent);flex:none;cursor:pointer;border:none;padding:0;transition:transform .15s var(--ease-out);}
.cpm-zone-dot:hover{transform:scale(1.2);}
.cpm-zone-name{font-size:13px;font-weight:700;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;color:var(--ink);padding:2px 2px;border-radius:4px;}
.cpm-zone-name:hover{background:rgba(255,255,255,.05);}
.cpm-zone-count{font-size:10.5px;color:var(--muted);background:rgba(255,255,255,.05);padding:2px 7px;border-radius:999px;flex:none;font-variant-numeric:tabular-nums;}
.cpm-group-h-spacer{flex:1;min-width:4px;}
.cpm-group-body{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:12px;min-height:90px;align-content:start;transition:background-color .15s ease,box-shadow .15s ease;}
.cpm-group-body.drag-over,.cpm-group-body.cpm-fold-chips.drag-over{background:color-mix(in srgb,var(--gc,#8b7bff) 10%,#161f4a);box-shadow:inset 0 0 0 2px var(--gc,#8b7bff);border-radius:0 0 12px 12px;}
.cpm-fold-chips{grid-template-columns:repeat(auto-fill,minmax(96px,1fr));min-height:0;gap:6px;padding:8px 12px 10px;}
.cpm-fold-chip{padding:5px 9px;border-radius:7px;border:1px solid var(--line-soft);background:#202b5c;color:#c5cddb;font-size:11.5px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:border-color .14s ease,color .14s ease,background-color .14s ease,transform .14s var(--ease-out);}
.cpm-fold-chip:hover{border-color:var(--gc);color:var(--ink);background:#2a3870;}
.cpm-fold-chip:active{transform:scale(.97);}
.cpm-fold-chip[draggable="true"]{cursor:grab;user-select:none;}
.cpm-fold-chip[draggable="true"]:active{cursor:grabbing;}
.cpm-fold-chip.dragging{opacity:.38;}
.cpm-fold-chip.drop-before{box-shadow:-3px 0 0 0 var(--accent)!important;}
.cpm-fold-chip.drop-after{box-shadow:3px 0 0 0 var(--accent)!important;}
.cpm-drop-empty{grid-column:1/-1;border:1.5px dashed #2e374b;border-radius:10px;padding:16px;text-align:center;color:var(--faint);font-size:12px;}

/* 角色档案卡 */
.cpm-charcard{position:relative;min-width:0;padding:13px 11px 10px;border-radius:11px;cursor:pointer;background:linear-gradient(160deg, rgba(48,62,134,.85), rgba(29,38,92,.92));border:1px solid rgba(105,125,220,.34);box-shadow:inset 0 1px 0 rgba(255,255,255,.05);transition:border-color .15s ease,background-color .15s ease,opacity .15s ease,box-shadow .18s ease,transform .18s var(--ease-out);user-select:none;}
.cpm-charcard::before{content:"";position:absolute;top:-1px;left:12px;right:12px;height:2px;border-radius:0 0 3px 3px;background:var(--gc,#5c667d);opacity:.85;}
.cpm-charcard.dragging{opacity:.38;}
.cpm-charcard.drag-over-card{border-color:var(--accent);}
@media (hover:hover) and (pointer:fine){
  .cpm-charcard:hover{border-color:color-mix(in srgb,var(--gc,#8b7bff) 65%,#3a455c);box-shadow:0 10px 24px rgba(0,0,0,.36);transform:translateY(-2px);}
}
.cpm-char-top{display:flex;align-items:center;gap:9px;min-width:0;}
.cpm-avatar{width:36px;height:36px;flex:none;border-radius:10px;display:grid;place-items:center;font-size:15px;font-weight:800;color:hsl(var(--ah,210),72%,76%);background:hsl(var(--ah,210),38%,21%);border:1px solid hsl(var(--ah,210),34%,33%);box-shadow:inset 0 1px 0 rgba(255,255,255,.06);}
.cpm-avatar.lg{width:44px;height:44px;font-size:19px;border-radius:12px;}
.cpm-card-head{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;}
.cpm-card-title{font-size:13.5px;font-weight:700;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.25;}
.cpm-card-sub{font-size:10.5px;color:var(--muted);display:flex;align-items:center;gap:5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
.cpm-card-sub i{width:5px;height:5px;border-radius:50%;display:inline-block;flex:none;}
.cpm-star{width:26px;height:26px;flex:none;border:none;border-radius:7px;background:transparent;color:#5d677d;cursor:pointer;display:grid;place-items:center;transition:color .15s ease,background-color .15s ease,transform .16s var(--ease-out);}
.cpm-star .cpm-i{width:15px;height:15px;}.cpm-star svg{width:100%;height:100%;display:block;}
.cpm-star:hover{color:#ffd166;background:rgba(255,209,102,.12);}
.cpm-star:active{transform:scale(.88);}
.cpm-star.on{color:#ffd166;filter:drop-shadow(0 0 6px rgba(255,209,102,.55));}
.cpm-star.on svg{fill:currentColor;}
.cpm-card-del{width:26px;height:26px;flex:none;border:none;border-radius:7px;cursor:pointer;display:grid;place-items:center;color:#6e7890;background:transparent;transition:background-color .15s ease,color .15s ease,transform .14s var(--ease-out);}
.cpm-card-del:hover{color:#ff6b7b;background:rgba(255,107,123,.13);}
.cpm-card-del:active{transform:scale(.92);}
.cpm-card-del .cpm-i{width:14px;height:14px;}.cpm-card-del svg{width:100%;height:100%;display:block;}

.cpm-card-preview{margin:10px 0 2px;padding:7px 9px;border-radius:8px;background:rgba(9,13,34,.5);border:1px solid rgba(255,255,255,.04);min-height:34px;font-size:11px;line-height:1.55;color:#a4aec2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-all;}
.cpm-card-preview.empty{color:#596276;font-style:normal;}
.cpm-card-preview::before{content:"✦ 完全提示  ";color:#7dd3fc;font-weight:700;font-size:10px;}
.cpm-card-preview.empty::before{content:none;}
.cpm-card-lora-chip{display:inline-flex;align-items:center;gap:3px;margin-top:6px;padding:2px 7px;border-radius:6px;border:1px solid rgba(76,201,240,.25);background:rgba(76,201,240,.08);color:#8ed8f5;font-size:10px;font-weight:600;cursor:pointer;max-width:100%;}
.cpm-card-lora-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cpm-card-lora-chip:hover{background:rgba(76,201,240,.16);}

.cpm-card-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:6px;margin-top:10px;}
.cpm-card-actions .cpm-quick{width:100%;min-width:0;height:33px;padding:0 8px;font-size:12.5px;}
.cpm-quick{height:32px;padding:0 10px;border:1px solid rgba(139,123,255,.35);border-radius:8px;background:rgba(139,123,255,.1);color:#c4b5fd;cursor:pointer;font-size:12.5px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:4px;flex:none;transition:background-color .15s ease,color .15s ease,border-color .15s ease,transform .14s var(--ease-out),box-shadow .2s ease;}
.cpm-quick:hover{color:#1e170a;background:#8b7bff;border-color:#8b7bff;}
.cpm-quick:active{transform:scale(.96);}
.cpm-quick.load{background:var(--load-soft);border-color:rgba(63,211,163,.36);color:#74e6bc;}
.cpm-quick.load:hover{background:#3fd3a3;border-color:#3fd3a3;color:#062b22;box-shadow:0 4px 14px rgba(63,211,163,.22);}
.cpm-quick.load.is-loaded{background:#3fd3a3;border-color:#3fd3a3;color:#062b22;}
.cpm-quick .cpm-i{width:13px;height:13px;flex:none;}.cpm-quick svg{width:100%;height:100%;display:block;}

.cpm-ibtn{width:29px;height:29px;flex:none;border-radius:8px;border:none;cursor:pointer;display:grid;place-items:center;color:var(--muted);background:transparent;transition:background-color .14s ease,color .14s ease,transform .14s var(--ease-out);}
.cpm-ibtn:active{transform:scale(.92);}
.cpm-ibtn:hover{background:#2b3872;color:var(--ink);}
.cpm-ibtn.danger:hover{color:#ff6b7b;background:rgba(255,107,123,.12);}
.cpm-ibtn.copy:hover{color:#7fe6c0;background:rgba(63,211,163,.1);}
.cpm-ibtn.copied{color:#062b22!important;background:#3fd3a3!important;border-color:#3fd3a3!important;}
.cpm-ibtn .cpm-i{width:14px;height:14px;}.cpm-ibtn svg{width:100%;height:100%;display:block;}
.cpm-card-copy{display:flex!important;width:100%!important;min-width:0!important;height:35px!important;padding:0 5px!important;gap:4px!important;font-size:11.5px;font-weight:700;color:#9ef0d2;border:1px solid rgba(63,211,163,.4);background:rgba(63,211,163,.11);border-radius:8px;white-space:nowrap;box-sizing:border-box;overflow:hidden;}
.cpm-card-copy:hover{color:#062b22;background:#3fd3a3;border-color:#3fd3a3;box-shadow:0 4px 12px rgba(63,211,163,.25);}
.cpm-card-copy .cpm-i{width:13px;height:13px;flex:none;}.cpm-card-copy .cpm-i svg{width:100%;height:100%;display:block;}
.cpm-theme-amber .cpm-card-copy{color:#f3ca7d;border-color:rgba(231,180,92,.4);background:rgba(231,180,92,.1);}
.cpm-theme-amber .cpm-card-copy:hover{color:#1e170a;background:#e7b45c;border-color:#e7b45c;}

/* 详情页 */
.cpm-crumb{display:flex;align-items:center;flex-wrap:wrap;gap:9px;margin-bottom:10px;flex:none;}
.cpm-back{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;border-radius:8px;border:1px solid var(--line);background:#182350;color:#d5dbe8;font-size:12px;cursor:pointer;transition:border-color .15s ease,color .15s ease,transform .14s var(--ease-out);}
.cpm-back:active{transform:scale(.97);}
.cpm-back:hover{border-color:rgba(139,123,255,.5);color:#c4b5fd;}.cpm-back .cpm-i{width:14px;height:14px;}.cpm-back svg{width:100%;height:100%;display:block;}
.cpm-crumb .cpm-avatar{margin-left:2px;}
.cpm-charname{min-width:120px;max-width:480px;outline:none;border-bottom:1px dashed transparent;border-radius:4px;padding:2px 4px;cursor:text;font-size:18px;font-weight:700;color:var(--ink);}
.cpm-charname:hover{border-bottom-color:#3d4760;}
.cpm-charname:focus{border-bottom-color:#8b7bff;}
.cpm-charname:empty::before{content:"角色名字";color:#596276;font-weight:400;font-size:14px;}
.cpm-name-hint{color:#5b6172;font-weight:400;}
.cpm-crumb .cpm-quick{height:30px;font-size:12px;}
.cpm-detail-meta{display:grid;grid-template-columns:minmax(200px,.8fr) minmax(260px,1.2fr);gap:10px;margin-bottom:12px;flex:none;}
.cpm-meta-field{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;border:1px solid var(--line-soft);background:#17214c;}
.cpm-meta-field label{font-size:11px;font-weight:600;color:var(--muted);flex:none;}
.cpm-meta-input{flex:1;min-width:0;background:transparent;border:none;outline:none;color:#d6dce9;font-size:12px;}
.cpm-meta-input::placeholder{color:#525b70;}
.cpm-meta-field:focus-within{border-color:rgba(139,123,255,.45);}
.cpm-detail-bar{display:flex;align-items:center;gap:8px;margin-bottom:12px;flex:none;}
.cpm-detail-bar .spacer{flex:1;}
.cpm-block-tools{display:flex;align-items:center;gap:2px;flex:none;}

.cpm-blocks{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,580px));justify-content:start;gap:14px;align-items:start;}
.cpm-block{border:1px solid var(--line);border-radius:12px;background:linear-gradient(170deg,#232f68,#1a2352);overflow:hidden;box-shadow:0 8px 22px rgba(6,10,35,.35);display:flex;flex-direction:column;height:310px;transition:border-color .15s ease,box-shadow .15s ease;}
@media (hover:hover) and (pointer:fine){.cpm-block:hover{border-color:#3b475f;box-shadow:0 12px 28px rgba(0,0,0,.35);}}
.cpm-block-h{display:flex;align-items:center;gap:7px;padding:8px 11px;background:#232f68;border-bottom:1px solid var(--line);flex:none;}
.cpm-block-dot{width:8px;height:8px;border-radius:50%;background:var(--gc,#8b7bff);flex:none;box-shadow:0 0 6px color-mix(in srgb,var(--gc,#8b7bff) 60%,transparent);}
.cpm-block-name{font-size:12.5px;font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink);}
.cpm-block-tag{font-size:10px;font-weight:600;color:#b8c2d6;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07);padding:1px 6px;border-radius:5px;flex:none;font-variant-numeric:tabular-nums;}
.cpm-block-content{margin:9px 9px 4px;padding:10px 11px;flex:1;min-height:0;overflow-y:auto;border:1px solid var(--line-soft);border-radius:8px;background:#11193d;font-size:12.5px;color:#d2d8e6;line-height:1.65;white-space:pre-wrap;word-break:break-word;cursor:text;scrollbar-width:thin;scrollbar-color:#2c3548 transparent;}
.cpm-block-content:focus{border-color:rgba(139,123,255,.55);outline:none;background:#121722;}
.cpm-block-content:empty::before{content:"|";color:#8b7bff;font-weight:700;animation:cpm-blink 1.1s steps(1) infinite;}
.cpm-block-content:empty:focus::before{content:"";}
@keyframes cpm-blink{50%{opacity:0;}}
.cpm-block-foot{display:flex;align-items:center;justify-content:space-between;padding:4px 12px 8px;font-size:10.5px;color:var(--faint);font-variant-numeric:tabular-nums;flex:none;}

.cpm-wbtn{width:28px;height:28px;flex:none;border:none;border-radius:7px;cursor:pointer;display:grid;place-items:center;color:#fff;font-size:11.5px;font-weight:800;background:linear-gradient(135deg,#7b5cff,#4cc9f0);transition:filter .14s ease,transform .14s var(--ease-out);}
.cpm-wbtn:hover{filter:brightness(1.12);}
.cpm-wbtn:active{transform:scale(.93);}

/* 图片 / 视频 / lora 提示词储存卡片 */
.cpm-fp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-flow:dense;gap:16px;align-items:start;}
.cpm-fp-zone{grid-column:span var(--fp-span,1);min-width:0;border:1px solid color-mix(in srgb,var(--gc,#8b7bff) 50%,#28387e);border-radius:13px;background:rgba(20,29,74,.78);overflow:hidden;backdrop-filter:blur(4px);transition:border-color .15s ease,box-shadow .15s ease;}
.cpm-fp-zone.drag-over,.cpm-fp-slot.drag-over{background:rgba(139,123,255,.06);box-shadow:inset 0 0 0 2px var(--gc,#8b7bff);border-radius:12px;}
.cpm-fp-zone-h{display:flex;align-items:center;gap:8px;padding:9px 12px;background:color-mix(in srgb,var(--gc,#8b7bff) 7%,#161f4a);border-bottom:1px solid rgba(255,255,255,.05);}
.cpm-fp-zone-h .cpm-zone-dot{cursor:pointer;}
.cpm-fp-zone-body{display:grid;grid-template-columns:repeat(var(--fp-columns,1),minmax(0,1fr));gap:12px;padding:12px;min-height:80px;align-items:start;}
.cpm-fp-slot{min-width:0;}
.cpm-fp{position:relative;border:1px solid rgba(105,125,220,.32);border-radius:12px;background:linear-gradient(170deg,#232f68,#1a2352);overflow:hidden;box-shadow:0 6px 18px rgba(6,10,35,.35);display:flex;flex-direction:column;height:312px;min-width:0;transition:border-color .15s ease,box-shadow .15s ease,opacity .15s ease;}
.cpm-fp::before{content:"";position:absolute;top:0;left:0;right:0;height:2px;background:var(--gc,#5c667d);opacity:.8;pointer-events:none;}
.cpm-fp.dragging{opacity:.35;}
@media (hover:hover) and (pointer:fine){.cpm-fp:hover{border-color:#3d4963;box-shadow:0 10px 26px rgba(0,0,0,.36);}}
.cpm-fp-h{display:flex;align-items:center;gap:4px;padding:8px 9px;background:#222f66;border-bottom:1px solid var(--line);flex:none;}
.cpm-fp-dot{width:8px;height:8px;border-radius:50%;background:var(--gc,#8b7bff);flex:none;margin-right:2px;}
.cpm-fp-name{font-size:12.5px;font-weight:700;flex:1;min-width:0;outline:none;border-bottom:1px dashed transparent;border-radius:4px;padding:2px 3px;cursor:text;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cpm-fp-name:hover{border-bottom-color:#3d4760;}
.cpm-fp-name:focus{border-bottom-color:#8b7bff;overflow:visible;white-space:normal;}
.cpm-fp-name:empty::before{content:"未命名提示词";color:#5c667c;font-weight:500;font-size:12px;}
.cpm-fp-h .cpm-ibtn{width:25px;height:25px;border-radius:6px;color:#7f8a9f;}
.cpm-fp-h .cpm-ibtn:hover{color:var(--ink);}
.cpm-fp-h .cpm-star{width:25px;height:25px;opacity:.65;}
.cpm-fp:hover .cpm-fp-h .cpm-star,.cpm-fp-h .cpm-star.on{opacity:1;}
.cpm-fp-sections{margin:9px 9px 0;flex:1;min-height:0;display:flex;flex-direction:column;gap:7px;}
.cpm-fp-part{min-height:0;display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line-soft);border-radius:8px;background:#11193d;transition:border-color .15s ease;}
.cpm-fp-part.positive{flex:1.6 1 0;}
.cpm-fp-part.negative{flex:1 1 0;}
.cpm-fp-part.negative.collapsed{flex:0 0 auto;border-style:dashed;border-color:#293244;background:#151e46;cursor:pointer;}
.cpm-fp-part.negative.collapsed:hover{border-color:rgba(255,107,123,.4);background:#191d28;}
.cpm-fp-part.negative.collapsed .cpm-fp-part-label{border-bottom:none;height:26px;cursor:pointer;}
.cpm-fp-neg-tools{display:flex;align-items:center;gap:3px;}
.cpm-fp-part.negative.collapsed .cpm-fp-part-content,.cpm-fp-part.negative.collapsed .cpm-fp-neg-tools{display:none;}
.cpm-fp-part.negative.collapsed .cpm-neg-add-hint{display:inline;}
.cpm-neg-add-hint{display:none;font-size:10.5px;font-weight:500;color:#8e7782;padding-left:2px;}
.cpm-fp-part:focus-within{border-color:rgba(139,123,255,.55);}
.cpm-fp-part.negative:focus-within{border-color:rgba(255,107,123,.45);}
.cpm-fp-part-label{min-height:22px;padding:2px 7px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:6px;border-bottom:1px solid #253166;background:#182350;color:#9ba5ba;font-size:10px;font-weight:600;line-height:1.3;}
.cpm-fp-part-label-left{display:flex;align-items:center;gap:6px;min-width:0;}
.cpm-fp-part-label .dot{width:6px;height:6px;border-radius:50%;background:#3fd3a3;flex:none;}
.cpm-fp-part.negative .cpm-fp-part-label{color:#cfa0a8;}
.cpm-fp-part.negative .cpm-fp-part-label .dot{background:#ff6b7b;}
.cpm-fp-live{font-size:10px;font-weight:500;color:#667187;font-variant-numeric:tabular-nums;margin-left:auto;}
.cpm-fp-part-content{padding:7px 9px;flex:1;min-height:0;overflow-y:auto;font-size:12px;color:#d0d7e5;line-height:1.6;white-space:pre-wrap;word-break:break-word;cursor:text;outline:none;scrollbar-width:thin;scrollbar-color:#2c3548 transparent;}
.cpm-fp-part-content:empty::before{content:"点击输入提示词…";color:#4d5669;font-size:11.5px;animation:none;}
.cpm-fp-part-content:focus:empty::before{content:"|";color:#8b7bff;animation:cpm-blink 1.1s steps(1) infinite;}
.cpm-fp-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 11px 8px;font-size:10.5px;color:var(--faint);flex:none;font-variant-numeric:tabular-nums;}
.cpm-fp-zone-chip{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:45%;color:#798398;}
.cpm-fp-drop-empty{height:312px;border:1.5px dashed #2e374b;border-radius:12px;display:grid;place-items:center;text-align:center;padding:16px;color:var(--faint);font-size:12px;}

/* 弹层 / 表单 / 专注编辑器 */
.cpm-overlay{position:absolute;inset:0;z-index:15;display:grid;place-items:center;background:rgba(6,8,12,.72);backdrop-filter:blur(4px);padding:20px;animation:cpm-fade-in 160ms var(--ease-out);}
@keyframes cpm-fade-in{from{opacity:0;}to{opacity:1;}}
.cpm-form{width:100%;max-width:460px;background:linear-gradient(160deg,#273470,#1c2458);border:1px solid rgba(139,123,255,.5);border-radius:14px;padding:20px;box-shadow:0 0 40px rgba(99,102,241,.3),0 24px 60px rgba(0,0,0,.6);}
.cpm-form h3{margin:0 0 14px;font-size:15px;font-weight:700;color:var(--ink);}
.cpm-field{margin-bottom:12px;}
.cpm-field label{display:block;font-size:12px;color:var(--muted);margin-bottom:6px;}
.cpm-field input,.cpm-field textarea,.cpm-ed-input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:9px;border:1px solid var(--line);background:#111a40;color:var(--ink);font-size:13px;outline:none;font-family:inherit;resize:vertical;transition:border-color .15s ease;}
.cpm-field input:focus,.cpm-field textarea:focus,.cpm-ed-input:focus{border-color:rgba(139,123,255,.6);}
.cpm-form-row{display:flex;gap:10px;justify-content:flex-end;margin-top:6px;}
.cpm-form p{font-size:13px;color:#c4c9d6;line-height:1.6;margin:0 0 16px;}

.cpm-editor{width:min(1100px,96%);height:min(800px,92%);display:flex;flex-direction:column;background:linear-gradient(160deg,#222e6a,#192250);border:1px solid rgba(139,123,255,.55);border-radius:15px;box-shadow:0 0 50px rgba(99,102,241,.3),0 28px 80px rgba(0,0,0,.65);overflow:hidden;}
.cpm-editor-h{display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid var(--line-soft);background:#202c5e;}
.cpm-editor-h .cpm-ed-input{flex:1;padding:8px 11px;font-weight:700;}
.cpm-editor-grid{flex:1;min-height:0;display:grid;grid-template-columns:1.45fr 1fr;gap:24px;padding:14px 18px;}
.cpm-editor-col{min-height:0;display:flex;flex-direction:column;gap:8px;}
.cpm-editor-col label{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:600;color:#c6cede;}
.cpm-editor-ta{flex:1;min-height:0;width:100%;box-sizing:border-box;resize:none;padding:13px 14px;border-radius:10px;border:1px solid var(--line);background:#0e173a;color:#dde3ef;font-size:13.5px;line-height:1.7;font-family:ui-monospace,"Cascadia Code","JetBrains Mono",Consolas,monospace;outline:none;transition:border-color .15s ease;}
.cpm-editor-ta:focus{border-color:rgba(139,123,255,.6);}
.cpm-editor-col.neg .cpm-editor-ta{border-color:rgba(255,107,123,.2);}
.cpm-editor-col.neg .cpm-editor-ta:focus{border-color:rgba(255,107,123,.5);}
.cpm-editor-foot{display:flex;align-items:center;gap:8px;padding:12px 18px;border-top:1px solid var(--line-soft);background:#202c5e;}
.cpm-editor-foot .spacer{flex:1;}
.cpm-editor-hint{font-size:11px;color:var(--faint);}

/* Toast 通知栈（CSS transition 驱动，可打断重定向） */
.cpm-toasts{position:absolute;right:20px;bottom:44px;z-index:30;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;}
.cpm-toast{display:flex;align-items:center;gap:9px;max-width:min(440px,80vw);padding:10px 14px;border-radius:10px;background:rgba(30,39,88,.96);border:1px solid #5b6cc4;box-shadow:0 12px 32px rgba(0,0,0,.45);color:#eef1f8;font-size:12.5px;font-weight:500;opacity:0;transform:translateY(10px) scale(.98);transition:opacity 200ms var(--ease-out),transform 220ms var(--ease-out);}
.cpm-toast.show{opacity:1;transform:translateY(0) scale(1);}
.cpm-toast-dot{width:7px;height:7px;border-radius:50%;background:#3fd3a3;box-shadow:0 0 8px rgba(63,211,163,.55);flex:none;}
.cpm-toast.err .cpm-toast-dot{background:#ff6b7b;box-shadow:0 0 8px rgba(255,107,123,.5);}

/* 悬浮速览卡（悬停角色卡 320ms 显示，不挡点击） */
.cpm-peek{position:fixed;z-index:2147483010;width:380px;max-width:90vw;padding:14px 16px;border-radius:13px;background:linear-gradient(155deg,rgba(34,46,108,.98),rgba(24,28,74,.98));border:1px solid rgba(139,123,255,.5);box-shadow:0 0 30px rgba(99,102,241,.35),0 22px 60px rgba(0,0,0,.6);pointer-events:none;opacity:0;transform:translateY(5px) scale(.98);transition:opacity 150ms var(--ease-out),transform 170ms var(--ease-out);color:var(--ink);}
.cpm-peek.show{opacity:1;transform:translateY(0) scale(1);}
.cpm-peek-h{display:flex;align-items:center;gap:9px;margin-bottom:10px;font-size:14px;font-weight:700;}
.cpm-peek-sec{margin-top:8px;}
.cpm-peek-sec label{display:block;font-size:10.5px;font-weight:700;color:#8b7bff;margin-bottom:3px;}
.cpm-peek-sec.neg label{color:#e0949e;}
.cpm-peek-text{font-size:11.5px;line-height:1.6;color:#b9c2d6;max-height:110px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;word-break:break-word;background:rgba(10,15,38,.5);border-radius:7px;padding:7px 9px;}
.cpm-peek-foot{margin-top:9px;font-size:10px;color:#6d778d;}

/* 页脚 */
.cpm-foot{display:flex;align-items:center;gap:10px;padding:9px 20px;border-top:1px solid rgba(139,123,255,.26);font-size:11px;color:var(--muted);flex:none;background:rgba(18,25,68,.85);}
.cpm-foot .cpm-stat{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cpm-foot .cpm-hint-kbd{color:#5d677d;font-size:10.5px;}
.cpm-foot .cpm-saving{color:#3fd3a3;min-width:64px;text-align:right;font-variant-numeric:tabular-nums;}
.cpm-foot .cpm-error{color:#ff6b7b;}

.cpm-empty{text-align:center;padding:44px 16px;color:var(--muted);font-size:13px;}
.cpm-empty .cpm-i{width:40px;height:40px;margin:0 auto 12px;opacity:.45;color:var(--accent);}
.cpm-empty svg{width:100%;height:100%;display:block;}

/* 角色列表 ↔ 详情 视图过渡（支持 View Transitions 的浏览器生效，其余直接切换） */
::view-transition-group(cpm-root){animation-duration:210ms;}
::view-transition-old(cpm-root){animation:cpm-vt-out 150ms cubic-bezier(0.23,1,0.32,1) forwards;mix-blend-mode:normal;}
::view-transition-new(cpm-root){animation:cpm-vt-in 200ms cubic-bezier(0.23,1,0.32,1);mix-blend-mode:normal;}
@keyframes cpm-vt-out{to{opacity:0;transform:translateY(-6px);}}
@keyframes cpm-vt-in{from{opacity:0;transform:translateY(7px);}to{opacity:1;transform:translateY(0);}}

@media (max-width:1100px){
  .cpm-groups{grid-template-columns:1fr;}
  .cpm-group-body{grid-template-columns:repeat(2,minmax(0,1fr));}
  .cpm-fp-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
  .cpm-editor-grid{grid-template-columns:1fr;grid-template-rows:1.4fr 1fr;}
  .cpm-detail-meta{grid-template-columns:1fr;}
}
@media (prefers-reduced-motion:reduce){
  .cpm-fab,.cpm-tab,.cpm-btn,.cpm-charcard,.cpm-quick,.cpm-ibtn,.cpm-star,.cpm-card-del,.cpm-zone-fold,.cpm-nav-glider{transition-property:background-color,border-color,color,opacity!important;}
  .cpm-fab:hover,.cpm-btn:hover,.cpm-charcard:hover{transform:none!important;}
  ::view-transition-old(cpm-root),::view-transition-new(cpm-root){animation:none!important;}
  .cpm-overlay{animation:none;}
}
`;

/* ============================================================
 * DOM 构建
 * ============================================================ */
let fabEl = null;
let modalEl = null;
let bodyEl = null;


/* 主题切换器样式（两套主题通用，颜色跟随 --card/--accent 变量） */
const THEME_UI_CSS = `
.cpm-theme-wrap{display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 9px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--accent-hi);cursor:pointer;transition:border-color .15s ease,background-color .15s ease;flex:none;}
.cpm-theme-wrap:hover{border-color:var(--accent);background:var(--card-2);}
.cpm-theme-wrap>.cpm-i{width:15px;height:15px;color:var(--accent);pointer-events:none;display:grid;place-items:center;}
.cpm-theme-wrap>.cpm-i svg{width:100%;height:100%;display:block;}
.cpm-theme-select{border:none;background:transparent;color:var(--ink);font-size:12px;font-weight:600;outline:none;cursor:pointer;padding:0 2px;height:30px;font-family:inherit;}
.cpm-theme-select option{background:#1b2030;color:#eceff6;}
.cpm-theme-amber .cpm-theme-select option{background:#232734;color:#eceff6;}
.cpm-group-h[draggable="true"]{cursor:grab;user-select:none;}
.cpm-group-h[draggable="true"] .cpm-ibtn,.cpm-group-h[draggable="true"] .cpm-zone-fold,.cpm-group-h[draggable="true"] .cpm-zone-dot{cursor:pointer;}
.cpm-group-h[draggable="true"]:active{cursor:grabbing;}
.cpm-group.cpm-zone-dragging{opacity:.38;}
.cpm-group.cpm-zone-drop{box-shadow:0 0 0 2px var(--accent),0 0 26px color-mix(in srgb,var(--accent) 35%,transparent)!important;}
.cpm-charcard.drop-before{box-shadow:-4px 0 0 0 var(--accent)!important;}
.cpm-charcard.drop-after{box-shadow:4px 0 0 0 var(--accent)!important;}
.cpm-theme-amber .cpm-modal button:focus-visible,.cpm-theme-amber .cpm-fab:focus-visible,.cpm-theme-amber .cpm-modal input:focus-visible,.cpm-theme-amber .cpm-modal select:focus-visible{outline-color:rgba(231,180,92,.75);}
`;

/* 「墨蓝琥珀」主题覆盖层（默认基础样式为「星空渐变」） */
const THEME_AMBER_CSS = `
.cpm-theme-amber .cpm-modal,.cpm-theme-amber .cpm-fab,.cpm-theme-amber .cpm-peek{--bg:#10131a;--panel:#151923;--surface:#1a1f2b;--card:#1b212d;--card-2:#202737;--line:#283042;--line-soft:#232b3b;--ink:#eceff6;--muted:#939cb2;--faint:#646e84;--accent:#e7b45c;--accent-hi:#f3ca7d;--accent-soft:rgba(231,180,92,.13);--load:#3fd3a3;--load-soft:rgba(63,211,163,.12);--danger:#ff6b7b;}
.cpm-theme-amber .cpm-fab{border:1px solid rgba(231,180,92,.45);color:#f2ede2;background:rgba(22,26,35,.92);box-shadow:0 12px 28px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.06);}
.cpm-theme-amber .cpm-fab:hover{transform:translateY(-2px);border-color:#e7b45c;box-shadow:0 16px 32px rgba(0,0,0,.5),0 0 0 4px rgba(231,180,92,.1);}
.cpm-theme-amber .cpm-fab .cpm-i{color:#e7b45c;filter:none;}
.cpm-theme-amber .cpm-fab-count{background:rgba(231,180,92,.16);color:#f3ca7d;}
.cpm-theme-amber .cpm-modal{background:#10131a;border:1px solid #2c3548;box-shadow:0 32px 90px rgba(0,0,0,.68),0 0 0 1px rgba(0,0,0,.4);}
.cpm-theme-amber .cpm-head{background:#141821;border-bottom-color:var(--line-soft);}
.cpm-theme-amber .cpm-head .cpm-logo{color:#1d1609;background:linear-gradient(135deg,#f3ca7d,#dca146);box-shadow:0 4px 12px rgba(231,180,92,.2);}
.cpm-theme-amber .cpm-head-btn:hover,.cpm-theme-amber .cpm-x:hover{background:#202634;color:var(--ink);}
.cpm-theme-amber .cpm-head-btn.is-muted{color:#e7b45c;background:rgba(231,180,92,.08);border-color:rgba(231,180,92,.25);}
.cpm-theme-amber .cpm-nav{background:#141822;border-color:var(--line-soft);box-shadow:none;}
.cpm-theme-amber .cpm-nav-glider{background:linear-gradient(135deg,#f0c36e,#e3aa4f);box-shadow:0 4px 14px rgba(231,180,92,.22);}
.cpm-theme-amber .cpm-tab.active{color:#1e170a;text-shadow:none;}
.cpm-theme-amber .cpm-body{background-image:radial-gradient(rgba(255,255,255,.035) 1px,transparent 1px);background-size:22px 22px;}
.cpm-theme-amber .cpm-search{background:#171c27;}
.cpm-theme-amber .cpm-search:focus{border-color:rgba(231,180,92,.65);box-shadow:0 0 0 3px rgba(231,180,92,.1);}
.cpm-theme-amber .cpm-search-clear:hover{color:var(--ink);background:#252c3d;}
.cpm-theme-amber .cpm-kbd{background:#121620;border-color:var(--line);}
.cpm-theme-amber .cpm-chip{background:#171c27;border-color:var(--line);}
.cpm-theme-amber .cpm-chip.active{color:#f3ca7d;border-color:rgba(231,180,92,.5);background:rgba(231,180,92,.12);}
.cpm-theme-amber .cpm-chip.active .cpm-i{color:#e7b45c;}
.cpm-theme-amber .cpm-select{background:#171c27;border-color:var(--line);}
.cpm-theme-amber .cpm-select:hover{border-color:#3b465e;}
.cpm-theme-amber .cpm-btn{color:#1e170a;background:var(--accent);border-color:transparent;box-shadow:none;}
.cpm-theme-amber .cpm-btn.ghost{background:#1d2330;border-color:var(--line);color:#d6dbe8;}
.cpm-theme-amber .cpm-btn.ghost:hover{border-color:#3d4860;}
.cpm-theme-amber .cpm-btn.outline{background:transparent;border-color:var(--line);color:#cfd5e4;}
.cpm-theme-amber .cpm-btn.outline:hover{border-color:rgba(231,180,92,.5);color:#f3ca7d;background:rgba(231,180,92,.06);box-shadow:none;}
.cpm-theme-amber .cpm-group{border:1px solid color-mix(in srgb,var(--gc,#e7b45c) 42%,#1d2330);background:#141821;box-shadow:0 8px 24px rgba(0,0,0,.22);backdrop-filter:none;}
.cpm-theme-amber .cpm-group-h{background:color-mix(in srgb,var(--gc,#e7b45c) 7%,#141821);}
.cpm-theme-amber .cpm-group-body.drag-over,.cpm-theme-amber .cpm-group-body.cpm-fold-chips.drag-over{background:color-mix(in srgb,var(--gc,#e7b45c) 10%,#141821);}
.cpm-theme-amber .cpm-zone-dot{box-shadow:0 0 0 3px color-mix(in srgb,var(--gc,#e7b45c) 18%,transparent);}
.cpm-theme-amber .cpm-fold-chip{background:#1a202c;}
.cpm-theme-amber .cpm-fold-chip:hover{background:#222a3a;border-color:var(--gc);color:var(--ink);}
.cpm-theme-amber .cpm-charcard{background:linear-gradient(180deg,#1c222f,#181d28);border-color:#2a3245;box-shadow:none;}
.cpm-theme-amber .cpm-charcard:hover{border-color:color-mix(in srgb,var(--gc,#e7b45c) 65%,#3a455c);box-shadow:0 10px 24px rgba(0,0,0,.36);}
.cpm-theme-amber .cpm-card-preview{background:rgba(10,12,18,.45);border-color:rgba(255,255,255,.04);}
.cpm-theme-amber .cpm-card-preview::before{content:"完全提示  ";color:#dcb26a;}
.cpm-theme-amber .cpm-star.on{color:#e7b45c;filter:none;}
.cpm-theme-amber .cpm-star:hover{color:#f3ca7d;background:rgba(231,180,92,.1);}
.cpm-theme-amber .cpm-quick{border-color:rgba(231,180,92,.35);background:rgba(231,180,92,.1);color:#f3ca7d;}
.cpm-theme-amber .cpm-quick:hover{color:#1e170a;background:#e7b45c;border-color:#e7b45c;}
.cpm-theme-amber .cpm-ibtn:hover{background:#232734;color:var(--ink);}
.cpm-theme-amber .cpm-ibtn.copy:hover{color:#7fe6c0;background:rgba(63,211,163,.1);}
.cpm-theme-amber .cpm-back{background:#171c27;}
.cpm-theme-amber .cpm-back:hover{border-color:rgba(231,180,92,.5);color:#f3ca7d;}
.cpm-theme-amber .cpm-meta-field{background:#151a24;}
.cpm-theme-amber .cpm-meta-field:focus-within{border-color:rgba(231,180,92,.45);}
.cpm-theme-amber .cpm-charname:focus{border-bottom-color:#e7b45c;}
.cpm-theme-amber .cpm-block{background:#191e29;border-color:var(--line);}
.cpm-theme-amber .cpm-block-h{background:#202736;}
.cpm-theme-amber .cpm-block-dot{background:var(--gc,#e7b45c);box-shadow:0 0 6px color-mix(in srgb,var(--gc,#e7b45c) 60%,transparent);}
.cpm-theme-amber .cpm-block-content{background:#11151d;}
.cpm-theme-amber .cpm-block-content:focus{border-color:rgba(231,180,92,.55);background:#121722;}
.cpm-theme-amber .cpm-block-content:empty::before,.cpm-theme-amber .cpm-fp-part-content:focus:empty::before{color:#e7b45c;}
.cpm-theme-amber .cpm-fp{background:#191e29;border-color:#293143;box-shadow:0 6px 18px rgba(0,0,0,.25);}
.cpm-theme-amber .cpm-fp:hover{border-color:#3d4963;box-shadow:0 10px 26px rgba(0,0,0,.36);}
.cpm-theme-amber .cpm-fp-h{background:#1f2634;}
.cpm-theme-amber .cpm-fp-dot{background:var(--gc,#e7b45c);}
.cpm-theme-amber .cpm-fp-name:focus{border-bottom-color:#e7b45c;}
.cpm-theme-amber .cpm-fp-zone{background:#141821;border-color:color-mix(in srgb,var(--gc,#e7b45c) 42%,#1d2330);backdrop-filter:none;}
.cpm-theme-amber .cpm-fp-zone-h{background:color-mix(in srgb,var(--gc,#e7b45c) 7%,#141821);}
.cpm-theme-amber .cpm-fp-part{background:#11151d;}
.cpm-theme-amber .cpm-fp-part.negative.collapsed{background:#141923;border-color:#293244;}
.cpm-theme-amber .cpm-fp-part.negative.collapsed:hover{border-color:rgba(255,107,123,.4);background:#191d28;}
.cpm-theme-amber .cpm-fp-part:focus-within{border-color:rgba(231,180,92,.55);}
.cpm-theme-amber .cpm-fp-part.negative:focus-within{border-color:rgba(255,107,123,.45);}
.cpm-theme-amber .cpm-fp-part-label{background:#171c27;border-bottom-color:#1d2330;}
.cpm-theme-amber .cpm-field input,.cpm-theme-amber .cpm-field textarea,.cpm-theme-amber .cpm-ed-input{background:#111620;}
.cpm-theme-amber .cpm-field input:focus,.cpm-theme-amber .cpm-field textarea:focus,.cpm-theme-amber .cpm-ed-input:focus{border-color:rgba(231,180,92,.6);}
.cpm-theme-amber .cpm-form{background:#191f2b;border-color:#313b52;box-shadow:0 24px 60px rgba(0,0,0,.6);}
.cpm-theme-amber .cpm-editor{background:#161b25;border-color:#313b52;box-shadow:0 28px 80px rgba(0,0,0,.65);}
.cpm-theme-amber .cpm-editor-h,.cpm-theme-amber .cpm-editor-foot{background:#1a202d;}
.cpm-theme-amber .cpm-editor-ta{background:#0f131b;}
.cpm-theme-amber .cpm-editor-ta:focus{border-color:rgba(231,180,92,.6);}
.cpm-theme-amber .cpm-editor-col.neg .cpm-editor-ta:focus{border-color:rgba(255,107,123,.5);}
.cpm-theme-amber .cpm-toast{background:rgba(30,36,50,.96);border-color:#39445c;}
.cpm-theme-amber .cpm-peek{background:rgba(24,29,40,.98);border-color:#3a455e;box-shadow:0 22px 60px rgba(0,0,0,.6);}
.cpm-theme-amber .cpm-peek-sec label{color:#e7b45c;}
.cpm-theme-amber .cpm-peek-text{background:rgba(10,13,20,.5);}
.cpm-theme-amber .cpm-foot{background:#141821;border-top-color:var(--line-soft);}
`;

function styleNodeSelects() {
  const t = S.prefs.theme;
  const palettes = {
    amber: { bg: "#1d2330", border: "#36405a", char: "#eceff6", mode: "#74e6bc" },
    starry: { bg: "#1e2860", border: "#4b5cb0", char: "#eef1ff", mode: "#74e6bc" },
    pink: { bg: "#fff0f6", border: "#f0a6c8", char: "#7a284e", mode: "#047857" },
    blue: { bg: "#eaf4ff", border: "#93c5fd", char: "#1e3a8a", mode: "#047857" },
  };
  const c = palettes[t] || palettes.starry;
  document.querySelectorAll(".cpm-node-sel-char").forEach((el) => {
    el.style.background = c.bg; el.style.borderColor = c.border; el.style.color = c.char;
  });
  document.querySelectorAll(".cpm-node-sel-mode").forEach((el) => {
    el.style.background = c.bg; el.style.borderColor = c.border; el.style.color = c.mode;
  });
}

const THEME_LIST = ["starry", "amber", "pink", "blue"];
const THEME_LABELS = { starry: "星空渐变", amber: "墨蓝琥珀", pink: "粉白渐变", blue: "蓝白渐变" };

function applyTheme(theme, opts = {}) {
  const t = THEME_LIST.includes(theme) ? theme : "starry";
  THEME_LIST.forEach((name) => document.documentElement.classList.toggle("cpm-theme-" + name, t === name));
  if (S.prefs) S.prefs.theme = t;
  if (modalEl) {
    const sel = modalEl.querySelector(".cpm-theme-select");
    if (sel && sel.value !== t) sel.value = t;
  }
  styleNodeSelects();
  if (!opts.silent) {
    savePrefs();
    SFX.play("select");
    showStatus("主题已切换为「" + THEME_LABELS[t] + "」");
  }
}

/* 浅色主题生成器：粉白 / 蓝白（白卡片 + 渐变底 + 高对比深色文字） */
function buildLightThemeCSS(key, c) {
  const S = ".cpm-theme-" + key + " ";
  const r = [];
  r.push(S + ".cpm-modal," + S + ".cpm-fab," + S + ".cpm-peek{" + c.vars + "}");
  r.push(S + ".cpm-modal button:focus-visible," + S + ".cpm-fab:focus-visible," + S + ".cpm-modal input:focus-visible," + S + ".cpm-modal select:focus-visible{outline-color:" + c.focusOutline + ";}");
  r.push(S + ".cpm-theme-select option{background:#ffffff;color:" + c.ink + ";}");
  r.push(S + ".cpm-fab{border:1px solid " + c.borderStrong + ";color:#ffffff;background:" + c.fabBg + ";box-shadow:0 0 24px " + c.glowSoft + ",0 12px 28px rgba(20,30,60,.35),inset 0 1px 0 rgba(255,255,255,.45);}");
  r.push(S + ".cpm-fab:hover{transform:translateY(-2px) scale(1.03);box-shadow:0 0 32px " + c.glow + ",0 16px 32px rgba(20,30,60,.4),inset 0 1px 0 rgba(255,255,255,.5);}");
  r.push(S + ".cpm-fab .cpm-i{color:#ffffff;filter:none;}");
  r.push(S + ".cpm-fab-count{background:rgba(255,255,255,.26);color:#ffffff;}");
  r.push(S + ".cpm-modal{background-color:" + c.bgBase + ";background-image:" + c.modalBg + ";border:1.5px solid " + c.modalBorder + ";box-shadow:0 0 0 1px rgba(255,255,255,.65),0 0 42px " + c.glowSoft + ",0 32px 80px rgba(25,25,60,.38);}");
  r.push(S + ".cpm-head{background:" + c.headBg + ";border-bottom-color:" + c.lineSoft + ";}");
  r.push(S + ".cpm-head .cpm-logo{color:#ffffff;background:" + c.btnGrad + ";box-shadow:0 4px 14px " + c.glowSoft + ";}");
  r.push(S + ".cpm-head-btn:hover," + S + ".cpm-x:hover{background:" + c.accentSoft + ";color:" + c.ink + ";}");
  r.push(S + ".cpm-head-btn.is-muted{color:" + c.accent + ";background:" + c.accentSoft + ";border-color:" + c.borderStrong + ";}");
  r.push(S + ".cpm-title small{color:" + c.muted + ";}");
  r.push(S + ".cpm-nav{background:" + c.navBg + ";border-color:" + c.lineSoft + ";box-shadow:inset 0 1px 4px rgba(0,0,0,.04);}");
  r.push(S + ".cpm-nav-glider{background:" + c.btnGrad + ";box-shadow:0 4px 14px " + c.glowSoft + ";}");
  r.push(S + ".cpm-tab{color:" + c.muted + ";}");
  r.push(S + ".cpm-tab:hover{color:" + c.ink + ";}");
  r.push(S + ".cpm-tab.active{color:#ffffff;text-shadow:none;}");
  r.push(S + ".cpm-body{background-image:radial-gradient(" + c.gridDot + " 1px,transparent 1px);background-size:22px 22px;}");
  r.push(S + ".cpm-search{background:#ffffff;color:" + c.ink + ";border-color:" + c.line + ";}");
  r.push(S + ".cpm-search::placeholder{color:" + c.faint + ";}");
  r.push(S + ".cpm-search:focus{border-color:" + c.accent + ";box-shadow:0 0 0 3px " + c.accentSoft + ";}");
  r.push(S + ".cpm-search-clear:hover{color:" + c.ink + ";background:" + c.accentSoft + ";}");
  r.push(S + ".cpm-kbd{background:#ffffff;color:" + c.faint + ";border-color:" + c.line + ";}");
  r.push(S + ".cpm-chip{background:#ffffff;color:" + c.muted + ";border-color:" + c.line + ";}");
  r.push(S + ".cpm-chip.active{color:" + c.accentText + ";border-color:" + c.borderStrong + ";background:" + c.accentSoft + ";}");
  r.push(S + ".cpm-chip.active .cpm-i{color:" + c.accent + ";}");
  r.push(S + ".cpm-select{background:#ffffff;color:" + c.ink + ";border-color:" + c.line + ";}");
  r.push(S + ".cpm-select:hover{border-color:" + c.accent + ";}");
  r.push(S + ".cpm-match-hint{color:" + c.muted + ";}");
  r.push(S + ".cpm-btn{color:#ffffff;background:" + c.btnGrad + ";border-color:transparent;box-shadow:0 4px 14px " + c.glowSoft + ";}");
  r.push(S + ".cpm-btn.ghost{background:#ffffff;border-color:" + c.line + ";color:" + c.ink + ";}");
  r.push(S + ".cpm-btn.ghost:hover{border-color:" + c.accent + ";}");
  r.push(S + ".cpm-btn.outline{background:rgba(255,255,255,.8);border-color:" + c.line + ";color:" + c.muted + ";}");
  r.push(S + ".cpm-btn.outline:hover{border-color:" + c.accent + ";color:" + c.accentText + ";background:" + c.accentSoft + ";box-shadow:none;}");
  r.push(S + ".cpm-group," + S + ".cpm-fp-zone{border:1px solid color-mix(in srgb,var(--gc," + c.accent + ") 34%,#ffffff);background:rgba(255,255,255,.68);box-shadow:0 8px 22px " + c.cardShadow + ";backdrop-filter:blur(6px);}");
  r.push(S + ".cpm-group-h," + S + ".cpm-fp-zone-h{background:color-mix(in srgb,var(--gc," + c.accent + ") 9%,#ffffff);border-bottom-color:" + c.lineSoft + ";}");
  r.push(S + ".cpm-group-body.drag-over," + S + ".cpm-group-body.cpm-fold-chips.drag-over{background:" + c.accentSoft + ";}");
  r.push(S + ".cpm-zone-count{color:" + c.muted + ";background:rgba(0,0,0,.05);}");
  r.push(S + ".cpm-fold-chip{background:#ffffff;color:" + c.muted + ";border-color:" + c.lineSoft + ";}");
  r.push(S + ".cpm-fold-chip:hover{background:" + c.card2 + ";border-color:var(--gc);color:" + c.ink + ";}");
  r.push(S + ".cpm-drop-empty{border-color:" + c.line + ";color:" + c.faint + ";}");
  r.push(S + ".cpm-charcard{background:linear-gradient(180deg,#ffffff," + c.cardTint + ");border-color:" + c.lineSoft + ";box-shadow:0 6px 18px " + c.cardShadow + ";}");
  r.push(S + ".cpm-charcard:hover{border-color:" + c.borderStrong + ";box-shadow:0 10px 24px " + c.glowSoft + ";}");
  r.push(S + ".cpm-card-sub{color:" + c.muted + ";}");
  r.push(S + ".cpm-avatar{color:hsl(var(--ah,210),50%,36%);background:hsl(var(--ah,210),80%,92%);border-color:hsl(var(--ah,210),52%,82%);box-shadow:none;}");
  r.push(S + ".cpm-star{color:#c4b5c9;}");
  r.push(S + ".cpm-star:hover{color:#f59e0b;background:rgba(245,158,11,.12);}");
  r.push(S + ".cpm-star.on{color:#f59e0b;filter:none;}");
  r.push(S + ".cpm-card-del{color:#a99ab0;}");
  r.push(S + ".cpm-card-preview{background:" + c.previewBg + ";border-color:" + c.lineSoft + ";color:" + c.bodyText + ";}");
  r.push(S + ".cpm-card-preview.empty{color:" + c.faint + ";}");
  r.push(S + ".cpm-card-preview::before{content:\"日常  \";color:" + c.accentText + ";}");
  r.push(S + ".cpm-card-lora-chip{background:#e0f2fe;color:#0284c7;border-color:#bae6fd;}");
  r.push(S + ".cpm-card-lora-chip:hover{background:#cff0fe;}");
  r.push(S + ".cpm-quick{background:#ffffff;border-color:" + c.borderStrong + ";color:" + c.accentText + ";}");
  r.push(S + ".cpm-quick:hover{background:" + c.accent + ";border-color:" + c.accent + ";color:#ffffff;}");
  r.push(S + ".cpm-quick.load{background:" + c.loadSoft + ";border-color:rgba(16,185,129,.35);color:#059669;}");
  r.push(S + ".cpm-quick.load:hover," + S + ".cpm-quick.load.is-loaded{background:#10b981;border-color:#10b981;color:#ffffff;}");
  r.push(S + ".cpm-ibtn{color:" + c.muted + ";}");
  r.push(S + ".cpm-ibtn:hover{background:" + c.accentSoft + ";color:" + c.ink + ";}");
  r.push(S + ".cpm-ibtn.danger:hover{color:#e11d48;background:rgba(225,29,72,.1);}");
  r.push(S + ".cpm-ibtn.copy:hover{color:#059669;background:rgba(16,185,129,.1);}");
  r.push(S + ".cpm-ibtn.copied{color:#ffffff!important;background:#10b981!important;}");
  r.push(S + ".cpm-copy-mini{color:" + c.muted + ";border-color:" + c.lineSoft + ";background:rgba(255,255,255,.7);}");
  r.push(S + ".cpm-back{background:#ffffff;color:" + c.ink + ";border-color:" + c.line + ";}");
  r.push(S + ".cpm-back:hover{border-color:" + c.accent + ";color:" + c.accentText + ";}");
  r.push(S + ".cpm-charname{color:" + c.ink + ";}");
  r.push(S + ".cpm-charname:hover{border-bottom-color:" + c.borderStrong + ";}");
  r.push(S + ".cpm-charname:focus{border-bottom-color:" + c.accent + ";}");
  r.push(S + ".cpm-charname:empty::before{color:" + c.faint + ";}");
  r.push(S + ".cpm-meta-field{background:rgba(255,255,255,.85);border-color:" + c.lineSoft + ";}");
  r.push(S + ".cpm-meta-field:focus-within{border-color:" + c.accent + ";}");
  r.push(S + ".cpm-meta-input{color:" + c.ink + ";}");
  r.push(S + ".cpm-meta-input::placeholder{color:" + c.faint + ";}");
  r.push(S + ".cpm-block{background:#ffffff;border-color:" + c.lineSoft + ";box-shadow:0 6px 18px " + c.cardShadow + ";}");
  r.push(S + ".cpm-block:hover{border-color:" + c.borderStrong + ";}");
  r.push(S + ".cpm-block-h{background:" + c.headerBg + ";border-bottom-color:" + c.lineSoft + ";}");
  r.push(S + ".cpm-block-tag{color:" + c.accentText + ";background:" + c.accentSoft + ";border-color:" + c.borderStrong + ";}");
  r.push(S + ".cpm-block-content{background:" + c.inputBg + ";border-color:" + c.lineSoft + ";color:" + c.bodyText + ";}");
  r.push(S + ".cpm-block-content:focus{border-color:" + c.accent + ";background:#ffffff;}");
  r.push(S + ".cpm-block-content:empty::before," + S + ".cpm-fp-part-content:focus:empty::before{color:" + c.accent + ";}");
  r.push(S + ".cpm-block-foot{color:" + c.muted + ";}");
  r.push(S + ".cpm-fp{background:#ffffff;border-color:" + c.lineSoft + ";box-shadow:0 6px 18px " + c.cardShadow + ";}");
  r.push(S + ".cpm-fp:hover{border-color:" + c.borderStrong + ";box-shadow:0 10px 24px " + c.glowSoft + ";}");
  r.push(S + ".cpm-fp-h{background:" + c.headerBg + ";border-bottom-color:" + c.lineSoft + ";}");
  r.push(S + ".cpm-fp-name{color:" + c.ink + ";}");
  r.push(S + ".cpm-fp-name:hover{border-bottom-color:" + c.borderStrong + ";}");
  r.push(S + ".cpm-fp-name:focus{border-bottom-color:" + c.accent + ";}");
  r.push(S + ".cpm-fp-name:empty::before{color:" + c.faint + ";}");
  r.push(S + ".cpm-fp-h .cpm-ibtn{color:" + c.muted + ";}");
  r.push(S + ".cpm-fp-zone.drag-over," + S + ".cpm-fp-slot.drag-over{background:" + c.accentSoft + ";}");
  r.push(S + ".cpm-fp-part{background:" + c.inputBg + ";border-color:" + c.lineSoft + ";}");
  r.push(S + ".cpm-fp-part.negative.collapsed{background:" + c.previewBg + ";border-color:" + c.line + ";}");
  r.push(S + ".cpm-fp-part.negative.collapsed:hover{background:#fff1f2;border-color:rgba(225,29,72,.35);}");
  r.push(S + ".cpm-fp-part:focus-within{border-color:" + c.accent + ";}");
  r.push(S + ".cpm-fp-part-label{background:" + c.labelBg + ";border-bottom-color:" + c.lineSoft + ";color:" + c.muted + ";}");
  r.push(S + ".cpm-fp-part.negative .cpm-fp-part-label{color:#c2546b;}");
  r.push(S + ".cpm-fp-part-content{color:" + c.bodyText + ";}");
  r.push(S + ".cpm-fp-part-content:empty::before{color:" + c.faint + ";}");
  r.push(S + ".cpm-fp-foot{color:" + c.muted + ";}");
  r.push(S + ".cpm-fp-zone-chip{color:" + c.muted + ";}");
  r.push(S + ".cpm-neg-add-hint{color:" + c.faint + ";}");
  r.push(S + ".cpm-overlay{background:" + c.overlayBg + ";}");
  r.push(S + ".cpm-form{background:#ffffff;border-color:" + c.line + ";box-shadow:0 24px 60px rgba(20,20,50,.2);}");
  r.push(S + ".cpm-form h3{color:" + c.ink + ";}");
  r.push(S + ".cpm-form p{color:" + c.muted + ";}");
  r.push(S + ".cpm-field label{color:" + c.muted + ";}");
  r.push(S + ".cpm-field input," + S + ".cpm-field textarea," + S + ".cpm-ed-input{background:" + c.inputBg + ";color:" + c.ink + ";border-color:" + c.line + ";}");
  r.push(S + ".cpm-field input:focus," + S + ".cpm-field textarea:focus," + S + ".cpm-ed-input:focus{border-color:" + c.accent + ";}");
  r.push(S + ".cpm-editor{background:#ffffff;border-color:" + c.line + ";box-shadow:0 28px 80px rgba(20,20,50,.25);}");
  r.push(S + ".cpm-editor-h," + S + ".cpm-editor-foot{background:" + c.headerBg + ";border-color:" + c.lineSoft + ";}");
  r.push(S + ".cpm-editor-col label{color:" + c.ink + ";}");
  r.push(S + ".cpm-editor-ta{background:" + c.inputBg + ";color:" + c.ink + ";border-color:" + c.line + ";}");
  r.push(S + ".cpm-editor-ta:focus{border-color:" + c.accent + ";}");
  r.push(S + ".cpm-editor-hint{color:" + c.muted + ";}");
  r.push(S + ".cpm-toast{background:rgba(255,255,255,.98);border-color:" + c.line + ";color:" + c.ink + ";box-shadow:0 12px 32px rgba(20,20,50,.18);}");
  r.push(S + ".cpm-peek{background:linear-gradient(160deg,#ffffff," + c.cardTint + ");border-color:" + c.borderStrong + ";box-shadow:0 22px 60px rgba(20,20,50,.22);color:" + c.ink + ";}");
  r.push(S + ".cpm-peek-sec label{color:" + c.accentText + ";}");
  r.push(S + ".cpm-peek-sec.neg label{color:#e11d48;}");
  r.push(S + ".cpm-peek-text{background:" + c.previewBg + ";color:" + c.bodyText + ";}");
  r.push(S + ".cpm-peek-foot{color:" + c.muted + ";}");
  r.push(S + ".cpm-foot{background:" + c.footBg + ";border-top-color:" + c.lineSoft + ";color:" + c.muted + ";}");
  r.push(S + ".cpm-foot .cpm-hint-kbd{color:" + c.faint + ";}");
  r.push(S + ".cpm-foot .cpm-saving{color:#059669;}");
  r.push(S + ".cpm-empty{color:" + c.muted + ";}");
  return r.join("\n");
}

const THEME_PINK_CSS = buildLightThemeCSS("pink", {
  vars: "--bg:#fff5f9;--panel:#fffafd;--surface:#ffffff;--card:#ffffff;--card-2:#ffeef5;--line:#f2c4d8;--line-soft:#f8d9e7;--ink:#3b2330;--muted:#8c5f76;--faint:#b88fa2;--accent:#ec4899;--accent-hi:#db2777;--accent-soft:rgba(236,72,153,.11);--load:#10b981;--load-soft:rgba(16,185,129,.12);--danger:#e11d48;",
  focusOutline: "rgba(236,72,153,.65)",
  accent: "#ec4899", accentText: "#d61f78", accentSoft: "rgba(236,72,153,.11)",
  ink: "#3b2330", muted: "#8c5f76", faint: "#b88fa2", bodyText: "#4e3644",
  line: "#f2c4d8", lineSoft: "#f8d9e7", borderStrong: "rgba(236,72,153,.38)",
  card: "#ffffff", card2: "#ffeef5", cardTint: "#fff6fa", cardShadow: "rgba(190,70,120,.08)",
  bgBase: "#fff0f6",
  modalBg: "radial-gradient(ellipse 60% 45% at 10% 0%, rgba(244,114,182,.24), transparent 68%),radial-gradient(ellipse 55% 45% at 92% 6%, rgba(251,146,160,.20), transparent 68%),radial-gradient(ellipse 70% 55% at 85% 100%, rgba(192,132,252,.16), transparent 70%),radial-gradient(ellipse 55% 50% at 0% 100%, rgba(251,182,206,.22), transparent 70%),linear-gradient(135deg, #ffe6f0 0%, #ffd6e7 30%, #fff5f9 62%, #f6ebff 100%)",
  modalBorder: "rgba(236,72,153,.38)",
  fabBg: "linear-gradient(125deg,#fb7185 0%,#ec4899 55%,#f472b6 100%)",
  btnGrad: "linear-gradient(115deg,#f472b6 0%,#ec4899 55%,#db2777 100%)",
  glow: "rgba(236,72,153,.55)", glowSoft: "rgba(236,72,153,.24)",
  headBg: "linear-gradient(90deg, rgba(251,113,133,.14), rgba(255,255,255,.35) 55%, rgba(244,114,182,.16))",
  navBg: "rgba(255,255,255,.72)",
  gridDot: "rgba(236,72,153,.14)",
  headerBg: "#fff1f6", labelBg: "#fdf3f7", inputBg: "#fffbfd", previewBg: "#fff4f9",
  footBg: "rgba(255,245,250,.9)", overlayBg: "rgba(120,40,80,.22)",
});

const THEME_BLUE_CSS = buildLightThemeCSS("blue", {
  vars: "--bg:#f0f7ff;--panel:#f7fbff;--surface:#ffffff;--card:#ffffff;--card-2:#e8f3ff;--line:#bed8f7;--line-soft:#d6e8fc;--ink:#16324f;--muted:#527494;--faint:#8ba9c6;--accent:#3b82f6;--accent-hi:#1d4ed8;--accent-soft:rgba(59,130,246,.11);--load:#10b981;--load-soft:rgba(16,185,129,.12);--danger:#e11d48;",
  focusOutline: "rgba(59,130,246,.6)",
  accent: "#3b82f6", accentText: "#2563eb", accentSoft: "rgba(59,130,246,.11)",
  ink: "#16324f", muted: "#527494", faint: "#8ba9c6", bodyText: "#244264",
  line: "#bed8f7", lineSoft: "#d6e8fc", borderStrong: "rgba(59,130,246,.36)",
  card: "#ffffff", card2: "#e8f3ff", cardTint: "#f6faff", cardShadow: "rgba(50,110,190,.09)",
  bgBase: "#eaf4ff",
  modalBg: "radial-gradient(ellipse 60% 45% at 10% 0%, rgba(96,165,250,.26), transparent 68%),radial-gradient(ellipse 55% 45% at 92% 6%, rgba(56,189,248,.22), transparent 68%),radial-gradient(ellipse 70% 55% at 85% 100%, rgba(99,102,241,.15), transparent 70%),radial-gradient(ellipse 55% 50% at 0% 100%, rgba(147,197,253,.26), transparent 70%),linear-gradient(135deg, #dcebff 0%, #c9e2ff 30%, #f3f9ff 62%, #dff4ff 100%)",
  modalBorder: "rgba(59,130,246,.34)",
  fabBg: "linear-gradient(125deg,#38bdf8 0%,#3b82f6 55%,#6366f1 100%)",
  btnGrad: "linear-gradient(115deg,#38bdf8 0%,#3b82f6 55%,#2563eb 100%)",
  glow: "rgba(59,130,246,.5)", glowSoft: "rgba(59,130,246,.24)",
  headBg: "linear-gradient(90deg, rgba(56,189,248,.14), rgba(255,255,255,.35) 55%, rgba(59,130,246,.14))",
  navBg: "rgba(255,255,255,.74)",
  gridDot: "rgba(59,130,246,.13)",
  headerBg: "#eef6ff", labelBg: "#f3f8fe", inputBg: "#fafdff", previewBg: "#f2f8ff",
  footBg: "rgba(240,247,255,.92)", overlayBg: "rgba(25,65,120,.22)",
});

function injectStyle() {
  if (document.getElementById("cpm-style")) return;
  const style = document.createElement("style");
  style.id = "cpm-style";
  style.textContent = STYLE + THEME_UI_CSS + THEME_AMBER_CSS + THEME_PINK_CSS + THEME_BLUE_CSS;
  document.head.appendChild(style);
  applyTheme(S.prefs.theme, { silent: true });
  SFX.init();
}

function buildFab() {
  fabEl = document.createElement("button");
  fabEl.className = "cpm-fab";
  fabEl.title = "打开角色提示词管理器（可拖动位置）";
  fabEl.innerHTML = `${icon("sparkles")}<span>提示词</span><span class="cpm-fab-count" hidden></span>`;
  try {
    const pos = JSON.parse(localStorage.getItem(FAB_POS_KEY) || "null");
    if (pos && pos.left && pos.top) {
      fabEl.style.right = "auto";
      fabEl.style.bottom = "auto";
      fabEl.style.left = pos.left;
      fabEl.style.top = pos.top;
    }
  } catch (_) {}
  fabEl.addEventListener("pointerdown", onFabPointerDown);
  document.body.appendChild(fabEl);
}
function updateFabCount() {
  if (!fabEl) return;
  const el = fabEl.querySelector(".cpm-fab-count");
  const n = S.data.characters.length;
  if (el && n > 0) { el.textContent = n; el.hidden = false; }
  else if (el) el.hidden = true;
}

function buildModal() {
  modalEl = document.createElement("div");
  modalEl.className = "cpm-modal";
  modalEl.style.display = "none";
  modalEl.innerHTML = `
    <div class="cpm-head">
      <span class="cpm-logo">${icon("sparkles")}</span>
      <div class="cpm-title">角色提示词管理器<small>档案库 · 悬停速览 · 一键写入「角色文本编码器」</small></div>
      <button class="cpm-newclip-btn" data-action="new-cpm-node" title="在画布中央新建一个「角色文本编码器」（CLIP 编码节点），并自动关闭面板方便连线">${icon("plus")}<span>新建CLIP编码器</span></button>
      <span class="cpm-theme-wrap" data-theme-select="1" title="选择界面主题（深色 / 浅色渐变）">
        ${icon("palette")}<select class="cpm-theme-select" data-theme-select="1" aria-label="主题选择">
          <option value="starry">星空渐变</option>
          <option value="amber">墨蓝琥珀</option>
          <option value="pink">粉白渐变</option>
          <option value="blue">蓝白渐变</option>
        </select>
      </span>
      <button class="cpm-head-btn" data-action="toggle-sound" title="切换界面音效">${icon(SFX.muted ? "mute" : "sound")}</button>
      <button class="cpm-x" data-action="close" title="关闭面板（Esc）">${icon("close")}</button>
    </div>
    <div class="cpm-nav">
      <div class="cpm-nav-glider"></div>
      <button class="cpm-tab" data-action="tab-characters">${icon("user")}角色提示词</button>
      <button class="cpm-tab" data-action="tab-fullprompts">${icon("doc")}图片提示词</button>
      <button class="cpm-tab" data-action="tab-videoprompts">${icon("video")}视频提示词</button>
      <button class="cpm-tab" data-action="tab-loraprompts">${icon("tag")}lora触发词</button>
    </div>
    <div class="cpm-body" style="view-transition-name:cpm-root"></div>
    <div class="cpm-toasts"></div>
    <div class="cpm-foot"><span class="cpm-stat"></span><span class="cpm-hint-kbd">/ 搜索 · Esc 关闭/返回弹层</span><span class="cpm-saving"></span></div>`;
  document.body.appendChild(modalEl);
  applyTheme(S.prefs.theme, { silent: true });
  bodyEl = modalEl.querySelector(".cpm-body");
  modalEl.querySelector(".cpm-head").addEventListener("pointerdown", onHeaderPointerDown);
  modalEl.addEventListener("scroll", (e) => {
    closeCtxMenu();
    if (e.target && e.target.classList && e.target.classList.contains("cpm-scroll")) {
      S.scrollTops[S.view] = e.target.scrollTop;
    }
  }, true);
  modalEl.addEventListener("click", onModalClick);
  modalEl.addEventListener("input", onModalInput);
  modalEl.addEventListener("change", onModalChange);
  modalEl.addEventListener("keydown", onModalKeydown);
  modalEl.addEventListener("focusout", onModalFocusOut);
  modalEl.addEventListener("mouseover", onModalMouseOver);
  modalEl.addEventListener("mouseout", onModalMouseOut);
  // 提示词块就地编辑：粘贴强制纯文本
  modalEl.addEventListener("paste", onModalPaste);
  window.addEventListener("message", onWeilinMessage);
  // 拖放：角色卡片拖入组
  modalEl.addEventListener("dragstart", onDragStart);
  modalEl.addEventListener("dragend", onDragEnd);
  modalEl.addEventListener("dragover", onDragOver);
  modalEl.addEventListener("dragleave", onDragLeave);
  modalEl.addEventListener("drop", onDrop);
  document.addEventListener("keydown", onGlobalKeydown);
  // 右键：面板打开期间全局禁用原生右键与其他右键行为；角色卡弹出专用菜单
  document.addEventListener("contextmenu", onGlobalContextMenu, true);
  document.addEventListener("pointerdown", (e) => {
    if (ctxMenuEl && !ctxMenuEl.hidden && !ctxMenuEl.contains(e.target)) closeCtxMenu();
  }, true);
  window.addEventListener("blur", closeCtxMenu);
  window.addEventListener("resize", () => { updateTabGlider(false); closeCtxMenu(); });
}

function updateTabGlider(animate = true) {
  if (!modalEl) return;
  const nav = modalEl.querySelector(".cpm-nav");
  const glider = modalEl.querySelector(".cpm-nav-glider");
  const active = nav && nav.querySelector(".cpm-tab.active");
  if (!nav || !glider || !active || !active.offsetWidth) return;
  if (!animate) glider.style.transition = "none";
  glider.style.width = active.offsetWidth + "px";
  glider.style.height = active.offsetHeight + "px";
  glider.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  if (!animate) {
    void glider.offsetWidth;
    requestAnimationFrame(() => { glider.style.transition = ""; });
  }
}

function scrollModalEl() {
  return modalEl && modalEl.querySelector(".cpm-body .cpm-scroll");
}

function isModalOpen() {
  return Boolean(modalEl) && modalEl.style.display !== "none" && !modalEl.dataset.closing;
}

// ESC 快捷键：面板可见（含 WeiLin 编辑期间隐藏的面板）时快速关闭；弹层优先于面板关闭
function onGlobalKeydown(e) {
  if (e.key === "Escape") {
    // 右键菜单打开时，ESC 优先只关闭右键菜单
    if (ctxMenuEl && !ctxMenuEl.hidden) {
      closeCtxMenu();
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // 有表单/确认/专注编辑弹层时，ESC 只关闭弹层，不关面板
    if (modalEl.querySelector(".cpm-overlay")) {
      cancelOverlays();
      SFX.play("close");
      return;
    }
    // 面板可见 → 关闭面板
    if (modalEl.style.display !== "none" && !modalEl.dataset.closing) {
      closeModal();
      return;
    }
    // 面板被 WeiLin 编辑器隐藏时，ESC 一并退出 WeiLin 编辑态并恢复面板
    if (S.weilinEditing || S.weilinHiding) {
      const ifreamBox = document.getElementById("weilin_bg_box_global");
      if (ifreamBox) ifreamBox.style.display = "none";
      S.weilinEditing = null;
      S.weilinHiding = false;
      fabEl.style.display = "";
      delete modalEl.dataset.closing;
      modalEl.style.display = "flex";
      if (persistTimer) { clearTimeout(persistTimer); persist(); }
      refresh();
      updateTabGlider(false);
      return;
    }
    return;
  }
  // “/” 快速聚焦当前页搜索框（输入框聚焦时不拦截）
  if (e.key === "/" && isModalOpen()) {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const s = modalEl.querySelector(".cpm-search");
    if (s) {
      e.preventDefault();
      s.focus();
      s.select();
    }
  }
}

/* ============================================================
 * 数据读写
 * ============================================================ */
async function loadData() {
  try {
    const resp = await api.fetchApi(API_PATH, { cache: "no-store" });
    const data = await resp.json();
    S.data = {
      version: 6,
      zones: Array.isArray(data?.zones) ? data.zones : [],
      characters: Array.isArray(data?.characters) ? data.characters : [],
      fullPrompts: Array.isArray(data?.fullPrompts) ? data.fullPrompts : [],
      fullPromptZones: Array.isArray(data?.fullPromptZones) ? data.fullPromptZones : [],
      videoPrompts: Array.isArray(data?.videoPrompts) ? data.videoPrompts : [],
      videoPromptZones: Array.isArray(data?.videoPromptZones) ? data.videoPromptZones : [],
      loraPrompts: Array.isArray(data?.loraPrompts) ? data.loraPrompts : [],
      loraPromptZones: Array.isArray(data?.loraPromptZones) ? data.loraPromptZones : [],
    };
    // 兼容旧数据：缺失 zone（未分组）时兜底为 null。
    let migratedBlockNames = false;
    S.data.characters.forEach((c) => {
      if (c.zone === undefined) c.zone = null;
      if (!Array.isArray(c.blocks)) c.blocks = [];
      if (migrateLegacyBlockNames(c)) migratedBlockNames = true;
    });
    const initFp = (f) => {
      if (f.zone === undefined) f.zone = null;
      if (typeof f.negative !== "string") f.negative = "";
    };
    S.data.fullPrompts.forEach(initFp);
    S.data.videoPrompts.forEach(initFp);
    S.data.loraPrompts.forEach(initFp);
    cpmPanelDataLoaded = true;
    syncAllCPMNodesDropdowns();
    updateFabCount();
    if (migratedBlockNames) persistDebounced();
  } catch (e) {
    S.data = { version: 6, zones: [], characters: [], fullPrompts: [], fullPromptZones: [], videoPrompts: [], videoPromptZones: [], loraPrompts: [], loraPromptZones: [] };
    console.error("[CharacterPromptManager] 加载失败", e);
  }
}

function pushToast(msg, ok = true) {
  if (!modalEl) return;
  const wrap = modalEl.querySelector(".cpm-toasts");
  if (!wrap) return;
  while (wrap.children.length >= 3) wrap.firstElementChild.remove();
  const t = document.createElement("div");
  t.className = "cpm-toast" + (ok ? "" : " err");
  t.innerHTML = `<span class="cpm-toast-dot"></span><span>${esc(msg)}</span>`;
  wrap.appendChild(t);
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("show")));
  clearTimeout(t._timer);
  t._timer = setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 240);
  }, 2200);
}

// opts.toast=false 时只写底部状态栏（用于自动落盘，避免刷屏）；opts.sound 指定音效名
function showStatus(msg, ok = true, opts = {}) {
  const { toast = true, sound = null } = opts;
  const el = modalEl && modalEl.querySelector(".cpm-saving");
  if (el) {
    el.textContent = msg;
    el.className = ok ? "cpm-saving" : "cpm-error";
    clearTimeout(S.statusTimer);
    S.statusTimer = setTimeout(() => { el.textContent = ""; }, 2200);
  }
  if (toast) pushToast(msg, ok);
  if (sound) SFX.play(sound);
  else if (toast) SFX.play(ok ? "ok" : "error");
}

async function persist() {
  try {
    const resp = await api.fetchApi(API_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(S.data),
    });
    const r = await resp.json();
    showStatus(r && r.ok ? "已保存 ✓" : "保存失败", r && r.ok, { toast: false, sound: r && r.ok ? null : "error" });
    if (r && r.ok) syncAllCPMNodesDropdowns();
    updateFabCount();
  } catch (e) {
    showStatus("保存异常", false, { toast: true });
  }
}

function flashBtn(btn, mode = "copy") {
  if (!btn) return;
  const original = btn._origHtml || (btn._origHtml = btn.innerHTML);
  clearTimeout(btn._flashTimer);
  if (mode === "load") {
    btn.classList.add("is-loaded");
    btn.innerHTML = `${icon("check")}<span>已写入</span>`;
    btn._flashTimer = setTimeout(() => { btn.classList.remove("is-loaded"); btn.innerHTML = original; btn._origHtml = null; }, 1000);
  } else {
    btn.classList.add("copied");
    btn.innerHTML = btn.classList.contains("cpm-card-copy") ? `${icon("check")}<span>已复制</span>` : icon("check");
    btn._flashTimer = setTimeout(() => { btn.classList.remove("copied"); btn.innerHTML = original; btn._origHtml = null; }, 1100);
  }
}

async function copyText(text, label = "已复制到剪贴板", btn = null) {
  if (!text) { showStatus("内容为空，未复制", false); return false; }
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    ta.remove();
  }
  flashBtn(btn, "copy");
  showStatus(label, true, { sound: "ok" });
  return true;
}

/* ============================================================
 * 自定义节点：角色文本编码器（CPMCharacterTextEncode）
 * - 界面：上方多行文本框（text）+ 下方一条下拉条（角色下拉 + 完全提示/简单提示下拉）
 * - 规则：文本框里最多一个角色提示词，任何选择都是【覆盖】文本框
 * - 联动：点面板「完全提示/简单提示」→ 优先写入选中的该节点，否则写入最近写入/创建的节点；
 *         绝不自动新建节点，新建统一走顶部显眼的「新建CLIP编码器」按钮
 * ============================================================ */
const CPM_NODE_TYPE = "CPMCharacterTextEncode";
const CPM_NODE_MODES = ["完全提示", "简单提示"];
let cpmCreateSeq = 0;
let cpmCharsCache = [];        // 未打开过面板时，直接读接口拿角色列表给节点下拉用
let cpmPanelDataLoaded = false;

function getCharsForNode() {
  if (cpmPanelDataLoaded && S.data && Array.isArray(S.data.characters)) return S.data.characters;
  return cpmCharsCache;
}

async function refreshNodeChars() {
  if (cpmPanelDataLoaded) return;
  try {
    const resp = await api.fetchApi(API_PATH, { cache: "no-store" });
    const data = await resp.json();
    if (data && Array.isArray(data.characters)) {
      data.characters.forEach(migrateLegacyBlockNames);
      cpmCharsCache = data.characters;
    }
  } catch (_) {}
  syncAllCPMNodesDropdowns();
}

function writeNodeText(node, text) {
  if (!node || !node.widgets) return;
  const w = node.widgets.find((x) => x.name === "text");
  if (w) {
    w.value = text;
  }
  if (app.canvas && app.canvas.setDirty) app.canvas.setDirty(true, true);
}

function findCharBlockText(char, blockName) {
  const b = findCharBlock(char, blockName);
  return b ? (b.content || "") : null;
}

// 节点上的角色下拉（option value 用角色 id，避免重名角色串数据）
function fillCharSelectOptions(sel, keepValue) {
  const chars = getCharsForNode();
  const cur = keepValue !== undefined ? keepValue : sel.value;
  sel.innerHTML = "";
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = chars.length ? "选择角色…" : "（暂无角色）";
  sel.appendChild(ph);
  for (const c of chars) {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.name || "未命名";
    sel.appendChild(opt);
  }
  // 若已保存的值不在当前角色列表里（例如角色被改名/删除后重开工作流），补一个占位项保留它
  if (cur && !chars.some((c) => c.id === cur)) {
    const opt = document.createElement("option");
    opt.value = cur;
    opt.textContent = "（原角色已不在列表）";
    sel.appendChild(opt);
  }
  sel.value = cur || "";
}

function setupCPMNodeUI(node) {
  // 默认尺寸：比原生 CLIP 编码器大一点、宽扁一点
  if (node.size) node.size = [400, 280];
  node._cpmCreateSeq = ++cpmCreateSeq;

  const row = document.createElement("div");
  row.style.cssText = "display:flex;align-items:center;gap:6px;width:100%;padding:2px 4px;box-sizing:border-box;";

  const charSelect = document.createElement("select");
  charSelect.className = "cpm-node-sel cpm-node-sel-char";
  charSelect.style.cssText = "flex:1.3;min-width:0;height:26px;font-size:12px;border-radius:6px;padding:0 6px;cursor:pointer;background:#1e2860;color:#eef1ff;border:1px solid #4b5cb0;outline:none;";
  const modeSelect = document.createElement("select");
  modeSelect.className = "cpm-node-sel cpm-node-sel-mode";
  modeSelect.style.cssText = "flex:1;min-width:0;height:26px;font-size:12px;border-radius:6px;padding:0 6px;cursor:pointer;background:#1e2860;color:#74e6bc;border:1px solid #4b5cb0;outline:none;";
  row.title = "选择角色与「完全提示/简单提示」即覆盖上方文本框";

  for (const m of CPM_NODE_MODES) {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = m;
    modeSelect.appendChild(opt);
  }
  modeSelect.value = "完全提示";

  fillCharSelectOptions(charSelect);

  // 选择角色（或切换完全提示/简单提示）→ 覆盖写入文本框
  const applySelectionToText = () => {
    const cid = charSelect.value;
    const mode = modeSelect.value;
    if (!cid) return;
    const c = getCharsForNode().find((x) => x.id === cid);
    const content = findCharBlockText(c, mode);
    if (content === null) return; // 该角色没有这个块时不破坏文本框
    writeNodeText(node, content);
  };
  charSelect.addEventListener("change", applySelectionToText);
  modeSelect.addEventListener("change", applySelectionToText);

  // 下拉框点击时不要触发画布拖动节点，同时刷新一次角色列表保证与插件同步
  const stopProp = (e) => e.stopPropagation();
  for (const el of [row, charSelect, modeSelect]) {
    el.addEventListener("mousedown", stopProp);
    el.addEventListener("pointerdown", stopProp);
    el.addEventListener("dblclick", stopProp);
    el.addEventListener("keydown", (e) => { if (e.key !== "Escape") e.stopPropagation(); });
  }
  charSelect.addEventListener("mousedown", () => {
    if (!cpmPanelDataLoaded) refreshNodeChars();
    else fillCharSelectOptions(charSelect);
  }, true);

  row.appendChild(charSelect);
  row.appendChild(modeSelect);
  styleNodeSelects();

  const widget = node.addDOMWidget("cpm_selector_row", "CPMSelectorRow", row, {
    serialize: false,
    hideOnZoom: false,
    minNodeSize: [400, 220],
    getMinHeight: () => 34,
    getMaxHeight: () => 34,
  });
  widget.serialize = false;
  widget.options.serialize = false;

  // 对外暴露：同步下拉列表（工作流载入等场景）
  node._cpmSyncDropdowns = () => {
    fillCharSelectOptions(charSelect);
  };

  // 对外暴露：写入内容并同步两个下拉框的显示（供面板按钮调用）
  node._cpmApplyPrompt = (content, charId, blockName) => {
    if (charId && getCharsForNode().some((c) => c.id === charId)) {
      fillCharSelectOptions(charSelect, charId);
    }
    if (CPM_NODE_MODES.includes(blockName)) modeSelect.value = blockName;
    writeNodeText(node, content);
  };
}

function allCPMNodes() {
  if (!app.graph || !app.graph._nodes) return [];
  return app.graph._nodes.filter((n) => n.type === CPM_NODE_TYPE);
}

function syncAllCPMNodesDropdowns() {
  for (const n of allCPMNodes()) {
    if (typeof n._cpmSyncDropdowns === "function") n._cpmSyncDropdowns();
  }
}

// 计算当前屏幕正中间对应的画布坐标
function getScreenCenterPos(node) {
  const canvas = app.canvas;
  if (canvas && canvas.ds) {
    const el = canvas.canvas;
    const rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    const viewW = (rect && rect.width) || (el && el.clientWidth) || window.innerWidth || 1280;
    const viewH = (rect && rect.height) || (el && el.clientHeight) || window.innerHeight || 720;
    const sx = viewW / 2;
    const sy = viewH / 2;
    let center;
    if (typeof canvas.convertCanvasToOffset === "function") {
      center = canvas.convertCanvasToOffset([sx, sy]);
    } else if (typeof canvas.ds.convertCanvasToOffset === "function") {
      center = canvas.ds.convertCanvasToOffset([sx, sy]);
    } else {
      const scale = canvas.ds.scale || 1;
      const offset = canvas.ds.offset || [0, 0];
      center = [sx / scale - offset[0], sy / scale - offset[1]];
    }
    const w = (node.size && node.size[0]) || 400;
    const h = (node.size && node.size[1]) || 280;
    return [Math.round(center[0] - w / 2), Math.round(center[1] - h / 2)];
  }
  return null;
}

// 面板按钮入口：只嵌入到画布已有的自定义节点（选中优先，其次最近写入/创建），绝不自动新建节点
function loadToCustomNode(content, charId, blockName) {
  try {
    const nodes = allCPMNodes();
    let target = nodes.find((n) => n.is_selected);

    if (!target && nodes.length > 0) {
      target = nodes.reduce((best, n) => {
        const lw = n._cpmLastWrite || 0, blw = best._cpmLastWrite || 0;
        if (lw !== blw) return lw > blw ? n : best;
        return (n._cpmCreateSeq || 0) >= (best._cpmCreateSeq || 0) ? n : best;
      }, nodes[0]);
    }

    if (!target) {
      showStatus("画布上没有「角色文本编码器」，请先点击面板顶部「新建CLIP编码器」按钮创建", false);
      return false;
    }

    if (typeof target._cpmApplyPrompt === "function") {
      target._cpmApplyPrompt(content, charId, blockName);
    } else {
      writeNodeText(target, content);
    }
    target._cpmLastWrite = Date.now();

    touchRecentChar(charId);
    if (app.canvas && app.canvas.setDirty) app.canvas.setDirty(true, true);
    showStatus(`已写入「角色文本编码器」（${canonicalBlockName(blockName)}）`, true, { sound: "ok" });
    return true;
  } catch (e) {
    console.error("[CharacterPromptManager] 加载到自定义节点失败", e);
    showStatus("写入自定义节点失败", false);
    return false;
  }
}

// 顶部「新建CLIP编码器」按钮：在画布中央新建节点、选中它并关闭面板，方便立即连线
function createCpmNodeFromPanel() {
  try {
    if (!app.graph || typeof LiteGraph === "undefined" || !LiteGraph.createNode) {
      showStatus("LiteGraph 不可用，无法创建节点", false);
      return false;
    }
    const beforeCount = allCPMNodes().length;
    const node = LiteGraph.createNode(CPM_NODE_TYPE);
    if (!node) {
      showStatus("未找到自定义节点类型，请重启 ComfyUI 后重试", false);
      return false;
    }
    app.graph.add(node);
    if (node.size && (node.size[0] < 200 || node.size[1] < 100)) node.size = [400, 280];
    const pos = getScreenCenterPos(node);
    if (pos) {
      const stagger = beforeCount > 0 ? (beforeCount % 6) * 32 : 0;
      node.pos = [pos[0] + stagger, pos[1] + stagger];
    }
    node._cpmCreateSeq = ++cpmCreateSeq;
    if (app.canvas) {
      if (typeof app.canvas.selectNode === "function") {
        try { app.canvas.selectNode(node, false); } catch (_) { node.selected = true; }
      } else {
        node.selected = true;
      }
      if (app.canvas.setDirty) app.canvas.setDirty(true, true);
    }
    closeModal();
    SFX.play("ok");
    return true;
  } catch (e) {
    console.error("[CharacterPromptManager] 新建编码器节点失败", e);
    showStatus("新建编码器节点失败", false);
    return false;
  }
}

/* ============================================================
 * WeiLin 可视化 PromptUI 集成
 * 复用 WeiLin-ComfyUI-prompt-all-in-one 的全局 iframe（weilin_bg_box_global）：
 * postMessage('openWeiLinPrompt') 打开 → 监听 changeWeiLinPrompt 实时回写 → closeWeilinPromptBox 收尾
 * ============================================================ */

function findBlockGlobal(blockId) {
  for (const c of S.data.characters) {
    const b = c.blocks.find((x) => x.id === blockId);
    if (b) return { char: c, block: b };
  }
  return null;
}

function openWeilinEditor(blockId) {
  const iframeEle = document.getElementById("weilin_prompt_global_box");
  const ifreamBox = document.getElementById("weilin_bg_box_global");
  if (!iframeEle || !ifreamBox) {
    showStatus("未找到 WeiLin PromptUI，请确认 WeiLin 插件已安装启用", false);
    return;
  }
  const found = findBlockGlobal(blockId);
  if (!found) return;

  // 复刻 WeiLin 节点按钮的原始打开流程：自己生成 randomID 并写回 localStorage，
  // 这样 iframe 侧的 thisRandomId 与我们的 S.weilinEditing.randomID 一致，握手/回写/关闭都能对上。
  const randomID = (Math.random() + new Date().getTime()).toString(32).slice(0, 8);
  localStorage.setItem("weilin_prompt_randomid", randomID);
  localStorage.setItem("weilin_prompt_open_mode", "WeiLinPromptToString");
  S.weilinEditing = { randomID, charId: found.char.id, blockId };

  // 广播 openWeiLinPrompt（与节点按钮一致，遍历顶层窗口 + 命中 iframe）
  for (let i = 0; i < window.length; i++) {
    window[i].postMessage({
      handel: "openWeiLinPrompt",
      g_value: found.block.content || "",
      n_value: "",
      randomid: randomID,
      type: "prompt",
      nodeName: "WeiLinPromptToString",
    }, "*");
  }

  // 首次打开 / 主题变化时（重）加载 WeiLin iframe
  const ui_theme = localStorage.getItem("weilin_prompt_theme");
  try {
    const params = new URL(iframeEle.src);
    if (!iframeEle.src || params.searchParams.get("__theme") !== String(ui_theme)) {
      iframeEle.src = `./weilin/web_ui/index.html?type=prompt&refid=cpm&__theme=${ui_theme}`;
    }
  } catch (_) {
    iframeEle.src = `./weilin/web_ui/index.html?type=prompt&refid=cpm&__theme=${ui_theme}`;
  }

  // 显示 WeiLin 窗口（复刻其节点按钮的显示逻辑）
  const getIsWindowMode = localStorage.getItem("weilin_prompt_ui_is_window");
  const getBoxStatus = localStorage.getItem("weilin_prompt_box_status");
  const titleBar = ifreamBox.querySelector("#weilin_prompr_dragg_bar");
  const resizeHandle = ifreamBox.querySelector("#weilin_prompt_ddragg_resize_handle");
  const innerBox = document.getElementById("weilin_prompt_dragging_inner_shan_box");
  if (getIsWindowMode == "no") {
    if (getBoxStatus == "full") {
      iframeEle.style.minHeight = "100%";
      iframeEle.style.minWidth = "100%";
    } else {
      iframeEle.style.minHeight = "80%";
      iframeEle.style.minWidth = "80%";
    }
    ifreamBox.className = "weilin_bg_box";
    titleBar.style.display = "none";
    resizeHandle.style.display = "none";
    innerBox.style.display = "none";
    iframeEle.style.flex = "0";
    iframeEle.style.borderTopRightRadius = "10px";
    iframeEle.style.borderTopLeftRadius = "10px";
    ifreamBox.style.left = 0;
    ifreamBox.style.top = 0;
    ifreamBox.style.width = "100%";
    ifreamBox.style.height = "100%";
    ifreamBox.style.display = "flex";
  } else {
    if (ui_theme == "dark") {
      titleBar.style.backgroundColor = "#5d5d5d";
      innerBox.style.backgroundColor = "#082d4d";
    } else {
      titleBar.style.backgroundColor = "#f1f1f1";
      innerBox.style.backgroundColor = "#02b7fd";
    }
    ifreamBox.className = "weilin_draggable_window";
    iframeEle.style.minHeight = "100%";
    iframeEle.style.minWidth = "100%";
    iframeEle.style.flex = "1";
    iframeEle.style.borderTopRightRadius = "0px";
    iframeEle.style.borderTopLeftRadius = "0px";
    titleBar.style.display = "flex";
    resizeHandle.style.display = "block";
    ifreamBox.style.width = "80%";
    ifreamBox.style.height = "80%";
    ifreamBox.style.display = "flex";
    const divWidth = ifreamBox.offsetWidth;
    const divHeight = ifreamBox.offsetHeight;
    ifreamBox.style.left = (window.innerWidth - divWidth) / 2 + "px";
    ifreamBox.style.top = (window.innerHeight - divHeight) / 2 + "px";
  }

  // 关键：面板 z-index 高于 WeiLin 弹层，会盖住编辑器，故编辑期间隐藏面板本身
  hidePeek();
  closeOverlays();
  if (S._modalAnim) { try { S._modalAnim.cancel(); } catch (_) {} S._modalAnim = null; }
  delete modalEl.dataset.closing;
  modalEl.style.display = "none";
  fabEl.style.display = "none";
  S.weilinHiding = true;
  showStatus("WeiLin PromptUI 已打开，编辑会实时保存");
}

function onWeilinMessage(e) {
  const d = e.data;
  if (!d || !d.handel) return;
  const editing = S.weilinEditing;

  if (d.handel === "closeWeilinPromptBox") {
    // 收尾条件：randomid 对上，或我们确实隐藏了面板（兜底，防止状态错位导致窗口叉不掉）
    const ours = (editing && d.randomid === editing.randomID) || S.weilinHiding;
    if (!ours) return;
    if (editing) {
      clearTimeout(persistTimer);
      persist();
    }
    // WeiLin 协议：弹层由打开方负责隐藏
    const ifreamBox = document.getElementById("weilin_bg_box_global");
    if (ifreamBox) ifreamBox.style.display = "none";
    S.weilinEditing = null;
    S.weilinHiding = false;
    fabEl.style.display = "";
    delete modalEl.dataset.closing;
    modalEl.style.display = "flex";
    refresh();
    requestAnimationFrame(() => updateTabGlider(false));
    return;
  }

  if (!editing) return;

  if (d.handel === "changeWeiLinPrompt" && d.randomid === editing.randomID) {
    // 实时回写到块内容（节流保存）
    const found = findBlockGlobal(editing.blockId);
    if (found && typeof d.g_value === "string" && d.g_value !== found.block.content) {
      found.block.content = d.g_value;
      persistDebounced();
    }
  } else if (d.handel === "getWeilinPromptBox" && d.randomid === editing.randomID) {
    // iframe 加载完成后反查内容：回填当前块，兜底首次打开时 openWeiLinPrompt 消息丢失
    const found = findBlockGlobal(editing.blockId);
    if (found) {
      for (let i = 0; i < window.length; i++) {
        window[i].postMessage({
          handel: "responeseWeiLinPrompt",
          g_value: found.block.content || "",
          n_value: "",
          randomid: editing.randomID,
          type: "prompt",
          nodeName: "WeiLinPromptToString",
        }, "*");
      }
    }
  }
}

/* ============================================================
 * 视图渲染
 * ============================================================ */
function renderBodyForView() {
  if (S.view === "character") return renderCharacter();
  if (S.view === "fullprompts") return renderFullPrompts();
  if (S.view === "videoprompts") return renderVideoPrompts();
  if (S.view === "loraprompts") return renderLoraPrompts();
  return renderGroups();
}

function refresh() {
  hidePeek();
  closeCtxMenu();
  const stat = modalEl.querySelector(".cpm-stat");
  stat.textContent = `角色 ${S.data.characters.length} · 图片 ${S.data.fullPrompts.length} · 视频 ${S.data.videoPrompts.length} · LoRA ${S.data.loraPrompts.length}`;
  updateFabCount();

  const tabAction = S.view === "fullprompts" ? "tab-fullprompts"
    : S.view === "videoprompts" ? "tab-videoprompts"
    : S.view === "loraprompts" ? "tab-loraprompts"
    : (S.view === "character" || S.view === "characters") ? "tab-characters" : "tab-characters";
  const counts = {
    "tab-characters": S.data.characters.length,
    "tab-fullprompts": S.data.fullPrompts.length,
    "tab-videoprompts": S.data.videoPrompts.length,
    "tab-loraprompts": S.data.loraPrompts.length,
  };
  const meta = {
    "tab-characters": ["user", "角色提示词"],
    "tab-fullprompts": ["doc", "图片提示词"],
    "tab-videoprompts": ["video", "视频提示词"],
    "tab-loraprompts": ["tag", "lora触发词"],
  };
  modalEl.querySelectorAll(".cpm-tab").forEach((t) => {
    const a = t.dataset.action;
    t.classList.toggle("active", a === tabAction);
    const m = meta[a];
    if (m && t.dataset.count !== String(counts[a])) {
      t.dataset.count = String(counts[a]);
      t.innerHTML = `${icon(m[0])}<span>${m[1]}</span><span class="cpm-tab-count">${counts[a]}</span>`;
    }
  });

  const prevView = bodyEl.dataset.view || S.view;
  const curScrollEl = bodyEl.querySelector(".cpm-scroll");
  if (curScrollEl) S.scrollTops[prevView] = curScrollEl.scrollTop;

  bodyEl.innerHTML = renderBodyForView();
  bodyEl.dataset.view = S.view;

  const nextScroll = bodyEl.querySelector(".cpm-scroll");
  const savedTop = S.scrollTops[S.view] || 0;
  if (nextScroll && savedTop > 0) nextScroll.scrollTop = savedTop;

  updateTabGlider(true);
  updateToolbarMeta();
}

// 搜索/筛选/排序时只刷新结果容器，不重建工具栏，搜索框光标不丢失。
function refreshScrollOnly() {
  hidePeek();
  const scrollEl = bodyEl.querySelector(".cpm-scroll");
  if (!scrollEl) { refresh(); return; }
  const keepTop = scrollEl.scrollTop;
  let inner = "";
  if (S.view === "characters") {
    inner = groupsInner();
  } else if (S.view === "fullprompts" || S.view === "videoprompts" || S.view === "loraprompts") {
    inner = promptBoardInner(S.view === "fullprompts" ? "fp" : S.view === "videoprompts" ? "vp" : "lp");
  } else {
    refresh(); return;
  }
  scrollEl.innerHTML = inner;
  scrollEl.scrollTop = keepTop;
  updateToolbarMeta();
}

function updateToolbarMeta() {
  if (!modalEl) return;
  const kw = currentSearchValue().trim().toLowerCase();
  const clearBtn = modalEl.querySelector(".cpm-search-clear");
  if (clearBtn) clearBtn.hidden = !kw;
  const hint = modalEl.querySelector(".cpm-match-hint");
  if (!hint) return;
  const favOn = currentFavOnly();
  if (!kw && !favOn) { hint.textContent = ""; return; }
  let matched = 0, total = 0;
  if (S.view === "characters") {
    total = S.data.characters.length;
    matched = S.data.characters.filter((c) => charMatches(c, kw)).length;
  } else if (S.view === "fullprompts" || S.view === "videoprompts" || S.view === "loraprompts") {
    const kind = S.view === "fullprompts" ? "fp" : S.view === "videoprompts" ? "vp" : "lp";
    total = PROMPT_KINDS[kind].prompts().length;
    matched = PROMPT_KINDS[kind].prompts().filter((f) => promptMatches(f, kw, kind)).length;
  }
  hint.textContent = `显示 ${matched}/${total}`;
}

function currentSearchValue() {
  if (S.view === "fullprompts") return S.searchFp;
  if (S.view === "videoprompts") return S.searchVp;
  if (S.view === "loraprompts") return S.searchLp;
  return S.searchChar;
}
function currentFavOnly() {
  if (S.view === "fullprompts") return S.favOnly.fp;
  if (S.view === "videoprompts") return S.favOnly.vp;
  if (S.view === "loraprompts") return S.favOnly.lp;
  return S.favOnly.char;
}

function searchWrapHtml(kind, val, placeholder) {
  return `<div class="cpm-search-wrap">${icon("search")}<input class="cpm-search" placeholder="${esc(placeholder)}" data-search="${kind}" value="${esc(val)}" autocomplete="off">
    <button class="cpm-search-clear" data-action="clear-search" title="清空搜索" ${val ? "" : "hidden"}>${icon("close")}</button><span class="cpm-kbd">/</span></div>`;
}

function charMatches(c, kw) {
  if (S.favOnly.char && !isFav(c.id)) return false;
  if (kw === "") return true;
  return String(c.name || "").toLowerCase().includes(kw)
    || String(c.note || "").toLowerCase().includes(kw)
    || String(c.lora || "").toLowerCase().includes(kw)
    || c.blocks.some((b) => String(b.name || "").toLowerCase().includes(kw) || String(b.content || "").toLowerCase().includes(kw));
}

function shortCharName(c) {
  let n = String(c.name || "").trim();
  const z = c.zone ? findZone(c.zone) : null;
  if (z && z.name && n.startsWith(z.name) && n.length > z.name.length) return n.slice(z.name.length).trim();
  return n;
}

function renderCharCard(c) {
  const zColor = zoneColorOf(c.zone, "char");
  const zObj = c.zone ? findZone(c.zone) : null;
  const disp = shortCharName(c) || String(c.name || "").trim();
  const fullPrompt = findCharBlockText(c, "完全提示");
  const fallbackBlock = c.blocks.find((b) => String(b.content || "").trim());
  const previewSrc = (fullPrompt && fullPrompt.trim()) ? fullPrompt : (fallbackBlock ? fallbackBlock.content : (c.note || ""));
  const snippet = previewSrc.replace(/\s+/g, " ").trim().slice(0, 220);
  const hue = hashHue(shortCharName(c) || c.id);
  const fav = isFav(c.id);
  return `
    <div class="cpm-charcard" draggable="true" data-char="${esc(c.id)}" style="--gc:${esc(zColor)};--ah:${hue}" title="${esc(c.name || "未命名角色")} · 点击进详情，拖动归组，悬停速览提示词">
      <div class="cpm-char-top">
        <div class="cpm-avatar">${esc(charMonogram(c))}</div>
        <div class="cpm-card-head">
          <div class="cpm-card-title">${disp ? esc(disp) : '<span class="cpm-name-hint">未命名角色</span>'}</div>
          <div class="cpm-card-sub"><i style="background:${esc(zColor)}"></i>${esc(zObj ? zObj.name : "未分组")} · ${c.blocks.length} 块</div>
        </div>
        <button class="cpm-star ${fav ? "on" : ""}" data-action="fav-char" data-id="${esc(c.id)}" title="${fav ? "取消收藏" : "收藏置顶/快捷筛选"}">${icon("star")}</button>
        <button class="cpm-card-del" data-action="del-char-inline" data-id="${esc(c.id)}" title="删除角色">${icon("trash")}</button>
      </div>
      ${snippet
        ? `<div class="cpm-card-preview">${esc(snippet)}</div>`
        : `<div class="cpm-card-preview empty">尚未填写提示词，点击卡片进入编辑</div>`}
      ${c.lora && c.lora.trim() ? `<button class="cpm-card-lora-chip" data-action="copy-char-lora" data-id="${esc(c.id)}" title="复制 LoRA 触发词：${esc(c.lora)}"><span>LoRA · ${esc(c.lora.slice(0, 26))}</span>${icon("copy")}</button>` : ""}
      <div class="cpm-card-actions">
        <button class="cpm-quick load" data-action="load-char-block" data-id="${esc(c.id)}" data-block-name="完全提示" title="写入画布已有的「角色文本编码器」（不会自动新建节点）">${icon("bolt")}完全提示</button>
        <button class="cpm-quick load" data-action="load-char-block" data-id="${esc(c.id)}" data-block-name="简单提示" title="写入画布已有的「角色文本编码器」（不会自动新建节点）">${icon("bolt")}简单提示</button>
        <button class="cpm-ibtn copy cpm-card-copy" data-action="copy-char-block" data-id="${esc(c.id)}" data-block-name="完全提示" title="复制「完全提示」提示词到剪贴板">${icon("copy")}<span>复制完全提示</span></button>
        <button class="cpm-ibtn copy cpm-card-copy" data-action="copy-char-block" data-id="${esc(c.id)}" data-block-name="简单提示" title="复制「简单提示」提示词到剪贴板">${icon("copy")}<span>复制简单提示</span></button>
      </div>
    </div>`;
}

function renderGroupBody(zid, kw) {
  const chars = charsIn(zid).filter((c) => charMatches(c, kw));
  if (chars.length === 0) {
    const filtering = kw !== "" || S.favOnly.char;
    return `<div class="cpm-drop-empty">${filtering ? "没有匹配的角色" : "拖入角色到此处"}</div>`;
  }
  return chars.map(renderCharCard).join("");
}

function renderGroup(z, kw) {
  const count = zoneCount(z.id);
  const folded = isZoneFolded("c", z.id);
  const visible = charsIn(z.id).filter((c) => charMatches(c, kw));
  let body;
  if (folded) {
    body = `<div class="cpm-group-body cpm-fold-chips">${visible.map((c) => `<button class="cpm-fold-chip" draggable="true" data-char="${esc(c.id)}" data-action="open-char" data-id="${esc(c.id)}" title="打开 ${esc(c.name || "未命名")}（可拖动调整顺序/跨区移动，右键更多操作）">${esc(shortCharName(c) || c.name || "未命名")}</button>`).join("") || '<div class="cpm-drop-empty">无匹配角色</div>'}</div>`;
  } else {
    body = `<div class="cpm-group-body">${renderGroupBody(z.id, kw)}</div>`;
  }
  return `
    <div class="cpm-group ${folded ? "folded" : ""}" style="--gc:${esc(z.color)}" data-drop="${esc(z.id)}">
      <div class="cpm-group-h" draggable="true" data-zone-header="${esc(z.id)}" title="按住标题栏空白处拖动可调整「区」的顺序；点击名称重命名">
        <button class="cpm-zone-fold" data-action="toggle-zone-fold" data-kind="c" data-id="${esc(z.id)}" title="${folded ? "展开分组" : "折叠为紧凑索引"}">${icon("chevron")}</button>
        <button class="cpm-zone-dot" data-action="cycle-zone-color" data-id="${esc(z.id)}" title="切换分组颜色"></button>
        <span class="cpm-zone-name" data-action="edit-zone" data-id="${esc(z.id)}" title="点击重命名">${esc(z.name)}</span>
        <span class="cpm-zone-count">${kw || S.favOnly.char ? `${visible.length}/${count}` : count}</span>
        <span class="cpm-group-h-spacer"></span>
        <button class="cpm-ibtn" data-action="add-char" data-id="${esc(z.id)}" title="在此区新建角色">${icon("plus")}</button>
        <button class="cpm-ibtn danger" data-action="del-zone" data-id="${esc(z.id)}" title="删除分组">${icon("trash")}</button>
      </div>
      ${body}
    </div>`;
}

function groupsInner() {
  const kw = S.searchChar.trim().toLowerCase();
  if (S.data.characters.length === 0 && S.data.zones.length === 0) {
    return `<div class="cpm-empty">${icon("user")}
      <div>先「新增区」划分区域，或「新增角色」创建角色；角色卡片可拖进任意区，悬停卡片可速览提示词</div></div>`;
  }
  const groups = sortedZonesForBoard().map((z) => renderGroup(z, kw)).join("");
  const ungroupedVisible = charsIn(null).filter((c) => charMatches(c, kw));
  const ungroupedFolded = isZoneFolded("c", null);
  const ungroupedBody = ungroupedFolded
    ? `<div class="cpm-group-body cpm-fold-chips">${ungroupedVisible.map((c) => `<button class="cpm-fold-chip" draggable="true" data-char="${esc(c.id)}" data-action="open-char" data-id="${esc(c.id)}" title="打开 ${esc(c.name || "未命名")}（可拖动调整顺序/跨区移动，右键更多操作）">${esc(shortCharName(c) || c.name || "未命名")}</button>`).join("") || '<div class="cpm-drop-empty">无匹配角色</div>'}</div>`
    : `<div class="cpm-group-body">${renderGroupBody(null, kw)}</div>`;
  const ungrouped = `
    <div class="cpm-group ungrouped ${ungroupedFolded ? "folded" : ""}" data-drop="">
      <div class="cpm-group-h">
        <button class="cpm-zone-fold" data-action="toggle-zone-fold" data-kind="c" data-id="" title="${ungroupedFolded ? "展开" : "折叠"}">${icon("chevron")}</button>
        <span class="cpm-zone-dot" style="background:#5b6478;box-shadow:none;cursor:default"></span>
        <span class="cpm-zone-name" style="cursor:default">未分组</span>
        <span class="cpm-zone-count">${zoneCount(null)}</span>
        <span class="cpm-group-h-spacer"></span>
      </div>
      ${ungroupedBody}
    </div>`;
  return `<div class="cpm-groups">${groups}${ungrouped}</div>`;
}

function renderGroups() {
  const sortOpts = [["name", "按名称排序"], ["recent", "最近使用优先"], ["fav", "收藏优先"], ["custom", "自定义排序"]]
    .map(([v, l]) => `<option value="${v}" ${S.prefs.sortChar === v ? "selected" : ""}>${l}</option>`).join("");
  const toolbar = `
    <div class="cpm-toolbar">
      ${searchWrapHtml("char", S.searchChar, "搜索角色名 / 提示词内容 / LoRA…")}
      <button class="cpm-chip ${S.favOnly.char ? "active" : ""}" data-action="toggle-fav-filter" title="只看已收藏的角色">${icon("star")}收藏</button>
      <select class="cpm-select" data-select="sort-char" title="排序方式（自定义模式下可拖动调整区和角色卡位置）">${sortOpts}</select>
      <span class="cpm-match-hint"></span>
      <button class="cpm-btn outline" data-action="add-zone">${icon("frame")}新增区</button>
      <button class="cpm-btn" data-action="add-char">${icon("plus")}新增角色</button>
    </div>`;
  return toolbar + `<div class="cpm-scroll">${groupsInner()}</div>`;
}

function renderCharacter() {
  const c = currentChar();
  if (!c) { S.view = "characters"; return renderGroups(); }
  const zColor = zoneColorOf(c.zone, "char");
  const hue = hashHue(shortCharName(c) || c.id);
  const zoneOptions = [`<option value="">未分组</option>`]
    .concat(sortedByName(S.data.zones).map((z) => `<option value="${esc(z.id)}" ${c.zone === z.id ? "selected" : ""}>${esc(z.name)}</option>`)).join("");
  // 完全提示/简单提示优先排前，其余按名称
  const orderedBlocks = [...c.blocks].sort((a, b) => {
    const pri = (n) => canonicalBlockName(n) === "完全提示" ? 0 : canonicalBlockName(n) === "简单提示" ? 1 : 2;
    const d = pri(a.name) - pri(b.name);
    return d || compareNamed(a, b);
  });
  const blocks = orderedBlocks.map((b) => {
    const cname = canonicalBlockName(b.name);
    const isMain = cname === "完全提示" || cname === "简单提示";
    return `
    <div class="cpm-block" data-block-card="${esc(b.id)}">
      <div class="cpm-block-h">
        <span class="cpm-block-dot" style="--gc:${esc(cname === "完全提示" ? "#e7b45c" : cname === "简单提示" ? "#4cc9f0" : zColor)}"></span>
        <span class="cpm-block-name" title="${esc(b.name)}">${esc(b.name)}</span>
        <span class="cpm-block-tag" data-tag-count="${esc(b.id)}">${tagCount(b.content)} 词</span>
        <div class="cpm-block-tools">
          <button class="cpm-ibtn" style="color:#3fd3a3" data-action="load-block" data-id="${esc(b.id)}" title="写入画布已有的「角色文本编码器」节点${isMain ? "（不会自动新建）" : "（自定义块不同步模式下拉，不会自动新建）"}">${icon("bolt")}</button>
          <button class="cpm-wbtn" data-action="weilin-block" data-id="${esc(b.id)}" title="用 WeiLin 可视化 PromptUI 编辑">W</button>
          <button class="cpm-ibtn copy" data-action="copy-block" data-id="${esc(b.id)}" title="复制提示词">${icon("copy")}</button>
          <button class="cpm-ibtn" data-action="edit-block" data-id="${esc(b.id)}" title="编辑块名与内容">${icon("edit")}</button>
          <button class="cpm-ibtn danger" data-action="del-block" data-id="${esc(b.id)}" title="删除块">${icon("trash")}</button>
        </div>
      </div>
      <div class="cpm-block-content" contenteditable="true" spellcheck="false" data-block-edit="${esc(b.id)}" title="点击任意位置直接输入">${esc(b.content)}</div>
      <div class="cpm-block-foot"><span data-count-text="${esc(b.id)}">${tagCount(b.content)} 个标签 · ${String(b.content || "").length} 字符</span><span>就地编辑 · 自动保存</span></div>
    </div>`;
  }).join("");

  return `
    <div class="cpm-crumb">
      <button class="cpm-back" data-action="back-chars">${icon("back")}返回</button>
      <div class="cpm-avatar lg" style="--ah:${hue}">${esc(charMonogram(c))}</div>
      <h2 class="cpm-charname" contenteditable="true" spellcheck="false" data-char-name="1" title="点击输入角色名字">${esc(c.name)}</h2>
      <select class="cpm-select" data-change="char-zone" title="调整所属分组" style="height:32px">${zoneOptions}</select>
      <button class="cpm-quick load" data-action="load-char-block" data-id="${esc(c.id)}" data-block-name="完全提示" title="写入画布已有的「角色文本编码器」（不会自动新建节点）">完全提示</button>
      <button class="cpm-quick load" data-action="load-char-block" data-id="${esc(c.id)}" data-block-name="简单提示" title="写入画布已有的「角色文本编码器」（不会自动新建节点）">简单提示</button>
      <span style="flex:1"></span>
      <button class="cpm-ibtn" data-action="edit-char" title="重命名角色">${icon("edit")}</button>
      <button class="cpm-ibtn danger" data-action="del-char" title="删除角色">${icon("trash")}</button>
    </div>
    <div class="cpm-detail-meta">
      <div class="cpm-meta-field"><label>备注</label><input class="cpm-meta-input" data-char-note="1" value="${esc(c.note || "")}" placeholder="服装特征 / 出处 / 备注（可留空）…" spellcheck="false"></div>
      <div class="cpm-meta-field"><label>LoRA</label><input class="cpm-meta-input" data-char-lora="1" value="${esc(c.lora || "")}" placeholder="LoRA 触发词或 &lt;lora:…&gt; 权重串（自动保存）…" spellcheck="false"><button class="cpm-ibtn copy" data-action="copy-char-lora" data-id="${esc(c.id)}" title="复制 LoRA 触发词">${icon("copy")}</button></div>
    </div>
    <div class="cpm-detail-bar"><button class="cpm-btn" data-action="add-block">${icon("plus")}新增提示词块</button><span class="spacer"></span><span class="cpm-match-hint">共 ${c.blocks.length} 个块 · 完全提示/简单提示写入已有编码器，新建请点顶部「新建CLIP编码器」</span></div>
    <div class="cpm-scroll"><div class="cpm-blocks">${blocks || `<div class="cpm-empty">${icon("doc")}<div>该角色还没有提示词块</div></div>`}</div></div>`;
}

function promptMatches(f, kw, kind) {
  if (S.favOnly[kind] && !isFav(favKeyForPrompt(kind, f.id))) return false;
  if (kw === "") return true;
  return String(f.name || "").toLowerCase().includes(kw)
    || String(f.content || "").toLowerCase().includes(kw)
    || String(f.negative || "").toLowerCase().includes(kw);
}
function fpMatches(f, kw) { return promptMatches(f, kw, "fp"); }

// 三类提示词页签的配置：前缀、标签、图标、数据字段。
const PROMPT_KINDS = {
  fp: { prefix: "fp", label: "图片提示词", icon: "doc", prompts: () => S.data.fullPrompts, zones: () => S.data.fullPromptZones, inZone: fpsIn, search: () => S.searchFp, setSearch: (v) => { S.searchFp = v; } },
  vp: { prefix: "vp", label: "视频提示词", icon: "video", prompts: () => S.data.videoPrompts, zones: () => S.data.videoPromptZones, inZone: vpsIn, search: () => S.searchVp, setSearch: (v) => { S.searchVp = v; } },
  lp: { prefix: "lp", label: "lora触发词", icon: "tag", prompts: () => S.data.loraPrompts, zones: () => S.data.loraPromptZones, inZone: lpsIn, search: () => S.searchLp, setSearch: (v) => { S.searchLp = v; } },
};

// 通用提示词卡片渲染：kind 为 "fp"（图片）/ "vp"（视频）/ "lp"（lora触发词）。
// 空负面提示词默认收起成一行「+ 添加负面提示词」，把正文空间让给正面提示词。
function renderPromptCard(f, kind) {
  const P = PROMPT_KINDS[kind].prefix;
  const zColor = zoneColorOf(f.zone, kind);
  const zObj = f.zone ? PROMPT_KINDS[kind].zones().find((z) => z.id === f.zone) : null;
  const negVal = f.negative || "";
  const negCollapsed = negVal.trim() === "" && !S.negOpen.has(`${P}:${f.id}`);
  const fav = isFav(favKeyForPrompt(kind, f.id));
  return `
    <div class="cpm-fp" data-${P}="${esc(f.id)}" style="--gc:${esc(zColor)}">
      <div class="cpm-fp-h" draggable="true" title="拖动标题栏归组；标题与正/负面提示词可直接编辑">
        <span class="cpm-fp-dot"></span>
        <span class="cpm-fp-name" contenteditable="true" spellcheck="false" data-${P}-name="${esc(f.id)}" title="可选标题">${esc(f.name)}</span>
        <button class="cpm-star ${fav ? "on" : ""}" data-action="fav-prompt" data-kind="${P}" data-id="${esc(f.id)}" title="${fav ? "取消收藏" : "收藏此提示词"}">${icon("star")}</button>
        <button class="cpm-ibtn" data-action="expand-${P}" data-id="${esc(f.id)}" title="放大专注编辑（大窗口编辑正/负面）">${icon("expand")}</button>
        <button class="cpm-ibtn copy" data-action="copy-${P}" data-id="${esc(f.id)}" title="复制正面提示词">${icon("copy")}</button>
        <button class="cpm-ibtn danger" data-action="del-${P}" data-id="${esc(f.id)}" title="删除">${icon("trash")}</button>
      </div>
      <div class="cpm-fp-sections">
        <section class="cpm-fp-part positive">
          <div class="cpm-fp-part-label"><span class="cpm-fp-part-label-left"><i class="dot"></i>正面提示词</span><span class="cpm-fp-live" data-live-count="${P}:${f.id}">${tagCount(f.content)} 词</span></div>
          <div class="cpm-fp-part-content" contenteditable="true" spellcheck="false" data-${P}-content="${esc(f.id)}" title="点击输入正面提示词">${esc(f.content)}</div>
        </section>
        <section class="cpm-fp-part negative ${negCollapsed ? "collapsed" : ""}" data-neg-part="${P}:${f.id}" data-kind="${P}" data-id="${esc(f.id)}" ${negCollapsed ? `data-action="expand-neg" data-kind="${P}" data-id="${esc(f.id)}" title="点击展开并填写负面提示词"` : ""}>
          <div class="cpm-fp-part-label">
            <span class="cpm-fp-part-label-left"><i class="dot"></i><span class="cpm-neg-title">${negCollapsed ? "负面提示词（空）" : "负面提示词"}</span></span>
            <span class="cpm-neg-add-hint">+ 点击添加</span>
            <span class="cpm-fp-neg-tools">
              <button class="cpm-ibtn cpm-fp-part-copy" data-action="collapse-neg" data-kind="${P}" data-id="${esc(f.id)}" title="收起负面栏（清空内容后自动收起）">${icon("chevron")}</button>
              <button class="cpm-ibtn copy cpm-fp-part-copy" data-action="copy-${P}-negative" data-id="${esc(f.id)}" title="复制负面提示词">${icon("copy")}</button>
            </span>
          </div>
          <div class="cpm-fp-part-content" contenteditable="true" spellcheck="false" data-${P}-negative="${esc(f.id)}" title="点击输入负面提示词">${esc(negVal)}</div>
        </section>
      </div>
      <div class="cpm-fp-foot"><span data-card-stats="${P}:${f.id}">${tagCount(f.content)} 标签 · ${String(f.content || "").length} 字符</span><span class="cpm-fp-zone-chip">${esc(zObj ? zObj.name : "未分组")}</span></div>
    </div>`;
}

function renderPromptZone(z, kw, kind) {
  const cfg = PROMPT_KINDS[kind];
  const P = cfg.prefix;
  const all = cfg.inZone(z.id);
  const items = favSorted(all.filter((f) => promptMatches(f, kw, kind)), P);
  if ((kw || S.favOnly[kind]) && items.length === 0) return "";
  const columns = Math.min(3, Math.max(1, items.length));
  const folded = isZoneFolded(P, z.id);
  const bodyHtml = folded
    ? `<div class="cpm-fp-zone-body" style="display:flex;flex-wrap:wrap;gap:6px">${items.map((f) => `<button class="cpm-fold-chip" style="--gc:${esc(z.color)}" data-action="expand-${P}" data-id="${esc(f.id)}" title="点击放大编辑">${esc(f.name || "无标题提示词")}</button>`).join("") || '<div class="cpm-drop-empty">拖入提示词到此处</div>'}</div>`
    : `<div class="cpm-fp-zone-body">${items.map((f) => renderPromptCard(f, kind)).join("") || '<div class="cpm-drop-empty">拖入提示词到此处</div>'}</div>`;
  return `
    <section class="cpm-fp-zone ${folded ? "folded" : ""}" style="--gc:${esc(z.color)};--fp-span:${folded ? 3 : columns};--fp-columns:${columns}" data-${P}-drop="${esc(z.id)}">
      <div class="cpm-fp-zone-h">
        <button class="cpm-zone-fold" data-action="toggle-zone-fold" data-kind="${P}" data-id="${esc(z.id)}" title="${folded ? "展开区" : "折叠区（折叠后点击标签可放大编辑）"}">${icon("chevron")}</button>
        <button class="cpm-zone-dot" data-action="cycle-${P}-zone-color" data-id="${esc(z.id)}" title="切换颜色"></button>
        <span class="cpm-zone-name" data-action="edit-${P}-zone" data-id="${esc(z.id)}" title="点击重命名">${esc(z.name)}</span>
        <span class="cpm-zone-count">${kw || S.favOnly[kind] ? `${items.length}/${all.length}` : all.length}</span>
        <span class="cpm-group-h-spacer"></span>
        <button class="cpm-ibtn" data-action="add-${P}" data-id="${esc(z.id)}" title="在此区新建提示词">${icon("plus")}</button>
        <button class="cpm-ibtn danger" data-action="del-${P}-zone" data-id="${esc(z.id)}" title="删除区">${icon("trash")}</button>
      </div>
      ${bodyHtml}
    </section>`;
}

function promptBoardInner(kind) {
  const cfg = PROMPT_KINDS[kind];
  const P = cfg.prefix;
  const prompts = cfg.prompts();
  const zones = cfg.zones();
  const kw = cfg.search().trim().toLowerCase();
  if (prompts.length === 0 && zones.length === 0) {
    return `<div class="cpm-empty">${icon(cfg.icon)}
      <div>点击「新增提示词」直接编辑，标题可留空；点击「新增区」后可拖动提示词归组</div></div>`;
  }

  const zoneHtml = sortedByName(zones).map((z) => renderPromptZone(z, kw, kind)).join("");
  const ungrouped = favSorted(cfg.inZone(null).filter((f) => promptMatches(f, kw, kind)), P);
  const visibleCount = prompts.filter((f) => promptMatches(f, kw, kind)).length;
  if ((kw || S.favOnly[kind]) && visibleCount === 0) {
    return `<div class="cpm-empty">${icon(cfg.icon)}<div>没有匹配的提示词（可清除搜索或关闭「收藏」筛选）</div></div>`;
  }
  const singles = ungrouped.map((f) => `
    <div class="cpm-fp-slot" data-${P}-drop="">${renderPromptCard(f, kind)}</div>`).join("");
  const emptyUngrouped = !kw && ungrouped.length === 0
    ? `<div class="cpm-fp-slot" data-${P}-drop=""><div class="cpm-fp-drop-empty">未分组<br>拖到这里移出区</div></div>` : "";
  return `<div class="cpm-fp-grid">${zoneHtml}${singles}${emptyUngrouped}</div>`;
}

function renderPromptBoard(kind) {
  const cfg = PROMPT_KINDS[kind];
  const P = cfg.prefix;
  const searchKey = cfg.search();
  const toolbar = `
    <div class="cpm-toolbar">
      ${searchWrapHtml(P, searchKey, `搜索${cfg.label}标题 / 正负面内容…`)}
      <button class="cpm-chip ${S.favOnly[kind] ? "active" : ""}" data-action="toggle-fav-filter" title="只看收藏的提示词">${icon("star")}收藏</button>
      <span class="cpm-match-hint"></span>
      <button class="cpm-btn outline" data-action="add-${P}-zone">${icon("frame")}新增区</button>
      <button class="cpm-btn" data-action="add-${P}">${icon("plus")}新增提示词</button>
    </div>`;
  return toolbar + `<div class="cpm-scroll">${promptBoardInner(kind)}</div>`;
}

function renderFullPrompts() {
  return renderPromptBoard("fp");
}

function renderVideoPrompts() {
  return renderPromptBoard("vp");
}

function renderLoraPrompts() {
  return renderPromptBoard("lp");
}

/* ============================================================
 * 拖放（角色 → 组，自动排版）
 * ============================================================ */
function onDragStart(e) {
  hidePeek();

  // 区标题栏拖动：调整「区」之间的顺序
  const zoneHeader = e.target.closest(".cpm-group-h[data-zone-header]");
  if (zoneHeader) {
    if (e.target.closest("button")) { e.preventDefault(); return; } // 折叠/新建/删除/色点按钮不触发拖动
    dragZoneId = zoneHeader.dataset.zoneHeader;
    dragCharId = null;
    dragPromptKind = null;
    dragPromptId = null;
    const groupEl = zoneHeader.closest(".cpm-group");
    if (groupEl) groupEl.classList.add("cpm-zone-dragging");
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", "zone:" + dragZoneId); } catch (_) {}
    }
    return;
  }

  const fpHeader = e.target.closest(".cpm-fp-h[draggable='true']");
  if (fpHeader) {
    const card = fpHeader.closest("[data-fp],[data-vp],[data-lp]");
    if (!card) return;
    if (card.hasAttribute("data-vp")) { dragPromptKind = "vp"; dragPromptId = card.dataset.vp; }
    else if (card.hasAttribute("data-lp")) { dragPromptKind = "lp"; dragPromptId = card.dataset.lp; }
    else { dragPromptKind = "fp"; dragPromptId = card.dataset.fp; }
    dragCharId = null;
    dragZoneId = null;
    card.classList.add("dragging");
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", dragPromptId); } catch (_) {}
    }
    return;
  }

  const card = e.target.closest('.cpm-charcard[data-char], .cpm-fold-chip[data-char]');
  if (!card) return;
  dragCharId = card.dataset.char;
  dragZoneId = null;
  dragPromptKind = null;
  dragPromptId = null;
  card.classList.add("dragging");
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", dragCharId); } catch (_) {}
  }
}

function clearDragIndicators() {
  modalEl.querySelectorAll(".cpm-charcard.drop-before, .cpm-charcard.drop-after, .cpm-fold-chip.drop-before, .cpm-fold-chip.drop-after").forEach((el) => el.classList.remove("drop-before", "drop-after"));
  modalEl.querySelectorAll(".cpm-group.cpm-zone-drop, .cpm-group.cpm-zone-dragging").forEach((el) => el.classList.remove("cpm-zone-drop", "cpm-zone-dragging"));
}

function clearDragState() {
  dragCharId = null;
  dragZoneId = null;
  dragPromptKind = null;
  dragPromptId = null;
  clearDragIndicators();
  modalEl.querySelectorAll(".cpm-charcard.dragging, .cpm-fold-chip.dragging, .cpm-fp.dragging").forEach((el) => el.classList.remove("dragging"));
  modalEl.querySelectorAll(".cpm-group-body.drag-over, [data-fp-drop].drag-over, [data-vp-drop].drag-over, [data-lp-drop].drag-over").forEach((el) => el.classList.remove("drag-over"));
}

function onDragEnd() {
  clearDragState();
}

const PROMPT_DROP_SEL = "[data-fp-drop],[data-vp-drop],[data-lp-drop]";

function onDragOver(e) {
  if (dragZoneId) {
    clearDragIndicators();
    const group = e.target.closest(".cpm-group[data-drop]");
    if (!group || group.dataset.drop === "" || group.dataset.drop === dragZoneId) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    group.classList.add("cpm-zone-drop");
    return;
  }
  if (dragCharId) {
    const group = e.target.closest(".cpm-group[data-drop]");
    const body = e.target.closest(".cpm-group-body");
    const target = body || group;
    if (!target) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    modalEl.querySelectorAll(".cpm-group-body.drag-over").forEach((el) => { if (el !== target) el.classList.remove("drag-over"); });
    if (body) body.classList.add("drag-over");
    clearDragIndicators();
    const cardEl = e.target.closest('.cpm-charcard[data-char], .cpm-fold-chip[data-char]');
    if (cardEl && cardEl.dataset.char !== dragCharId) {
      const rect = cardEl.getBoundingClientRect();
      const before = e.clientX < rect.left + rect.width / 2;
      cardEl.classList.add(before ? "drop-before" : "drop-after");
    }
    return;
  }
  if (dragPromptId) {
    const target = e.target.closest(PROMPT_DROP_SEL);
    if (!target) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    modalEl.querySelectorAll("[data-fp-drop].drag-over, [data-vp-drop].drag-over, [data-lp-drop].drag-over").forEach((el) => {
      if (el !== target) el.classList.remove("drag-over");
    });
    target.classList.add("drag-over");
  }
}

function onDragLeave(e) {
  if (dragZoneId) {
    const group = e.target.closest(".cpm-group[data-drop]");
    if (group && !group.contains(e.relatedTarget)) group.classList.remove("cpm-zone-drop");
    return;
  }
  const target = dragCharId ? e.target.closest(".cpm-group-body")
    : dragPromptId ? e.target.closest(PROMPT_DROP_SEL) : null;
  if (target && !target.contains(e.relatedTarget)) {
    target.classList.remove("drag-over");
    if (dragCharId) clearDragIndicators();
  }
}

// 把角色插入到目标区内 zoneList（已按数组顺序排列且不含 movedChar）的 insertIndex 位置
function placeCharInZoneOrder(movedChar, zoneList, insertIndex) {
  const arr = S.data.characters.filter((c) => c.id !== movedChar.id);
  if (zoneList.length === 0) {
    // 目标区原本为空：放到数组末尾（只影响空区顺序，不与其他区交叉即可）
    arr.push(movedChar);
  } else if (insertIndex >= zoneList.length) {
    const lastChar = zoneList[zoneList.length - 1];
    const idx = arr.indexOf(lastChar);
    arr.splice(idx >= 0 ? idx + 1 : arr.length, 0, movedChar);
  } else {
    const anchor = zoneList[insertIndex];
    const idx = arr.indexOf(anchor);
    arr.splice(idx >= 0 ? idx : arr.length, 0, movedChar);
  }
  S.data.characters = arr;
}

function onDrop(e) {
  if (dragZoneId) {
    const group = e.target.closest(".cpm-group[data-drop]");
    if (!group || group.dataset.drop === "" || group.dataset.drop === dragZoneId) { clearDragState(); return; }
    e.preventDefault();
    const targetZid = group.dataset.drop;
    const rect = group.getBoundingClientRect();
    const before = e.clientX < rect.left + rect.width / 2;

    const wasCustom = S.prefs.sortChar === "custom";
    freezeVisualOrderToCustom(); // 先把当前画面上的顺序冻结为自定义基线

    const zObj = S.data.zones.find((z) => z.id === dragZoneId);
    if (zObj) {
      const rest = S.data.zones.filter((z) => z.id !== dragZoneId);
      const tIdx = rest.findIndex((z) => z.id === targetZid);
      if (tIdx >= 0) rest.splice(before ? tIdx : tIdx + 1, 0, zObj);
      else rest.push(zObj);
      S.data.zones = rest;
    }
    S.prefs.sortChar = "custom";
    savePrefs();
    clearDragState();
    refresh();
    persist();
    SFX.play("drop");
    if (!wasCustom) showStatus("已自动切换为「自定义排序」，区顺序已保存", true, { sound: "ok" });
    return;
  }

  if (dragCharId) {
    const group = e.target.closest(".cpm-group[data-drop]");
    if (!group) return;
    e.preventDefault();
    const targetZid = group.dataset.drop === "" ? null : group.dataset.drop;
    const c = findChar(dragCharId);
    if (!c) { clearDragState(); return; }

    const cardEl = e.target.closest('.cpm-charcard[data-char], .cpm-fold-chip[data-char]');
    const anchorCharId = cardEl && cardEl.dataset.char !== dragCharId ? cardEl.dataset.char : null;
    const anchorBefore = cardEl ? e.clientX < cardEl.getBoundingClientRect().left + cardEl.getBoundingClientRect().width / 2 : true;

    const wasCustom = S.prefs.sortChar === "custom";
    const changedZone = (c.zone || null) !== targetZid;
    freezeVisualOrderToCustom(); // 冻结当前看到的排列，保证切换瞬间不跳动

    c.zone = targetZid;
    const zoneList = S.data.characters.filter((ch) => (ch.zone || null) === targetZid && ch.id !== c.id);
    let insertIndex = zoneList.length;
    if (anchorCharId) {
      const aIdx = zoneList.findIndex((ch) => ch.id === anchorCharId);
      if (aIdx >= 0) insertIndex = anchorBefore ? aIdx : aIdx + 1;
    }
    placeCharInZoneOrder(c, zoneList, insertIndex);

    S.prefs.sortChar = "custom";
    savePrefs();
    clearDragState();
    refresh();
    persist();
    SFX.play("drop");
    if (!wasCustom) {
      showStatus("已自动切换为「自定义排序」，当前排列已保存", true, { sound: "ok" });
    } else if (changedZone) {
      showStatus(`已移入并调整位置`, true, { toast: false });
    }
    return;
  }

  if (dragPromptId) {
    const targetEl = e.target.closest(PROMPT_DROP_SEL);
    if (!targetEl) return;
    e.preventDefault();
    const dropAttr = dragPromptKind === "vp" ? "vpDrop" : dragPromptKind === "lp" ? "lpDrop" : "fpDrop";
    const zoneId = targetEl.dataset[dropAttr] === "" ? null : targetEl.dataset[dropAttr];
    if (dragPromptKind === "vp") {
      const f = findVp(dragPromptId);
      if (f) f.zone = zoneId;
    } else if (dragPromptKind === "lp") {
      const f = findLp(dragPromptId);
      if (f) f.zone = zoneId;
    } else {
      const f = findFp(dragPromptId);
      if (f) f.zone = zoneId;
    }
  } else {
    return;
  }
  clearDragState();
  refresh();
  persist();
  SFX.play("drop");
}

/* ============================================================
 * 弹窗拖动（拖标题栏移动窗口）
 * ============================================================ */
function onHeaderPointerDown(e) {
  if (e.button !== 0) return;
  if (e.target.closest("[data-action], [data-theme-select]")) return; // 按钮与主题下拉不触发拖动
  if (S._modalAnim) { try { S._modalAnim.cancel(); } catch (_) {} S._modalAnim = null; }
  e.preventDefault();
  const rect = modalEl.getBoundingClientRect();
  const startCX = e.clientX, startCY = e.clientY;
  const baseLeft = rect.left, baseTop = rect.top;
  // 由居中定位切换为像素定位
  modalEl.style.transform = "none";
  modalEl.style.left = baseLeft + "px";
  modalEl.style.top = baseTop + "px";

  function move(ev) {
    modalEl.style.left = (baseLeft + ev.clientX - startCX) + "px";
    modalEl.style.top = (baseTop + ev.clientY - startCY) + "px";
  }
  function up() {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
  }
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

/* ============================================================
 * 悬浮按钮拖动
 * ============================================================ */
function onFabPointerDown(e) {
  if (e.button !== 0) return;
  e.preventDefault();
  const rect = fabEl.getBoundingClientRect();
  const startCX = e.clientX, startCY = e.clientY;
  const baseLeft = rect.left, baseTop = rect.top;
  let moved = false;

  function move(ev) {
    const dx = ev.clientX - startCX, dy = ev.clientY - startCY;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    fabEl.style.right = "auto";
    fabEl.style.bottom = "auto";
    fabEl.style.left = (baseLeft + dx) + "px";
    fabEl.style.top = (baseTop + dy) + "px";
  }
  function up() {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    if (!moved) {
      openModal();
    } else {
      try {
        localStorage.setItem(FAB_POS_KEY, JSON.stringify({ left: fabEl.style.left, top: fabEl.style.top }));
      } catch (_) {}
    }
  }
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

/* ============================================================
 * 表单 / 确认
 * ============================================================ */
function openForm(title, fields, ctx) {
  closeOverlays();
  const overlay = document.createElement("div");
  overlay.className = "cpm-overlay";
  const fieldHtml = fields.map((f) => `
    <div class="cpm-field">
      <label>${esc(f.label)}</label>
      ${f.type === "textarea"
        ? `<textarea data-field="${f.key}" rows="${f.rows || 6}" placeholder="${esc(f.placeholder || "")}">${esc(f.value || "")}</textarea>`
        : `<input data-field="${f.key}" type="text" value="${esc(f.value || "")}" placeholder="${esc(f.placeholder || "")}">`}
    </div>`).join("");
  overlay.innerHTML = `
    <div class="cpm-form">
      <h3>${esc(title)}</h3>
      ${fieldHtml}
      <div class="cpm-form-row">
        <button class="cpm-btn ghost" data-action="cancel-overlay">取消</button>
        <button class="cpm-btn" data-action="confirm-form">保存</button>
      </div>
    </div>`;
  modalEl.appendChild(overlay);
  modalEl._formCtx = ctx;
  const first = overlay.querySelector("input, textarea");
  if (first) { first.focus(); first.select ? first.select() : null; }
}

function openConfirm(message, onYes, opts = {}) {
  closeOverlays();
  const { title = "确认操作", okText = "确定", danger = true, onCancel = null } = opts;
  const overlay = document.createElement("div");
  overlay.className = "cpm-overlay";
  overlay.innerHTML = `
    <div class="cpm-form">
      <h3>${esc(title)}</h3>
      <p>${esc(message)}</p>
      <div class="cpm-form-row">
        <button class="cpm-btn ghost" data-action="cancel-overlay">取消</button>
        <button class="cpm-btn" data-action="yes-confirm"${danger ? ' style="background:#ff6b7b;color:#2a0d12;"' : ""}>${esc(okText)}</button>
      </div>
    </div>`;
  modalEl.appendChild(overlay);
  modalEl._confirmCb = onYes;
  modalEl._confirmCancelCb = onCancel;
  const yes = overlay.querySelector('[data-action="yes-confirm"]');
  if (yes) yes.focus();
}

function openPromptEditor(kind, id) {
  const item = kind === "vp" ? findVp(id) : kind === "lp" ? findLp(id) : findFp(id);
  if (!item) return;
  closeOverlays();
  const cfg = PROMPT_KINDS[kind];
  const overlay = document.createElement("div");
  overlay.className = "cpm-overlay cpm-editor-overlay";
  overlay.innerHTML = `
    <div class="cpm-editor">
      <div class="cpm-editor-h">
        <span class="cpm-block-dot" style="--gc:${esc(zoneColorOf(item.zone, kind))};width:9px;height:9px"></span>
        <input class="cpm-ed-input" data-ed="name" value="${esc(item.name || "")}" placeholder="${esc(cfg.label)}标题（可选）…" spellcheck="false">
        <button class="cpm-x" data-action="cancel-overlay" title="关闭（Esc）">${icon("close")}</button>
      </div>
      <div class="cpm-editor-grid">
        <div class="cpm-editor-col">
          <label><span style="color:#74e6bc">正面提示词</span><span class="cpm-fp-live" data-ed-count="content">${tagCount(item.content)} 词 · ${String(item.content || "").length} 字符</span></label>
          <textarea class="cpm-editor-ta" data-ed="content" spellcheck="false" placeholder="输入正面提示词…">${esc(item.content || "")}</textarea>
        </div>
        <div class="cpm-editor-col neg">
          <label><span style="color:#e0949e">负面提示词</span><span class="cpm-fp-live" data-ed-count="negative">${tagCount(item.negative)} 词 · ${String(item.negative || "").length} 字符</span></label>
          <textarea class="cpm-editor-ta" data-ed="negative" spellcheck="false" placeholder="负面提示词（可留空）…">${esc(item.negative || "")}</textarea>
        </div>
      </div>
      <div class="cpm-editor-foot">
        <span class="cpm-editor-hint">Ctrl + Enter 保存 · Esc 取消</span>
        <span class="spacer"></span>
        <button class="cpm-btn ghost" data-action="ed-copy" data-field="content">复制正面</button>
        <button class="cpm-btn ghost" data-action="ed-copy" data-field="negative">复制负面</button>
        <button class="cpm-btn ghost" data-action="cancel-overlay">取消</button>
        <button class="cpm-btn" data-action="save-editor">保存修改</button>
      </div>
    </div>`;
  modalEl.appendChild(overlay);
  modalEl._editorCtx = { kind, id };
  const first = overlay.querySelector('[data-ed="content"]');
  if (first) first.focus();
}

function savePromptEditor() {
  const overlay = modalEl.querySelector(".cpm-editor-overlay");
  const ctx = modalEl._editorCtx;
  if (!overlay || !ctx) return;
  const item = ctx.kind === "vp" ? findVp(ctx.id) : ctx.kind === "lp" ? findLp(ctx.id) : findFp(ctx.id);
  if (item) {
    item.name = overlay.querySelector('[data-ed="name"]').value;
    item.content = overlay.querySelector('[data-ed="content"]').value;
    item.negative = overlay.querySelector('[data-ed="negative"]').value;
  }
  closeOverlays();
  refresh();
  persist();
  showStatus("提示词已保存", true, { sound: "ok" });
}

function closeOverlays() {
  const o = modalEl.querySelector(".cpm-overlay");
  if (o) o.remove();
  modalEl._formCtx = null;
  modalEl._confirmCb = null;
  modalEl._confirmCancelCb = null;
  modalEl._editorCtx = null;
}
// 用户主动取消（取消按钮 / Esc）：关闭弹层并触发 onCancel 回调（用于恢复下拉框选中项）
function cancelOverlays() {
  const cancelCb = modalEl._confirmCancelCb;
  closeOverlays();
  if (cancelCb) cancelCb();
}

function readForm(overlay) {
  const out = {};
  overlay.querySelectorAll("[data-field]").forEach((el) => { out[el.dataset.field] = el.value; });
  return out;
}

function applyForm(ctx, vals) {
  const name = (vals.name || "").trim();
  if (ctx.kind === "char-add") {
    if (!name) return;
    S.data.characters.push({
      id: uid("c_"), name, note: "", lora: "", zone: null,
      blocks: [
        { id: uid("b_"), name: "完全提示", content: "" },
        { id: uid("b_"), name: "简单提示", content: "" },
      ],
    });
    S.view = "characters";
  } else if (ctx.kind === "char-edit") {
    const c = currentChar();
    if (c && name) c.name = name;
  } else if (ctx.kind === "block-add") {
    const c = currentChar();
    if (c) c.blocks.push({ id: uid("b_"), name: name || "未命名", content: vals.content || "" });
  } else if (ctx.kind === "block-edit") {
    const c = currentChar();
    const b = c && findBlock(c, ctx.id);
    if (b) { b.name = name || "未命名"; b.content = vals.content || ""; }
  } else if (ctx.kind === "zone-edit") {
    const z = findZone(ctx.id);
    if (z && name) z.name = name;
  } else if (ctx.kind === "fp-zone-edit") {
    const z = findFpZone(ctx.id);
    if (z && name) z.name = name;
  } else if (ctx.kind === "vp-zone-edit") {
    const z = findVpZone(ctx.id);
    if (z && name) z.name = name;
  } else if (ctx.kind === "lp-zone-edit") {
    const z = findLpZone(ctx.id);
    if (z && name) z.name = name;
  }
}

function onModalPaste(e) {
  const el = e.target.closest ? e.target.closest(
    ".cpm-block-content[contenteditable], .cpm-charname[contenteditable], .cpm-fp-name[contenteditable], .cpm-fp-part-content[contenteditable]"
  ) : null;
  if (!el) return;
  const text = e.clipboardData ? e.clipboardData.getData("text/plain") : "";
  if (!text) return;
  e.preventDefault();
  document.execCommand("insertText", false, text);
}

/* ---------- 悬停速览（角色卡延迟弹出，pointer-events:none 绝不挡点击） ---------- */
let peekEl = null;
let peekTimer = null;
let peekForId = null;
function ensurePeek() {
  if (peekEl) return peekEl;
  peekEl = document.createElement("div");
  peekEl.className = "cpm-peek";
  document.body.appendChild(peekEl);
  return peekEl;
}
function hidePeek() {
  clearTimeout(peekTimer);
  peekTimer = null;
  peekForId = null;
  if (peekEl) peekEl.classList.remove("show");
}
function schedulePeek(card) {
  const id = card.dataset.char;
  if (!id) return;
  clearTimeout(peekTimer);
  peekForId = id;
  peekTimer = setTimeout(() => {
    if (peekForId !== id || !card.isConnected || !isModalOpen()) return;
    const c = findChar(id);
    if (!c) return;
    const el = ensurePeek();
    const fullPrompt = findCharBlockText(c, "完全提示") || "";
    const simple = findCharBlockText(c, "简单提示") || "";
    el.style.setProperty("--ah", hashHue(shortCharName(c) || c.id));
    el.innerHTML = `
      <div class="cpm-peek-h"><span class="cpm-avatar" style="width:28px;height:28px;font-size:13px;border-radius:8px;--ah:${hashHue(shortCharName(c) || c.id)}">${esc(charMonogram(c))}</span><span>${esc(shortCharName(c) || c.name || "未命名角色")}</span></div>
      <div class="cpm-peek-sec"><label>完全提示</label><div class="cpm-peek-text">${esc(fullPrompt.trim() || "（空）")}</div></div>
      <div class="cpm-peek-sec"><label>简单提示</label><div class="cpm-peek-text">${esc(simple.trim() || "（空）")}</div></div>
      <div class="cpm-peek-foot">点击卡片进入详情编辑 · 新建编码器请点面板顶部按钮</div>`;
    const r = card.getBoundingClientRect();
    el.classList.add("show");
    const pw = el.offsetWidth || 380, ph = el.offsetHeight || 260;
    let left = r.right + 12;
    if (left + pw > window.innerWidth - 12) left = r.left - pw - 12;
    if (left < 12) left = Math.min(window.innerWidth - pw - 12, Math.max(12, r.left));
    let top = Math.min(r.top, window.innerHeight - ph - 12);
    if (top < 12) top = 12;
    el.style.left = Math.round(left) + "px";
    el.style.top = Math.round(top) + "px";
  }, 320);
}
function onModalMouseOver(e) {
  if (!isFinePointer()) return;
  const card = e.target.closest && e.target.closest(".cpm-charcard[data-char]");
  if (!card) return;
  if (e.relatedTarget && card.contains(e.relatedTarget)) return;
  schedulePeek(card);
}
function onModalMouseOut(e) {
  const card = e.target.closest && e.target.closest(".cpm-charcard[data-char]");
  if (!card) return;
  if (e.relatedTarget && card.contains(e.relatedTarget)) return;
  hidePeek();
}
function expandNegSection(P, id, focus = true) {
  S.negOpen.add(`${P}:${id}`);
  const part = modalEl.querySelector(`[data-neg-part="${P}:${id}"]`);
  if (!part) return;
  part.classList.remove("collapsed");
  part.removeAttribute("data-action");
  part.removeAttribute("title");
  const title = part.querySelector(".cpm-neg-title");
  if (title) title.textContent = "负面提示词";
  if (focus) {
    const box = part.querySelector(".cpm-fp-part-content");
    if (box) { box.focus(); placeCaretEnd(box); }
  }
}
function collapseNegSection(P, id) {
  const part = modalEl.querySelector(`[data-neg-part="${P}:${id}"]`);
  const box = part && part.querySelector(".cpm-fp-part-content");
  const hasText = Boolean(box && box.textContent.trim());
  S.negOpen.delete(`${P}:${id}`);
  if (!part) return;
  if (hasText) {
    showStatus("负面提示词非空，保持展开显示", true, { toast: false, sound: "tick" });
    return;
  }
  part.classList.add("collapsed");
  part.dataset.action = "expand-neg";
  part.dataset.kind = P;
  part.dataset.id = id;
  part.title = "点击展开并填写负面提示词";
  const title = part.querySelector(".cpm-neg-title");
  if (title) title.textContent = "负面提示词（空）";
}
function placeCaretEnd(el) {
  try {
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  } catch (_) {}
}
function onModalFocusOut(e) {
  const part = e.target.closest && e.target.closest(".cpm-fp-part.negative");
  if (!part || part.classList.contains("collapsed")) return;
  if (e.relatedTarget && part.contains(e.relatedTarget)) return;
  const P = part.dataset.kind, id = part.dataset.id;
  const box = part.querySelector(".cpm-fp-part-content");
  if (box && !box.textContent.trim()) collapseNegSection(P, id);
}

/* ============================================================
 * 事件处理
 * ============================================================ */
function onModalKeydown(e) {
  const el = e.target;
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    if (el.closest && el.closest(".cpm-editor-overlay")) {
      e.preventDefault();
      savePromptEditor();
    }
    return;
  }
  if (e.key !== "Enter") return;
  // 单行标题类 contenteditable：回车结束编辑而不是插入换行
  if (el.matches && el.matches(".cpm-fp-name[contenteditable], .cpm-charname[contenteditable]")) {
    e.preventDefault();
    el.blur();
    return;
  }
  // 普通表单里的单行 input：回车直接提交
  if (el.matches && el.matches(".cpm-overlay:not(.cpm-editor-overlay) input[data-field]")) {
    e.preventDefault();
    const btn = modalEl.querySelector('[data-action="confirm-form"]');
    if (btn) btn.click();
  }
}

function onModalChange(e) {
  const el = e.target;
  if (el.dataset && el.dataset.themeSelect) {
    applyTheme(el.value);
    return;
  }
  if (el.dataset.select === "sort-char") {
    const next = el.value;
    const prev = S.prefs.sortChar;
    if (next === prev) return;
    if (prev === "custom" && next !== "custom") {
      // 从自定义切走：弹出确认，取消则恢复原下拉选择
      openConfirm(
        `切换到「${sortModeLabel(next)}」会打乱你当前的自定义排列，分组和角色卡片将按新规则重新排列显示（手动调整的位置不再生效）。确定要切换吗？`,
        () => {
          S.prefs.sortChar = next;
          savePrefs();
          refresh();
          SFX.play("select");
        },
        {
          title: "切换排序方式？",
          okText: "切换",
          danger: false,
          onCancel: () => {
            const sel = modalEl.querySelector('[data-select="sort-char"]');
            if (sel) sel.value = prev;
            SFX.play("close");
          },
        }
      );
      SFX.play("select");
      return;
    }
    if (next === "custom") {
      // 切到自定义：冻结当前画面顺序，保持看到的排列不变
      freezeVisualOrderToCustom();
      S.prefs.sortChar = next;
      savePrefs();
      refresh();
      persist();
      SFX.play("select");
      showStatus("已切换为「自定义排序」，可直接拖动区和角色卡调整顺序", true, { sound: "ok" });
      return;
    }
    S.prefs.sortChar = next;
    savePrefs();
    refresh();
    SFX.play("select");
    return;
  }
  if (el.dataset.change === "char-zone") {
    const c = currentChar();
    if (c) {
      c.zone = el.value || null;
      persist();
      refresh();
      SFX.play("drop");
    }
  }
}

function onModalInput(e) {
  const el = e.target;
  if (el.dataset && el.dataset.ed) {
    if (el.dataset.ed === "content" || el.dataset.ed === "negative") {
      const cnt = modalEl.querySelector(`[data-ed-count="${el.dataset.ed}"]`);
      if (cnt) cnt.textContent = `${tagCount(el.value)} 词 · ${el.value.length} 字符`;
    }
    return;
  }
  if (el.dataset && el.dataset.charNote) {
    const c = currentChar();
    if (c) { c.note = el.value; persistDebounced(); }
    return;
  }
  if (el.dataset && el.dataset.charLora) {
    const c = currentChar();
    if (c) { c.lora = el.value; persistDebounced(); }
    return;
  }
  if (el.dataset && el.dataset.charName) {
    if (el.innerHTML === "<br>" || el.innerHTML === "<div><br></div>") el.innerHTML = "";
    const c = currentChar();
    if (c) {
      c.name = el.textContent;
      persistDebounced();
    }
    return;
  }
  if (el.dataset && (el.dataset.fpName || el.dataset.vpName || el.dataset.lpName)) {
    if (el.innerHTML === "<br>" || el.innerHTML === "<div><br></div>") el.innerHTML = "";
    const f = el.dataset.vpName ? findVp(el.dataset.vpName)
      : el.dataset.lpName ? findLp(el.dataset.lpName)
      : findFp(el.dataset.fpName);
    if (f) {
      f.name = el.textContent;
      persistDebounced();
    }
    return;
  }
  if (el.dataset && (el.dataset.fpContent || el.dataset.fpNegative || el.dataset.vpContent || el.dataset.vpNegative || el.dataset.lpContent || el.dataset.lpNegative)) {
    if (el.innerHTML === "<br>" || el.innerHTML === "<div><br></div>") el.innerHTML = "";
    const isNegative = Boolean(el.dataset.fpNegative || el.dataset.vpNegative || el.dataset.lpNegative);
    const id = isNegative
      ? (el.dataset.fpNegative || el.dataset.vpNegative || el.dataset.lpNegative)
      : (el.dataset.fpContent || el.dataset.vpContent || el.dataset.lpContent);
    const P = (el.dataset.vpContent || el.dataset.vpNegative) ? "vp"
      : (el.dataset.lpContent || el.dataset.lpNegative) ? "lp" : "fp";
    const f = P === "vp" ? findVp(id) : P === "lp" ? findLp(id) : findFp(id);
    if (f) {
      f[isNegative ? "negative" : "content"] = el.textContent;
      persistDebounced();
      const card = el.closest(".cpm-fp");
      if (card) {
        const lc = card.querySelector(`[data-live-count="${P}:${id}"]`);
        if (lc && !isNegative) lc.textContent = `${tagCount(f.content)} 词`;
        const st = card.querySelector(`[data-card-stats="${P}:${id}"]`);
        if (st) st.textContent = `${tagCount(f.content)} 标签 · ${String(f.content || "").length} 字符`;
      }
    }
    return;
  }
  if (el.dataset && el.dataset.blockEdit) {
    if (el.innerHTML === "<br>" || el.innerHTML === "<div><br></div>") el.innerHTML = "";
    const c = currentChar();
    if (!c) return;
    const b = findBlock(c, el.dataset.blockEdit);
    if (b) {
      b.content = el.textContent;
      persistDebounced();
      const tc = bodyEl.querySelector(`[data-tag-count="${b.id}"]`);
      if (tc) tc.textContent = `${tagCount(b.content)} 词`;
      const ct = bodyEl.querySelector(`[data-count-text="${b.id}"]`);
      if (ct) ct.textContent = `${tagCount(b.content)} 个标签 · ${String(b.content || "").length} 字符`;
    }
    return;
  }
  if (el.dataset.search === "char") S.searchChar = el.value;
  else if (el.dataset.search === "fp") S.searchFp = el.value;
  else if (el.dataset.search === "vp") S.searchVp = el.value;
  else if (el.dataset.search === "lp") S.searchLp = el.value;
  else return;
  if (!modalEl.querySelector(".cpm-overlay")) {
    refreshScrollOnly();
  }
}

function onModalClick(e) {
  const actionEl = e.target.closest("[data-action]");
  if (!actionEl) {
    const card = e.target.closest(".cpm-charcard[data-char]");
    if (card) {
      const sel = window.getSelection();
      if (sel && String(sel).length > 3) return;
      openCharacter(card.dataset.char);
    }
    return;
  }
  const action = actionEl.dataset.action;
  const id = actionEl.dataset.id;

  switch (action) {
    case "close": closeModal(); break;
    case "toggle-sound": SFX.toggle(); break;
    case "tab-characters": S.view = "characters"; S.charId = null; saveView(S.view); refresh(); SFX.play("click"); break;
    case "tab-fullprompts": S.view = "fullprompts"; S.charId = null; saveView(S.view); refresh(); SFX.play("click"); break;
    case "tab-videoprompts": S.view = "videoprompts"; S.charId = null; saveView(S.view); refresh(); SFX.play("click"); break;
    case "tab-loraprompts": S.view = "loraprompts"; S.charId = null; saveView(S.view); refresh(); SFX.play("click"); break;
    case "back-chars":
      S.view = "characters"; S.charId = null; saveView(S.view);
      navigateViewTransition(() => refresh());
      SFX.play("click");
      break;
    case "open-char": openCharacter(id); break;

    case "fav-char": {
      toggleFav(id);
      actionEl.classList.toggle("on", isFav(id));
      actionEl.title = isFav(id) ? "取消收藏" : "收藏置顶/快捷筛选";
      if (S.prefs.sortChar === "fav" || S.favOnly.char) refreshScrollOnly();
      SFX.play(isFav(id) ? "toggle" : "tick");
      break;
    }
    case "fav-prompt": {
      const kind = actionEl.dataset.kind || "fp";
      const key = favKeyForPrompt(kind, id);
      toggleFav(key);
      actionEl.classList.toggle("on", isFav(key));
      actionEl.title = isFav(key) ? "取消收藏" : "收藏此提示词";
      if (S.favOnly[kind]) refreshScrollOnly();
      SFX.play(isFav(key) ? "toggle" : "tick");
      break;
    }
    case "toggle-fav-filter": {
      let key = "char";
      if (S.view === "fullprompts") key = "fp";
      else if (S.view === "videoprompts") key = "vp";
      else if (S.view === "loraprompts") key = "lp";
      S.favOnly[key] = !S.favOnly[key];
      actionEl.classList.toggle("active", S.favOnly[key]);
      refreshScrollOnly();
      SFX.play("select");
      break;
    }
    case "clear-search": {
      if (S.view === "fullprompts") S.searchFp = "";
      else if (S.view === "videoprompts") S.searchVp = "";
      else if (S.view === "loraprompts") S.searchLp = "";
      else S.searchChar = "";
      const input = modalEl.querySelector(".cpm-search");
      if (input) { input.value = ""; input.focus(); }
      refreshScrollOnly();
      SFX.play("tick");
      break;
    }
    case "toggle-zone-fold": {
      const kind = actionEl.dataset.kind || "c";
      toggleZoneFold(kind, id || null);
      refreshScrollOnly();
      SFX.play("click");
      break;
    }
    case "expand-neg": {
      expandNegSection(actionEl.dataset.kind || "fp", id, true);
      SFX.play("tick");
      break;
    }
    case "collapse-neg": {
      e.preventDefault();
      collapseNegSection(actionEl.dataset.kind || "fp", id);
      SFX.play("tick");
      break;
    }
    case "expand-fp": openPromptEditor("fp", id); SFX.play("open"); break;
    case "expand-vp": openPromptEditor("vp", id); SFX.play("open"); break;
    case "expand-lp": openPromptEditor("lp", id); SFX.play("open"); break;
    case "save-editor": savePromptEditor(); break;
    case "ed-copy": {
      const field = actionEl.dataset.field || "content";
      const ta = modalEl.querySelector(`.cpm-editor-overlay [data-ed="${field}"]`);
      copyText(ta ? ta.value : "", field === "negative" ? "已复制负面提示词" : "已复制正面提示词");
      break;
    }

    case "add-char": {
      // 直接新建并进入详情聚焦命名：顶部按钮进入未分组；区标题栏按钮自动归属当前区。
      const newId = uid("c_");
      S.data.characters.push({
        id: newId,
        name: "",
        note: "",
        lora: "",
        zone: id || null,
        blocks: [
          { id: uid("b_"), name: "完全提示", content: "" },
          { id: uid("b_"), name: "简单提示", content: "" },
        ],
      });
      S.scrollTops.characters = bodyEl.querySelector(".cpm-scroll") ? bodyEl.querySelector(".cpm-scroll").scrollTop : 0;
      S.view = "character";
      S.charId = newId;
      S.scrollTops.character = 0;
      saveView(S.view);
      refresh();
      persist();
      SFX.play("open");
      const nameEl = modalEl.querySelector(".cpm-charname");
      if (nameEl) { nameEl.focus(); placeCaretEnd(nameEl); }
      break;
    }

    case "edit-char": {
      const c = currentChar(); if (!c) break;
      openForm("重命名角色", [
        { key: "name", label: "角色名", value: c.name, placeholder: "角色名字" },
      ], { kind: "char-edit" });
      break;
    }

    case "del-char": {
      const c = currentChar(); if (!c) break;
      openConfirm(`确定删除角色「${c.name}」及其 ${c.blocks.length} 个提示词块吗？`, () => {
        S.data.characters = S.data.characters.filter((x) => x.id !== c.id);
        S.view = "characters"; S.charId = null; refresh(); persist();
      });
      break;
    }

    case "del-char-inline": {
      // 角色卡片上直接删除，无需进入详情页
      const c = findChar(id); if (!c) break;
      openConfirm(`确定删除角色「${c.name || "未命名"}」及其 ${c.blocks.length} 个提示词块吗？`, () => {
        S.data.characters = S.data.characters.filter((x) => x.id !== c.id);
        if (S.charId === c.id) S.charId = null;
        refresh(); persist();
      });
      break;
    }

    case "add-block": {
      const c = currentChar(); if (!c) break;
      openForm("新增提示词块", [
        { key: "name", label: "块名称", placeholder: "例如：泳装 / 校服 / 战斗服 / 表情" },
        { key: "content", label: "提示词内容", type: "textarea", rows: 8, placeholder: "粘贴该块的提示词…" },
      ], { kind: "block-add" });
      break;
    }

    case "edit-block": {
      const c = currentChar(); if (!c) break;
      const b = findBlock(c, id); if (!b) break;
      openForm("编辑提示词块", [
        { key: "name", label: "块名称", value: b.name },
        { key: "content", label: "提示词内容", type: "textarea", rows: 8, value: b.content },
      ], { kind: "block-edit", id });
      break;
    }

    case "del-block": {
      const c = currentChar(); if (!c) break;
      const b = findBlock(c, id); if (!b) break;
      openConfirm(`确定删除提示词块「${b.name}」吗？`, () => {
        c.blocks = c.blocks.filter((x) => x.id !== b.id);
        refresh(); persist();
      });
      break;
    }

    case "copy-block": {
      const c = currentChar(); if (!c) break;
      const b = findBlock(c, id);
      if (b && b.content) copyText(b.content, `已复制「${b.name}」`, actionEl);
      else showStatus("该块内容为空", false);
      break;
    }

    case "load-block": {
      const c = currentChar(); if (!c) break;
      const b = findBlock(c, id); if (!b) break;
      if (!b.content || !b.content.trim()) { showStatus("该提示词块为空", false); break; }
      if (loadToCustomNode(b.content, c.id, b.name)) flashBtn(actionEl, "copy");
      break;
    }

    case "copy-char-lora": {
      const c = findChar(id) || currentChar();
      if (!c || !c.lora || !c.lora.trim()) { showStatus("尚未填写 LoRA 触发词", false); break; }
      copyText(c.lora, "已复制 LoRA 触发词", actionEl);
      break;
    }

    case "copy-char-block": {
      const c = findChar(id); if (!c) break;
      const blockName = canonicalBlockName(actionEl.dataset.blockName);
      const b = findCharBlock(c, blockName);
      if (!b || !(b.content || "").trim()) {
        showStatus(b ? `「${blockName}」内容为空` : `未找到「${blockName}」提示词块`, false);
      } else {
        touchRecentChar(c.id);
        copyText(b.content || "", `已复制「${shortCharName(c) || c.name || "角色"}·${blockName}」`, actionEl);
      }
      break;
    }

    case "load-char-block": {
      const c = findChar(id); if (!c) break;
      const blockName = canonicalBlockName(actionEl.dataset.blockName);
      const b = findCharBlock(c, blockName);
      if (!b) {
        showStatus(`未找到「${blockName}」提示词块`, false);
        break;
      }
      if (!b.content || !b.content.trim()) {
        showStatus(`「${blockName}」提示词为空`, false);
        break;
      }
      if (loadToCustomNode(b.content, c.id, blockName)) flashBtn(actionEl, "load");
      break;
    }

    case "new-cpm-node": {
      createCpmNodeFromPanel();
      break;
    }

    case "weilin-block":
      openWeilinEditor(id);
      break;

    case "add-zone": {
      const n = S.data.zones.length;
      S.data.zones.push({
        id: uid("z_"),
        name: `分组 ${n + 1}`,
        color: ZONE_COLORS[n % ZONE_COLORS.length],
      });
      refresh(); persist();
      break;
    }

    case "edit-zone": {
      const z = findZone(id); if (!z) break;
      openForm("重命名分组", [
        { key: "name", label: "分组名", value: z.name },
      ], { kind: "zone-edit", id });
      break;
    }

    case "cycle-zone-color": {
      const z = findZone(id); if (!z) break;
      const i = ZONE_COLORS.indexOf(z.color);
      z.color = ZONE_COLORS[(i + 1) % ZONE_COLORS.length];
      refresh(); persist();
      break;
    }

    case "del-zone": {
      const z = findZone(id); if (!z) break;
      const n = zoneCount(id);
      openConfirm(`确定删除分组「${z.name}」吗？${n ? `其中 ${n} 个角色将变为未分组。` : ""}`, () => {
        S.data.characters.forEach((c) => { if (c.zone === id) c.zone = null; });
        S.data.zones = S.data.zones.filter((x) => x.id !== id);
        refresh(); persist();
      });
      break;
    }

    case "add-fp-zone":
    case "add-vp-zone":
    case "add-lp-zone": {
      const kind = action === "add-vp-zone" ? "vp" : action === "add-lp-zone" ? "lp" : "fp";
      const cfg = PROMPT_KINDS[kind];
      const zones = cfg.zones();
      const label = kind === "vp" ? "视频区" : kind === "lp" ? "lora区" : "图片区";
      const n = zones.length;
      zones.push({
        id: uid(kind === "vp" ? "vz_" : kind === "lp" ? "lz_" : "fz_"),
        name: `${label} ${n + 1}`,
        color: ZONE_COLORS[n % ZONE_COLORS.length],
      });
      refresh(); persist();
      break;
    }

    case "edit-fp-zone":
    case "edit-vp-zone":
    case "edit-lp-zone": {
      const kind = action === "edit-vp-zone" ? "vp" : action === "edit-lp-zone" ? "lp" : "fp";
      const z = kind === "vp" ? findVpZone(id) : kind === "lp" ? findLpZone(id) : findFpZone(id);
      if (!z) break;
      const label = kind === "vp" ? "视频" : kind === "lp" ? "lora" : "图片";
      openForm(`重命名${label}提示词区`, [
        { key: "name", label: "区名称", value: z.name },
      ], { kind: `${kind}-zone-edit`, id });
      break;
    }

    case "cycle-fp-zone-color":
    case "cycle-vp-zone-color":
    case "cycle-lp-zone-color": {
      const kind = action === "cycle-vp-zone-color" ? "vp" : action === "cycle-lp-zone-color" ? "lp" : "fp";
      const z = kind === "vp" ? findVpZone(id) : kind === "lp" ? findLpZone(id) : findFpZone(id);
      if (!z) break;
      const i = ZONE_COLORS.indexOf(z.color);
      z.color = ZONE_COLORS[(i + 1) % ZONE_COLORS.length];
      refresh(); persist();
      break;
    }

    case "del-fp-zone":
    case "del-vp-zone":
    case "del-lp-zone": {
      const kind = action === "del-vp-zone" ? "vp" : action === "del-lp-zone" ? "lp" : "fp";
      const cfg = PROMPT_KINDS[kind];
      const z = kind === "vp" ? findVpZone(id) : kind === "lp" ? findLpZone(id) : findFpZone(id);
      if (!z) break;
      const n = cfg.inZone(id).length;
      const label = kind === "vp" ? "视频" : kind === "lp" ? "lora" : "图片";
      openConfirm(`确定删除${label}提示词区「${z.name}」吗？${n ? `其中 ${n} 组提示词将变为未分组。` : ""}`, () => {
        cfg.prompts().forEach((f) => { if (f.zone === id) f.zone = null; });
        const newZones = cfg.zones().filter((x) => x.id !== id);
        if (kind === "vp") S.data.videoPromptZones = newZones;
        else if (kind === "lp") S.data.loraPromptZones = newZones;
        else S.data.fullPromptZones = newZones;
        refresh(); persist();
      });
      break;
    }

    case "add-fp":
    case "add-vp":
    case "add-lp": {
      // 不弹标题表单：顶部按钮进入未分组；区标题栏按钮自动归属当前区。
      const kind = action === "add-vp" ? "vp" : action === "add-lp" ? "lp" : "fp";
      const prefix = kind === "vp" ? "v_" : kind === "lp" ? "l_" : "f_";
      const item = { id: uid(prefix), name: "", content: "", negative: "", zone: id || null };
      if (kind === "vp") S.data.videoPrompts.push(item);
      else if (kind === "lp") S.data.loraPrompts.push(item);
      else S.data.fullPrompts.push(item);
      // 新建后直接聚焦正文并开始输入（自动滚动到新卡片位置）
      S.negOpen.add(`${kind}:${item.id}`);
      refresh();
      persist();
      SFX.play("ok");
      requestAnimationFrame(() => {
        const box = modalEl.querySelector(`[data-${kind}-content="${item.id}"]`);
        if (box) {
          box.focus();
          box.scrollIntoView({ block: "center", behavior: motionReduced() ? "auto" : "smooth" });
        }
      });
      break;
    }

    case "del-fp":
    case "del-vp":
    case "del-lp": {
      const kind = action === "del-vp" ? "vp" : action === "del-lp" ? "lp" : "fp";
      const f = kind === "vp" ? findVp(id) : kind === "lp" ? findLp(id) : findFp(id);
      if (!f) break;
      const label = kind === "vp" ? "视频" : kind === "lp" ? "lora" : "图片";
      openConfirm(`确定删除${label}提示词「${f.name || "无标题"}」吗？`, () => {
        if (kind === "vp") S.data.videoPrompts = S.data.videoPrompts.filter((x) => x.id !== f.id);
        else if (kind === "lp") S.data.loraPrompts = S.data.loraPrompts.filter((x) => x.id !== f.id);
        else S.data.fullPrompts = S.data.fullPrompts.filter((x) => x.id !== f.id);
        refresh(); persist();
      });
      break;
    }

    case "copy-fp":
    case "copy-vp":
    case "copy-lp": {
      const f = action === "copy-vp" ? findVp(id) : action === "copy-lp" ? findLp(id) : findFp(id);
      if (f && f.content) copyText(f.content, "已复制正面提示词", actionEl);
      else showStatus("正面提示词为空", false);
      break;
    }

    case "copy-fp-negative":
    case "copy-vp-negative":
    case "copy-lp-negative": {
      const f = action === "copy-vp-negative" ? findVp(id) : action === "copy-lp-negative" ? findLp(id) : findFp(id);
      if (f && f.negative) copyText(f.negative, "已复制负面提示词", actionEl);
      else showStatus("负面提示词为空", false);
      break;
    }

    case "cancel-overlay": cancelOverlays(); SFX.play("close"); break;

    case "confirm-form": {
      const overlay = modalEl.querySelector(".cpm-overlay");
      const ctx = modalEl._formCtx;
      if (!overlay || !ctx) break;
      const vals = readForm(overlay);
      applyForm(ctx, vals);
      closeOverlays();
      refresh();
      persist();
      SFX.play("ok");
      break;
    }

    case "yes-confirm": {
      const cb = modalEl._confirmCb;
      closeOverlays();
      SFX.play("close");
      if (cb) cb();
      break;
    }
  }
}

/* ============================================================
 * 打开 / 关闭 / 层级过渡
 * ============================================================ */
function navigateViewTransition(mutate) {
  if (!motionReduced() && typeof document.startViewTransition === "function" && isModalOpen()) {
    try {
      const vt = document.startViewTransition(() => mutate());
      vt.finished.catch(() => {});
      return;
    } catch (_) {}
  }
  mutate();
}

/* ============================================================
 * 角色卡片右键菜单：复制完全提示 / 复制简单提示 / 编辑 / 删除
 * 面板打开期间在 document 捕获阶段拦截 contextmenu，屏蔽原生右键菜单与其他右键操作
 * ============================================================ */
let ctxMenuEl = null;

function closeCtxMenu() {
  if (ctxMenuEl) ctxMenuEl.hidden = true;
}

function ensureCtxMenu() {
  if (ctxMenuEl) return ctxMenuEl;
  ctxMenuEl = document.createElement("div");
  ctxMenuEl.className = "cpm-ctxmenu";
  ctxMenuEl.hidden = true;
  ctxMenuEl.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  ctxMenuEl.addEventListener("pointerdown", (e) => e.stopPropagation());
  ctxMenuEl.addEventListener("click", (e) => {
    e.stopPropagation();
    const btn = e.target.closest("[data-ctx]");
    if (!btn) return;
    const act = btn.dataset.ctx;
    const id = ctxMenuEl.dataset.charId;
    closeCtxMenu();
    handleCtxAction(act, id);
  });
  document.body.appendChild(ctxMenuEl);
  return ctxMenuEl;
}

function handleCtxAction(act, charId) {
  if (act === "fold-zones" || act === "expand-zones") {
    const fold = act === "fold-zones";
    for (const z of S.data.zones) {
      const k = zoneFoldKey("c", z.id);
      if (fold) S.prefs.collapsedZones[k] = true;
      else delete S.prefs.collapsedZones[k];
    }
    // 未分组也一并收纳/展开，保持整个版面统一
    const uk = zoneFoldKey("c", null);
    if (fold) S.prefs.collapsedZones[uk] = true;
    else delete S.prefs.collapsedZones[uk];
    savePrefs();
    refreshScrollOnly();
    showStatus(fold ? "已一键收纳全部区（含未分组）" : "已展开全部区", true);
    return;
  }
  const c = findChar(charId);
  if (!c) { showStatus("该角色已不存在", false); return; }
  if (act === "copy-full" || act === "copy-simple") {
    const blockName = act === "copy-full" ? "完全提示" : "简单提示";
    const b = findCharBlock(c, blockName);
    if (!b || !(b.content || "").trim()) {
      showStatus(`「${shortCharName(c) || c.name || "角色"}」的「${blockName}」为空，未复制`, false);
      return;
    }
    touchRecentChar(c.id);
    copyText(b.content || "", `已复制「${shortCharName(c) || c.name || "角色"}·${blockName}」`, null);
  } else if (act === "edit") {
    openCharacter(c.id);
  } else if (act === "del") {
    openConfirm(`确定删除角色「${c.name || "未命名"}」及其 ${c.blocks.length} 个提示词块吗？`, () => {
      S.data.characters = S.data.characters.filter((x) => x.id !== c.id);
      if (S.charId === c.id) {
        S.charId = null;
        if (S.view === "character") { S.view = "characters"; saveView(S.view); }
      }
      refresh(); persist();
    });
  }
}

function openCharContextMenu(charId, x, y) {
  const c = findChar(charId);
  if (!c) return;
  hidePeek();
  const menu = ensureCtxMenu();
  menu.dataset.charId = charId;
  menu.innerHTML = `
    <div class="cpm-ctx-title">${esc(shortCharName(c) || c.name || "未命名角色")}</div>
    <button class="cpm-ctx-item copy" data-ctx="copy-full">${icon("copy")}<span>复制完全提示</span></button>
    <button class="cpm-ctx-item copy" data-ctx="copy-simple">${icon("copy")}<span>复制简单提示</span></button>
    <button class="cpm-ctx-item" data-ctx="edit">${icon("edit")}<span>编辑</span></button>
    <div class="cpm-ctx-sep"></div>
    <button class="cpm-ctx-item danger" data-ctx="del">${icon("trash")}<span>删除</span></button>`;
  placeCtxMenu(menu, x, y);
}

function placeCtxMenu(menu, x, y) {
  menu.hidden = false;
  // 防止超出视口边缘
  const mw = menu.offsetWidth || 216, mh = menu.offsetHeight || 210;
  const left = Math.max(8, Math.min(x, window.innerWidth - mw - 8));
  const top = Math.max(8, Math.min(y, window.innerHeight - mh - 8));
  menu.style.left = left + "px";
  menu.style.top = top + "px";
}

// 角色提示词列表空白区域右键：一键收纳区 / 一键展开区
function openZoneContextMenu(x, y) {
  hidePeek();
  const menu = ensureCtxMenu();
  menu.dataset.charId = "";
  menu.innerHTML = `
    <div class="cpm-ctx-title">角色提示词 · 区操作</div>
    <button class="cpm-ctx-item" data-ctx="fold-zones" title="把所有区折叠成紧凑索引（含未分组）">${icon("frame")}<span>一键收纳区</span></button>
    <button class="cpm-ctx-item" data-ctx="expand-zones" title="把所有区恢复为卡片展示（含未分组）">${icon("expand")}<span>一键展开区</span></button>`;
  placeCtxMenu(menu, x, y);
}

function onGlobalContextMenu(e) {
  if (!isModalOpen()) {
    closeCtxMenu();
    return;
  }
  // 面板打开期间：一律禁用浏览器原生右键菜单，并阻断画布等其他右键行为
  e.preventDefault();
  e.stopPropagation();

  // 有弹层表单/确认框打开时，只屏蔽右键不弹菜单
  if (modalEl.querySelector(".cpm-overlay")) { closeCtxMenu(); return; }
  if (!e.target || !e.target.closest || !modalEl.contains(e.target)) { closeCtxMenu(); return; }

  // 1) 普通角色卡：角色右键菜单
  const card = e.target.closest(".cpm-charcard[data-char]");
  if (card) {
    openCharContextMenu(card.dataset.char, e.clientX, e.clientY);
    return;
  }

  // 2) 收纳（折叠）状态下的小标签：同样弹角色右键菜单
  const chip = e.target.closest('.cpm-fold-chip[data-action="open-char"]');
  if (chip && chip.dataset.id) {
    openCharContextMenu(chip.dataset.id, e.clientX, e.clientY);
    return;
  }

  // 3) 角色提示词列表页空白区域：弹出一键收纳/展开菜单（避开输入框、下拉框、按钮等控件）
  const onControl = e.target.closest('button, input, select, textarea, a, [contenteditable="true"], .cpm-search-wrap');
  if (S.view === "characters" && !onControl) {
    openZoneContextMenu(e.clientX, e.clientY);
  } else {
    closeCtxMenu();
  }
}

function openCharacter(id) {
  if (!findChar(id)) return;
  const listScroll = bodyEl.querySelector(".cpm-scroll");
  if (listScroll) S.scrollTops.characters = listScroll.scrollTop;
  S.scrollTops.character = 0;
  S.charId = id;
  S.view = "character";
  saveView(S.view);
  SFX.play("open");
  navigateViewTransition(() => refresh());
}

async function openModal() {
  if (modalEl.style.display !== "none" && !modalEl.dataset.closing) { closeModal(); return; }
  delete modalEl.dataset.closing;
  await loadData();
  const lastView = loadView();
  if (lastView === "fullprompts" || lastView === "videoprompts" || lastView === "loraprompts") {
    S.view = lastView;
    S.charId = null;
  } else if (lastView === "character" && S.charId && findChar(S.charId)) {
    S.view = "character";
  } else {
    S.view = "characters";
    S.charId = null;
  }
  refresh();
  modalEl.style.display = "flex";
  requestAnimationFrame(() => updateTabGlider(false));
  if (!motionReduced() && typeof modalEl.animate === "function") {
    if (S._modalAnim) { try { S._modalAnim.cancel(); } catch (_) {} }
    S._modalAnim = modalEl.animate(
      [{ opacity: 0, scale: "0.965" }, { opacity: 1, scale: "1" }],
      { duration: 240, easing: "cubic-bezier(0.23,1,0.32,1)" }
    );
  }
  SFX.play("open");
}

function closeModal() {
  closeOverlays();
  hidePeek();
  closeCtxMenu();
  // 兜底：就地编辑的节流保存可能还没触发，关面板前立即落盘
  if (persistTimer) {
    clearTimeout(persistTimer);
    persist();
  }
  saveView(S.view);
  modalEl.dataset.closing = "1";
  const finish = () => {
    if (!modalEl.dataset.closing) return; // 关闭途中又被重新打开
    delete modalEl.dataset.closing;
    modalEl.style.display = "none";
    modalEl.style.opacity = "";
    S._modalAnim = null;
  };
  if (!motionReduced() && typeof modalEl.animate === "function") {
    if (S._modalAnim) { try { S._modalAnim.cancel(); } catch (_) {} }
    const anim = modalEl.animate(
      [{ opacity: 1, scale: "1" }, { opacity: 0, scale: "0.98" }],
      { duration: 150, easing: "cubic-bezier(0.23,1,0.32,1)" }
    );
    S._modalAnim = anim;
    anim.onfinish = finish;
    setTimeout(finish, 200); // 兜底，避免后台标签页 rAF 挂起导致未隐藏
  } else {
    finish();
  }
  SFX.play("close");
}

/* ============================================================
 * 注册扩展
 * ============================================================ */
app.registerExtension({
  name: "CharacterPromptManager",
  async setup() {
    injectStyle();
    buildFab();
    buildModal();
    refreshNodeChars();
  },
  async beforeRegisterNodeDef(nodeType, nodeData) {
    if (!nodeData || nodeData.name !== CPM_NODE_TYPE) return;

    const origOnNodeCreated = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function () {
      if (origOnNodeCreated) origOnNodeCreated.apply(this, arguments);
      setupCPMNodeUI(this);
    };

    const origOnConfigure = nodeType.prototype.onConfigure;
    nodeType.prototype.onConfigure = function (info) {
      if (origOnConfigure) origOnConfigure.apply(this, arguments);
      // 工作流载入时恢复下拉框选项
      if (typeof this._cpmSyncDropdowns === "function") this._cpmSyncDropdowns();
      if (app.canvas && app.canvas.setDirty) app.canvas.setDirty(true, true);
    };
  },
});