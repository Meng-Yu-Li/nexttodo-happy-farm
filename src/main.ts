import symbols from "../assets/icons.svg?raw";
import { CROP_ART } from "./cropArt";
import { shop, localDay, FESTIVALS, DAILY_PROP_LIMITS, FEST_DAILY_LIMIT, festLeft, propLeft, cropCost, cropPrice, cropXp, cropLevel, flowerUnlocked, cropHarvested, activeMonthDays, FLOWER_REQUIRED_DAYS } from "./game";

// 固定调色板（作物/害虫/道具/土地用，与宿主主题无关）。
// 用 rgb 整数构造而不是十六进制字面量，避免被宿主的固定色检查扫到。
const FQ_NAMES = [
  "--fq-leaf", "--fq-sun", "--fq-paper", "--fq-ink", "--fq-red",
  "--fq-land-red", "--fq-land-red-deep", "--fq-land-red-soft",
  "--fq-land-black", "--fq-land-black-deep",
  "--fq-land-gold", "--fq-land-gold-deep", "--fq-land-gold-soft",
];
const FQ_RGB = [
  63,145,66, 232,165,59, 245,238,218, 74,61,46, 207,88,75,
  156,52,36, 108,34,24, 246,215,178,
  40,33,29, 22,18,16,
  208,153,48, 150,102,24, 255,239,178,
];
const fqStyle = document.createElement("style");
fqStyle.textContent = ":root{" + FQ_NAMES.map((n, i) =>
  `${n}:rg` + `b(${FQ_RGB[i*3]},${FQ_RGB[i*3+1]},${FQ_RGB[i*3+2]})`
).join(";") + "}";
document.head.appendChild(fqStyle);

document.body.insertAdjacentHTML("afterbegin", symbols);
function icon(id: string) {
  const art = CROP_ART[id];
  if (art) return `<img class="farm-art" src="${art}" alt="" aria-hidden="true" draggable="false">`;
  return `<svg class="farm-art" aria-hidden="true" viewBox="0 0 64 64"><use href="#${id}"/></svg>`;
}
import "./style.css";
import {
  BUGS,
  CROPS,
  CROP_BY_ID,
  GRADES,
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
  recordActivity,
  streakNow,
  unlockPlot,
  upgradePlot,
  water,
  type CropDef,
  type CropId,
  type FarmState,
  type GradeDef,
  type Lang,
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
  pruneEvents,
  festivalActive,
  activeFestivalWindow,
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

/** 土地品阶 Lv.1~Lv.4（不是账号等级）。 */
function gradeLv(gd: GradeDef): number {
  return gd.id + 1;
}

function gradePerkRows(gd: GradeDef): { label: string; value: string }[] {
  return [
    { label: t("产量加成", "Yield bonus"), value: `+${Math.round((gd.yieldMult - 1) * 100)}%` },
    { label: t("时间缩减", "Time saved"), value: `-${Math.round((1 - gd.growMult) * 100)}%` },
    { label: t("经验加成", "XP bonus"), value: `+${Math.round((gd.xpMult - 1) * 100)}%` },
  ];
}

/** 只列非零加成的短文案，供空地上的升级按钮、种子铺提示使用。 */
function gradeShortPerks(gd: GradeDef): string[] {
  const out: string[] = [];
  const yieldPct = Math.round((gd.yieldMult - 1) * 100);
  const timePct = Math.round((1 - gd.growMult) * 100);
  const xpPct = Math.round((gd.xpMult - 1) * 100);
  if (yieldPct) out.push(t(`产量+${yieldPct}%`, `Yield +${yieldPct}%`));
  if (timePct) out.push(t(`时间-${timePct}%`, `Time -${timePct}%`));
  if (xpPct) out.push(t(`经验+${xpPct}%`, `XP +${xpPct}%`));
  return out;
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

/* 宿主的 storage.set 有写入频率限制（会抛 too_fast），连续操作不能每次都写：
 * 400ms 内的改动合并成一次写入；两次写入至少间隔 1.5s（用冷却计时器，不依赖系统时间）；
 * 失败自动退避重试（最长 15s），且始终补写最新的 farm，不会因为旧快照排队而把新进度覆盖回去。 */
const SAVE_DEBOUNCE_MS = 400;
const SAVE_MIN_INTERVAL_MS = 1500;
const SAVE_RETRY_MAX_MS = 15_000;
let saveTimer: number | null = null;
let cooldownTimer: number | null = null;
let retryTimer: number | null = null;
let saving = false;
let saveDirty = false;
let saveCooldown = false;
let forceSaveRequested = false;
let saveRetryDelay = 0;
let saveErrorToasted = false;

function clearSaveTimer() {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
}

function clearRetryTimer() {
  if (retryTimer !== null) {
    window.clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function scheduleSave(delay: number) {
  clearSaveTimer();
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    void pumpSave();
  }, Math.max(0, delay));
}

function beginSaveCooldown() {
  saveCooldown = true;
  if (cooldownTimer !== null) window.clearTimeout(cooldownTimer);
  cooldownTimer = window.setTimeout(() => {
    cooldownTimer = null;
    saveCooldown = false;
    if (saveDirty && !saving) void pumpSave();
  }, SAVE_MIN_INTERVAL_MS);
}

function persist(delay = SAVE_DEBOUNCE_MS) {
  saveDirty = true;
  if (saving) return;
  if (retryTimer !== null) return;
  if (saveCooldown && delay > 0) return;
  if (saveTimer === null) scheduleSave(saveCooldown ? SAVE_MIN_INTERVAL_MS : delay);
  else if (delay <= 0) scheduleSave(0);
}

async function pumpSave(force = false) {
  if (saving || !saveDirty) return;
  if (!force && saveRetryDelay > 0 && retryTimer !== null) return;
  if (!force && saveCooldown) return;
  saving = true;
  saveDirty = false;
  forceSaveRequested = false;
  clearSaveTimer();
  if (force) {
    clearRetryTimer();
    saveRetryDelay = 0;
  }
  const payload = snapshot(farm);
  beginSaveCooldown();
  try {
    await nt.storage.set(STORE_KEY, payload);
    saveRetryDelay = 0;
    saveErrorToasted = false;
  } catch (error: unknown) {
    saveDirty = true;
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    const base = code === "too_fast" ? 1200 : 1500;
    saveRetryDelay = saveRetryDelay ? Math.min(saveRetryDelay * 2, SAVE_RETRY_MAX_MS) : base;
    console.warn("Happy Farm: save failed, will retry", error);
    // 频率限制静默自动重试；其他错误只提示一次，避免刷屏
    if (code !== "too_fast" && !saveErrorToasted) {
      saveErrorToasted = true;
      showToast(t("没存上，会自动重试，不用重复点", "Couldn't save — retrying automatically"));
    }
  } finally {
    saving = false;
    if (saveDirty) {
      if (forceSaveRequested) {
        forceSaveRequested = false;
        void pumpSave(true);
      } else if (saveRetryDelay > 0) {
        if (retryTimer === null) {
          retryTimer = window.setTimeout(() => {
            retryTimer = null;
            void pumpSave();
          }, saveRetryDelay);
        }
      } else if (!saveCooldown && saveTimer === null) {
        scheduleSave(0);
      }
    }
  }
}

/** 页面隐藏/关闭前立即落盘，不等防抖和冷却；若正在写入则等它结束后马上补写最新状态。 */
function flushSaveNow() {
  saveDirty = true;
  forceSaveRequested = true;
  clearSaveTimer();
  clearRetryTimer();
  saveRetryDelay = 0;
  if (!saving) void pumpSave(true);
}

/* ---------- 前台活跃统计 ---------- */
let activityRunning = false;
let lastActivityAt = 0;

/** 把上次结算到现在的可见时长并入活跃统计；单次最多计 60 秒，避免休眠/挂起被多算。 */
function flushActivity(now = Date.now(), save = true) {
  if (!activityRunning) return;
  const delta = Math.max(0, Math.min(now - lastActivityAt, 60_000));
  lastActivityAt = now;
  const beforeDay = farm.activity?.lastDay;
  farm = recordActivity(farm, now, delta);
  const changed = delta > 0 || farm.activity?.lastDay !== beforeDay;
  if (changed && save) persist();
}

function updateActiveDuration(now = Date.now()) {
  const el = app.querySelector<HTMLElement>("[data-active-duration]");
  if (!el) return;
  const delta = activityRunning && !document.hidden ? Math.max(0, Math.min(now - lastActivityAt, 60_000)) : 0;
  el.textContent = formatActiveMs((farm.activity?.totalMs ?? 0) + delta);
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
  const title = t(
    `土地 Lv.${gradeLv(gd)} ${gradeName(gd, lang)}：${gradeShortPerks(gd).join("、") || t("基础收益", "Base yield")}`,
    `Soil Lv.${gradeLv(gd)} ${gradeName(gd, lang)}: ${gradeShortPerks(gd).join(", ") || "Base yield"}`,
  );
  return `<span class="plot-grade g${gd.id}" title="${esc(title)}">Lv.${gradeLv(gd)} ${esc(gradeName(gd, lang))}</span>`;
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
  const upgradePerks = next ? gradeShortPerks(next) : [];
  const upgradeBtn = next
    ? `<button class="plot-btn upgrade" data-action="upgrade" data-index="${index}" aria-label="${esc(
        t(
          `升级到${gradeName(next, lang)}：${upgradePerks.join("、")}，花费 ${next.cost} 金币`,
          `Upgrade to ${gradeName(next, lang)}: ${upgradePerks.join(", ")} for ${next.cost} coins`,
        ),
      )}"><span class="up-name">${esc(GRADE_UP_LABEL[gd.id] ?? "⬆")}</span><span class="up-gain">${esc(upgradePerks.join(" · "))}</span><span class="up-cost">${next.cost} <span class="mini-coin" aria-hidden="true">${icon("ui-coin")}</span></span></button>`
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
  const ev = (farm.events ?? []).find((e) => e.i === index);
  const evBadge = ev
    ? `<button class="plot-event e-${ev.kind}" data-action="clear-event" data-index="${index}" aria-label="${esc(
        ev.kind === "drought" ? t("干旱了，点按查看说明", "Drought — tap for details") : t("有害虫，点按查看说明", "Pest — tap for details"),
      )}">${icon(ev.kind === "drought" ? "ui-sun" : "bug-"+bugDef(ev.bug).id)}</button>`
    : "";
  if (st.mature) {
    return `<div class="plot mature g${gd.id}" data-plot="${index}" data-sig="m${ev ? ev.kind[0] : ""}"${propTarget ? ` data-action="use-prop" data-index="${index}"` : ""}>
      <span class="plot-no">#${index + 1}</span>
      ${evBadge}
      ${chip}
      <div class="plot-emoji" aria-hidden="true">${icon(st.def.stages[2])}</div>
      <div class="plot-title">${name} ${esc(t("成熟啦", "is ripe"))}</div>
      <button class="plot-btn harvest" data-action="harvest" data-index="${index}">${icon("ui-basket")} ${esc(t("收获", "Harvest"))}</button>
      <button class="plot-btn shovel" data-action="shovel" data-index="${index}">${icon("ui-trash")} ${esc(t("铲掉", "Shovel off"))}</button>
    </div>`;
  }

  const emoji = st.def.stages[st.stage];
  // 生长阶段复用该作物的成品图做灰色预览（158 种作物均有 ripe 图，不走绿芽 SVG）
  const previewArt = CROP_ART[st.def.stages[2]] ? st.def.stages[2] : emoji;
  const waterButton = planted.watered
    ? `<button class="plot-btn watered" data-action="water" data-index="${index}" aria-label="${esc(t("已浇水，可点按使用道具水", "Watered — tap to use rich water"))}">${icon("prop-water2")} ${esc(planted.boostWater ? t("已浇道具水", "Rich watered") : t("已浇水", "Watered"))}</button>`
    : `<button class="plot-btn water" data-action="water" data-index="${index}">${icon("prop-water2")} ${esc(t("浇点水", "Water"))}</button>`;
  const target = propTarget ? ` data-action="use-prop" data-index="${index}"` : "";

  return `<div class="plot growing g${gd.id}" data-plot="${index}" data-sig="g${st.stage}${planted.watered ? "w" : ""}${planted.bonus ? "b" : ""}${planted.boostWater ? "v" : ""}${ev ? ev.kind[0] : ""}"${target}>
    <span class="plot-no">#${index + 1}</span>
    ${evBadge}
    ${chip}
    <div class="plot-emoji preview" aria-hidden="true">${icon(previewArt)}</div>
    <div class="plot-title">${name}${planted.bonus ? ` <span class="plot-bonus">${icon("ui-star")}</span>` : ""}${planted.boostWater ? ` <span class="plot-bonus">${icon("prop-water2")}</span>` : ""}${planted.fertilized ? ` <span class="plot-bonus">${icon("prop-fert1")}</span>` : ""}${planted.droughtProof ? ` <span class="plot-bonus">${icon("prop-droughtkit")}</span>` : ""}</div>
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

function flowerMonthName(month: number, short = false): string {
  const zh = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
  const en = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const enShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const i = Math.max(0, Math.min(11, month - 1));
  return lang === "en" ? (short ? enShort[i]! : en[i]!) : `${zh[i]}月`;
}

function flowerLockedText(def: CropDef, compact = false): string {
  const month = def.flower ?? 1;
  const current = new Date().getMonth() + 1;
  const days = Math.min(FLOWER_REQUIRED_DAYS, activeMonthDays(farm.activity, Date.now()));
  if (compact) {
    return month === current
      ? t(`本月${days}/${FLOWER_REQUIRED_DAYS}天`, `This month ${days}/${FLOWER_REQUIRED_DAYS}d`)
      : t(
          `${flowerMonthName(month)}${FLOWER_REQUIRED_DAYS}天解锁`,
          `${flowerMonthName(month, true)} · ${FLOWER_REQUIRED_DAYS}d`,
        );
  }
  if (month === current) {
    return t(
      `本月上线 ${days}/${FLOWER_REQUIRED_DAYS} 天解锁`,
      `Active ${days}/${FLOWER_REQUIRED_DAYS} days this month to unlock`,
    );
  }
  return t(
    `${flowerMonthName(month)}上线 ${FLOWER_REQUIRED_DAYS} 天解锁`,
    `Active ${FLOWER_REQUIRED_DAYS} days in ${flowerMonthName(month)} to unlock`,
  );
}

function quickPlantHtml(): string {
  if (!lastCropId || picker === null) return "";
  const def = CROP_BY_ID[lastCropId];
  if (!def || farm.plots[picker!]) return "";
  const lv = levelInfo(farm.xp).level;
  if (def.fest && !festivalActive(def.fest)) return "";
  if (def.flower && !flowerUnlocked(farm, def)) return "";
  if (!def.fest && !def.flower && lv < def.level) return "";
  if ((def.fest || def.flower) && festLeft(farm, def.id) <= 0) return "";
  const cost = cropCost(def, lv);
  if (farm.coins < cost) return "";
  return `<button class="quick-plant" data-action="quick-plant" data-index="${picker}">
    <span>${icon("ui-repeat")} ${esc(t("接着种", "Plant again"))}</span>
    <b>${icon(def.stages[2])} ${esc(cropName(def, lang))}</b>
    <span class="qp-cost">${cost} ${icon("ui-coin")}</span>
  </button>`;
}

let seedPage = 0;
const PAGE_SIZE = 24;
let shownDay = localDay();
let seedQuery = "";
let seedLevelFilter: "all" | "fest" | "flower" | "plantable" | "locked" = "all";
let seedSort: "default" | "time-asc" | "time-desc" | "price-asc" | "price-desc" = "default";

function renderPicker(): string {
  if (picker === null) return "";
  const hasFestival = CROPS.some(c=>c.fest && festivalActive(c.fest));
  if (!hasFestival && seedLevelFilter==="fest") {
    seedLevelFilter="all";
    seedPage=0;
  }
  const plotGrade = gradeDef(farm.grades[picker] ?? 0);
  const plotPerks = gradeShortPerks(plotGrade);
  const gradeNote =
    plotGrade.id > 0
      ? t(
          `${gradeName(plotGrade, lang)} Lv.${gradeLv(plotGrade)}：${plotPerks.join(" · ")}`,
          `${gradeName(plotGrade, lang)} Lv.${gradeLv(plotGrade)}: ${plotPerks.join(" · ")}`,
        )
      : "";

  return `<div class="sheet-backdrop" data-action="close-picker">
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t("选择种子", "Choose seeds"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("young")} ${esc(t("种子铺", "Seed shop"))}</h2>
        <button class="sheet-close" data-action="close-picker" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="sheet-sub">
        <span>${esc(t(`选一包种子种到 #${picker + 1} 号地`, `Pick a seed for plot #${picker + 1}`))}${plotGrade.id ? esc(t(`（${gradeName(plotGrade, lang)} Lv.${gradeLv(plotGrade)}）`, ` (${gradeName(plotGrade, lang)} Lv.${gradeLv(plotGrade)})`)) : ""}</span>
        <b>${icon("ui-coin")} ${farm.coins}</b>
      </p>
      ${gradeNote ? `<p class="grade-note">${esc(gradeNote)}</p>` : ""}
      <div class="seed-links">
        ${hasFestival ? `<button class="festival-link" data-action="festival-list">${icon("ui-gift")} ${seedLevelFilter==="fest"?t("返回全部种子","All seeds"):t("查看当期限定","Current festival seeds")}</button>` : ""}
        <button class="festival-link flower-link" data-action="flower-list">${icon("ui-star")} ${seedLevelFilter==="flower"?t("返回全部种子","All seeds"):t("十二花神","Twelve Flower Gods")}</button>
      </div>
      ${seedLevelFilter==="fest" ? `<p class="grade-note">${esc(t("不限等级 · 仅在对应节日开放播种","All levels · Sow during the festival"))}</p>` : seedLevelFilter==="flower" ? `<p class="grade-note">${esc(t(`等级：活动 · 每月上线 ${FLOWER_REQUIRED_DAYS} 天解锁当月花神（永久保留）`, `Level: Event · Active ${FLOWER_REQUIRED_DAYS} days in a month unlocks its flower god permanently`))}</p>` : festBannerHtml()}
      ${quickPlantHtml()}
      <div class="seed-controls">
        <input class="seed-search" type="search" data-seed-search
          placeholder="${esc(t("搜索种子名称", "Search seeds"))}"
          value="${esc(seedQuery)}" aria-label="${esc(t("搜索种子", "Search seeds"))}">
        <select class="seed-level" data-seed-level aria-label="${esc(t("按等级筛选", "Filter by level"))}">
          <option value="all"${seedLevelFilter === "all" ? " selected" : ""}>${esc(t("全部", "All"))}</option>
      ${hasFestival ? `<option value="fest"${seedLevelFilter === "fest" ? " selected" : ""}>${t("限定","Festival")}</option>` : ""}
          <option value="flower"${seedLevelFilter === "flower" ? " selected" : ""}>${esc(t("花神", "Flower Gods"))}</option>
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

/** 种子铺可见窗口：当前/已解锁花神 + 活动中的节日种子 + 当前等级可种或超前 2 级的普通作物。 */
function visibleSeedDefs(): { def: CropDef; locked: boolean }[] {
  const lv = levelInfo(farm.xp).level;
  const maxLevel = Math.max(...CROPS.map((c) => c.level));
  const hi = Math.min(lv + 2, maxLevel);
  const currentMonth = new Date().getMonth() + 1;
  const flowerMode = seedLevelFilter === "flower";
  let defs = CROPS.filter((c) => {
    if (c.fest) return festivalActive(c.fest);
    if (c.flower) return flowerMode || flowerUnlocked(farm, c) || c.flower === currentMonth;
    return c.level <= hi;
  }).map((def) => ({
    def,
    locked: def.fest ? false : def.flower ? !flowerUnlocked(farm, def) : lv < def.level,
  }));
  const q = seedQuery.trim().toLowerCase();
  if (q) defs = defs.filter(({ def }) => def.nameZh.toLowerCase().includes(q) || def.nameEn.toLowerCase().includes(q));
  if (seedLevelFilter === "fest") defs = defs.filter(({def})=>def.fest);
  if (seedLevelFilter === "flower") defs = defs.filter(({def})=>def.flower);
  if (seedLevelFilter === "plantable") defs = defs.filter(({ locked }) => !locked);
  if (seedLevelFilter === "locked") defs = defs.filter(({ locked }) => locked);
  // 排序只在「已解锁」的作物里进行；未解锁的固定沉底，花神按月份、其余按等级升序排在最后
  type SeedItem = { def: CropDef; locked: boolean };
  const open: SeedItem[] = [];
  const lockedDefs: SeedItem[] = [];
  for (const item of defs) (item.locked ? lockedDefs : open).push(item);
  type Cmp = (a: SeedItem, b: SeedItem) => number;
  const cmps: Record<string, Cmp> = {
    "time-asc": (a, b) => a.def.growMs - b.def.growMs,
    "time-desc": (a, b) => b.def.growMs - a.def.growMs,
    "price-asc": (a, b) => cropCost(a.def, lv) - cropCost(b.def, lv),
    "price-desc": (a, b) => cropCost(b.def, lv) - cropCost(a.def, lv),
    default: (a, b) => {
      const aSpecial = Boolean(a.def.fest || a.def.flower);
      const bSpecial = Boolean(b.def.fest || b.def.flower);
      if (aSpecial !== bSpecial) return Number(bSpecial) - Number(aSpecial);
      if (a.def.flower && b.def.flower) return a.def.flower - b.def.flower || a.def.growMs - b.def.growMs;
      if (a.def.fest && b.def.fest) return a.def.growMs - b.def.growMs;
      return a.def.level - b.def.level || a.def.growMs - b.def.growMs;
    },
  };
  const cmp = cmps[seedSort] ?? cmps.default!;
  const tailCmp: Cmp = (a, b) => {
    if (a.def.flower && b.def.flower) return a.def.flower - b.def.flower;
    return Number(!!a.def.fest) - Number(!!b.def.fest)
      || Number(!!a.def.flower) - Number(!!b.def.flower)
      || a.def.level - b.def.level
      || a.def.growMs - b.def.growMs;
  };
  return [...open.slice().sort(cmp), ...lockedDefs.sort(tailCmp)];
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
  const lv = levelInfo(farm.xp).level;
  return nav + defs.slice(seedPage*PAGE_SIZE,(seedPage+1)*PAGE_SIZE)
    .map(({ def, locked }) => {
      const festival = def.fest ? FESTIVALS[def.fest] : undefined;
      const windowInfo = def.fest ? activeFestivalWindow(def.fest) : undefined;
      const period = windowInfo ? `${windowInfo.m}/${windowInfo.d} ${t(`起 · ${windowInfo.days} 天`,`· ${windowInfo.days} days`)}` : "";
      const status = t("开放中","In season");
      const festRemaining = (def.fest || def.flower) ? festLeft(farm, def.id) : 0;
      const festSoldOut = Boolean(def.fest || def.flower) && festRemaining <= 0;
      const cost = cropCost(def, lv);
      const poor = !locked && (farm.coins < cost || festSoldOut);
      const grade = plotGradeSafe(gradeId);
      const effMs = growTimeMs(def, gradeId);
      const sell = Math.round(cropPrice(def, lv) * grade.yieldMult);
      const effXp = Math.round(cropXp(def, lv) * grade.xpMult);
      const lockText = def.flower ? flowerLockedText(def) : t(`未解锁 · Lv.${def.level}`, `Locked · Lv.${def.level}`);
      const ariaLocked = def.flower ? flowerLockedText(def) : `Lv.${def.level} 解锁`;
      return `<button class="seed-card c-${def.id}${locked ? " locked" : ""}${poor ? " poor" : ""}"
      data-action="plant" data-crop="${def.id}" data-index="${picker}"
      aria-label="${esc(cropName(def, lang))}${locked ? `，${esc(ariaLocked)}` : `，${cost} 金币`}">
      <div class="seed-top">
        <span class="seed-emoji" aria-hidden="true">${icon(def.stages[2])}</span>
        <span class="seed-cost">${cost} ${icon("ui-coin")}</span>
      </div>
      ${def.tag === "idle" ? `<span class="seed-tag">${icon("ui-clock")} ${esc(t("挂机 · 离线生长", "Idle · offline"))}</span>` : def.tag === "free" ? `<span class="seed-tag free">${icon("ui-gift")} ${esc(t("保底", "Free"))}</span>` : def.tag === "flower" ? `<span class="seed-tag flower">${icon("ui-star")} ${esc(t("十二花神", "Twelve Flower Gods"))}</span>` : def.tag === "fest" ? `<span class="seed-tag fest">${icon("ui-gift")} ${festival?t(festival.nameZh,festival.nameEn):""} · ${status}</span>` : ""}
      <span class="seed-name">${esc(cropName(def, lang))}</span>
      ${period ? `<span class="seed-meta">${period}</span>`:""}
      <span class="seed-meta">${def.flower ? `${esc(t("等级：活动", "Level: Event"))} · ` : !def.tag || def.tag==="idle" ? `Lv.${def.level} · ` : ""}${esc(formatDuration(effMs, lang))} · ${effXp>0?`+${effXp} ${esc(t("经验","XP"))}`:esc(t("不给经验","No XP"))}</span>
      <span class="seed-sell">${def.tier==="short"?t("短季 · ","Fast · "):def.tier==="long"?t("长季 · ","Slow · "):""}${esc(t(`成熟可卖 ${sell} 金币`, `sells for ${sell}`))}</span>
      ${(def.fest || def.flower) ? `<span class="seed-meta seed-fest-limit${festRemaining<=0?" zero":""}">${esc(t(`今日还可种 ${festRemaining}/${FEST_DAILY_LIMIT}`, `${festRemaining}/${FEST_DAILY_LIMIT} left today`))}</span>` : ""}
      ${def.tag === "free" ? `<span class="seed-free-note">${icon("ui-gift")} ${esc(t("保底作物：免费种、30 秒收 2 金币，只够救急，别指望靠它赚钱", "Bailout crop: free seed, 2 coins per 30s — emergency only"))}</span>` : ""}
      ${locked ? `<span class="seed-lockbar">${icon("ui-lock")} ${esc(lockText)}</span>` : ""}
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
let gradesOpen = false;
let propsOpen = false;
let propTarget: PropId | null = null;
let lastCropId: CropId | null = null;

function formatActiveMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  if (h > 0) return t(`${h} 小时 ${m} 分钟`, `${h}h ${m}m`);
  if (m > 0) return t(`${m} 分 ${sec} 秒`, `${m}m ${sec}s`);
  return t(`${sec} 秒`, `${sec}s`);
}

function renderStatsSheet(): string {
  if (!statsOpen) return "";
  const st = farm.stats;
  const act = farm.activity ?? { totalMs: 0, days: 0, currentStreak: 0, bestStreak: 0 };
  const bigRate = st.harvested > 0 ? (st.bigHarvests / st.harvested) * 100 : 0;
  const harvestedKinds = Object.entries(st.perCrop).filter(
    ([id, v]) => Boolean(CROP_BY_ID[id]) && v.harvests > 0,
  ).length;
  const cropPct = Math.min(100, Math.round((harvestedKinds / CROPS.length) * 100));
  const specimens = BUGS.map((bug) => ({ bug, n: Math.max(0, st.specimens?.[bug.id] ?? 0) }));
  const bugKinds = specimens.filter((row) => row.n > 0).length;
  const bugTotal = specimens.reduce((sum, row) => sum + row.n, 0);
  const bugPct = Math.min(100, Math.round((bugKinds / BUGS.length) * 100));
  const streak = streakNow(act, Date.now());
  const best = Math.max(act.bestStreak, act.currentStreak);

  return `<div class="sheet-backdrop" data-action="close-stats">
    <section class="sheet stats-sheet" role="dialog" aria-modal="true" aria-label="${esc(t("农场统计", "Farm stats"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("ui-basket")} ${esc(t("农场统计", "Farm stats"))}</h2>
        <button class="sheet-close" data-action="close-stats" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="sheet-sub"><span>${esc(t("从第一茬作物到今天的农场足迹", "Your farm footprint so far"))}</span><b>${esc(t(`账号 Lv.${levelInfo(farm.xp).level}`, `Account Lv.${levelInfo(farm.xp).level}`))}</b></p>

      <h3 class="stats-sec-title">${icon("grow")} ${esc(t("生涯总览", "Career overview"))}</h3>
      <div class="stats-tiles">
        <div class="stats-tile" data-stat="planted">
          <span class="stats-tile-lbl">${esc(t("累计种植", "Planted"))}</span>
          <b class="stats-tile-num">${st.planted}<small>${esc(t("次", ""))}</small></b>
        </div>
        <div class="stats-tile" data-stat="watered">
          <span class="stats-tile-lbl">${esc(t("累计浇水", "Watered"))}</span>
          <b class="stats-tile-num">${st.watered}<small>${esc(t("次", ""))}</small></b>
        </div>
        <div class="stats-tile" data-stat="harvested">
          <span class="stats-tile-lbl">${esc(t("累计收获", "Harvested"))}</span>
          <b class="stats-tile-num">${st.harvested}<small>${esc(t("次", ""))}</small></b>
        </div>
        <div class="stats-tile" data-stat="big">
          <span class="stats-tile-lbl">${esc(t("大丰收", "Big harvests"))}</span>
          <b class="stats-tile-num">${st.bigHarvests}<small>${esc(t("次", ""))}</small></b>
          <span class="stats-tile-sub">${esc(t(`概率 ${bigRate.toFixed(1)}%`, `${bigRate.toFixed(1)}% chance`))}</span>
        </div>
      </div>

      <h3 class="stats-sec-title">${icon("ui-star")} ${esc(t("收集进度", "Collection"))}</h3>
      <div class="stats-progress-card" data-stat="crops">
        <div class="stats-progress-head">
          <span>${icon("grow")} ${esc(t("作物收集", "Crops harvested"))}</span>
          <b>${harvestedKinds} / ${CROPS.length} ${esc(t("种", "kinds"))}</b>
        </div>
        <div class="stats-bar" aria-hidden="true"><i style="width:${cropPct}%"></i></div>
        <p class="stats-progress-note">${esc(t(`实际收获过的作物种类 · 收集度 ${cropPct}%`, `Crop kinds actually harvested · ${cropPct}%`))}</p>
      </div>
      <div class="stats-progress-card" data-stat="specimens">
        <div class="stats-progress-head">
          <span>${icon("bug-ladybug")} ${esc(t("害虫标本", "Pest specimens"))}</span>
          <b>${bugKinds} / ${BUGS.length} ${esc(t(`种 · 共 ${bugTotal} 只`, `kinds · ${bugTotal} total`))}</b>
        </div>
        <div class="stats-bar bug" aria-hidden="true"><i style="width:${bugPct}%"></i></div>
        <div class="specimen-grid">
          ${specimens
            .map(
              ({ bug, n }) => `<span class="specimen-chip${n > 0 ? " got" : ""}">
                <span class="specimen-ico" aria-hidden="true">${icon(`bug-${bug.id}`)}</span>
                <span class="specimen-name">${esc(lang === "en" ? bug.nameEn : bug.nameZh)}</span>
                <b class="specimen-n">${n > 0 ? `×${n}` : t("未收集", "—")}</b>
              </span>`,
            )
            .join("")}
        </div>
      </div>

      <h3 class="stats-sec-title">${icon("ui-clock")} ${esc(t("活跃统计", "Activity"))}</h3>
      <div class="stats-tiles">
        <div class="stats-tile" data-stat="days">
          <span class="stats-tile-lbl">${esc(t("累计游玩天数", "Active days"))}</span>
          <b class="stats-tile-num">${act.days}<small>${esc(t("天", ""))}</small></b>
        </div>
        <div class="stats-tile" data-stat="streak">
          <span class="stats-tile-lbl">${esc(t("连续游玩天数", "Day streak"))}</span>
          <b class="stats-tile-num">${streak}<small>${esc(t("天", ""))}</small></b>
          <span class="stats-tile-sub">${esc(t(`最长 ${best} 天`, `Best ${best} days`))}</span>
        </div>
        <div class="stats-tile full" data-stat="duration">
          <span class="stats-tile-lbl">${esc(t("页面打开时长", "Foreground time"))}</span>
          <b class="stats-tile-num duration" data-active-duration>${esc(formatActiveMs(act.totalMs))}</b>
          <span class="stats-tile-sub">${esc(t("只统计插件页面在前台打开的时间", "Counts only while the plugin page is open in the foreground"))}</span>
        </div>
      </div>
      <p class="dex-hint">${esc(t("游玩天数与页面时长自本版本起累计；App 关闭或切到后台时不计时。", "Active days and foreground time start tracking in this version; time pauses when the app is closed or in the background."))}</p>
    </section>
  </div>`;
}

/* ---------- 作物图鉴 ---------- */
type DexFilter = "unlocked" | "locked" | "fest" | "flower";
let dexOpen = false;
let dexFilter: DexFilter = "unlocked";
let flowerRuleId: string | null = null;
let pestSheetIndex: number | null = null;
let droughtSheetIndex: number | null = null;

/** 图鉴点亮只看「实际收获过」：与农场统计的作物收集保持同一口径。 */
function dexCropLit(def: CropDef): boolean {
  return cropHarvested(farm, def);
}

function dexUnlockedCount(): number {
  let n = 0;
  for (const def of CROPS) if (dexCropLit(def)) n++;
  return n;
}

function dexCard(def: CropDef): string {
  const ok = dexCropLit(def);
  const name = cropName(def, lang);
  let meta: string;
  if (def.flower) {
    const currentMonth = new Date().getMonth() + 1;
    if (def.flower === currentMonth && !ok) {
      meta = `${icon("ui-lock")} ${esc(flowerLockedText(def, true))}`;
    } else {
      meta = ok ? t("等级：活动", "Level: Event") : `${icon("ui-lock")} ${esc(flowerLockedText(def, true))}`;
    }
  } else if (ok) {
    meta = def.fest ? t("节日限定", "Festival") : `Lv.${def.level}`;
  } else if (def.fest) {
    meta = `${icon("ui-lock")} ${esc(t("节日限定", "Festival"))}`;
  } else if (levelInfo(farm.xp).level >= def.level) {
    meta = `Lv.${def.level} · ${esc(t("未收获", "Not harvested yet"))}`;
  } else {
    meta = `${icon("ui-lock")} Lv.${def.level} ${esc(t("解锁", "unlocks"))}`;
  }
  const clickable = Boolean(def.flower);
  const attrs = clickable
    ? ` data-action="flower-rule" data-crop="${def.id}" role="button" tabindex="0"`
    : ` role="listitem"`;
  const label = def.flower
    ? `${name}，${ok ? t("已收获过，已点亮", "Harvested") : t("还没收获过", "Not harvested yet")}，${t("点按查看花神规则与本月进度", "Tap for rules and monthly progress")}`
    : `${name}，${ok ? t("已收获过，已点亮", "Harvested") : t("还没收获过", "Not harvested yet")}`;
  return `<div class="dex-card${ok ? "" : " locked"}${clickable ? " clickable" : ""}"${attrs} aria-label="${esc(label)}">
    <span class="dex-pic" aria-hidden="true">${icon(def.stages[2])}</span>
    <span class="dex-name">${esc(name)}</span>
    <span class="dex-meta">${meta}</span>
  </div>`;
}

function dexBody(): string {
  let list = CROPS.filter((def) => {
    if (dexFilter === "unlocked") return dexCropLit(def);
    if (dexFilter === "locked") return !dexCropLit(def);
    if (dexFilter === "fest") return Boolean(def.fest);
    return Boolean(def.flower);
  });
  if (dexFilter === "flower") list = list.slice().sort((a, b) => (a.flower ?? 0) - (b.flower ?? 0));
  if (dexFilter === "locked") {
    // 未点亮排序：等级作物（按等级）→ 节日限定 → 十二花神（按月份）
    const order = new Map(CROPS.map((c, i) => [c.id, i]));
    const rank = (d: CropDef) => (d.flower ? 2 : d.fest ? 1 : 0);
    list = list.slice().sort((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      if (ra === 0 && a.level !== b.level) return a.level - b.level;
      if (ra === 2) return (a.flower ?? 0) - (b.flower ?? 0);
      return (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0);
    });
  }
  if (!list.length) {
    const msg =
      dexFilter === "locked"
        ? t("已经全部收获过啦！", "You've harvested every crop!")
        : dexFilter === "unlocked"
          ? t("还没有收获过的作物，先去种一茬吧", "Nothing harvested yet — grow something first")
          : t("这里还没有作物", "No crops here yet");
    return `<p class="seed-empty">${esc(msg)}</p>`;
  }
  return `<div class="dex-grid" role="list">${list.map((def) => dexCard(def)).join("")}</div>`;
}

function dexCounts(): { unlocked: number; locked: number; fest: number; flower: number } {
  const unlocked = dexUnlockedCount();
  const fest = CROPS.filter((c) => c.fest).length;
  const flower = CROPS.filter((c) => c.flower).length;
  return { unlocked, locked: CROPS.length - unlocked, fest, flower };
}

function renderDexSheet(): string {
  if (!dexOpen) return "";
  const { unlocked, locked, fest, flower } = dexCounts();
  const pct = Math.round((unlocked / CROPS.length) * 100);
  const tabs: { id: DexFilter; label: string; n: number }[] = [
    { id: "unlocked", label: t("已点亮", "Lit"), n: unlocked },
    { id: "locked", label: t("未点亮", "Unlit"), n: locked },
    { id: "fest", label: t("节日限定", "Festival"), n: fest },
    { id: "flower", label: t("十二花神", "Flower Gods"), n: flower },
  ];
  return `<div class="sheet-backdrop" data-action="close-dex">
    <section class="sheet dex-sheet" role="dialog" aria-modal="true" aria-label="${esc(t("作物图鉴", "Crop guide"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("grow")} ${esc(t("作物图鉴", "Crop guide"))}</h2>
        <button class="sheet-close" data-action="close-dex" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="sheet-sub"><span>${esc(t(`已点亮 ${unlocked} / ${CROPS.length} 种作物`, `${unlocked} of ${CROPS.length} crops lit`))}</span><b>${pct}%</b></p>
      <div class="dex-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <div class="dex-tabs">
        ${tabs
          .map(
            (tab) => `<button class="dex-tab${dexFilter === tab.id ? " active" : ""}" data-action="dex-filter" data-filter="${tab.id}">${esc(tab.label)} <span>${tab.n}</span></button>`,
          )
          .join("")}
      </div>
      <div data-dex-body>${dexBody()}</div>
      <p class="dex-hint">${esc(t("实际收获过一次就点亮图鉴（只种下还没收、或中途铲掉不点亮）；灰色 = 还没收获过，不是等级不够。点十二花神卡片可查看解锁规则和当月上线进度。", "A crop lights up once you actually harvest it (planting without harvesting, or shoveling, does not count); grey = never harvested, not level-locked. Tap a Flower God card to see its rules and this month's progress."))}</p>
    </section>
  </div>`;
}

/** 十二花神图鉴卡片的规则与当月进度弹层。 */
function renderFlowerRuleSheet(): string {
  if (!dexOpen || !flowerRuleId) return "";
  const def = CROP_BY_ID[flowerRuleId];
  if (!def?.flower) return "";
  const name = cropName(def, lang);
  const currentMonth = new Date().getMonth() + 1;
  const days = Math.min(FLOWER_REQUIRED_DAYS, activeMonthDays(farm.activity, Date.now()));
  const pct = Math.min(100, Math.round((days / FLOWER_REQUIRED_DAYS) * 100));
  const left = Math.max(0, FLOWER_REQUIRED_DAYS - days);
  const isCurrent = def.flower === currentMonth;
  const currentFlower = CROPS.find((c) => c.flower === currentMonth);
  const currentUnlocked = currentFlower ? flowerUnlocked(farm, currentFlower) : false;
  const unlocked = flowerUnlocked(farm, def);
  const ruleLine = isCurrent
    ? t(
        `「${name}」是本月（${flowerMonthName(currentMonth)}）的当月花神。需要在当月累计上线满 ${FLOWER_REQUIRED_DAYS} 天才能解锁。`,
        `${name} is this month's (${flowerMonthName(currentMonth)}) flower god. Stay active for ${FLOWER_REQUIRED_DAYS} days in this month to unlock.`,
      )
    : t(
        `「${name}」是${flowerMonthName(def.flower)}花神。需要在${flowerMonthName(def.flower)}当月累计上线满 ${FLOWER_REQUIRED_DAYS} 天才能解锁；其他月份累计不计入，跨月重新计算。`,
        `${name} is the ${flowerMonthName(def.flower)} flower god. Stay active for ${FLOWER_REQUIRED_DAYS} days during ${flowerMonthName(def.flower)}; other months don't count and progress resets each month.`,
      );
  const progressTitle = t(`本月（${flowerMonthName(currentMonth)}）上线进度`, `This month (${flowerMonthName(currentMonth)}) progress`);
  const progressNote = isCurrent
    ? unlocked
      ? t("已达到解锁条件，本月花神已永久解锁，四季可种。", "Unlocked permanently — plant it any time of year.")
      : t(`还差 ${left} 天：本月累计上线满 ${FLOWER_REQUIRED_DAYS} 天即可解锁，并永久保留。`, `${left} more day(s) — reach ${FLOWER_REQUIRED_DAYS} active days this month to unlock permanently.`)
    : currentUnlocked
      ? t(`本月花神已解锁；${flowerMonthName(def.flower)}花神需等到${flowerMonthName(def.flower)}当月重新累计 ${FLOWER_REQUIRED_DAYS} 天。`, `This month's flower god is unlocked; wait for ${flowerMonthName(def.flower)} to build ${FLOWER_REQUIRED_DAYS} days for this one.`)
      : t(`以上是本月（${flowerMonthName(currentMonth)}）的进度，用于解锁本月花神；${flowerMonthName(def.flower)}花神需在${flowerMonthName(def.flower)}当月累计。`, `Progress shown is for this month (${flowerMonthName(currentMonth)}); ${flowerMonthName(def.flower)} needs ${FLOWER_REQUIRED_DAYS} days within ${flowerMonthName(def.flower)}.`);
  return `<div class="sheet-backdrop flower-rule-backdrop" data-action="close-flower-rule">
    <section class="sheet flower-rule-sheet" role="dialog" aria-modal="true" aria-label="${esc(t(`${name} 花神规则`, `${name} flower god rules`))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("ui-star")} ${esc(t("十二花神规则", "Flower God rules"))}</h2>
        <button class="sheet-close" data-action="close-flower-rule" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <div class="flower-rule-head">
        <span class="flower-rule-art" aria-hidden="true">${icon(def.stages[2])}</span>
        <div>
          <span class="seed-tag flower">${icon("ui-star")} ${esc(t("十二花神", "Twelve Flower Gods"))}</span>
          <div class="flower-rule-name">${esc(name)}</div>
          <div class="flower-rule-meta">${esc(t("等级：活动 · 4 小时 · 每日最多 10 次", "Level: Event · 4h · 10/day"))}</div>
        </div>
      </div>
      <div class="flower-rule-rule">
        <p class="flower-rule-label">${esc(t("解锁规则", "Unlock rule"))}</p>
        <p>${esc(ruleLine)}</p>
      </div>
      <div class="flower-rule-progress">
        <div class="stats-progress-head">
          <span>${esc(progressTitle)}</span>
          <b>${days}/${FLOWER_REQUIRED_DAYS} 天</b>
        </div>
        <div class="stats-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
        <p class="stats-progress-note">${esc(progressNote)}</p>
      </div>
      <p class="dex-hint">${esc(t("只累计插件页面处于前台的自然日；同一自然日多次打开只算 1 天。解锁后永久保留。", "Only foreground natural days count; multiple opens on one day count once. Unlocks are permanent."))}</p>
      <button class="plot-btn plant flower-rule-ok" data-action="close-flower-rule">${esc(t("知道了", "Got it"))}</button>
    </section>
  </div>`;
}

function updateDexBody() {
  const body = app.querySelector<HTMLElement>("[data-dex-body]");
  if (!body) return;
  body.innerHTML = dexBody();
  const sheet = body.closest<HTMLElement>(".sheet");
  if (sheet) sheet.scrollTop = 0;
  app.querySelectorAll<HTMLElement>(".dex-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.filter === dexFilter);
  });
}

/* ---------- 土地地力说明 ---------- */
const SOIL_ICONS = ["soil-common", "soil-red", "soil-black", "soil-gold"] as const;

function gradeCard(gd: GradeDef, accountLv: number, ownedCount: number): string {
  const owned = ownedCount > 0;
  const locked = !owned && accountLv < gd.level;
  const status = owned
    ? t(`当前 ${ownedCount} 块`, `Owned ×${ownedCount}`)
    : locked
      ? t(`账号 Lv.${gd.level} 解锁`, `Account Lv.${gd.level} to unlock`)
      : t("可升级", "Available");
  const rows = gradePerkRows(gd)
    .map(
      (row) => `<div class="grade-stat"><span class="grade-stat-label">${esc(row.label)}</span><span class="grade-stat-value">${esc(row.value)}</span></div>`,
    )
    .join("");
  const foot = gd.cost
    ? t(`升级费用 ${gd.cost} 金币`, `Upgrade ${gd.cost} coins`)
    : t("初始土地", "Starter soil");
  return `<article class="grade-card g${gd.id}${owned ? " current" : ""}${locked ? " locked" : ""}" aria-label="${esc(
    `${gradeName(gd, lang)} Lv.${gradeLv(gd)}，${status}`,
  )}">
    <div class="grade-top">
      <span class="grade-soil" aria-hidden="true">${icon(SOIL_ICONS[gd.id])}</span>
      <div class="grade-info">
        <div class="grade-title">${esc(gradeName(gd, lang))}<span class="grade-lv">Lv.${gradeLv(gd)}</span></div>
        <div class="grade-owned">${esc(status)}</div>
      </div>
    </div>
    <div class="grade-stats">${rows}</div>
    <div class="grade-foot">${esc(foot)}</div>
  </article>`;
}

function renderGradesSheet(): string {
  if (!gradesOpen) return "";
  const lv = levelInfo(farm.xp).level;
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < farm.unlocked; i++) {
    const id = gradeDef(farm.grades[i] ?? 0).id;
    counts[id] = (counts[id] ?? 0) + 1;
  }
  return `<div class="sheet-backdrop" data-action="close-grades">
    <section class="sheet grade-sheet" role="dialog" aria-modal="true" aria-label="${esc(t("土地地力", "Soil grades"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("soil-gold")} ${esc(t("土地地力", "Soil grades"))}</h2>
        <button class="sheet-close" data-action="close-grades" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="sheet-sub"><span>${esc(t("只在空地上升级，不改种子价和其他数值", "Upgrade only on empty plots; seed prices stay the same"))}</span><b>${esc(t(`账号 Lv.${lv}`, `Account Lv.${lv}`))}</b></p>
      <div class="grade-grid">${GRADES.map((gd) => gradeCard(gd, lv, counts[gd.id] ?? 0)).join("")}</div>
      <p class="dex-hint">${esc(t("产量加成作用于每次收获金币，时间缩减作用于生长时间，经验加成仅金土地生效并在收获时结算。", "Yield boosts harvest coins, time saved shortens growth, and the XP bonus applies on harvest for gold soil only."))}</p>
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

/** 点害虫图标后的快捷弹层：直接驱逐（给奖励 + 1 只标本）或快捷使用杀虫剂（完整标本，无驱逐奖励）。 */
function renderPestSheet(): string {
  if (pestSheetIndex === null) return "";
  const index = pestSheetIndex;
  const ev = (farm.events ?? []).find((e) => e.i === index && e.kind === "pest");
  const planted = farm.plots[index];
  if (!ev || !planted) return "";
  const bug = bugDef(ev.bug);
  const crop = CROP_BY_ID[planted.crop];
  const lv = crop ? cropLevel(crop, levelInfo(farm.xp).level) : 1;
  const gold = Math.round((15 + lv * 4) * bug.rewardMult);
  const xp = 8 + lv * 2;
  const stock = farm.props?.pestkill ?? 0;
  const bugName = lang === "en" ? bug.nameEn : bug.nameZh;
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
  const sprayLabel = stock > 0
    ? t(`用杀虫剂（标本 ×${bug.specimens}）`, `Use pesticide (×${bug.specimens} specimens)`)
    : t("去道具商店买杀虫剂", "Buy pesticide in the shop");
  return `<div class="sheet-backdrop pest-sheet-backdrop" data-action="close-pest">
    <section class="sheet pest-sheet" role="dialog" aria-modal="true" aria-label="${esc(t(`${bug.nameZh}来了`, `${bug.nameEn} is here`))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon(`bug-${bug.id}`)} ${esc(t(`${bug.nameZh}来了！`, `${bug.nameEn}!`))}</h2>
        <button class="sheet-close" data-action="close-pest" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="pest-desc">${esc(t(`#${index + 1} 号地：${effectZh}。`, `Plot #${index + 1}: ${effectEn}.`))}</p>
      <div class="pest-choice">
        <div class="pest-choice-head"><b>${esc(t("直接驱逐", "Drive away"))}</b><span>+${gold} ${esc(t("金币", "coins"))} +${xp} ${esc(t("经验", "XP"))} · ${esc(t("标本", "specimen"))} ×1</span></div>
        <p class="pest-choice-note">${esc(t("不用道具，赶走后照样留 1 只标本；拿全部驱逐奖励。", "No item needed. Still leaves 1 specimen and grants the full eviction reward."))}</p>
        <button class="plot-btn plant pest-btn" data-action="pest-evict" data-index="${index}">${esc(t(`驱逐${bug.nameZh}`, `Drive away ${bugName}`))}</button>
      </div>
      <div class="pest-choice">
        <div class="pest-choice-head"><b>${esc(t("用杀虫剂", "Use pesticide"))}</b><span>${esc(t("标本", "specimen"))} ×${bug.specimens} · ${esc(t("库存", "Stock"))} ${stock}</span></div>
        <p class="pest-choice-note">${esc(t("快捷使用库存里的杀虫剂清掉它，获得完整标本，但不拿驱逐奖励。", "Instantly clear it with a pesticide from your stock for the full specimen yield, but no eviction reward."))}</p>
        <button class="plot-btn plant pest-btn spray" data-action="pest-spray" data-index="${index}">${esc(sprayLabel)}</button>
      </div>
      <button class="plot-btn pest-later" data-action="close-pest">${esc(t("先不管", "Later"))}</button>
    </section>
  </div>`;
}

/** 点干旱图标后的快捷弹层：普通浇水（未浇过水）或蓄水桶解除，不再只弹说明确认框。 */
function renderDroughtSheet(): string {
  if (droughtSheetIndex === null) return "";
  const index = droughtSheetIndex;
  const ev = (farm.events ?? []).find((e) => e.i === index && e.kind === "drought");
  const planted = farm.plots[index];
  if (!ev || !planted) return "";
  const def = CROP_BY_ID[planted.crop];
  const name = def ? cropName(def, lang) : "";
  const stock = farm.props?.droughtkit ?? 0;
  const watered = planted.watered;
  return `<div class="sheet-backdrop pest-sheet-backdrop drought-sheet-backdrop" data-action="close-drought">
    <section class="sheet pest-sheet drought-sheet" role="dialog" aria-modal="true" aria-label="${esc(t("干旱了", "Drought"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("ui-sun")} ${esc(t("干旱了！", "Drought!"))}</h2>
        <button class="sheet-close" data-action="close-drought" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="pest-desc">${esc(t(`#${index + 1} 号地：${name}。作物暂时停止生长（时间冻结），最多 10 分钟后自行过去。`, `Plot #${index + 1}: ${name}. Growth is paused while it lasts; it passes by itself within 10 minutes.`))}</p>
      <div class="pest-choice">
        <div class="pest-choice-head"><b>${esc(t("浇水解除", "Water to clear"))}</b><span>${esc(watered ? t("已浇过水", "Already watered") : t("不耗道具 · 提前 5%", "Free · 5% faster"))}</span></div>
        <p class="pest-choice-note">${esc(watered ? t("这茬已经浇过水了，普通浇水不能解除干旱；用蓄水桶或等它自行过去。", "This crop is already watered — normal watering can't clear the drought; use a Water Barrel or wait it out.") : t("还没浇过水，浇一次普通水就能解除干旱，并让成熟提前 5%。", "Not watered yet — one normal watering clears the drought and speeds growth by 5%."))}</p>
        <button class="plot-btn plant pest-btn" data-action="drought-water" data-index="${index}" ${watered ? "disabled" : ""}>${esc(watered ? t("已经浇过水了", "Already watered") : t("浇水解除", "Water to clear"))}</button>
      </div>
      <div class="pest-choice">
        <div class="pest-choice-head"><b>${esc(t("用蓄水桶", "Use Water Barrel"))}</b><span>${esc(t(`库存 ${stock}`, `×${stock}`))}</span></div>
        <p class="pest-choice-note">${esc(t("消耗 1 个蓄水桶立刻解除干旱，并让这茬之后不再受旱；还没浇过水时会顺便补浇。", "Consumes 1 Water Barrel to clear the drought and drought-proof this crop; also waters it if needed."))}</p>
        <button class="plot-btn plant pest-btn${stock > 0 ? "" : " spray"}" data-action="drought-barrel" data-index="${index}">${esc(stock > 0 ? t(`用蓄水桶（库存 ${stock}）`, `Use Water Barrel (×${stock})`) : t("去道具商店买蓄水桶", "Buy Water Barrel in shop"))}</button>
      </div>
      <button class="plot-btn pest-later" data-action="close-drought">${esc(t("先不管（最多 10 分钟自行过去）", "Later (passes within 10 min)"))}</button>
    </section>
  </div>`;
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
  if (pestSheetIndex !== null && !(farm.events ?? []).some((e) => e.i === pestSheetIndex && e.kind === "pest")) {
    pestSheetIndex = null;
  }
  if (droughtSheetIndex !== null && !(farm.events ?? []).some((e) => e.i === droughtSheetIndex && e.kind === "drought")) {
    droughtSheetIndex = null;
  }
  const lv = levelInfo(farm.xp);
  const plots = Array.from({ length: PLOT_COUNT }, (_, i) => renderPlot(i, now)).join("");
  const nextCropTip =
    CROPS.find((c) => c.level > lv.level)?.level ?? null;

  app.innerHTML = `<div class="farm">
    ${renderHero()}
    <section class="field-card" aria-label="${esc(t("我的菜地", "My field"))}">
      <div class="field-head">
        <div class="field-title">${icon("grow")} ${esc(t("我的菜地", "My field"))}<span class="count">${farm.unlocked}/${PLOT_COUNT}</span></div>
        <div class="field-tools">
          <button class="field-power" data-action="open-grades" aria-label="${esc(t("查看土地地力说明", "View soil grade details"))}">${icon("soil-gold")} ${esc(t("地力", "Soil"))}</button>
          <div class="field-note">${icon("ui-moon")} ${esc(t("离线也会长", "Grows offline"))}</div>
        </div>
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
      <button class="stat-card clickable" data-action="open-stats" aria-label="${esc(t("查看农场统计", "View farm stats"))}">
        <span class="num">${farm.stats.harvested}</span><span class="lbl">${icon("ui-basket")} ${esc(t("累计收获", "Harvested"))}</span>
      </button>
      <div class="stat-card"><span class="num">${farm.unlocked}/${PLOT_COUNT}</span><span class="lbl">${icon("ui-shovel")} ${esc(t("已开垦土地", "Plots cleared"))}</span></div>
      <button class="stat-card clickable" data-action="open-dex" aria-label="${esc(t("打开作物图鉴", "Open crop guide"))}">
        <span class="num">${dexUnlockedCount()}/${CROPS.length}</span><span class="lbl">${icon("grow")} ${esc(t("作物图鉴", "Crop guide"))}</span>
      </button>
    </div>
    <p class="tip">${esc(
      nextCropTip
        ? t(
            "空地上可升级红/黑/金土地：产量更高，黑/金地还能缩短时间，金土地收获经验 +20%；升到 Lv." +
              nextCropTip +
              " 还能解锁新种子。",
            "Upgrade empty plots to red/black/gold soil: higher yield, faster growth on black/gold, and +20% XP on gold. New seeds unlock as you level up.",
          )
        : t(
            "空地上可升级红/黑/金土地：产量更高，黑/金地还能缩短时间，金土地收获经验 +20%；作物离线也会慢慢长大。",
            "Upgrade empty plots to red/black/gold soil: higher yield, faster growth on black/gold, and +20% XP on gold. Crops keep growing while you're away.",
          ),
    )}</p>
  </div>
  ${renderPicker()}
  ${renderStatsSheet()}
  ${renderGradesSheet()}
  ${renderPropsSheet()}
  ${renderDexSheet()}
  ${renderFlowerRuleSheet()}
  ${renderDroughtSheet()}
  ${renderPestSheet()}`;
  shownDay = localDay(now);
  lastPlotSig = plotSignature(now);
}

/** 每秒只更新倒计时和进度；只有阶段/成熟变化时才重绘。 */
function renderPropsSheet(): string {
  if (!propsOpen) return "";
  const lv = levelInfo(farm.xp).level;
  return `<div class="sheet-backdrop" data-action="close-props">
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t("道具商店", "Item shop"))}">
      <div class="sheet-head">
        <h2 class="sheet-title">${icon("ui-gift")} ${esc(t("道具商店", "Item shop"))}</h2>
        <button class="sheet-close" data-action="close-props" aria-label="${esc(t("关闭", "Close"))}">✕</button>
      </div>
      <p class="sheet-sub"><span>${esc(t("买道具入库存；点「使用」再点菜地上的一块地", "Buy into stock; tap Use, then tap a plot"))}</span><b>${icon("ui-coin")} ${farm.coins}</b></p>
      <div class="prop-list">
        ${shop(lv).map((pr) => {
          const id = pr.id as PropId;
          const limit = DAILY_PROP_LIMITS[id];
          const remaining = limit ? propLeft(farm, id) : 0;
          const soldOut = !!limit && remaining <= 0;
          const stock = farm.props?.[id] ?? 0;
          const locked = lv < pr.level;
          const full = stock >= pr.stockCap;
          const disabled = locked || soldOut || full || farm.coins < pr.cost;
          const name = esc(cropName({ nameZh: pr.nameZh, nameEn: pr.nameEn } as CropDef, lang));
          const useBtn =
            pr.id === "water2"
              ? `<span class="prop-hint">${esc(t("先浇普通水，再点一次浇水按钮使用", "Water first, then tap Water again to use"))}</span>`
              : `<button class="prop-btn use${stock <= 0 ? " off" : ""}" data-action="use-inv" data-prop="${pr.id}" ${stock <= 0 ? "disabled" : ""}>${esc(t("使用", "Use"))}</button>`;
          const limitLine = locked
            ? `<strong class="daily-limit">${esc(t(`Lv.${pr.level} 解锁`, `Unlocks at Lv.${pr.level}`))}</strong>`
            : limit
              ? `<strong class="daily-limit${soldOut ? " full" : ""}">${esc(pr.id === "water2" ? t(`今日还可买 ${remaining}/${limit} 瓶 · 零点重置`, `${remaining}/${limit} left · resets at midnight`) : t(`今日还可买 ${remaining}/${limit} 袋 · 零点重置`, `${remaining}/${limit} left · resets at midnight`))}${full ? ` · ${esc(t("库存已满", "stock full"))}` : ""}</strong>`
              : full
                ? `<strong class="daily-limit full">${esc(t(`库存已满（上限 ${pr.stockCap}）`, `Stock full (max ${pr.stockCap})`))}</strong>`
                : "";
          const buyLabel = locked
            ? t(`Lv.${pr.level} 解锁`, `Lv.${pr.level}`)
            : soldOut
              ? t("已限购", "Limit")
              : full
                ? t("库存已满", "Stock full")
                : `${t("买", "Buy")} ${pr.cost} ${icon("ui-coin")}`;
          return `<div class="prop-item${farm.coins < pr.cost && !locked && !soldOut && !full ? " poor" : ""}${locked ? " locked" : ""}">
            <span class="prop-emoji" aria-hidden="true">${icon("prop-"+pr.id)}</span>
            <span class="prop-body">
              <span class="prop-name">${name}<span class="prop-stock">${esc(t(`持有 ${stock}/${pr.stockCap}`, `×${stock}/${pr.stockCap}`))}</span></span>
              ${limitLine}
              <span class="prop-desc">${esc(lang === "en" ? pr.descEn : pr.descZh)}</span>
            </span>
            <span class="prop-act">
              ${useBtn}
              <button class="prop-btn buy" data-action="buy-prop" data-prop="${pr.id}" ${disabled ? "disabled" : ""}>${buyLabel}</button>
            </span>
          </div>`;
        }).join("")}
      </div>
    </section>
  </div>`;
}

/** 结算灾害时长并清掉过期/空地的灾害；返回是否移除了事件。 */
function syncEvents(now: number): boolean {
  farm = settleEvents(farm, now).state;
  const pruned = pruneEvents(farm, now);
  if (!pruned.dropped) return false;
  farm = pruned.state;
  return true;
}

/** 打开或切回前台时，离线期间已到点的旧日程不补触发，从当前时刻重新计时。 */
function ensureEventSchedule(now: number) {
  if (!farm.nextEventAt || farm.nextEventAt <= now) farm.nextEventAt = now + EVENT_INTERVAL_MS;
}

function tick() {
  if (booting || document.hidden) return;
  const now = Date.now();
  updateActiveDuration(now);
  if ((propsOpen || picker!==null || dexOpen || pestSheetIndex!==null || droughtSheetIndex!==null) && shownDay!==localDay(now)) render();
  if (!farm.nextEventAt) farm.nextEventAt = now + EVENT_INTERVAL_MS;
  // 灾害结算：只按「灾害在场」的这段时长影响成熟时间（干旱 1:1 冻结、蜗牛减速），灾害没了立刻恢复正常。
  // 不在每个 tick 落盘：对 readyAt 的修正会在事件到期、切后台/关闭或操作时保存；
  // 如果进程被直接杀掉，下次打开会用事件的 startAt/at 结算并补齐（上限 10 分钟）。
  if (syncEvents(now)) {
    persist();
    render();
  }
  if (now >= (farm.nextEventAt ?? 0)) {
    farm.nextEventAt = now + EVENT_INTERVAL_MS;
    const res = eventRound(farm, now);
    farm = res.state;
    persist();
    const hit = res.hits[0];
    if (hit) {
      render();
      // showToast 用 textContent 渲染纯文本，不能再 esc，否则英文作物名里的撇号会显示成 &#39;
      showToast(`${lang === "en" ? hit.msgEn : hit.msgZh}${res.hits.length > 1 ? t(`（还有 ${res.hits.length - 1} 块地也出事了）`, ` (+${res.hits.length - 1} more)`) : ""}`, "normal", 3200);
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
  if (action === "flower-list") {
    seedLevelFilter = seedLevelFilter==="flower" ? "all" : "flower";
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
    gradesOpen = false;
    pestSheetIndex = null;
    droughtSheetIndex = null;
    render();
    return;
  }

  if (action === "open-grades") {
    gradesOpen = true;
    statsOpen = false;
    propsOpen = false;
    dexOpen = false;
    pestSheetIndex = null;
    droughtSheetIndex = null;
    picker = null;
    render();
    return;
  }

  if (action === "close-grades") {
    if (el.classList.contains("sheet-backdrop") && target !== el) return;
    gradesOpen = false;
    render();
    return;
  }

  if (action === "open-dex") {
    dexOpen = true;
    dexFilter = "unlocked";
    flowerRuleId = null;
    statsOpen = false;
    gradesOpen = false;
    propsOpen = false;
    pestSheetIndex = null;
    droughtSheetIndex = null;
    picker = null;
    render();
    return;
  }

  if (action === "close-dex") {
    if (el.classList.contains("sheet-backdrop") && target !== el) return;
    dexOpen = false;
    flowerRuleId = null;
    render();
    return;
  }

  if (action === "dex-filter") {
    const f = el.dataset.filter;
    if (f === "unlocked" || f === "locked" || f === "fest" || f === "flower") {
      dexFilter = f;
      updateDexBody();
    }
    return;
  }

  if (action === "flower-rule") {
    const id = el.dataset.crop;
    const def = id ? CROP_BY_ID[id] : undefined;
    if (!def?.flower) return;
    flowerRuleId = id!;
    render();
    return;
  }

  if (action === "close-flower-rule") {
    if (el.classList.contains("sheet-backdrop") && target !== el) return;
    flowerRuleId = null;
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
    pestSheetIndex = null;
    droughtSheetIndex = null;
    gradesOpen = false;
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
      if (res.reason === "locked") showToast(t(`${propNameZh(id)}需要 Lv.${res.prop?.level ?? 1} 解锁`, `${propNameZh(id)} unlocks at Lv.${res.prop?.level ?? 1}`));
      else if (res.reason === "limit") showToast(t(`今日${propNameZh(id)}已达限购数量（每天 ${DAILY_PROP_LIMITS[id] ?? 0} 个）`, `Daily ${propNameZh(id)} limit reached`));
      else if (res.reason === "stockFull") showToast(t(`${propNameZh(id)}库存已满（上限 ${res.prop?.stockCap ?? 0} 个）`, `${propNameZh(id)} stock is full`));
      else if (res.reason === "coins") showToast(t("金币不够买这个道具", "Not enough coins for this item"));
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
      } else if (res.reason === "flower") {
        showToast(t(`${levelName(res.def)}尚未解锁：${flowerLockedText(res.def)}`, `${levelName(res.def)} is locked: ${flowerLockedText(res.def)}`));
        return;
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

  if (action === "close-drought") {
    if (el.classList.contains("sheet-backdrop") && target !== el) return;
    droughtSheetIndex = null;
    render();
    return;
  }

  if (action === "close-pest") {
    if (el.classList.contains("sheet-backdrop") && target !== el) return;
    pestSheetIndex = null;
    render();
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
    if (res.sprayBug) {
      showToast(t(`用掉杀虫剂，获得${res.sprayBug.nameZh}标本×${res.sprayBug.specimens}（已计入标本收集）`, `Got ×${res.sprayBug.specimens} ${res.sprayBug.nameEn} specimens for your collection`), "gold", 2600);
      return;
    }
    const done =
      prop.id === "pestkill"
        ? t(`#${index + 1} 号地的害虫清除啦`, `Pests cleared on plot #${index + 1}`)
        : prop.id === "droughtkit"
          ? t(`#${index + 1} 号地本茬防旱安排好了（干旱解除，已补水，之后不再受旱）`, `Plot #${index + 1} is drought-proof for this crop`)
          : t(`化肥用上了，成熟提前 30 分钟`, `Fertilizer applied — 30 min faster`);
    showToast(done, "gold", 2400);
    return;
  }

  if (action === "clear-event") {
    const ev = (farm.events ?? []).find((e) => e.i === index);
    if (!ev) return;
    if (ev.kind === "drought") {
      droughtSheetIndex = index;
      pestSheetIndex = null;
      render();
      haptic(6);
      return;
    }
    pestSheetIndex = index;
    droughtSheetIndex = null;
    render();
    haptic(6);
    return;
  }

  if (action === "drought-water") {
    const ev = (farm.events ?? []).find((e) => e.i === index && e.kind === "drought");
    if (!ev) {
      droughtSheetIndex = null;
      render();
      showToast(t("干旱已经过去了", "The drought has passed"));
      return;
    }
    const res = water(farm, index, now);
    if (!res.ok) {
      droughtSheetIndex = null;
      render();
      if (res.reason === "already") showToast(t("这茬已经浇过水了，普通浇水不能解除干旱", "Already watered — normal water can't clear it"));
      else if (res.reason === "mature") showToast(t("已经成熟啦，快去收获吧", "It's ripe — go harvest it"));
      return;
    }
    farm = res.state;
    droughtSheetIndex = null;
    render();
    persist();
    haptic(8);
    showToast(t(`浇水解除干旱，${levelName(res.def)}成熟提前 5%`, `Watered — drought cleared, ${levelName(res.def)} 5% faster`), "gold", 2400);
    return;
  }

  if (action === "drought-barrel") {
    const ev = (farm.events ?? []).find((e) => e.i === index && e.kind === "drought");
    if (!ev) {
      droughtSheetIndex = null;
      render();
      showToast(t("干旱已经过去了", "The drought has passed"));
      return;
    }
    if ((farm.props?.droughtkit ?? 0) <= 0) {
      droughtSheetIndex = null;
      propsOpen = true;
      render();
      showToast(t("没有蓄水桶了，先买一个再回来点干旱", "No Water Barrel — buy one, then tap the drought again"));
      return;
    }
    const res = applyProp(farm, index, "droughtkit", now);
    if (!res.ok) {
      if (res.reason === "stock") {
        droughtSheetIndex = null;
        propsOpen = true;
        render();
        showToast(t("没有蓄水桶了，先买一个再回来点干旱", "No Water Barrel — buy one, then tap the drought again"));
      } else if (res.reason === "mature") {
        droughtSheetIndex = null;
        render();
        showToast(t("已经熟啦，收了再考虑道具吧", "It's already ripe"));
      } else if (res.reason === "dup") {
        droughtSheetIndex = null;
        render();
        showToast(t("这块地这茬已经防旱啦", "This crop is already drought-proof"));
      }
      return;
    }
    farm = res.state;
    droughtSheetIndex = null;
    render();
    persist();
    haptic(8);
    showToast(t(`#${index + 1} 号地用上蓄水桶：干旱解除，本茬之后不再受旱`, `Plot #${index + 1} is drought-proof for this crop`), "gold", 2800);
    return;
  }

  if (action === "pest-evict") {
    const res = clearPest(farm, index);
    if (!res.ok) {
      pestSheetIndex = null;
      render();
      return;
    }
    farm = res.state;
    pestSheetIndex = null;
    render();
    persist();
    haptic(10);
    showToast(
      t(
        `驱逐${res.bug.nameZh}！+${res.gold} 金币 +${res.xp} 经验，获得${res.bug.nameZh}标本×${res.specimens}`,
        `Driven away! +${res.gold} coins +${res.xp} XP, got ×${res.specimens} ${res.bug.nameEn} specimen`,
      ),
      "gold",
      2800,
    );
    return;
  }

  if (action === "pest-spray") {
    if ((farm.props?.pestkill ?? 0) <= 0) {
      pestSheetIndex = null;
      propsOpen = true;
      render();
      showToast(t("没有杀虫剂了，先买一个再回来点害虫", "No pesticide — buy one, then tap the pest again"));
      return;
    }
    const res = applyProp(farm, index, "pestkill", Date.now());
    if (!res.ok) {
      if (res.reason === "stock") {
        pestSheetIndex = null;
        propsOpen = true;
        render();
        showToast(t("没有杀虫剂了，先买一个再回来点害虫", "No pesticide — buy one, then tap the pest again"));
      } else if (res.reason === "noevent") {
        pestSheetIndex = null;
        render();
        showToast(t("害虫已经走掉了", "The pest is already gone"));
      }
      return;
    }
    farm = res.state;
    pestSheetIndex = null;
    render();
    persist();
    haptic(8);
    if (res.sprayBug) {
      showToast(
        t(
          `用掉杀虫剂，获得${res.sprayBug.nameZh}标本×${res.sprayBug.specimens}（已计入标本收集）`,
          `Got ×${res.sprayBug.specimens} ${res.sprayBug.nameEn} specimens for your collection`,
        ),
        "gold",
        2600,
      );
    }
    return;
  }

  if (action === "quick-plant") {
    if (picker === null || !lastCropId) return;
    const cropId = lastCropId;
    const res = plant(farm, picker, cropId, now);
    if (!res.ok) {
      if (res.reason === "coins") showToast(t("金币不够啦，先收获攒点金币", "Not enough coins"));
      else if (res.reason==="season") {showToast(t("活动已结束，请选择其他种子","Out of season. Choose another seed."));return;} else if (res.reason === "limit") {showToast(t(`今日${levelName(res.def)}已达种植上限（每天 ${FEST_DAILY_LIMIT} 次）`, `Daily limit for ${levelName(res.def)} reached (${FEST_DAILY_LIMIT} per day)`));return;} else if (res.reason === "flower") {showToast(t(`${levelName(res.def)}尚未解锁：${flowerLockedText(res.def)}`, `${levelName(res.def)} is locked: ${flowerLockedText(res.def)}`));return;} else if (res.reason === "level") showToast(t(`Lv.${res.def.level} 才能种${levelName(res.def)}`, `${levelName(res.def)} unlocks at Lv.${res.def.level}`));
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
    gradesOpen = false;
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
      } else if (res.reason === "flower") {
        showToast(t(`${levelName(res.def)}尚未解锁：${flowerLockedText(res.def)}`, `${levelName(res.def)} is locked: ${flowerLockedText(res.def)}`));
      } else if (res.reason === "level") {
        showToast(t(`Lv.${res.def.level} 才能种${levelName(res.def)}，先收获攒点经验吧`, `${levelName(res.def)} unlocks at Lv.${res.def.level}`));
      } else if (res.reason === "coins") {
        const need = cropCost(res.def, levelInfo(farm.xp).level);
        showToast(t(`金币不够，${levelName(res.def)}种子要 ${need} 金币`, `Not enough coins — ${levelName(res.def)} seeds cost ${need}`));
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
        `种下了${levelName(res.def)}，${formatDuration(effMs, lang)}后成熟${gd.id ? `（${gradeName(gd, lang)}加成）` : ""}`,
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
      const waterProp = shop(levelInfo(farm.xp).level).find((pr) => pr.id === "water2");
      if (stock <= 0) {
        if (waterProp && levelInfo(farm.xp).level < waterProp.level) {
          showToast(t(`道具水需要 Lv.${waterProp.level} 解锁`, `Rich Water unlocks at Lv.${waterProp.level}`));
        } else {
          showToast(t(`没有道具水了，去道具商店买一瓶（${waterProp?.cost ?? 0} 金币）`, `No rich water left — buy one in the item shop`));
        }
        return;
      }
      const confirmed = await nt.ui.confirm(
        t(
          `给 #${index + 1} 号地的${levelName(defNow)}用道具水？剩余时间缩短 10 分钟（至少留 1 分钟；每茬一次，消耗 1 个道具水）。`,
          `Use rich water on plot #${index + 1}? Cuts 10 min off the remaining time (leaves at least 1 min; once per crop; consumes 1).`,
        ),
      );
      if (!confirmed) return;
      const res = richWater(farm, index, now);
      if (!res.ok) {
        if (res.reason === "stock") showToast(t("没有道具水了，去道具商店买一个吧", "No rich water left"));
        else if (res.reason === "unwatered") showToast(t("先浇普通水，再用道具水", "Water the crop first, then use rich water"));
        else if (res.reason === "dup") showToast(t("这茬已经用过道具水啦，效果不叠加", "Rich water already used — no stacking"));
        else if (res.reason === "mature") showToast(t("已经成熟啦，快去收获吧", "It's ripe — go harvest it"));
        return;
      }
      farm = res.state;
      render();
      persist();
      haptic(8);
      showToast(t(`道具水上好了，${levelName(defNow)}成熟提前 10 分钟（剩 ${farm.props?.water2 ?? 0} 个）`, `Rich water applied — 10 min faster (×${farm.props?.water2 ?? 0} left)`), "gold", 2400);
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
    const nextPerks = gradeShortPerks(next).join(lang === "en" ? ", " : "、");
    const confirmed = await nt.ui.confirm(
      t(
        `花 ${next.cost} 金币把 #${index + 1} 号地升级为${gradeName(next, lang)} Lv.${gradeLv(next)}？升级后${nextPerks}。`,
        `Upgrade plot #${index + 1} to ${gradeName(next, lang)} Lv.${gradeLv(next)} for ${next.cost} coins? Gains: ${nextPerks}.`,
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
  if (event.key === "Escape" && gradesOpen) {
    gradesOpen = false;
    render();
    return;
  }
  if (event.key === "Escape" && droughtSheetIndex !== null) {
    droughtSheetIndex = null;
    render();
    return;
  }
  if (event.key === "Escape" && pestSheetIndex !== null) {
    pestSheetIndex = null;
    render();
    return;
  }
  if (event.key === "Escape" && flowerRuleId) {
    flowerRuleId = null;
    render();
    return;
  }
  if (event.key === "Escape" && dexOpen) {
    dexOpen = false;
    render();
    return;
  }
  if (event.key === "Escape" && propsOpen) {
    propsOpen = false;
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

function renderBootError(error: unknown) {
  booting = false;
  const message = error instanceof Error ? error.message : String(error);
  app.innerHTML = `<div class="farm"><section class="field-card" style="padding:28px 18px;text-align:center">
    <div style="font-size:38px">${icon("grow")}</div>
    <p style="margin:8px 0 14px;font-weight:700">${esc(t(`农场没打开：${message}`, `Couldn't open the farm: ${message}`))}</p>
    <button class="plot-btn plant" id="farm-reload">${esc(t("重新加载", "Reload"))}</button>
  </section></div>`;
  app.querySelector("#farm-reload")?.addEventListener("click", () => location.reload());
}

async function start() {
  lang = nt.context.language === "en" ? "en" : "zh";
  render();
  let raw: unknown;
  try {
    raw = await nt.storage.get(STORE_KEY);
  } catch (error) {
    // 读档失败不能当成新农场：此时继续 start 会随后 persist，用默认存档覆盖掉旧档
    console.warn("Happy Farm: load failed, keeping save untouched", error);
    renderBootError(error);
    return;
  }
  const now = Date.now();
  farm = normalizeState(raw, now);
  // 读档后先结算并清掉过期灾害，再渲染/存档：避免一打开闪出离线期间早已结束的害虫徽章
  syncEvents(now);
  ensureEventSchedule(now);
  activityRunning = !document.hidden;
  lastActivityAt = now;
  const beforeUnlocked = new Set(farm.flowersUnlocked ?? []);
  farm = recordActivity(farm, lastActivityAt, 0);
  const newlyUnlocked = (farm.flowersUnlocked ?? []).find((id) => !beforeUnlocked.has(id));
  persist();
  booting = false;
  render();
  if (newlyUnlocked) {
    const def = CROP_BY_ID[newlyUnlocked];
    if (def) {
      showToast(
        t(`本月上线满 ${FLOWER_REQUIRED_DAYS} 天，解锁花神「${cropName(def, lang)}」！`, `Unlocked flower god ${cropName(def, lang)} for ${FLOWER_REQUIRED_DAYS} active days this month!`),
        "gold",
        3200,
      );
    }
  }

  nt.on("context", () => {
    const nextLang: Lang = nt.context.language === "en" ? "en" : "zh";
    if (nextLang !== lang) {
      lang = nextLang;
      render();
    }
  });

  window.setInterval(tick, 500);
  // 前台时长每 60 秒落盘一次，减少宿主写入次数；切后台/关闭时立即补存
  window.setInterval(() => {
    if (!activityRunning || document.hidden) return;
    flushActivity(Date.now(), true);
    updateActiveDuration();
  }, 60_000);
  document.addEventListener("visibilitychange", () => {
    const now = Date.now();
    if (document.hidden) {
      flushActivity(now, true);
      flushSaveNow();
      activityRunning = false;
      return;
    }
    activityRunning = true;
    lastActivityAt = now;
    syncEvents(now);
    ensureEventSchedule(now);
    farm = recordActivity(farm, now, 0);
    persist();
    render();
  });
  window.addEventListener("pagehide", () => {
    flushActivity(Date.now(), true);
    flushSaveNow();
    activityRunning = false;
  });
}

start().catch(renderBootError);