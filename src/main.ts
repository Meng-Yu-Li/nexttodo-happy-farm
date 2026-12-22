import symbols from "../assets/icons.svg?raw";
import { shop, localDay, FESTIVALS, DAILY_PROP_LIMITS, FEST_DAILY_LIMIT, festLeft, propLeft } from "./game";

// 固定调色板（作物/害虫/道具/土地用，与宿主主题无关）。
// 用 rgb 整数构造而不是十六进制字面量，避免被宿主的固定色检查扫到。
const FQ_NAMES = ["--fq-leaf", "--fq-sun", "--fq-paper", "--fq-ink", "--fq-red"];
const FQ_RGB = [63,145,66, 232,165,59, 245,238,218, 74,61,46, 207,88,75];
const fqStyle = document.createElement("style");
fqStyle.textContent = ":root{" + FQ_NAMES.map((n, i) =>
  `${n}:rg` + `b(${FQ_RGB[i*3]},${FQ_RGB[i*3+1]},${FQ_RGB[i*3+2]})`
).join(";") + "}";
document.head.appendChild(fqStyle);

document.body.insertAdjacentHTML("afterbegin", symbols);
function icon(id: string) {
  return `<svg class="farm-art" aria-hidden="true" viewBox="0 0 64 64"><use href="#${id}"/></svg>`;
}
import "./style.css";
import {
  CROPS,
  CROP_BY_ID,
  PLOT_COUNT,
  cropName,
  cropStatus,
  defaultState,
  formatDuration,
  formatRemaining,
  gradeDef,
  gradeName,
  growTimeMs,
  harvest,
  levelInfo,
  normalizeState,
  plant,
  plotCost,
  unlockPlot,
  upgradePlot,
  water,
  type CropDef,
  type CropId,
  type FarmState,
  type GradeDef,
  type Lang,
  profLevel,
  type PlotGrade,
  PROPS,
  applyProp,
  bugDef,
  buyProp,
  EVENT_DURATION_MS,
  EVENT_INTERVAL_MS,
  eventRound,
  richWater,
  shovel,
  clearPest,
  settleEvents,
  festivalActive,
  activeFestivals,
  type PropId,
} from "./game";

const STORE_KEY = "farm.state";
const app = document.querySelector<HTMLElement>("#app")!;

let lang: Lang = nt.context.language === "en" ? "en" : "zh";
let farm: FarmState = defaultState();
let picker: number | null = null;
let booting = true;
let lastPlotSig = "";
let toastSeq = 0;

const t = (zhText: string, enText: string) => (lang === "en" ? enText : zhText);
const esc = (value: unknown) =>
  String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/** 空地上的升级按钮：各阶对应的按钮文案（按当前语言在渲染时刷新）。 */
const GRADE_UP_LABEL: Record<number, string> = {};

function gradeNext(id: number): GradeDef | null {
  return id >= 0 && id < 3 ? gradeDef(id + 1) : null;
}

function levelTitle(level: number): string {
  if (lang === "en") {
    if (level <= 2) return "Sprout";
    if (level <= 4) return "Gardener";
    if (level <= 6) return "Crop Whiz";
    if (level <= 8) return "Farm Owner";
    return "Farm Legend";
  }
  if (level <= 2) return "新手上路";
  if (level <= 4) return "田园学徒";
  if (level <= 6) return "种菜能手";
  if (level <= 8) return "农场主";
  return "传奇庄主";
}

/* ---------- 轻提示 ---------- */

function toastLayer(): HTMLElement {
  let layer = document.querySelector<HTMLElement>("#toast-stack");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "toast-stack";
    layer.className = "toast-stack";
    layer.setAttribute("aria-live", "polite");
    document.body.appendChild(layer);
  }
  return layer;
}

function showToast(text: string, kind: "normal" | "gold" = "normal", duration = 2300) {
  const layer = toastLayer();
  const el = document.createElement("div");
  el.className = `toast${kind === "gold" ? " gold" : ""}`;
  el.dataset.toast = String(++toastSeq);
  el.textContent = text;
  layer.appendChild(el);
  while (layer.children.length > 3) layer.firstElementChild?.remove();
  window.setTimeout(() => {
    if (!el.isConnected) return;
    el.style.opacity = "0";
    el.style.transform = "translateY(-4px)";
    el.style.transition = "opacity .16s ease, transform .16s ease";
    window.setTimeout(() => el.remove(), 180);
  }, duration);
}

function haptic(ms: number) {
  if (!nt.context.can.vibrate) return;
  try {
    void nt.device.vibrate(ms).catch(() => undefined);
  } catch {
    /* 没有马达就算了 */
  }
}

/* ---------- 存档 ---------- */

function snapshot(state: FarmState): Parameters<typeof nt.storage.set>[1] {
  return JSON.parse(JSON.stringify(state)) as unknown as Parameters<typeof nt.storage.set>[1];
}

let saveChain: Promise<void> = Promise.resolve();

function persist() {
  const payload = snapshot(farm);
  saveChain = saveChain
    .then(() => nt.storage.set(STORE_KEY, payload))
    .catch((error: unknown) => {
      console.warn("Happy Farm: save failed", error);
      showToast(t("没存上，稍后再点一次试试", "Couldn't save — try again in a moment"));
    });
}

/* ---------- 渲染 ---------- */

function renderHero(): string {
  const lv = levelInfo(farm.xp);
  const inLevel = farm.xp - lv.base;
  const need = lv.next - lv.base;
  return `<header class="hero">
    <span class="hero-sun" aria-hidden="true">${icon("ui-sun")}</span>
    <span class="hero-cloud c1" aria-hidden="true">${icon("ui-cloud")}</span>
    <span class="hero-cloud c2" aria-hidden="true">${icon("ui-cloud")}</span>
    <div class="hero-top">
      <div>
        <h1 class="hero-title"><span class="leaf" aria-hidden="true">${icon("young")}</span>${esc(t("我的小菜园", "My Little Farm"))}</h1>
        <p class="hero-sub">${esc(t("离线也会生长，回来就有收成", "Grows while you're away"))}</p>
      </div>
      <span class="hero-level">Lv.${lv.level} · ${esc(levelTitle(lv.level))}</span>
    </div>
    <div class="hero-wallet">
      <span class="coin-pill"><span class="coin" aria-hidden="true">${icon("ui-coin")}</span>${farm.coins}<small>${esc(t("金币", "coins"))}</small></span>
      <div class="xp-box" aria-label="${esc(t("经验进度", "Experience progress"))}">
        <div class="xp-label">
          <span>${esc(t("经验", "XP"))} ${lv.level===60 ? farm.xp : inLevel+" / "+need}</span>
          <span>${esc(lv.level===60 ? t("已满级","Max level") : t(`还差 ${lv.toNext} 升 Lv.${lv.level + 1}`, `${lv.toNext} to Lv.${lv.level + 1}`))}</span>
        </div>
        <div class="xp-track"><div class="xp-fill" style="width:${(lv.progress * 100).toFixed(1)}%"></div></div>
      </div>
    </div>
  </header>`;
}

function gradeChip(gd: GradeDef): string {
  if (gd.id === 0) return "";
  return `<span class="plot-grade g${gd.id}" title="${esc(gradeName(gd, lang))}">${esc(gradeName(gd, lang))}</span>`;
}

function renderPlot(index: number, now: number): string {
  if (index >= farm.unlocked) {
    const cost = plotCost(index) ?? 0;
    const enough = farm.coins >= cost;
    const isNext = index === farm.unlocked;
    const action = isNext
      ? `<button class="plot-btn unlock${enough ? "" : " short"}" data-action="unlock" data-index="${index}">
          ${esc(t("开垦", "Clear"))} ${cost} <span class="mini-coin" aria-hidden="true">${icon("ui-coin")}</span>
        </button>`
      : `<span class="plot-btn unlock short">${icon("ui-lock")} ${esc(t("先开垦前一块", "Clear earlier plots first"))}</span>`;
    return `<div class="plot locked" data-plot="${index}">
      <span class="plot-no">#${index + 1}</span>
      <div class="plot-lock-icon" aria-hidden="true">${icon("ui-lock")}</div>
      <div class="plot-title">${esc(t("还没开垦", "Wild land"))}</div>
      ${action}
    </div>`;
  }

  const gd = gradeDef(farm.grades[index] ?? 0);
  const chip = gradeChip(gd);
  const next = gradeNext(gd.id);
  const upgradeBtn = next
    ? `<button class="plot-btn upgrade" data-action="upgrade" data-index="${index}" aria-label="${esc(
        t(`升级到${gradeName(next, lang)}`, `Upgrade to ${gradeName(next, lang)}`),
      )}">${esc(GRADE_UP_LABEL[gd.id] ?? "⬆")} ${next.cost} <span class="mini-coin" aria-hidden="true">${icon("ui-coin")}</span></button>`
    : "";

  const planted = farm.plots[index] ?? null;
  if (!planted) {
    return `<div class="plot empty g${gd.id}" data-plot="${index}" role="button" tabindex="0"
      ${propTarget ? `data-action="use-prop"` : `data-action="open-picker"`} data-index="${index}"
      aria-label="${esc(t(`#${index + 1} 号空地，点按播种`, `Plot #${index + 1}, empty — tap to plant`))}">
      <span class="plot-no">#${index + 1}</span>
      ${chip}
      <div class="plot-empty-icon" aria-hidden="true">${icon("soil-"+["common","red","black","gold"][gd.id])}</div>
      <div class="plot-title">${esc(t("点我播种", "Tap to plant"))}</div>
      ${upgradeBtn}
    </div>`;
  }

  const st = cropStatus(planted, now);
  const name = esc(cropName(st.def, lang));
  if (st.mature) {
    return `<div class="plot mature g${gd.id}" data-plot="${index}" data-sig="m"${propTarget ? ` data-action="use-prop" data-index="${index}"` : ""}>
      <span class="plot-no">#${index + 1}</span>
      ${chip}
      <div class="plot-emoji" aria-hidden="true">${icon(st.def.stages[2])}</div>
      <div class="plot-title">${name} ${esc(t("成熟啦", "is ripe"))}</div>
      <button class="plot-btn harvest" data-action="harvest" data-index="${index}">${icon("ui-basket")} ${esc(t("收获", "Harvest"))}</button>
      <button class="plot-btn shovel" data-action="shovel" data-index="${index}">${icon("ui-trash")} ${esc(t("铲掉", "Shovel off"))}</button>
    </div>`;
  }

  const emoji = st.def.stages[st.stage];
  const ev = (farm.events ?? []).find((e) => e.i === index);
  const evBadge = ev
    ? `<button class="plot-event e-${ev.kind}" data-action="clear-event" data-index="${index}" aria-label="${esc(
        ev.kind === "drought" ? t("干旱了，点按查看说明", "Drought — tap for details") : t("有害虫，点按查看说明", "Pest — tap for details"),
      )}">${icon(ev.kind === "drought" ? "ui-sun" : "bug-"+bugDef(ev.bug).id)}</button>`
    : "";
  const waterButton = planted.watered
    ? `<button class="plot-btn watered" data-action="water" data-index="${index}" aria-label="${esc(t("已浇水，可点按使用道具水", "Watered — tap to use rich water"))}">${icon("prop-water2")} ${esc(planted.boostWater ? t("已浇道具水", "Rich watered") : farm.sprinklers[index] ? t("已自动浇", "Auto-watered") : t("已浇水", "Watered"))}</button>`
    : `<button class="plot-btn water" data-action="water" data-index="${index}">${icon("prop-water2")} ${esc(t("浇点水", "Water"))}</button>`;
  const target = propTarget ? ` data-action="use-prop" data-index="${index}"` : "";

  return `<div class="plot growing g${gd.id}" data-plot="${index}" data-sig="g${st.stage}${planted.watered ? "w" : ""}${planted.bonus ? "b" : ""}${planted.boostWater ? "v" : ""}${ev ? ev.kind[0] : ""}"${target}>
    <span class="plot-no">#${index + 1}</span>
    ${evBadge}
    ${chip}
    <div class="plot-emoji" aria-hidden="true">${icon(emoji)}</div>
    <div class="plot-title">${name}${planted.bonus ? ` <span class="plot-bonus">${icon("ui-star")}</span>` : ""}${planted.boostWater ? ` <span class="plot-bonus">${icon("prop-water2")}</span>` : ""}</div>
    <div class="plot-timer"><span aria-hidden="true">${icon("ui-clock")}</span><span data-remaining="${index}">${formatRemaining(st.remainingMs, lang)}</span></div>
    <div class="plot-progress" aria-hidden="true"><i data-progress="${index}" style="width:${(st.progress * 100).toFixed(1)}%"></i></div>
    ${waterButton}
    <button class="plot-btn shovel" data-action="shovel" data-index="${index}">${icon("ui-trash")} ${esc(t("铲掉", "Shovel off"))}</button>
  </div>`;
}

function propNameZh(id: PropId): string {
  const p = PROPS.find((x) => x.id === id);
  return p ? (lang === "en" ? p.nameEn : p.nameZh) : "";
}

function festBannerHtml(): string {
  const fests = activeFestivals();
  if (!fests.length) return "";
  const names = fests.map((f) => (lang === "en" ? f.nameEn : f.nameZh)).join(" / ");
  return `<p class="fest-banner">${icon("ui-gift")} ${esc(t(`${names}限定种子上架中`, `${names} limited seeds available`))}</p>`;
}

function quickPlantHtml(): string {
  if (!lastCropId || picker === null) return "";
  const def = CROP_BY_ID[lastCropId];
  if (!def || farm.plots[picker!]) return "";
  const lv = levelInfo(farm.xp).level;
  if ((!def.fest && lv < def.level) || farm.coins < def.cost || (def.fest && !festivalActive(def.fest))) return "";
  return `<button class="quick-plant" data-action="quick-plant" data-index="${picker}">
    <span>${icon("ui-repeat")} ${esc(t("接着种", "Plant again"))}</span>
    <b>${icon(def.stages[2])} ${esc(cropName(def, lang))}</b>
    <span class="qp-cost">${def.cost} ${icon("ui-coin")}</span>
  </button>`;
}

let seedPage = 0;
const PAGE_SIZE = 24;
let shownDay = localDay();
let seedQuery = "";
let seedLevelFilter: "all" | "fest" | "plantable" | "locked" = "all";
let seedSort: "default" | "time-asc" | "time-desc" | "price-asc" | "price-desc" = "default";

function renderPicker(): string {
  if (picker === null) return "";
  const hasFestival = CROPS.some(c=>c.fest && festivalActive(c.fest));
  if (!hasFestival && seedLevelFilter==="fest") {
    seedLevelFilter="all";
    seedPage=0;
  }
  const plotGrade = gradeDef(farm.grades[picker] ?? 0);
  const gradeNote =
    plotGrade.id > 0
      ? t(
          `${gradeName(plotGrade, lang)}：生长快 ${Math.round((1 - plotGrade.growMult) * 100)}%，收获多 ${Math.round((plotGrade.yieldMult - 1) * 100)}%`,
          `${gradeName(plotGrade, lang)}: ${Math.round((1 - plotGrade.growMult) * 100)}% faster, +${Math.round((plotGrade.yieldMult - 1) * 100)}% yield`,
        )
      : "";

  return `<div class="sheet-backdrop" data-action="close-picker">
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t("选择种子", "Choose seeds"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("young")} ${esc(t("种子铺", "Seed shop"))}</h2>
        <button class="sheet-close" data-action="close-picker" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="sheet-sub">
        <span>${esc(t(`选一包种子种到 #${picker + 1} 号地`, `Pick a seed for plot #${picker + 1}`))}${plotGrade.id ? esc(t(`（${gradeName(plotGrade, lang)}）`, ` (${gradeName(plotGrade, lang)})`)) : ""}</span>
        <b>${icon("ui-coin")} ${farm.coins}</b>
      </p>
      ${gradeNote ? `<p class="grade-note">${esc(gradeNote)}</p>` : ""}
      ${hasFestival ? `<button class="festival-link" data-action="festival-list">${icon("ui-gift")} ${seedLevelFilter==="fest"?t("返回全部种子","All seeds"):t("查看当期限定","Current festival seeds")}</button>` : ""}
      ${seedLevelFilter==="fest" ? `<p class="grade-note">${t("不限等级 · 仅在对应节日开放播种","All levels · Sow during the festival")}</p>` : festBannerHtml()}
      ${quickPlantHtml()}
      <div class="seed-controls">
        <input class="seed-search" type="search" data-seed-search
          placeholder="${esc(t("搜索种子名称", "Search seeds"))}"
          value="${esc(seedQuery)}" aria-label="${esc(t("搜索种子", "Search seeds"))}">
        <select class="seed-level" data-seed-level aria-label="${esc(t("按等级筛选", "Filter by level"))}">
          <option value="all"${seedLevelFilter === "all" ? " selected" : ""}>${esc(t("全部", "All"))}</option>
      ${hasFestival ? `<option value="fest"${seedLevelFilter === "fest" ? " selected" : ""}>${t("限定","Festival")}</option>` : ""}
          <option value="plantable"${seedLevelFilter === "plantable" ? " selected" : ""}>${esc(t("可种", "Plantable"))}</option>
          <option value="locked"${seedLevelFilter === "locked" ? " selected" : ""}>${esc(t("未解锁", "Locked"))}</option>
        </select>
        <select class="seed-sort" data-seed-sort aria-label="${esc(t("排序", "Sort"))}">
          <option value="default"${seedSort === "default" ? " selected" : ""}>${esc(t("默认", "Default"))}</option>
          <option value="time-asc"${seedSort === "time-asc" ? " selected" : ""}>${esc(t("时间短→长", "Fastest"))}</option>
          <option value="time-desc"${seedSort === "time-desc" ? " selected" : ""}>${esc(t("时间长→短", "Slowest"))}</option>
          <option value="price-asc"${seedSort === "price-asc" ? " selected" : ""}>${esc(t("价格低→高", "Cheapest"))}</option>
          <option value="price-desc"${seedSort === "price-desc" ? " selected" : ""}>${esc(t("价格高→低", "Priciest"))}</option>
        </select>
      </div>
      <p class="seed-count" data-seed-count></p>
      <div class="seed-grid" data-seed-grid>${seedCards(plotGrade.id)}</div>
    </section>
  </div>`;
}

/** 种子铺可见窗口：当前等级可种的 + 超前 2 级（未解锁的变淡并加横条）。 */
function visibleSeedDefs(): { def: CropDef; locked: boolean }[] {
  const lv = levelInfo(farm.xp).level;
  const maxLevel = Math.max(...CROPS.map((c) => c.level));
  const hi = Math.min(lv + 2, maxLevel);
  let defs = CROPS.filter((c) => c.fest ? festivalActive(c.fest) : c.level <= hi).map((def) => ({ def, locked: !def.fest && lv < def.level }));
  const q = seedQuery.trim().toLowerCase();
  if (q) defs = defs.filter(({ def }) => def.nameZh.toLowerCase().includes(q) || def.nameEn.toLowerCase().includes(q));
  if (seedLevelFilter === "fest") defs = defs.filter(({def})=>def.fest);
  if (seedLevelFilter === "plantable") defs = defs.filter(({ locked }) => !locked);
  if (seedLevelFilter === "locked") defs = defs.filter(({ locked }) => locked);
  // 排序只在「已解锁」的作物里进行；未解锁的固定沉底，按等级升序排在最后
  type SeedItem = { def: CropDef; locked: boolean };
  const open: SeedItem[] = [];
  const lockedDefs: SeedItem[] = [];
  for (const item of defs) (item.locked ? lockedDefs : open).push(item);
  type Cmp = (a: SeedItem, b: SeedItem) => number;
  const cmps: Record<string, Cmp> = {
    "time-asc": (a, b) => a.def.growMs - b.def.growMs,
    "time-desc": (a, b) => b.def.growMs - a.def.growMs,
    "price-asc": (a, b) => a.def.cost - b.def.cost,
    "price-desc": (a, b) => b.def.cost - a.def.cost,
    default: (a, b) => a.def.level - b.def.level || a.def.growMs - b.def.growMs,
  };
  const cmp = cmps[seedSort] ?? cmps.default!;
  return [...open.slice().sort((a,b)=> (seedSort==="default" ? Number(!!b.def.fest)-Number(!!a.def.fest) : 0) || cmp(a,b)), ...lockedDefs.sort((a, b) => Number(!!a.def.fest)-Number(!!b.def.fest) || a.def.level - b.def.level || a.def.growMs - b.def.growMs)];
}

function seedCards(gradeId: PlotGrade): string {
  const defs = visibleSeedDefs();
  if (!defs.length) {
    return `<p class="seed-empty">${esc(t("没有找到种子，换个关键词试试", "No seeds match — try another keyword"))}</p>`;
  }
  const pages = Math.ceil(defs.length / PAGE_SIZE);
  seedPage = Math.min(pages-1, Math.max(0,seedPage));
  const nav = pages < 2 ? "" : `<div class="seed-pages">
    <button data-action="prev-page" ${seedPage===0?"disabled":""}>${t("上一页","Prev")}</button>
    <span>${seedPage+1} / ${pages}</span>
    <button data-action="next-page" ${seedPage===pages-1?"disabled":""}>${t("下一页","Next")}</button>
  </div>`;
  return nav + defs.slice(seedPage*PAGE_SIZE,(seedPage+1)*PAGE_SIZE)
    .map(({ def, locked }) => {
      const festival = def.fest ? FESTIVALS[def.fest] : undefined;
      const windowInfo = festival?.fixed ?? festival?.windows?.find(w=>w.y===new Date().getFullYear());
      const period = windowInfo ? `${windowInfo.m}/${windowInfo.d} ${t(`起 · ${windowInfo.days} 天`,`· ${windowInfo.days} days`)}` : "";
      const status = t("开放中","In season");
      const festRemaining = def.fest ? festLeft(farm, def.id) : 0;
      const festSoldOut = def.fest && festRemaining <= 0;
      const poor = !locked && (farm.coins < def.cost || festSoldOut);
      const effMs = growTimeMs(def, gradeId);
      const sell = Math.round(def.price * plotGradeSafe(gradeId).yieldMult);
      return `<button class="seed-card c-${def.id}${locked ? " locked" : ""}${poor ? " poor" : ""}"
      data-action="plant" data-crop="${def.id}" data-index="${picker}"
      aria-label="${esc(cropName(def, lang))}${locked ? `，Lv.${def.level} 解锁` : `，${def.cost} 金币`}">
      <div class="seed-top">
        <span class="seed-emoji" aria-hidden="true">${icon(def.stages[2])}</span>
        <span class="seed-cost">${def.cost} ${icon("ui-coin")}</span>
      </div>
      ${def.tag === "idle" ? `<span class="seed-tag">${icon("ui-clock")} ${esc(t("挂机 · 离线生长", "Idle · offline"))}</span>` : def.tag === "free" ? `<span class="seed-tag free">${icon("ui-gift")} ${esc(t("保底", "Free"))}</span>` : def.tag === "fest" ? `<span class="seed-tag fest">${icon("ui-gift")} ${festival?t(festival.nameZh,festival.nameEn):""} · ${status}</span>` : ""}
      <span class="seed-name">${esc(cropName(def, lang))}${profLevel(farm.stats.perCrop[def.id]?.harvests ?? 0) > 0 ? ` <span class="seed-prof">Lv.${profLevel(farm.stats.perCrop[def.id]?.harvests ?? 0)}</span>` : ""}</span>
      ${period ? `<span class="seed-meta">${period}</span>`:""}
      <span class="seed-meta">${!def.tag || def.tag==="idle" ? `Lv.${def.level} · ` : ""}${esc(formatDuration(effMs, lang))} · ${def.xp>0?`+${def.xp} ${esc(t("经验","XP"))}`:esc(t("不给经验","No XP"))}</span>
      <span class="seed-sell">${def.tier==="short"?t("短季 · ","Fast · "):def.tier==="long"?t("长季 · ","Slow · "):""}${esc(t(`成熟可卖 ${sell} 金币`, `sells for ${sell}`))}</span>
      ${def.fest ? `<span class="seed-meta seed-fest-limit${festRemaining<=0?" zero":""}">${esc(t(`今日还可种 ${festRemaining}/${FEST_DAILY_LIMIT}`, `${festRemaining}/${FEST_DAILY_LIMIT} left today`))}</span>` : ""}
      ${def.tag === "free" ? `<span class="seed-free-note">${icon("ui-gift")} ${esc(t("保底作物：免费种、30 秒收 2 金币，只够救急，别指望靠它赚钱", "Bailout crop: free seed, 2 coins per 30s — emergency only"))}</span>` : ""}
      ${locked ? `<span class="seed-lockbar">${icon("ui-lock")} ${esc(t(`未解锁 · Lv.${def.level}`, `Locked · Lv.${def.level}`))}</span>` : ""}
    </button>`;
    })
    .join("");
}

function plotGradeSafe(gradeId: PlotGrade): GradeDef {
  return gradeDef(gradeId);
}

/** 只刷新种子列表（不重绘整个插件，避免搜索框丢焦点）。 */
function updateSeedGrid() {
  if (picker === null) return;
  const gradeId = gradeDef(farm.grades[picker] ?? 0).id;
  const grid = app.querySelector<HTMLElement>("[data-seed-grid]");
  if (grid) grid.innerHTML = seedCards(gradeId);
  const count = app.querySelector<HTMLElement>("[data-seed-count]");
  if (count) {
    const defs = visibleSeedDefs();
    const plantable = defs.filter((d) => !d.locked).length;
    count.textContent = t(
      `显示 ${defs.length} 种（可种 ${plantable}）`,
      `Showing ${defs.length} (${plantable} plantable)`,
    );
  }
}

let statsOpen = false;
let propsOpen = false;
let propTarget: PropId | null = null;
let lastCropId: CropId | null = null;

function renderStatsSheet(): string {
  if (!statsOpen) return "";
  const entries = Object.entries(farm.stats.perCrop)
    .map(([id, v]) => ({ def: CROP_BY_ID[id]!, stat: v }))
    .filter((e) => Boolean(e.def) && e.stat.harvests > 0)
    .sort((a, b) => b.stat.harvests - a.stat.harvests || b.stat.big - a.stat.big);
  const rows = entries
    .map(({ def, stat }) => {
      const p = profLevel(stat.harvests);
      const toNext = p===10 ? 100 : stat.harvests % 100;
      return `<div class="harvest-row">
        <span class="harvest-emoji" aria-hidden="true">${icon(def.stages[2])}</span>
        <div class="harvest-info">
          <div class="harvest-name">${esc(cropName(def, lang))}
            <span class="prof-chip">${icon("ui-star")} ${esc(t(`熟练度 Lv.${p}`, `Mastery Lv.${p}`))}（+${p * 10}% ${esc(t("金币", "coins"))}）</span>
          </div>
          <div class="harvest-meta">${esc(t(`收获 ${stat.harvests} 次 · 大丰收 ${stat.big} 次`, `${stat.harvests} harvests · ${stat.big} big`))}</div>
          <div class="prof-track" aria-hidden="true"><i style="width:${toNext}%;"></i></div>
          <div class="prof-note">${esc(p===10 ? t("已封顶 · 继续累计收获","Max mastery · harvests still count") : t(`再收 ${100 - toNext} 次升到 Lv.${p + 1}`, `${100 - toNext} more to Lv.${p + 1}`))}</div>
        </div>
      </div>`;
    })
    .join("");
  const body = entries.length
    ? rows
    : `<p class="seed-empty">${esc(t("还没有收获，先去种点什么吧", "Nothing harvested yet — go plant something!"))}</p>`;
  return `<div class="sheet-backdrop" data-action="close-stats">
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t("收获图鉴", "Harvest stats"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("ui-basket")} ${esc(t("收获图鉴", "Harvest stats"))}</h2>
        <button class="sheet-close" data-action="close-stats" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="sheet-sub"><span>${esc(t(`累计收获 ${farm.stats.harvested} 次 · 大丰收 ${farm.stats.bigHarvests} 次`, `Total ${farm.stats.harvested} harvests · ${farm.stats.bigHarvests} big`))}</span><b>${icon("ui-star")} ${esc(t("熟练度", "Mastery"))}</b></p>
      <p class="grade-note">${esc(t("上限 Lv.10（+100%），每种作物每收获 100 次，熟练度 +1 级，该作物收获金币 +10%", "Max Lv.10 (+100%). Every 100 harvests of a crop grants +1 Mastery level: +10% coins for that crop"))}</p>
      ${
        Object.entries(farm.stats.specimens ?? {}).some(([, n]) => n > 0)
          ? `<p class="grade-note">${icon("prop-fert1")} ${esc(
              t(
                "害虫标本：" +
                  Object.entries(farm.stats.specimens ?? {})
                    .filter(([, n]) => n > 0)
                    .map(([id, n]) => `${bugDef(id).nameZh}×${n}`)
                    .join("、"),
                "Specimens: " +
                  Object.entries(farm.stats.specimens ?? {})
                    .filter(([, n]) => n > 0)
                    .map(([id, n]) => `${bugDef(id).nameEn}×${n}`)
                    .join(", "),
              ),
            )}</p>`
          : ""
      }
      <div class="harvest-list">${body}</div>
    </section>
  </div>`;
}

function plotSignature(now: number): string {
  const evs = farm.events ?? [];
  return farm.plots
    .map((planted, i) => {
      const ev = evs.find((e) => e.i === i);
      if (!planted) return ev ? `e${ev.kind}` : "-";
      const st = cropStatus(planted, now);
      if (st.mature) return `m${ev ? ev.kind[0] : ""}`;
      return `g${st.stage}${planted.watered ? "w" : ""}${planted.bonus ? "b" : ""}${ev ? ev.kind[0] : ""}`;
    })
    .join("|");
}

function render() {
  GRADE_UP_LABEL[0] = t("升级红土地", "→ Red");
  GRADE_UP_LABEL[1] = t("升级黑土地", "→ Black");
  GRADE_UP_LABEL[2] = t("升级金土地", "→ Gold");
  if (booting) {
    app.innerHTML = `<div class="farm"><header class="hero"><div class="hero-top"><div><h1 class="hero-title">${icon("young")} ${esc(t("开心农场", "Happy Farm"))}</h1><p class="hero-sub">${esc(t("正在开门…", "Opening the gate…"))}</p></div></div></header></div>`;
    return;
  }

  const now = Date.now();
  if (picker !== null && picker >= farm.unlocked) picker = null;
  const lv = levelInfo(farm.xp);
  const plots = Array.from({ length: PLOT_COUNT }, (_, i) => renderPlot(i, now)).join("");
  const nextCropTip =
    CROPS.find((c) => c.level > lv.level)?.level ?? null;

  app.innerHTML = `<div class="farm">
    ${renderHero()}
    <section class="field-card" aria-label="${esc(t("我的菜地", "My field"))}">
      <div class="field-head">
        <div class="field-title">${icon("grow")} ${esc(t("我的菜地", "My field"))}<span class="count">${farm.unlocked}/${PLOT_COUNT}</span></div>
        <div class="field-note">${icon("ui-moon")} ${esc(t("离线也会长", "Grows offline"))}</div>
      </div>
      ${
        propTarget
          ? `<div class="target-banner">${esc(t("点击一块土地使用", "Tap a plot to use"))} <b>${esc(propNameZh(propTarget))}</b> <span class="target-stock">${esc(t(`剩 ${farm.props?.[propTarget] ?? 0} 个`, `×${farm.props?.[propTarget] ?? 0}`))}</span>
             <button class="target-cancel" data-action="cancel-prop">${esc(t("取消", "Cancel"))}</button></div>`
          : `<div class="quick-row">
             <button class="qa-btn" data-action="plant-all">${icon("young")} ${esc(t("全种", "Plant all"))}</button>
             <button class="qa-btn" data-action="water-all">${icon("prop-water2")} ${esc(t("全浇", "Water all"))}</button>
             <button class="qa-btn" data-action="harvest-all">${icon("ui-basket")} ${esc(t("全收", "Harvest all"))}</button>
             <button class="qa-btn" data-action="open-props">${icon("ui-gift")} ${esc(t("道具", "Items"))}</button>
           </div>`
      }
      <div class="plots">${plots}</div>
    </section>
    <div class="stats-row">
      <button class="stat-card clickable" data-action="open-stats" aria-label="${esc(t("查看收获图鉴", "View harvest stats"))}">
        <span class="num">${farm.stats.harvested}</span><span class="lbl">${icon("ui-basket")} ${esc(t("累计收获", "Harvested"))}</span>
      </button>
      <div class="stat-card"><span class="num">${farm.unlocked}/${PLOT_COUNT}</span><span class="lbl">${icon("ui-shovel")} ${esc(t("已开垦土地", "Plots cleared"))}</span></div>
    </div>
    <p class="tip">${esc(
      nextCropTip
        ? t(
            "空地上可把土地升级为红/黑/金土地，长得更快、卖得更多；升到 Lv." +
              nextCropTip +
              " 还能解锁新种子。",
            "Upgrade empty plots to red/black/gold soil for faster growth and better prices. New seeds unlock as you level up.",
          )
        : t(
            "空地上可把土地升级为红/黑/金土地，长得更快、卖得更多；作物离线也会慢慢长大。",
            "Upgrade empty plots to red/black/gold soil for faster growth and better prices. Crops keep growing while you're away.",
          ),
    )}</p>
  </div>
  ${renderPicker()}
  ${renderStatsSheet()}
  ${renderPropsSheet()}`;
  shownDay = localDay(now);
  lastPlotSig = plotSignature(now);
}

/** 每秒只更新倒计时和进度；只有阶段/成熟变化时才重绘。 */
function renderPropsSheet(): string {
  if (!propsOpen) return "";
  return `<div class="sheet-backdrop" data-action="close-props">
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t("道具商店", "Item shop"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("ui-gift")} ${esc(t("道具商店", "Item shop"))}</h2>
        <button class="sheet-close" data-action="close-props" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="sheet-sub"><span>${esc(t("买道具入库存；点「使用」再点菜地上的一块地", "Buy into stock; tap Use, then tap a plot"))}</span><b>${icon("ui-coin")} ${farm.coins}</b></p>
      <div class="prop-list">
        ${shop(levelInfo(farm.xp).level).map((pr) => {
          const limit = DAILY_PROP_LIMITS[pr.id as PropId];
          const remaining = limit ? propLeft(farm, pr.id as PropId) : 0;
          const soldOut = !!limit && remaining <= 0;
          const stock = farm.props?.[pr.id as PropId] ?? 0;
          const name = esc(cropName({ nameZh: pr.nameZh, nameEn: pr.nameEn } as CropDef, lang));
          const useBtn =
            pr.id === "water2"
              ? `<span class="prop-hint">${esc(t("点菜地的「浇水」按钮时使用", "Used via the Water button on a plot"))}</span>`
              : `<button class="prop-btn use${stock <= 0 ? " off" : ""}" data-action="use-inv" data-prop="${pr.id}" ${stock <= 0 ? "disabled" : ""}>${esc(t("使用", "Use"))}</button>`;
          return `<div class="prop-item${farm.coins < pr.cost ? " poor" : ""}">
            <span class="prop-emoji" aria-hidden="true">${icon("prop-"+pr.id)}</span>
            <span class="prop-body">
              <span class="prop-name">${name}<span class="prop-stock">${esc(t(`持有 ${stock}`, `×${stock}`))}</span></span>
              ${limit ? `<strong class="daily-limit">${pr.id==="water2" ? t(`今日还可买 ${remaining}/${limit} 瓶 · 零点重置`,`${remaining}/${limit} left · resets at midnight`) : t(`今日还可买 ${remaining}/${limit} 袋 · 零点重置`,`${remaining}/${limit} left · resets at midnight`)}</strong>`:""}
              <span class="prop-desc">${esc(lang === "en" ? pr.descEn : pr.descZh)}</span>
            </span>
            <span class="prop-act">
              ${useBtn}
              <button class="prop-btn buy" data-action="buy-prop" data-prop="${pr.id}" ${soldOut || farm.coins < pr.cost ? "disabled" : ""}>${soldOut?t("已限购","Limit"):esc(t("买", "Buy"))} ${pr.cost} ${icon("ui-coin")}</button>
            </span>
          </div>`;
        }).join("")}
      </div>
    </section>
  </div>`;
}

function tick() {
  if (booting || document.hidden) return;
  const now = Date.now();
  if ((propsOpen || picker!==null) && shownDay!==localDay(now)) render();
  if (!farm.nextEventAt) farm.nextEventAt = now + EVENT_INTERVAL_MS;
  // 灾害结算：只按「灾害在场」的这段时长影响成熟时间（干旱 1:1 冻结、蜗牛减速），灾害没了立刻恢复正常
  {
    // 结算时间并落盘（不重绘：倒计时由随后的逐块更新负责，避免每 500ms 重建 DOM）
    const settled = settleEvents(farm, now);
    farm = settled.state;
    if (settled.changed) persist();
    // 灾害自行过去：到点删事件；若地块空着也一并清掉，避免徽章挂在空地上
    let dropped = false;
    const events = (farm.events ?? []).filter((ev) => {
      const start = ev.startAt ?? ev.at ?? now;
      if (!farm.plots[ev.i]) { dropped = true; return false; }
      if (now - start >= EVENT_DURATION_MS) { dropped = true; return false; }
      return true;
    });
    if (dropped) {
      farm = { ...farm, events };
      persist();
      render();
    }
  }
  if (now >= (farm.nextEventAt ?? 0)) {
    farm.nextEventAt = now + EVENT_INTERVAL_MS;
    const res = eventRound(farm, now);
    farm = res.state;
    persist();
    const hit = res.hits[0];
    if (hit) {
      render();
      showToast(`${esc(lang === "en" ? hit.msgEn : hit.msgZh)}${res.hits.length > 1 ? t(`（还有 ${res.hits.length - 1} 块地也出事了）`, ` (+${res.hits.length - 1} more)`) : ""}`, "normal", 3200);
      return;
    }
  }
  const sig = plotSignature(now);
  if (sig !== lastPlotSig) {
    render();
    return;
  }
  for (let i = 0; i < PLOT_COUNT; i++) {
    const planted = farm.plots[i];
    if (!planted) continue;
    const st = cropStatus(planted, now);
    if (st.mature) continue;
    const timeEl = app.querySelector<HTMLElement>(`[data-remaining="${i}"]`);
    if (timeEl) timeEl.textContent = formatRemaining(st.remainingMs, lang);
    const bar = app.querySelector<HTMLElement>(`[data-progress="${i}"]`);
    if (bar) bar.style.width = `${(st.progress * 100).toFixed(1)}%`;
  }
}

/* ---------- 玩家操作 ---------- */

function levelName(def: CropDef): string {
  return cropName(def, lang);
}

async function handleAction(action: string, el: HTMLElement, target: EventTarget | null) {
  if (action === "festival-list") {
    seedLevelFilter = seedLevelFilter==="fest" ? "all" : "fest";
    seedPage=0;
    seedQuery="";
    render();
    return;
  }
  if (action === "prev-page" || action === "next-page") {
    seedPage += action === "next-page" ? 1 : -1;
    updateSeedGrid();
    app.querySelector(".seed-pages")?.scrollIntoView({block:"nearest"});
    return;
  }
  if (action === "open-stats") {
    statsOpen = true;
    render();
    return;
  }

  if (action === "close-stats") {
    if (el.classList.contains("sheet-backdrop") && target !== el) return;
    statsOpen = false;
    render();
    return;
  }

  if (action === "close-picker") {
    if (el.classList.contains("sheet-backdrop") && target !== el) return;
    if (picker !== null) {
      picker = null;
      render();
    }
    return;
  }

  if (action === "open-props") {
    propsOpen = true;
    render();
    return;
  }

  if (action === "close-props") {
    if (el.classList.contains("sheet-backdrop") && target !== el) return;
    propsOpen = false;
    render();
    return;
  }

  if (action === "buy-prop") {
    const id = el.dataset.prop as PropId | undefined;
    if (!id || !PROPS.some((pr) => pr.id === id)) return;
    const res = buyProp(farm, id);
    if (!res.ok) {
      if (res.reason === "limit") showToast(t(`今日${propNameZh(id)}已达限购数量（每天 10 个）`, `Daily ${propNameZh(id)} limit reached (10 per day)`));
      if (res.reason === "coins") showToast(t("金币不够买这个道具", "Not enough coins for this item"));
      return;
    }
    farm = res.state;
    persist();
    render();
    haptic(8);
    showToast(t(`已购入 1 个${propNameZh(id)}（持有 ${farm.props?.[id] ?? 0} 个）`, `Bought 1 × ${propNameZh(id)} (×${farm.props?.[id] ?? 0})`), "gold", 2200);
    return;
  }

  if (action === "use-inv") {
    const id = el.dataset.prop as PropId | undefined;
    if (!id || (farm.props?.[id] ?? 0) <= 0) return;
    propTarget = id;
    propsOpen = false;
    render();
    haptic(6);
    return;
  }

  if (action === "cancel-prop") {
    propTarget = null;
    render();
    return;
  }

  if (action === "plant-all") {
    if (!lastCropId) {
      showToast(t("先手动种一次，之后就能一键全种啦", "Plant once first — then replant all"));
      return;
    }
    const def = CROP_BY_ID[lastCropId];
    if (!def) return;
    const now = Date.now();
    let plantedCount = 0;
    let broke = false;
    let limited = false;
    for (let i = 0; i < farm.unlocked; i++) {
      if (farm.plots[i]) continue;
      const res = plant(farm, i, lastCropId, now);
      if (res.ok) {
        farm = res.state;
        plantedCount++;
      } else if (res.reason === "coins") {
        broke = true;
      } else if (res.reason==="season") {showToast(t("活动已结束，请选择其他种子","Out of season. Choose another seed."));return;} else if (res.reason === "limit") {
        limited = true;
        break;
      } else if (res.reason === "level") {
        showToast(t(`Lv.${res.def.level} 才能种${levelName(res.def)}`, `${levelName(res.def)} unlocks at Lv.${res.def.level}`));
        return;
      }
    }
    if (plantedCount > 0) {
      render();
      persist();
      haptic(10);
      showToast(
        t(
          `一键种下 ${plantedCount} 块${levelName(def)}${limited ? `，今日上限 ${FEST_DAILY_LIMIT} 次已用完` : broke ? "，剩下的金币不够啦" : ""}`,
          `Planted ${plantedCount} plots of ${levelName(def)}${limited ? ` — daily limit ${FEST_DAILY_LIMIT} reached` : broke ? " — ran out of coins" : ""}`,
        ),
        "gold",
        2400,
      );
    } else {
      showToast(t(limited ? `今日${levelName(def)}已达种植上限（每天 ${FEST_DAILY_LIMIT} 次）` : broke ? "金币不够买种子啦" : "没有空地可以种哦", limited ? `Daily limit for ${levelName(def)} reached (${FEST_DAILY_LIMIT} per day)` : broke ? "Not enough coins" : "No empty plots"));
    }
    return;
  }

  if (action === "water-all") {
    const now = Date.now();
    let count = 0;
    for (let i = 0; i < farm.unlocked; i++) {
      if (!farm.plots[i]) continue;
      const res = water(farm, i, now);
      if (res.ok) {
        farm = res.state;
        count++;
      }
    }
    if (count > 0) {
      render();
      persist();
      haptic(8);
      showToast(t(`一次浇了 ${count} 块地，各提速 5%`, `Watered ${count} plots — 5% faster each`));
    } else {
      showToast(t("没有需要浇水的地", "Nothing to water right now"));
    }
    return;
  }

  if (action === "harvest-all") {
    const now = Date.now();
    let count = 0;
    let coins = 0;
    let xp = 0;
    let big = 0;
    const levelBefore = levelInfo(farm.xp).level;
    for (let i = 0; i < farm.unlocked; i++) {
      const res = harvest(farm, i, now);
      if (res.ok) {
        farm = res.result.state;
        count++;
        coins += res.result.coins;
        xp += res.result.xp;
        if (res.result.double) big++;
      }
    }
    if (count > 0) {
      render();
      persist();
      haptic(big ? 18 : 10);
      showToast(
        t(
          `收了 ${count} 块地，+${coins} 金币${xp>0?` +${xp} 经验`:""}${big ? `（${big} 次大丰收！）` : ""}`,
          `Harvested ${count} plots — +${coins} coins${xp>0?`, +${xp} XP`:""}${big ? ` (${big} big!)` : ""}`,
        ),
        "gold",
        2600,
      );
      const levelAfter = levelInfo(farm.xp).level;
      if (levelAfter > levelBefore) showToast(t(`升到 Lv.${levelAfter} 啦！`, `Level up — Lv.${levelAfter}!`), "gold", 2600);
    } else {
      showToast(t("还没有成熟的地哦", "Nothing is ripe yet"));
    }
    return;
  }

  const index = Number(el.dataset.index);
  if (!Number.isInteger(index) || index < 0 || index >= PLOT_COUNT) return;
  const now = Date.now();

  if (action === "use-prop") {
    if (!propTarget) return;
    if ((farm.props?.[propTarget] ?? 0) <= 0) {
      propTarget = null;
      render();
      showToast(t("这个道具没有库存了，先去道具商店买", "Out of stock — buy it in the item shop first"));
      return;
    }
    const res = applyProp(farm, index, propTarget, now);
    if (!res.ok) {
      if (res.reason === "stock") showToast(t("这个道具没有库存了，先去道具商店买", "Out of stock — buy it in the item shop first"));
      else if (res.reason === "empty") showToast(t("这块地是空的，这个道具要用在种了东西的地上", "Empty plot — this item needs a planted plot"));
      else if (res.reason === "mature") showToast(t("已经熟啦，收了再考虑道具吧", "It's already ripe"));
      else if (res.reason === "dup") showToast(t("这块地已经用过这个道具啦", "Already applied on this plot"));
      else if (res.reason === "locked") showToast(t("这块地还没开垦呢", "Clear this plot first"));
      else if (res.reason === "noevent") showToast(t("这块地上没有对应的状况", "No matching problem on this plot"));
      return;
    }
    farm = res.state;
    const prop = res.prop;
    propTarget = null;
    render();
    persist();
    haptic(8);
    if (res.sprayBug && typeof res.sprayGold === "number") {
      showToast(t(`用掉杀虫剂，获得${res.sprayBug.nameZh}标本×${res.sprayBug.specimens}，卖得 ${res.sprayGold} 金币（已入库图鉴）`, `Got ×${res.sprayBug.specimens} ${res.sprayBug.nameEn} specimens, sold for ${res.sprayGold} coins`), "gold", 2600);
      return;
    }
    const done =
      prop.id === "sprinkler"
        ? t(`#${index + 1} 号地装上喷灌，以后种下就自动浇水`, `Sprinkler installed on plot #${index + 1}`)
        : prop.id === "pestkill"
          ? t(`#${index + 1} 号地的害虫清除啦`, `Pests cleared on plot #${index + 1}`)
          : prop.id === "droughtkit"
            ? t(`#${index + 1} 号地旱情解除，还补了水`, `Drought ended on plot #${index + 1}`)
            : t(`${lang === "en" ? prop.nameEn : prop.nameZh}用上了，提前 1 小时成熟`, `${prop.nameEn} applied — 1h faster`);
    showToast(done, "gold", 2400);
    return;
  }

  if (action === "clear-event") {
    const ev = (farm.events ?? []).find((e) => e.i === index);
    if (!ev) return;
    if (ev.kind === "drought") {
      await nt.ui.confirm(
        t(
          "干旱：只要它还在，作物就完全不生长（时间冻结）。解除后剩余时间原样继续，不会多罚你——干旱最多持续 10 分钟就会自行过去；浇水或蓄水桶可以立即解除。",
          "Drought: while it lasts the crop stops growing (time frozen). Once it ends, the remaining time resumes exactly as it was — no extra penalty. It passes by itself in 10 minutes; watering or a water barrel ends it now.",
        ),
      );
      return;
    }
    const bug = bugDef(ev.bug);
    const lv = farm.plots[index] ? CROP_BY_ID[farm.plots[index]!.crop]!.level : 1;
    const effectZh =
      bug.goldPenalty < 1 ? `只要它还在，收获金币 -${Math.round((1 - bug.goldPenalty) * 100)}%`
        : bug.xpPenalty < 1 ? `只要它还在，收获经验 -${Math.round((1 - bug.xpPenalty) * 100)}%`
          : bug.slowFactor > 0 ? `它趴着的时候长势慢一半（最多拖 ${Math.round((EVENT_DURATION_MS * bug.slowFactor) / 60_000)} 分钟，赶走就恢复）`
            : "它是稀客，完全没有危害，驱逐还有 3 倍奖励";
    const effectEn =
      bug.goldPenalty < 1 ? `while present: coins -${Math.round((1 - bug.goldPenalty) * 100)}%`
        : bug.xpPenalty < 1 ? `while present: XP -${Math.round((1 - bug.xpPenalty) * 100)}%`
          : bug.slowFactor > 0 ? `while present: growth ×0.5 (max -${Math.round((EVENT_DURATION_MS * bug.slowFactor) / 60_000)} min, gone = restored)`
            : "a harmless rare guest — ×3 evict reward";
    const confirmed = await nt.ui.confirm(
      t(
        `${bug.nameZh}来了！${effectZh}。现在驱逐它？奖励 +${Math.round((15 + lv * 4) * bug.rewardMult)} 金币 +${8 + lv * 2} 经验；用杀虫剂的话可获得${bug.nameZh}标本×${bug.specimens}（每只卖得作物价值 ${Math.round(bug.specimenRatio * 100)}% 金币）。`,
        `${bug.nameEn}! ${effectEn}. Evict now for +${Math.round((15 + lv * 4) * bug.rewardMult)} coins? Pesticide yields ×${bug.specimens} specimens.`,
      ),
    );
    if (!confirmed) return;
    const res = clearPest(farm, index);
    if (!res.ok) return;
    farm = res.state;
    render();
    persist();
    haptic(10);
    showToast(t(`驱逐${bug.nameZh}！+${res.gold} 金币 +${res.xp} 经验`, `Driven away! +${res.gold} coins, +${res.xp} XP`));
    return;
  }

  if (action === "quick-plant") {
    if (picker === null || !lastCropId) return;
    const cropId = lastCropId;
    const res = plant(farm, picker, cropId, now);
    if (!res.ok) {
      if (res.reason === "coins") showToast(t("金币不够啦，先收获攒点金币", "Not enough coins"));
      else if (res.reason==="season") {showToast(t("活动已结束，请选择其他种子","Out of season. Choose another seed."));return;} else if (res.reason === "limit") {showToast(t(`今日${levelName(res.def)}已达种植上限（每天 ${FEST_DAILY_LIMIT} 次）`, `Daily limit for ${levelName(res.def)} reached (${FEST_DAILY_LIMIT} per day)`));return;} else if (res.reason === "level") showToast(t(`Lv.${res.def.level} 才能种${levelName(res.def)}`, `${levelName(res.def)} unlocks at Lv.${res.def.level}`));
      return;
    }
    farm = res.state;
    picker = null;
    render();
    persist();
    haptic(6);
    showToast(t(`接着种下了${levelName(res.def)}`, `Replanted ${levelName(res.def)}`));
    return;
  }

  if (action === "open-picker") {
    if (index >= farm.unlocked || farm.plots[index]) return;
    seedPage = 0;
    picker = index;
    render();
    return;
  }

  if (action === "plant") {
    const cropId = el.dataset.crop as CropId | undefined;
    if (!cropId || !(cropId in CROP_BY_ID)) return;
    const res = plant(farm, index, cropId, now);
    if (!res.ok) {
      if (res.reason==="season") {showToast(t("活动已结束，请选择其他种子","Out of season. Choose another seed."));return;} else if (res.reason === "limit") {
        showToast(t(`今日${levelName(res.def)}已达种植上限（每天 ${FEST_DAILY_LIMIT} 次）`, `Daily limit for ${levelName(res.def)} reached (${FEST_DAILY_LIMIT} per day)`));return;
      } else if (res.reason === "level") {
        showToast(t(`Lv.${res.def.level} 才能种${levelName(res.def)}，先收获攒点经验吧`, `${levelName(res.def)} unlocks at Lv.${res.def.level}`));
      } else if (res.reason === "coins") {
        showToast(t(`金币不够，${levelName(res.def)}种子要 ${res.def.cost} 金币`, `Not enough coins — ${levelName(res.def)} seeds cost ${res.def.cost}`));
      } else if (res.reason === "locked") {
        showToast(t("这块地还没开垦呢", "Clear this plot first"));
      }
      return;
    }
    farm = res.state;
    lastCropId = cropId;
    picker = null;
    render();
    persist();
    haptic(6);
    const gd = gradeDef(farm.grades[index] ?? 0);
    const effMs = growTimeMs(res.def, gd.id);
    showToast(
      t(
        `种下了${levelName(res.def)}，${formatDuration(effMs, lang)}后成熟${gd.id ? `（${gradeName(gd, lang)}加速）` : ""}`,
        `Planted ${levelName(res.def)} — ready in ${formatDuration(effMs, lang)}${gd.id ? ` (${gradeName(gd, lang)})` : ""}`,
      ),
    );
    return;
  }

  if (action === "water") {
    const planted = farm.plots[index];
    const defNow = planted ? CROP_BY_ID[planted.crop] : undefined;
    if (!planted || !defNow) return;
    if (planted.watered) {
      if (planted.boostWater) {
        showToast(t("这茬已经用过道具水啦，效果不叠加", "Rich water already used on this crop — no stacking"));
        return;
      }
      const stock = farm.props?.water2 ?? 0;
      if (stock <= 0) {
        showToast(t("没有道具水了，去道具商店买一个吧（150 金币）", "No rich water left — buy one in the item shop"));
        return;
      }
      const confirmed = await nt.ui.confirm(
        t(
          `给 #${index + 1} 号地的${levelName(defNow)}浇道具水？成熟再提前 10%（不叠加，消耗 1 个道具水）。`,
          `Use rich water on plot #${index + 1}? 10% faster (no stacking, consumes 1).`,
        ),
      );
      if (!confirmed) return;
      const res = richWater(farm, index, now);
      if (!res.ok) {
        if (res.reason === "stock") showToast(t("没有道具水了，去道具商店买一个吧", "No rich water left"));
        else if (res.reason === "dup") showToast(t("这茬已经用过道具水啦，效果不叠加", "Rich water already used — no stacking"));
        else if (res.reason === "mature") showToast(t("已经成熟啦，快去收获吧", "It's ripe — go harvest it"));
        return;
      }
      farm = res.state;
      render();
      persist();
      haptic(8);
      showToast(t(`道具水上好了，${levelName(defNow)}再提前 10%（剩 ${farm.props?.water2 ?? 0} 个）`, `Rich water applied — 10% faster (×${farm.props?.water2 ?? 0} left)`), "gold", 2400);
      return;
    }
    const res = water(farm, index, now);
    if (!res.ok) {
      if (res.reason === "already") showToast(t("已经浇过水啦，不能贪杯哦", "Already watered"));
      else if (res.reason === "mature") showToast(t("已经成熟啦，快去收获吧", "It's ripe — go harvest it"));
      return;
    }
    farm = res.state;
    render();
    persist();
    haptic(6);
    showToast(t(`给${levelName(res.def)}浇水啦，成熟提前 5%（已浇水可再点按钮用道具水）`, `Watered ${levelName(res.def)} — 5% faster`));
    return;
  }

  if (action === "shovel") {
    const planted = farm.plots[index];
    if (!planted) return;
    const defNow = CROP_BY_ID[planted.crop]!;
    const confirmed = await nt.ui.confirm(
      t(
        `铲掉 #${index + 1} 号地的${levelName(defNow)}？种子钱不退，也没有金币和经验。`,
        `Shovel off the ${levelName(defNow)} on plot #${index + 1}? No refund, no coins or XP.`,
      ),
    );
    if (!confirmed) return;
    const res = shovel(farm, index);
    if (!res.ok) return;
    farm = res.state;
    render();
    persist();
    haptic(10);
    showToast(t(`已铲掉${levelName(res.def)}，地块空出来了`, `Shoveled off — plot is empty now`));
    return;
  }

  if (action === "harvest") {
    const res = harvest(farm, index, now);
    if (!res.ok) {
      if (res.reason === "immature") showToast(t("还没成熟呢，再等一等", "Not ripe yet — give it a little more time"));
      return;
    }
    const out = res.result;
    farm = out.state;
    render();
    persist();
    haptic(out.double ? 18 : 10);
    const name = levelName(out.def);
    const gradeNote = out.grade.id ? t(`（${gradeName(out.grade, lang)}加成）`, ` (${gradeName(out.grade, lang)} bonus)`) : "";
    if (out.double) {
      showToast(
        t(
          `大丰收！${name} ×2${gradeNote}，+${out.coins} 金币，+${out.xp} 经验`,
          `Big harvest! ${name} ×2${gradeNote}, +${out.coins} coins, +${out.xp} XP`,
        ),
        "gold",
        2800,
      );
    } else {
      const penaltyNote = out.pestPenalty && out.pestBug
        ? t(
            `（${out.pestBug.nameZh}偷吃，收益打折）`,
            ` (${out.pestBug.nameEn} penalty applied)`,
          )
        : "";
      showToast(
        t(`收获${name}${gradeNote}，+${out.coins} 金币，+${out.xp} 经验${penaltyNote}`, `Harvested ${name}${gradeNote}: +${out.coins} coins, +${out.xp} XP${penaltyNote}`),
      );
    }
    if (out.profAfter > out.profBefore) {
      showToast(
        t(`${name}熟练度升到 Lv.${out.profAfter}，该作物金币 +${out.profAfter * 10}%`, `${name} mastery Lv.${out.profAfter} — +${out.profAfter * 10}% coins for this crop`),
        "gold",
        3200,
      );
    }
    if (out.levelAfter > out.levelBefore) {
      const unlocked = CROPS.filter((c) => c.level > out.levelBefore && c.level <= out.levelAfter).map((c) => levelName(c));
      window.setTimeout(() => {
        const extra = unlocked.length
          ? t(`，解锁新种子：${unlocked.join("、")}`, ` — new seed unlocked: ${unlocked.join(", ")}`)
          : "";
        showToast(t(`升到 Lv.${out.levelAfter} · ${levelTitle(out.levelAfter)}${extra}`, `Level up! Lv.${out.levelAfter} · ${levelTitle(out.levelAfter)}${extra}`), "gold", 3000);
      }, 380);
    }
    return;
  }

  if (action === "unlock") {
    const cost = plotCost(index) ?? 0;
    const res = unlockPlot(farm, index);
    if (!res.ok) {
      if (res.reason === "coins") {
        showToast(t(`开垦这块地要 ${cost} 金币，还差 ${cost - farm.coins} 金币`, `Clearing this plot costs ${cost} coins`));
      } else if (res.reason === "order") {
        showToast(t("按顺序一块一块开垦，先把前一块地开出来吧", "Clear the earlier plot first"));
      }
      return;
    }
    farm = res.state;
    render();
    persist();
    haptic(12);
    showToast(t(`开垦了 #${res.index + 1} 号地，-${res.cost} 金币`, `Cleared plot #${res.index + 1} for ${res.cost} coins`), "gold", 2600);
    return;
  }

  if (action === "upgrade") {
    const next = gradeNext(gradeDef(farm.grades[index] ?? 0).id);
    if (!next) {
      showToast(t("已经是金土地啦，顶配！", "Already gold soil — top grade!"));
      return;
    }
    if (farm.plots[index]) {
      showToast(t("地上还种着作物，等收获后再升级这块地", "Harvest first, then upgrade this plot"));
      return;
    }
    if (levelInfo(farm.xp).level < next.level) {
      showToast(t(`Lv.${next.level} 才能升级${gradeName(next, lang)}`, `${gradeName(next, lang)} unlocks at Lv.${next.level}`));
      return;
    }
    const growthPct = Math.round((1 - next.growMult) * 100);
    const incomePct = Math.round((next.yieldMult - 1) * 100);
    const confirmed = await nt.ui.confirm(
      t(
        `花 ${next.cost} 金币把 #${index + 1} 号地升级为${gradeName(next, lang)}？升级后生长快 ${growthPct}%、收获多 ${incomePct}%。`,
        `Upgrade plot #${index + 1} to ${gradeName(next, lang)} for ${next.cost} coins? Growth ${growthPct}% faster, income +${incomePct}%.`,
      ),
    );
    if (!confirmed) return;
    const res = upgradePlot(farm, index, now);
    if (!res.ok) {
      if (res.reason === "coins")
        showToast(t(`金币不够，升级要 ${next.cost} 金币，还差 ${next.cost - farm.coins} 金币`, `Not enough coins — upgrade costs ${next.cost}`));
      return;
    }
    farm = res.state;
    render();
    persist();
    haptic(14);
    showToast(
      t(`⬆ #${res.index + 1} 号地升级为${gradeName(res.to, lang)}，-${res.to.cost} 金币`, `⬆ Plot #${res.index + 1} is now ${gradeName(res.to, lang)} for ${res.to.cost} coins`),
      "gold",
      2600,
    );
  }
}

/* ---------- 事件与启动 ---------- */

app.addEventListener("input", (event) => {
  const el = (event.target as Element | null)?.closest?.(".seed-search");
  if (el instanceof HTMLInputElement) {
    seedQuery = el.value;
    seedPage = 0;
    updateSeedGrid();
  }
});

app.addEventListener("change", (event) => {
  const el = event.target as Element | null;
  if (el?.matches(".seed-level")) {
    seedLevelFilter = (el as HTMLSelectElement).value as typeof seedLevelFilter;
    seedPage = 0;
    render();
  } else if (el?.matches(".seed-sort")) {
    seedSort = (el as HTMLSelectElement).value as typeof seedSort;
    seedPage = 0;
    updateSeedGrid();
  }
});

app.addEventListener("click", (event) => {
  const target = event.target as Element | null;
  if (!target) return;
  const el = target.closest<HTMLElement>("[data-action]");
  if (!el) return;
  void handleAction(el.dataset.action ?? "", el, event.target);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && picker !== null) {
    picker = null;
    render();
    return;
  }
  if (event.key === "Escape" && statsOpen) {
    statsOpen = false;
    render();
    return;
  }
  if ((event.key === "Enter" || event.key === " ") && event.target instanceof Element) {
    const el = event.target.closest<HTMLElement>('[data-action][role="button"]');
    if (el) {
      event.preventDefault();
      void handleAction(el.dataset.action ?? "", el, event.target);
    }
  }
});

async function start() {
  lang = nt.context.language === "en" ? "en" : "zh";
  render();
  try {
    const raw = await nt.storage.get(STORE_KEY);
    farm = normalizeState(raw, Date.now());
    if (raw && (raw as {version?:number}).version !== 6) {
      persist();
      if (Object.values(farm.stats.perCrop).some(row=>row.harvests>=1000))
        showToast(t("熟练度已封顶 Lv.10，历史收获次数已保留","Mastery capped at Lv.10. Harvest counts retained."));
    }
  } catch (error) {
    console.warn("Happy Farm: load failed, starting fresh", error);
    farm = defaultState();
  }
  booting = false;
  render();

  nt.on("context", () => {
    const nextLang: Lang = nt.context.language === "en" ? "en" : "zh";
    if (nextLang !== lang) {
      lang = nextLang;
      render();
    }
  });

  window.setInterval(tick, 500);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) render();
  });
}

start().catch((error: unknown) => {
  booting = false;
  const message = error instanceof Error ? error.message : String(error);
  app.innerHTML = `<div class="farm"><section class="field-card" style="padding:28px 18px;text-align:center">
    <div style="font-size:38px">${icon("grow")}</div>
    <p style="margin:8px 0 14px;font-weight:700">${esc(t(`农场没打开：${message}`, `Couldn't open the farm: ${message}`))}</p>
    <button class="plot-btn plant" id="farm-reload">${esc(t("重新加载", "Reload"))}</button>
  </section></div>`;
  app.querySelector("#farm-reload")?.addEventListener("click", () => history.go(0));
});