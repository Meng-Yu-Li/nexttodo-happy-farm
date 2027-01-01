export type Lang = "zh" | "en";
/** 作物 id：由 CROPS 表动态决定（共 158 种，含 13 种节日限定与 12 种十二花神）。 */
export type CropId = string;

export interface CropDef {
  id: CropId;
  nameZh: string;
  nameEn: string;
  tier: Tier;
  /** 幼苗 / 生长中 / 成熟 三个阶段的画面。 */
  stages: [string, string, string];
  cost: number;
  growMs: number;
  price: number;
  xp: number;
  level: number;
  /** 标签：idle=挂机位（长周期高收益，分布在 1–60 级），free=保底作物（免费，防死档），fest=节日限定，flower=十二花神活动作物。 */
  tag?: "idle" | "free" | "fest" | "flower";
  /** 限定节日 id（对应 FESTIVALS），仅节日窗口期可在种子铺购得。 */
  fest?: string;
  /** 十二花神对应的月份（1–12），每月活跃 10 天永久解锁当月花神。 */
  flower?: number;
}

export const PLOT_COUNT = 12;
export const START_PLOTS = 4;
/** 下标为要开垦的格子的序号（0 起）；前四格默认开放，其后费用递增（50·k·(k+2)，k 为第几块新地）。 */
export const PLOT_COSTS: ReadonlyArray<number | null> = [
  null,
  null,
  null,
  null,
  ...Array.from({ length: PLOT_COUNT - 4 }, (_, i) => {
    const k = i + 1;
    return 100 * k * (k + 2);
  }),
];

type Tier = "free" | "short" | "long" | "idle" | "fest" | "flower";
type Seed = [string, string, string, number, Tier, string?];
const seeds: Seed[] = [
  ["weeds", "狗尾草", "Foxtail Grass", 1, "free"],
  ["god_plum", "正月梅花", "Jan Plum Blossom", 1, "flower", "1"],
  ["god_apricot", "二月杏花", "Feb Apricot Blossom", 1, "flower", "2"],
  ["god_peach", "三月桃花", "Mar Peach Blossom", 1, "flower", "3"],
  ["god_peony", "四月牡丹", "Apr Peony", 1, "flower", "4"],
  ["god_pomegranate", "五月石榴花", "May Pomegranate", 1, "flower", "5"],
  ["god_lotus", "六月荷花", "Jun Lotus", 1, "flower", "6"],
  ["god_hosta", "七月玉簪花", "Jul Hosta", 1, "flower", "7"],
  ["god_osmanthus", "八月桂花", "Aug Osmanthus", 1, "flower", "8"],
  ["god_chrysanthemum", "九月菊花", "Sep Chrysanthemum", 1, "flower", "9"],
  ["god_hibiscus", "十月芙蓉花", "Oct Hibiscus", 1, "flower", "10"],
  ["god_camellia", "十一月山茶花", "Nov Camellia", 1, "flower", "11"],
  ["god_narcissus", "十二月水仙花", "Dec Narcissus", 1, "flower", "12"],
  ["fx_newyear", "雪绒花", "Snow Edelweiss", 1, "fest", "newyear"],
  ["fx_cny", "爆竹花", "Firecracker Bloom", 1, "fest", "springfestival"],
  ["fx_lantern", "灯球花", "Lantern Bloom", 1, "fest", "lantern"],
  ["fx_qingming", "艾青草", "Mugwort", 1, "fest", "qingming"],
  ["fx_labor", "百花蜜", "Honey Harvest", 1, "fest", "labor"],
  ["fx_duanwu", "粽香叶", "Zongzi Leaf", 1, "fest", "duanwu"],
  ["fx_qixi", "七夕玫瑰", "Qixi Rose", 1, "fest", "qixi"],
  ["fx_midautumn", "月桂", "Harvest Moon", 1, "fest", "midautumn"],
  ["fx_national", "山河枫", "National Maple", 1, "fest", "national"],
  ["fx_chongyang", "茱萸果", "Dogwood Fruit", 1, "fest", "chongyang"],
  ["fx_winter", "腊梅", "Winter Sweet", 1, "fest", "winter"],
  ["fx_laba", "腊八蒜", "Laba Garlic", 1, "fest", "laba"],
  ["fx_xmas", "圣诞树", "Christmas Tree", 1, "fest", "christmas"],
  ["radish", "白萝卜", "Radish", 1, "short"],
  ["x91008075", "豆芽", "Bean Sprout", 1, "long"],
  ["bokchoy", "小白菜", "Bok Choy", 2, "short"],
  ["x19203308", "苋菜", "Amaranth", 2, "long"],
  ["x61258402", "萝卜苗", "Radish Sprout", 3, "short"],
  ["lettuce", "生菜", "Lettuce", 3, "long"],
  ["x14085530", "油麦菜", "Indian Lettuce", 4, "short"],
  ["x62805981", "空心菜", "Water Spinach", 4, "long"],
  ["sunflower", "向日葵", "Sunflower", 5, "idle"],
  ["strawberry", "草莓", "Strawberry", 5, "short"],
  ["cilantro", "香菜", "Cilantro", 5, "long"],
  ["x7339544", "菜心", "Choy Sum", 6, "short"],
  ["cherry_tomato", "樱桃番茄", "Cherry Tomato", 6, "long"],
  ["x13672366", "羽衣甘蓝", "Kale", 7, "short"],
  ["x60734383", "韭菜", "Chinese Chives", 7, "long"],
  ["x37002500", "豌豆尖", "Pea Shoots", 8, "short"],
  ["cucumber", "黄瓜", "Cucumber", 8, "long"],
  ["x8433037", "山竹", "Mangosteen", 9, "short"],
  ["x79685357", "榆钱", "Elm Seeds", 9, "long"],
  ["x90005", "玉米", "Corn", 10, "idle"],
  ["x48286269", "南瓜藤", "Pumpkin Shoots", 10, "short"],
  ["chrysanthemum", "菊花", "Chrysanthemum", 10, "long"],
  ["bamboo_shoot", "竹笋", "Bamboo Shoot", 11, "short"],
  ["x98601507", "香椿", "Chinese Toon", 11, "long"],
  ["chili", "小辣椒", "Chili", 12, "short"],
  ["x57751801", "西葫芦", "Zucchini", 12, "long"],
  ["eggplant", "茄子", "Eggplant", 13, "short"],
  ["x68925405", "苦瓜", "Bitter Melon", 13, "long"],
  ["x72131406", "冬瓜", "Winter Melon", 14, "short"],
  ["cotton", "棉花", "Cotton", 14, "long"],
  ["x90010", "番茄", "Tomato", 15, "idle"],
  ["onion", "洋葱", "Onion", 15, "short"],
  ["x51191847", "芦笋", "Asparagus", 15, "long"],
  ["x33849975", "秋葵", "Okra", 16, "short"],
  ["x80610579", "火龙果", "Dragon Fruit", 16, "long"],
  ["x17737588", "百香果", "Passion Fruit", 17, "short"],
  ["x92127716", "牛至", "Oregano", 17, "long"],
  ["x32862592", "欧芹", "Parsley", 18, "short"],
  ["x15123255", "香茅", "Lemongrass", 18, "long"],
  ["snow_lotus", "雪莲", "Snow Lotus", 19, "short"],
  ["x68471517", "花椒", "Sichuan Pepper", 19, "long"],
  ["x90025", "大南瓜", "Pumpkin", 20, "idle"],
  ["x50629137", "山药", "Chinese Yam", 20, "short"],
  ["x84085571", "芦荟", "Aloe", 20, "long"],
  ["blue_rose", "蓝玫瑰", "Blue Rose", 21, "short"],
  ["sweet_potato", "红薯", "Sweet Potato", 21, "long"],
  ["x59771315", "球茎甘蓝", "Kohlrabi", 22, "short"],
  ["x21129714", "甜菜", "Sugar Beet", 22, "long"],
  ["watermelon", "西瓜", "Watermelon", 23, "short"],
  ["cauliflower", "花椰菜", "Cauliflower", 23, "long"],
  ["x71828316", "菊苣", "Endive", 24, "short"],
  ["golden_corn", "黄金玉米", "Golden Corn", 24, "long"],
  ["x90035", "菠萝", "Pineapple", 25, "idle"],
  ["x62605893", "桔梗", "Balloon Flower", 25, "short"],
  ["x99558774", "平菇", "Oyster Mushroom", 25, "long"],
  ["x17879891", "金针菇", "Enoki", 26, "short"],
  ["tomato", "牛心番茄", "Royal Tomato", 26, "long"],
  ["x98154541", "白芍", "White Peony Root", 27, "short"],
  ["bell_pepper", "彩椒", "Bell Pepper", 27, "long"],
  ["x22998599", "杏鲍菇", "King Oyster Mushroom", 28, "short"],
  ["pea", "豌豆", "Pea", 28, "long"],
  ["grape", "葡萄", "Grape", 29, "short"],
  ["x85139335", "猴头菇", "Lion's Mane", 29, "long"],
  ["x90040", "椰子", "Coconut", 30, "idle"],
  ["x14399476", "燕麦", "Oat", 30, "short"],
  ["apple", "苹果", "Apple", 30, "long"],
  ["x59632968", "豇豆", "Cowpea", 31, "short"],
  ["pear", "梨", "Pear", 31, "long"],
  ["x23601518", "毛豆", "Edamame", 32, "short"],
  ["x63758059", "小米", "Millet", 32, "long"],
  ["peach", "桃子", "Peach", 33, "short"],
  ["x20263867", "黑豆", "Black Soybean", 33, "long"],
  ["x19333397", "红豆", "Red Bean", 34, "short"],
  ["x94749945", "糯米", "Glutinous Rice", 34, "long"],
  ["x90045", "咖啡豆", "Coffee", 35, "idle"],
  ["x18245878", "茉莉", "Jasmine", 35, "short"],
  ["x40066284", "薏米", "Job's Tears", 35, "long"],
  ["x65600318", "决明子", "Cassia Seed", 36, "short"],
  ["x91351294", "栀子", "Gardenia", 36, "long"],
  ["x2672600", "君子兰", "Clivia", 37, "short"],
  ["x87298650", "青稞", "Highland Barley", 37, "long"],
  ["x65892257", "枸杞", "Goji", 38, "short"],
  ["pomelo", "柚子", "Pomelo", 38, "long"],
  ["x93276970", "芍药", "Herbaceous Peony", 39, "short"],
  ["x38516571", "黑小麦", "Triticale", 39, "long"],
  ["x90050", "茶树", "Tea Plant", 40, "idle"],
  ["x11294810", "苎麻", "Ramie", 40, "short"],
  ["x17721037", "牡丹", "Peony", 40, "long"],
  ["x46548346", "樱花", "Cherry Blossom", 41, "short"],
  ["cherry", "樱桃", "Cherry", 41, "long"],
  ["x59673519", "桑葚", "Mulberry", 42, "short"],
  ["walnut", "核桃", "Walnut", 42, "long"],
  ["x9691572", "梨花", "Pear Blossom", 43, "short"],
  ["x3794769", "醋栗", "Gooseberry", 43, "long"],
  ["x51226624", "蔓越莓", "Cranberry", 44, "short"],
  ["mango", "芒果", "Mango", 44, "long"],
  ["x90060", "板栗", "Chestnut", 45, "idle"],
  ["x76323247", "杏", "Apricot", 45, "short"],
  ["x91057566", "刺梨", "Cili Fruit", 45, "long"],
  ["x30988104", "石榴", "Pomegranate", 46, "short"],
  ["x66285659", "李子", "Plum", 46, "long"],
  ["banana", "香蕉", "Banana", 47, "short"],
  ["x92451357", "柿子", "Persimmon", 47, "long"],
  ["coconut", "香水椰子", "Royal Coconut", 48, "short"],
  ["x19420682", "昙花", "Epiphyllum", 48, "long"],
  ["x46492098", "仙人掌", "Cactus", 49, "short"],
  ["x39635946", "荔枝", "Lychee", 49, "long"],
  ["x90065", "猕猴桃", "Kiwi", 50, "idle"],
  ["shiitake", "香菇", "Shiitake", 50, "short"],
  ["x54950840", "龙眼", "Longan", 50, "long"],
  ["x83634569", "橄榄", "Olive", 51, "short"],
  ["x95207708", "青梅", "Greengage", 51, "long"],
  ["x83592945", "腰果", "Cashew", 52, "short"],
  ["x43258345", "银杏", "Ginkgo", 52, "long"],
  ["x86351342", "榛子", "Hazelnut", 53, "short"],
  ["x62230398", "山楂", "Hawthorn", 53, "long"],
  ["x63580314", "开心果", "Pistachio", 54, "short"],
  ["x51750666", "乌梅", "Smoked Plum", 54, "long"],
  ["x90070", "水蜜桃", "Honey Peach", 55, "idle"],
  ["x49376554", "夏威夷果", "Macadamia", 55, "short"],
  ["x27473836", "蛋黄果", "Canistel", 55, "long"],
  ["x95040263", "松子", "Pine Nut", 56, "short"],
  ["x14605986", "千年灵芝", "Millennium Lingzhi", 56, "long"],
  ["x71511755", "天山雪菇", "Snow Mushroom", 57, "short"],
  ["tulip", "郁金香", "Tulip", 57, "long"],
  ["lily", "百合", "Lily", 58, "short"],
  ["x28593766", "哈密瓜", "Hami Melon", 58, "long"],
  ["x78868564", "火凤凰花", "Phoenix Flower", 59, "short"],
  ["lavender", "薰衣草", "Lavender", 59, "long"],
  ["x90085", "紫玉灵芝", "Reishi", 60, "idle"],
  ["baby_breath", "满天星", "Baby's Breath", 60, "short"],
  ["x8617899", "七彩玫瑰", "Rainbow Rose", 60, "long"],
];

// Retired varieties transfer to the nearest surviving crop of the same tier.
const retired: Record<string,string> = {
  "x59173936": "x8433037",
  "x23111310": "chrysanthemum",
  "x44936274": "bamboo_shoot",
  "x47528222": "cotton",
  "x90015": "x90005",
  "garlic": "x80610579",
  "x89973368": "x17737588",
  "x57090010": "snow_lotus",
  "x90020": "x90010",
  "x85814573": "blue_rose",
  "x60037315": "x21129714",
  "x92013496": "golden_corn",
  "x76621260": "x62605893",
  "x48007845": "x98154541",
  "x90030": "x90025",
  "x85562148": "x18245878",
  "x65508436": "x91351294",
  "x98846420": "x2672600",
  "x62689915": "x93276970",
  "x83099112": "x17721037",
  "x66536666": "x46548346",
  "pumpkin": "x9691572",
  "x61141419": "x19420682",
  "mushroom": "x46492098",
  "x9841587": "x43258345",
  "x90055": "x90050",
  "x8622848": "x14605986",
  "x63135458": "x71511755",
  "x37897422": "x78868564",
  "x45245823": "x8617899",
  "x169019": "x57751801",
  "x43727540": "eggplant",
  "lingzhi": "onion",
  "foti": "x15123255",
  "x98589365": "x84085571",
  "x60416855": "watermelon",
  "x4340602": "tomato",
  "x90798084": "pea",
  "x14136461": "grape",
  "x45647824": "apple",
  "x82816762": "x59632968",
  "x32185671": "x63758059",
  "x30888517": "peach",
  "x64421933": "x94749945",
  "x98362169": "pomelo",
  "x90075": "x90070",
  "x85222967": "walnut",
  "x88383358": "mango",
  "x50269935": "x76323247",
  "x17584079": "x66285659",
  "x49221471": "banana",
  "x90080": "x90070",
  "x13557026": "x54950840",
  "x40362440": "x83634569",
  "x1042000": "x86351342",
  "x28297561": "x51750666",
  "x11757548": "x49376554",
  "x89173854": "x28593766"
};
function mapCrop(id:string){return Object.hasOwn(retired,id)?retired[id]!:id;}


export function shortRate(level: number) { const n = level - 1; return 4.2 + 0.24*n + 0.018*n*n; }
const XP_RATE: Record<string, number> = { short: 0.5, long: 0.4, idle: 0.28, fest: 0, free: 0 };

function makeCrop([id,nameZh,nameEn,level,tier,extra]: Seed): CropDef {
  const fest = tier === "fest" ? extra : undefined;
  const flower = tier === "flower" ? Number(extra) : undefined;
  const fast = level <= 3 ? level*5 : 5 * (4 + Math.round(68 * ((level-4)/56)**1.42));
  const minutes = {
    free: 0.5, short: fast, long: fast*7,  // 保底作物 30 秒
    idle: 5 * (36 + Math.round(828 * ((level-5)/55)**1.4)),  // 3 小时起，最高 3 天
    fest: 240,  // 节日限定统一 4 小时
    flower: 240,  // 十二花神统一 4 小时
  }[tier];
  // Round profit first so that coin rounding cannot change the target hourly curve.
  const rate = {short:1, long:0.48, idle:0.62, fest:1.08, flower:0.9, free:0}[tier];
  // fest 用福利价：成本固定为 100 金币（净利的 1/10.89），等于开局金币，新号当天就能种第一颗。
  // flower 按账号等级动态定价（cropCost/cropPrice/cropXp），这里保留 1 级基准值用于图鉴/排序。
  const roi = {short:1.72, long:3.32, idle:1.8, fest:10.89, flower:2.0, free:1}[tier];
  const profit = tier === "free" ? 2 : Math.round(minutes*shortRate(level)*rate);
  const cost = tier === "free" ? 0 : Math.round(profit/roi);
  const stages: CropDef["stages"] = [`crop-${id}-young`, `crop-${id}-grow`, `crop-${id}-ripe`];
  const xpRate = tier === "flower" ? 0.45 : XP_RATE[tier] ?? 0;
  return {id,nameZh,nameEn,level,tier,fest,flower,stages,
    tag:tier==="short" || tier==="long" ? undefined : tier,
    growMs:minutes*60000,cost,price:cost+profit,
    xp:tier==="free"?1:tier==="fest"?0:Math.max(2,Math.round(minutes*xpRate*(1+0.012*(level-1))))};
}
export const CROPS: readonly CropDef[] = seeds.map(makeCrop).sort((a,b)=>a.level-b.level);

/* ---------- 十二花神数值 ---------- */

/** 当月活跃满 10 天解锁当月花神。 */
export const FLOWER_REQUIRED_DAYS = 10;
/** 花神统一 4 小时成熟（受土地品阶时间倍率影响）。 */
export const FLOWER_GROW_MS = 240 * 60_000;
/** 产出速率：每分钟净利 0.9R（短季 1R，挂机 0.62R），4 小时一茬，适合中短时回访。 */
export const FLOWER_PROFIT_RATE = 0.9;
/** 种子成本 = 净利 / 2（ROI 2.0，短季 1.72，长季 3.32），降低单次启动资金压力。 */
export const FLOWER_ROI = 2.0;
/** 经验速率：每分钟 0.45×等级系数（短季 0.5，长季 0.4），比短季略低。 */
export const FLOWER_XP_RATE = 0.45;

/** 花神数值统一按当前账号等级动态缩放，避免固定值在低等级过强/高等级过弱。 */
export function flowerValues(accountLevel: number): { cost: number; price: number; xp: number } {
  const profit = Math.round(240 * FLOWER_PROFIT_RATE * shortRate(accountLevel));
  const cost = Math.max(1, Math.round(profit / FLOWER_ROI));
  const xp = Math.max(2, Math.round(240 * FLOWER_XP_RATE * (1 + 0.012 * (accountLevel - 1))));
  return { cost, price: cost + profit, xp };
}
export function cropCost(def: CropDef, accountLevel: number): number {
  return def.flower ? flowerValues(accountLevel).cost : def.cost;
}
export function cropPrice(def: CropDef, accountLevel: number): number {
  return def.flower ? flowerValues(accountLevel).price : def.price;
}
export function cropXp(def: CropDef, accountLevel: number): number {
  return def.flower ? flowerValues(accountLevel).xp : def.xp;
}
/** 花神没有等级门槛，但它的数值按账号等级缩放；用于害虫驱逐等按等级结算的场合。 */
export function cropLevel(def: CropDef, accountLevel: number): number {
  return def.flower ? accountLevel : def.level;
}
export function flowerUnlocked(state: FarmState, def: CropDef): boolean {
  return Boolean(def.flower && (state.flowersUnlocked ?? []).includes(def.id));
}
/** 图鉴点亮依据：只要种过就永久点亮（旧存档由 normalizeState 用收获记录与在田作物回填）。 */
export function cropGrown(state: FarmState, def: CropDef): boolean {
  return (state.grownCrops ?? []).includes(def.id);
}
function unlockFlowerForMonth(state: FarmState, month: number): FarmState {
  const def = CROPS.find((c) => c.flower === month);
  if (!def) return state;
  const list = state.flowersUnlocked ?? [];
  if (list.includes(def.id)) return state;
  return { ...state, flowersUnlocked: [...list, def.id] };
}

/* ---------- 节日限定 ---------- */

export type PlotEventKind = "drought" | "pest";

export interface PlotEvent {
  i: number;
  kind: PlotEventKind;
  /** 上一次结算到的时间点（settleEvents 会把灾害在这段时间里的影响累加进 readyAt）。 */
  at?: number;
  /** 事件发生时刻（决定灾害何时自行过去）。 */
  startAt?: number;
  /** 害虫种类 id（见 BUGS）。 */
  bug?: string;
}

/** 害虫图鉴：五种害虫各有不同的危害与奖励。 */
export interface BugDef {
  id: string;
  nameZh: string;
  nameEn: string;
  /** 害虫在场时的收获金币倍率（1 = 无惩罚）。 */
  goldPenalty: number;
  /** 害虫在场时的收获经验倍率（1 = 无惩罚）。 */
  xpPenalty: number;
  /** 在场期间生长速度的额外损耗比例（0 = 不拖时间；蜗牛 0.5 = 长得慢一半，走了立刻恢复）。 */
  slowFactor: number;
  /** 手动驱逐的奖励倍率。 */
  rewardMult: number;
  /** 使用杀虫剂获得的标本数量。 */
  specimens: number;
  /** 出现权重。 */
  weight: number;
}

export const BUGS: readonly BugDef[] = [
  // 常客：金币 -30%，奖励标准，标本 2 只
  { id: "aphid", nameZh: "蚜虫", nameEn: "Aphid", goldPenalty: 0.7, xpPenalty: 1, slowFactor: 0, rewardMult: 1, specimens: 2, weight: 30 },
  // 大胃王：金币 -50%，驱逐奖励 1.5 倍，标本 3 只
  { id: "locust", nameZh: "蝗虫", nameEn: "Locust", goldPenalty: 0.5, xpPenalty: 1, slowFactor: 0, rewardMult: 1.5, specimens: 3, weight: 15 },
  // 吸经验的：经验 -30%，金币没事，标本 1 只
  { id: "mosquito", nameZh: "蚊子", nameEn: "Mosquito", goldPenalty: 1, xpPenalty: 0.7, slowFactor: 0, rewardMult: 1, specimens: 1, weight: 25 },
  // 慢吞吞：不扣钱，但在场期间生长速度减半（10 分钟最多拖 5 分钟，走了立即恢复），好抓（奖励减半）
  { id: "snail", nameZh: "蜗牛", nameEn: "Snail", goldPenalty: 1, xpPenalty: 1, slowFactor: 0.5, rewardMult: 0.5, specimens: 2, weight: 20 },
  // 稀客：完全无害，驱逐有 3 倍大奖励，标本也值钱
  { id: "ladybug", nameZh: "瓢虫", nameEn: "Ladybug", goldPenalty: 1, xpPenalty: 1, slowFactor: 0, rewardMult: 3, specimens: 2, weight: 10 },
];

export function bugDef(id?: string): BugDef {
  return BUGS.find((b) => b.id === id) ?? BUGS[0]!;
}

/** 干旱自行过去的时长：10 分钟。 */
export const EVENT_DURATION_MS = 600_000;

/**
 * 灾害结算：把「灾害在场这段时间」的影响按实际时长累加进 readyAt。
 * 干旱 = 生长完全暂停（1:1 冻结）；蜗牛 = 生长速度减半（slowFactor 0.5）。
 * 灾害一旦被解除/自行过去、事件被删掉，生长立刻恢复正常速度，不留任何后遗症。
 * 幂等：ev.at 记录已结算到的时刻，任何时刻调用都不会重复计算。
 */
export function settleEvents(state: FarmState, now: number): { state: FarmState; changed: boolean } {
  const evs = state.events ?? [];
  if (!evs.length) return { state, changed: false };
  const plots = state.plots.slice();
  let changed = false;
  const events = evs.map((ev) => {
    const start = ev.startAt ?? ev.at ?? now;
    const last = ev.at ?? start;
    // 灾害最多只算 EVENT_DURATION_MS，过后即使没人清理也不再继续拖时间
    const end = Math.min(now, start + EVENT_DURATION_MS);
    if (end - last < 250) return ev;
    const plot = plots[ev.i];
    if (!plot) return ev;
    const delta = end - last;
    if (ev.kind === "drought") {
      plots[ev.i] = { ...plot, readyAt: plot.readyAt + delta };
    } else {
      const f = bugDef(ev.bug).slowFactor;
      // 蚜虫/蝗虫/蚊子/瓢虫不拖慢生长，结算只影响收获折扣，不需要改 readyAt，也不需要推进 at
      if (f <= 0) return ev;
      plots[ev.i] = { ...plot, readyAt: plot.readyAt + Math.round(delta * f) };
    }
    changed = true;
    return { ...ev, startAt: start, at: end };
  });
  if (!changed) return { state, changed: false };
  return { state: { ...state, plots, events }, changed: true };
}

export interface FestWindow {
  y: number;
  m: number;
  d: number;
  /** 窗口天数（从 m/d 当天起算）。 */
  days: number;
}

export interface FestDef {
  nameZh: string;
  nameEn: string;
  /** 固定公历窗口（每年重复），适合法定公历节日与节气。 */
  fixed?: { m: number; d: number; days: number };
  /** 农历节日的逐年公历窗口（2026-2035；窗口从节日前一天开始，2031 年腊八跨公历年）。 */
  windows?: FestWindow[];
}

export const FESTIVALS: Record<string, FestDef> = {
  newyear: { nameZh: "元旦", nameEn: "New Year", fixed: { m: 1, d: 1, days: 3 } },
  springfestival: {
    nameZh: "春节", nameEn: "Spring Festival",
    windows: [
      { y: 2026, m: 2, d: 16, days: 9 },
      { y: 2027, m: 2, d: 5, days: 9 },
      { y: 2028, m: 1, d: 25, days: 9 },
      { y: 2029, m: 2, d: 12, days: 9 },
      { y: 2030, m: 2, d: 2, days: 9 },
      { y: 2031, m: 1, d: 22, days: 9 },
      { y: 2032, m: 2, d: 10, days: 9 },
      { y: 2033, m: 1, d: 30, days: 9 },
      { y: 2034, m: 2, d: 18, days: 9 },
      { y: 2035, m: 2, d: 7, days: 9 },
    ],
  },
  lantern: {
    nameZh: "元宵节", nameEn: "Lantern Festival",
    windows: [
      { y: 2026, m: 3, d: 2, days: 3 },
      { y: 2027, m: 2, d: 19, days: 3 },
      { y: 2028, m: 2, d: 8, days: 3 },
      { y: 2029, m: 2, d: 26, days: 3 },
      { y: 2030, m: 2, d: 16, days: 3 },
      { y: 2031, m: 2, d: 5, days: 3 },
      { y: 2032, m: 2, d: 24, days: 3 },
      { y: 2033, m: 2, d: 13, days: 3 },
      { y: 2034, m: 3, d: 4, days: 3 },
      { y: 2035, m: 2, d: 21, days: 3 },
    ],
  },
  qingming: { nameZh: "清明节", nameEn: "Qingming", fixed: { m: 4, d: 4, days: 3 } },
  labor: { nameZh: "劳动节", nameEn: "Labour Day", fixed: { m: 5, d: 1, days: 5 } },
  duanwu: {
    nameZh: "端午节", nameEn: "Dragon Boat",
    windows: [
      { y: 2026, m: 6, d: 18, days: 3 },
      { y: 2027, m: 6, d: 8, days: 3 },
      { y: 2028, m: 5, d: 27, days: 3 },
      { y: 2029, m: 6, d: 15, days: 3 },
      { y: 2030, m: 6, d: 4, days: 3 },
      { y: 2031, m: 6, d: 23, days: 3 },
      { y: 2032, m: 6, d: 11, days: 3 },
      { y: 2033, m: 5, d: 31, days: 3 },
      { y: 2034, m: 6, d: 19, days: 3 },
      { y: 2035, m: 6, d: 9, days: 3 },
    ],
  },
  qixi: {
    nameZh: "七夕", nameEn: "Qixi",
    windows: [
      { y: 2026, m: 8, d: 18, days: 3 },
      { y: 2027, m: 8, d: 7, days: 3 },
      { y: 2028, m: 8, d: 25, days: 3 },
      { y: 2029, m: 8, d: 15, days: 3 },
      { y: 2030, m: 8, d: 4, days: 3 },
      { y: 2031, m: 8, d: 23, days: 3 },
      { y: 2032, m: 8, d: 11, days: 3 },
      { y: 2033, m: 7, d: 31, days: 3 },
      { y: 2034, m: 8, d: 19, days: 3 },
      { y: 2035, m: 8, d: 9, days: 3 },
    ],
  },
  midautumn: {
    nameZh: "中秋节", nameEn: "Mid-Autumn",
    windows: [
      { y: 2026, m: 9, d: 24, days: 3 },
      { y: 2027, m: 9, d: 14, days: 3 },
      { y: 2028, m: 10, d: 2, days: 3 },
      { y: 2029, m: 9, d: 21, days: 3 },
      { y: 2030, m: 9, d: 11, days: 3 },
      { y: 2031, m: 9, d: 30, days: 3 },
      { y: 2032, m: 9, d: 18, days: 3 },
      { y: 2033, m: 9, d: 7, days: 3 },
      { y: 2034, m: 9, d: 26, days: 3 },
      { y: 2035, m: 9, d: 15, days: 3 },
    ],
  },
  national: { nameZh: "国庆节", nameEn: "National Day", fixed: { m: 10, d: 1, days: 7 } },
  chongyang: {
    nameZh: "重阳节", nameEn: "Double Ninth",
    windows: [
      { y: 2026, m: 10, d: 17, days: 3 },
      { y: 2027, m: 10, d: 7, days: 3 },
      { y: 2028, m: 10, d: 25, days: 3 },
      { y: 2029, m: 10, d: 15, days: 3 },
      { y: 2030, m: 10, d: 4, days: 3 },
      { y: 2031, m: 10, d: 23, days: 3 },
      { y: 2032, m: 10, d: 11, days: 3 },
      { y: 2033, m: 9, d: 30, days: 3 },
      { y: 2034, m: 10, d: 19, days: 3 },
      { y: 2035, m: 10, d: 8, days: 3 },
    ],
  },
  winter: { nameZh: "冬至", nameEn: "Winter Solstice", fixed: { m: 12, d: 21, days: 3 } },
  laba: {
    nameZh: "腊八节", nameEn: "Laba",
    windows: [
      { y: 2026, m: 1, d: 25, days: 3 },
      { y: 2027, m: 1, d: 14, days: 3 },
      { y: 2028, m: 1, d: 3, days: 3 },
      { y: 2029, m: 1, d: 10, days: 3 },
      { y: 2030, m: 1, d: 10, days: 3 },
      // 2031 年腊八是 1 月 1 日，活动窗口从 2030-12-31 开始，跨公历年
      { y: 2030, m: 12, d: 31, days: 3 },
      { y: 2032, m: 1, d: 19, days: 3 },
      { y: 2033, m: 1, d: 7, days: 3 },
      { y: 2034, m: 1, d: 26, days: 3 },
      { y: 2035, m: 1, d: 15, days: 3 },
    ],
  },
  christmas: { nameZh: "圣诞节", nameEn: "Christmas", fixed: { m: 12, d: 25, days: 3 } },
};

function withinWindow(now: number, m: number, d: number, days: number): boolean {
  const dt = new Date(now);
  const start = new Date(dt.getFullYear(), m - 1, d).getTime();
  return now >= start && now < start + days * 86_400_000;
}

/** 农历节日窗口：起止日期按 FestWindow 自带的年份锚定，允许跨公历年。 */
function withinDatedWindow(now: number, y: number, m: number, d: number, days: number): boolean {
  const start = new Date(y, m - 1, d).getTime();
  return now >= start && now < start + days * 86_400_000;
}

/** 节日限定作物当前是否在售。 */
export function festivalActive(fest: string | undefined, now = Date.now()): boolean {
  if (!fest) return false;
  const f = FESTIVALS[fest];
  if (!f) return false;
  if (f.fixed && withinWindow(now, f.fixed.m, f.fixed.d, f.fixed.days)) return true;
  if (f.windows) {
    for (const w of f.windows) if (withinDatedWindow(now, w.y, w.m, w.d, w.days)) return true;
  }
  return false;
}

/** 当前生效的节日窗口（用于种子铺展示起止日期）。 */
export function activeFestivalWindow(fest: string | undefined, now = Date.now()): FestWindow | undefined {
  if (!fest) return undefined;
  const f = FESTIVALS[fest];
  if (!f) return undefined;
  if (f.fixed && withinWindow(now, f.fixed.m, f.fixed.d, f.fixed.days)) {
    return { y: new Date(now).getFullYear(), ...f.fixed };
  }
  return f.windows?.find((w) => withinDatedWindow(now, w.y, w.m, w.d, w.days));
}

/** 当前进行中的节日（用于种子铺横幅）。 */
export function activeFestivals(now = Date.now()): FestDef[] {
  return Object.values(FESTIVALS).filter((f) => {
    if (f.fixed && withinWindow(now, f.fixed.m, f.fixed.d, f.fixed.days)) return true;
    if (f.windows) {
      for (const w of f.windows) if (withinDatedWindow(now, w.y, w.m, w.d, w.days)) return true;
    }
    return false;
  });
}

/* ---------- 道具 ---------- */

export type PropId = "water2" | "fert1" | "pestkill" | "droughtkit";

export interface PropDef {
  id: PropId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  cost: number;
  /** 账号达到该等级才能购买。 */
  level: number;
  /** 库存上限，避免低价囤货跨等级套利。 */
  stockCap: number;
}

/** 道具水 / 化肥的统一时间效果：固定缩短剩余分钟数，而非按整周期百分比放大。 */
export const RICH_WATER_CUT_MS = 10 * 60_000;
export const FERTILIZER_CUT_MS = 30 * 60_000;

const ITEMS: readonly Omit<PropDef, "cost" | "level" | "stockCap">[] = [
  {
    id: "water2", nameZh: "道具水", nameEn: "Rich Water",
    descZh: "给已浇水的作物再缩短 10 分钟剩余时间（至少留 1 分钟，每茬一次）",
    descEn: "Cuts 10 min off a watered crop's remaining time (leaves at least 1 min, once per crop)",
  },
  {
    id: "fert1", nameZh: "化肥", nameEn: "Fertilizer",
    descZh: "给作物缩短 30 分钟剩余时间（至少留 1 分钟，每茬一次）",
    descEn: "Cuts 30 min off a crop's remaining time (leaves at least 1 min, once per crop)",
  },
  {
    id: "pestkill", nameZh: "杀虫剂", nameEn: "Pesticide",
    descZh: "清除一块地的害虫并留下标本（计入收集，不获得驱逐奖励）",
    descEn: "Clears a pest and keeps its specimen for collection (no eviction reward)",
  },
  {
    id: "droughtkit", nameZh: "蓄水桶", nameEn: "Water Barrel",
    descZh: "本茬防旱：解除当前干旱、补浇一次水，并让这茬作物不再遭遇干旱",
    descEn: "Drought-proof this crop: ends drought, waters once, and blocks future drought on it",
  },
];

/** 道具规则：价格以当前等级的短季每分钟净利 R 为统一单位，同时锁定解锁等级与库存上限。 */
const PROP_RULES: Record<PropId, { level: number; stockCap: number; priceR: number }> = {
  water2: { level: 4, stockCap: 10, priceR: 5 },
  fert1: { level: 8, stockCap: 5, priceR: 15 },
  pestkill: { level: 1, stockCap: 10, priceR: 4 },
  droughtkit: { level: 1, stockCap: 10, priceR: 8 },
};

export function shop(level: number): PropDef[] {
  const r = shortRate(level);
  return ITEMS.map((p) => {
    const rule = PROP_RULES[p.id];
    return {
      ...p,
      level: rule.level,
      stockCap: rule.stockCap,
      cost: Math.max(1, Math.round(r * rule.priceR)),
    };
  });
}
export const PROPS = shop(1);
export type ApplyPropResult =
  | { ok: true; state: FarmState; prop: PropDef; sprayBug?: BugDef | null }
  | { ok: false; reason: "locked" | "empty" | "mature" | "dup" | "coins" | "unknown" | "noevent" | "stock"; prop?: PropDef };

export const WATER_LIMIT = 10;
export const FERT_LIMIT = 5;
/** 每日限购道具：道具水 10 个 / 化肥 5 个，零点（设备本地自然日）重置。 */
export const DAILY_PROP_LIMITS: Partial<Record<PropId, number>> = { water2: WATER_LIMIT, fert1: FERT_LIMIT };
export function localDay(now = Date.now()) {
  const d = new Date(now);
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].join("-");
}
export function propLeft(state: FarmState, propId: PropId, now = Date.now()) {
  const limit = DAILY_PROP_LIMITS[propId];
  if (!limit) return Infinity;
  const bought = state.propDay === localDay(now) ? state.propBought?.[propId as "water2" | "fert1"] ?? 0 : 0;
  return Math.max(0, limit - bought);
}
export function waterLeft(state: FarmState, now = Date.now()) {
  return propLeft(state, "water2", now);
}

/** 节日限定作物：每种每天最多种 10 次，零点重置。 */
export const FEST_DAILY_LIMIT = 10;
export function festLeft(state: FarmState, cropId: string, now = Date.now()) {
  const used = state.festDay === localDay(now) ? state.festPlanted?.[cropId] ?? 0 : 0;
  return Math.max(0, FEST_DAILY_LIMIT - used);
}

/** 购买道具：金币扣款，入库存（不进入定向模式）。 */
export function buyProp(state: FarmState, propId: string, now = Date.now()): { ok: true; state: FarmState; prop: PropDef } | { ok: false; reason: "unknown" | "coins" | "limit" | "locked" | "stockFull"; prop?: PropDef } {
  const lv = levelInfo(state.xp).level;
  const prop = shop(lv).find((pr) => pr.id === propId);
  if (!prop) return { ok: false, reason: "unknown" };
  if (lv < prop.level) return { ok: false, reason: "locked", prop };
  const id = prop.id as PropId;
  const limit = DAILY_PROP_LIMITS[id];
  const left = limit ? propLeft(state, id, now) : Infinity;
  if (left <= 0) return {ok:false,reason:"limit",prop};
  if ((state.props?.[id] ?? 0) >= prop.stockCap) return { ok: false, reason: "stockFull", prop };
  if (state.coins < prop.cost) return { ok: false, reason: "coins", prop };
  const props = { ...(state.props ?? {}) };
  props[id] = (props[id] ?? 0) + 1;
  const today = localDay(now);
  const sameDay = state.propDay === today;
  const propBought = limit
    ? { ...(sameDay ? state.propBought ?? {} : {}), [id]: (sameDay ? state.propBought?.[id as "water2" | "fert1"] ?? 0 : 0) + 1 }
    : (sameDay ? state.propBought : {});
  return { ok: true, prop, state: { ...state, coins: state.coins - prop.cost, props, propDay: today, propBought } };
}

/** 使用库存道具：不扣金币，消耗 1 个。 */
export function applyProp(state: FarmState, index: number, propId: string, now = Date.now()): ApplyPropResult {
  const prop = shop(levelInfo(state.xp).level).find((pr) => pr.id === propId);
  if (!prop) return { ok: false, reason: "unknown" };
  if (index < 0 || index >= PLOT_COUNT || index >= state.unlocked) return { ok: false, reason: "locked", prop };
  const props = { ...(state.props ?? {}) };
  const stock = props[prop.id as PropId] ?? 0;
  if (stock <= 0) return { ok: false, reason: "stock", prop };
  const spendStock = (st: FarmState): FarmState => {
    const next = { ...st.props };
    const left = (next[prop.id as PropId] ?? 0) - 1;
    if (left > 0) next[prop.id as PropId] = left;
    else delete next[prop.id as PropId];
    return { ...st, props: next };
  };

  const planted = state.plots[index];

  if (prop.id === "pestkill") {
    const pest = (state.events ?? []).find((e) => e.i === index && e.kind === "pest");
    if (!pest) return { ok: false, reason: "noevent", prop };
    const sprayBug = bugDef(pest.bug);
    const events = (state.events ?? []).filter((e) => !(e.i === index && e.kind === "pest"));
    const specimens = { ...(state.stats.specimens ?? {}) };
    specimens[sprayBug.id] = (specimens[sprayBug.id] ?? 0) + sprayBug.specimens;
    return {
      ok: true,
      prop,
      sprayBug,
      state: spendStock({ ...state, events, stats: { ...state.stats, specimens } }),
    };
  }

  if (prop.id === "droughtkit") {
    if (!planted) return { ok: false, reason: "empty", prop };
    if (now >= planted.readyAt) return { ok: false, reason: "mature", prop };
    if (planted.droughtProof) return { ok: false, reason: "dup", prop };
    const events = (state.events ?? []).filter((e) => !(e.i === index && e.kind === "drought"));
    const plots = state.plots.slice();
    let nextPlanted: Planted = { ...planted, droughtProof: true };
    if (!nextPlanted.watered) {
      const def = CROP_BY_ID[nextPlanted.crop]!;
      nextPlanted = {
        ...nextPlanted,
        watered: true,
        readyAt: Math.max(now, nextPlanted.readyAt - Math.round(def.growMs * 0.05)),
      };
    }
    plots[index] = nextPlanted;
    return { ok: true, prop, state: spendStock({ ...state, events, plots }) };
  }

  if (!planted) return { ok: false, reason: "empty", prop };
  if (now >= planted.readyAt) return { ok: false, reason: "mature", prop };
  const plots = state.plots.slice();
  const remaining = planted.readyAt - now;

  if (prop.id === "fert1") {
    if (planted.fertilized) return { ok: false, reason: "dup", prop };
    const cut = Math.min(FERTILIZER_CUT_MS, remaining - 60_000);
    if (cut <= 0) return { ok: false, reason: "mature", prop };
    plots[index] = { ...planted, readyAt: planted.readyAt - cut, fertilized: true };
    return { ok: true, prop, state: spendStock({ ...state, plots }) };
  }

  return { ok: false, reason: "unknown", prop };
}

/** 道具水：在已浇水的作物上再缩短 10 分钟剩余时间（不叠加，每茬一次），消耗库存 1 个。 */
export function richWater(
  state: FarmState,
  index: number,
  now = Date.now(),
): { ok: true; state: FarmState } | { ok: false; reason: "empty" | "mature" | "stock" | "dup" | "unwatered" } {
  if (index < 0 || index >= PLOT_COUNT || index >= state.unlocked) return { ok: false, reason: "empty" };
  const planted = state.plots[index];
  if (!planted) return { ok: false, reason: "empty" };
  if (now >= planted.readyAt) return { ok: false, reason: "mature" };
  if ((state.props?.water2 ?? 0) <= 0) return { ok: false, reason: "stock" };
  if (planted.boostWater) return { ok: false, reason: "dup" };
  if (!planted.watered) return { ok: false, reason: "unwatered" };
  const remaining = planted.readyAt - now;
  if (remaining <= 60_000) return { ok: false, reason: "mature" };
  const cut = Math.min(RICH_WATER_CUT_MS, remaining - 60_000);
  const plots = state.plots.slice();
  plots[index] = { ...planted, boostWater: true, readyAt: planted.readyAt - cut };
  const props = { ...(state.props ?? {}) };
  const left = (props.water2 ?? 0) - 1;
  if (left > 0) props.water2 = left;
  else delete props.water2;
  return { ok: true, state: { ...state, plots, props } };
}

/** 铲子：铲掉地块上的作物，种子钱不退。 */
export function shovel(state: FarmState, index: number): { ok: true; state: FarmState; def: CropDef } | { ok: false; reason: "locked" | "empty" } {
  if (index < 0 || index >= PLOT_COUNT || index >= state.unlocked) return { ok: false, reason: "locked" };
  const planted = state.plots[index];
  if (!planted) return { ok: false, reason: "empty" };
  const def = CROP_BY_ID[planted.crop]!;
  const plots = state.plots.slice();
  plots[index] = null;
  return { ok: true, state: { ...state, plots, events: (state.events ?? []).filter((e) => e.i !== index) }, def };
}

/* ---------- 随机小事件 ---------- */

export interface EventHit {
  index: number;
  kind: "drought" | "pest" | "sparrow" | "worm" | "dew";
  msgZh: string;
  msgEn: string;
}

const EVENT_LIMIT = 3;
/** 事件检查周期：10 分钟一轮。 */
export const EVENT_INTERVAL_MS = 600_000;
/** 每轮每块地发生事件的概率（80% 无事发生）。 */
export const EVENT_CHANCE = 0.2;

/**
 * 一轮事件检查：对每块在长作物、未挂持续事件的地独立掷骰。
 * 20% 概率发生小事件：干旱 30% / 害虫 30% / 麻雀 15% / 蚯蚓 15% / 甘露 10%（事件内权重）。
 */
export function eventRound(
  state: FarmState,
  now = Date.now(),
  rng: () => number = Math.random,
): { state: FarmState; hits: EventHit[] } {
  const sticky: PlotEvent[] = (state.events ?? []).filter((e) => e.kind === "drought" || e.kind === "pest");
  const plots = state.plots.slice();
  const events = (state.events ?? []).slice();
  const hits: EventHit[] = [];
  const stickyNow = () => sticky.length + hits.filter((h) => h.kind === "drought" || h.kind === "pest").length;
  for (let i = 0; i < state.unlocked; i++) {
    const planted = state.plots[i];
    if (!planted || now >= planted.readyAt) continue;
    if (sticky.some((e) => e.i === i)) continue;
    if (rng() >= EVENT_CHANCE) continue;
    const def = CROP_BY_ID[planted.crop]!;
    const remaining = planted.readyAt - now;
    const roll = rng();
    if (roll < 0.3) {
      // 干旱：蓄水桶保护的地块直接跳过，不把这次判成其他灾害
      if (planted.droughtProof || stickyNow() >= EVENT_LIMIT) continue;
      // 在场期间生长完全暂停（按在场时长 1:1 冻结），解除/过去后立刻恢复
      events.push({ i, kind: "drought", startAt: now, at: now });
      hits.push({
        index: i, kind: "drought",
        msgZh: `${cropName(def, "zh")}旱住了，生长暂停，浇水解除，10 分钟后自行过去（过去后时间原样恢复）`,
        msgEn: `${cropName(def, "en")} is parched — growth paused while it lasts; it passes in 10 min and time resumes`,
      });
    } else if (roll < 0.6) {
      if (stickyNow() >= EVENT_LIMIT) continue;
      // 害虫：10 分钟不驱逐 → 收获金币 -30%；点掉有奖励，杀虫剂给标本
      const totalW = BUGS.reduce((acc, b) => acc + b.weight, 0);
      let pick = rng() * totalW;
      let bug = BUGS[0]!;
      for (const b of BUGS) {
        pick -= b.weight;
        if (pick <= 0) { bug = b; break; }
      }
      // 蜗牛：只在它趴着的时候拖慢生长（slowFactor 0.5），赶走/过去后速度立刻恢复
      const slows = bug.slowFactor > 0;
      events.push({ i, kind: "pest", startAt: now, at: now, bug: bug.id });
      hits.push({
        index: i, kind: "pest",
        msgZh: slows
          ? `${bug.nameZh}爬上了${cropName(def, "zh")}，它趴着时长势慢一半（走了就恢复），快驱逐它`
          : `${bug.nameZh}爬上了${cropName(def, "zh")}，点一点把它驱逐掉`,
        msgEn: slows
          ? `A ${bug.nameEn} is on ${cropName(def, "en")} — growth halves while it stays; drive it away`
          : `A ${bug.nameEn} landed on ${cropName(def, "en")} — tap to drive it away`,
      });
    } else if (roll < 0.75) {
      // 麻雀偷吃：瞬时损失
      plots[i] = { ...planted, readyAt: planted.readyAt + Math.round(remaining * 0.04) };
      hits.push({
        index: i, kind: "sparrow",
        msgZh: `一只麻雀偷啄了${cropName(def, "zh")}，稍微慢了一点`,
        msgEn: `A sparrow pecked at ${cropName(def, "en")}`,
      });
    } else if (roll < 0.9) {
      // 蚯蚓松土：瞬时加速
      plots[i] = { ...planted, readyAt: Math.max(now, planted.readyAt - Math.round(remaining * 0.06)) };
      hits.push({
        index: i, kind: "worm",
        msgZh: `蚯蚓来${cropName(def, "zh")}地里松土，长快了一点`,
        msgEn: `An earthworm loosened the soil — a little faster now`,
      });
    } else {
      // 甘露：瞬时加速更多
      plots[i] = { ...planted, readyAt: Math.max(now, planted.readyAt - Math.round(remaining * 0.1)) };
      hits.push({
        index: i, kind: "dew",
        msgZh: `叶尖凝了甘露，${cropName(def, "zh")}长快了一点`,
        msgEn: `Morning dew blessed ${cropName(def, "en")}`,
      });
    }
  }
  if (!hits.length) return { state, hits };
  return { state: { ...state, plots, events }, hits };
}

/** 点掉害虫：移除事件并给奖励，同时保底获得 1 只标本（杀虫剂仍是完整标本数、但无驱逐奖励）。 */
export function clearPest(state: FarmState, index: number):
  | { ok: true; state: FarmState; gold: number; xp: number; bug: BugDef; specimens: number }
  | { ok: false } {
  const events = (state.events ?? []).filter((e) => e.i === index);
  const pest = events.find((e) => e.kind === "pest");
  if (!pest) return { ok: false };
  const planted = state.plots[index];
  const pestDef = planted ? CROP_BY_ID[planted.crop] : undefined;
  const lv = pestDef ? cropLevel(pestDef, levelInfo(state.xp).level) : 1;
  const bug = bugDef(pest.bug);
  const gold = Math.round((15 + lv * 4) * bug.rewardMult);
  const xp = 8 + lv * 2;
  const got = 1;
  const specimens = { ...(state.stats.specimens ?? {}) };
  specimens[bug.id] = (specimens[bug.id] ?? 0) + got;
  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins + gold,
      xp: state.xp + xp,
      stats: { ...state.stats, specimens },
      events: (state.events ?? []).filter((e) => !(e.i === index && e.kind === "pest")),
    },
    gold, xp, bug, specimens: got,
  };
}

export const CROP_BY_ID: Record<CropId, CropDef> = Object.fromEntries(CROPS.map((c) => [c.id, c])) as Record<
  CropId,
  CropDef
>;

export function cropName(def: CropDef, lang: Lang): string {
  return lang === "en" ? def.nameEn : def.nameZh;
}

/* ---------- 土地品阶（模仿 QQ 农场：普通 → 红土地 → 黑土地 → 金土地） ---------- */

export type PlotGrade = 0 | 1 | 2 | 3;

export interface GradeDef {
  id: PlotGrade;
  nameZh: string;
  nameEn: string;
  /** 生长时间倍率。 */
  growMult: number;
  /** 收获金币倍率。 */
  yieldMult: number;
  /** 收获经验倍率。 */
  xpMult: number;
  /** 升到这一阶要的金币（0 阶没有）。 */
  cost: number;
  /** 升到这一阶要的等级。 */
  level: number;
}

/** 土地 Lv.1~Lv.4：温和梯度，保留原解锁等级和升级费用，避免高倍率造成通胀。 */
export const GRADES: readonly [GradeDef, GradeDef, GradeDef, GradeDef] = [
  { id: 0, nameZh: "普通土地", nameEn: "Common soil", growMult: 1, yieldMult: 1, xpMult: 1, cost: 0, level: 1 },
  { id: 1, nameZh: "红土地", nameEn: "Red soil", growMult: 1, yieldMult: 1.2, xpMult: 1, cost: 2000, level: 2 },
  { id: 2, nameZh: "黑土地", nameEn: "Black soil", growMult: 0.9, yieldMult: 1.5, xpMult: 1, cost: 10000, level: 4 },
  { id: 3, nameZh: "金土地", nameEn: "Gold soil", growMult: 0.8, yieldMult: 2, xpMult: 1.2, cost: 30000, level: 6 },
];

export function gradeDef(grade: number): GradeDef {
  return GRADES[Math.min(3, Math.max(0, Math.round(grade)))] ?? GRADES[0];
}

export function gradeName(def: GradeDef, lang: Lang): string {
  return lang === "en" ? def.nameEn : def.nameZh;
}

/** 该阶生长时间下的成熟时刻。 */
export function growTimeMs(def: CropDef, grade: number): number {
  return Math.max(1_000, Math.round(def.growMs * gradeDef(grade).growMult));
}

export interface Planted {
  crop: CropId;
  plantedAt: number;
  readyAt: number;
  watered: boolean;
  /** 增产签（旧版遗留）：下次收获金币 ×1.5，收获后消耗。 */
  bonus?: boolean;
  /** 道具水：本茬已用过一次（缩短 10 分钟）。 */
  boostWater?: boolean;
  /** 化肥：本茬已用过一次（缩短 30 分钟）。 */
  fertilized?: boolean;
  /** 蓄水桶：本茬免疫干旱。 */
  droughtProof?: boolean;
  /** 十二花神：种下时按账号等级锁定的收获金币/经验基数，避免生长期间升级造成预期不一致。 */
  activityCoins?: number;
  activityXp?: number;
}

export interface CropStat {
  /** 该作物累计收获次数。 */
  harvests: number;
  /** 其中大丰收次数。 */
  big: number;
}

export interface FarmStats {
  /** 害虫标本收集：bugId → 数量。 */
  specimens?: Record<string, number>;
  planted: number;
  watered: number;
  harvested: number;
  bigHarvests: number;
  /** 每种作物的收获统计。 */
  perCrop: Record<string, CropStat>;
}

/** 活跃统计：只累计插件页面处于前台的时间与自然日，不记录后台/关闭期间。 */
export interface ActivityStats {
  /** 累计页面前台打开毫秒数。 */
  totalMs: number;
  /** 累计游玩天数（设备本地自然日，去过重）。 */
  days: number;
  /** 截至 lastDay 的连续游玩天数。 */
  currentStreak: number;
  /** 历史最长连续游玩天数。 */
  bestStreak: number;
  /** 最近一次打开页面的本地自然日（YYYY-MM-DD）。 */
  lastDay?: string;
  /** 当前统计的自然月（YYYY-MM），用于十二花神「每月上线 10 天」判定。 */
  month?: string;
  /** 该自然月内活跃的自然日天数（非连续累计）。 */
  monthDays?: number;
}

export function defaultActivity(): ActivityStats {
  return { totalMs: 0, days: 0, currentStreak: 0, bestStreak: 0, monthDays: 0 };
}

function monthOfDay(day: string): string {
  return day.split("-").slice(0, 2).join("-");
}
export function monthKey(now = Date.now()): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${d.getMonth() + 1}`;
}
/** 当前自然月已经活跃的天数；跨月自动归零。 */
export function activeMonthDays(activity: ActivityStats | undefined, now = Date.now()): number {
  if (!activity || activity.month !== monthKey(now)) return 0;
  return Math.max(0, activity.monthDays ?? 0);
}

export function normalizeActivity(raw: unknown): ActivityStats {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const lastDay =
    typeof obj.lastDay === "string" && /^\d{4}-\d{1,2}-\d{1,2}$/.test(obj.lastDay) ? obj.lastDay : undefined;
  const currentStreak = lastDay ? Math.max(1, toNonNegativeInt(obj.currentStreak, 1)) : 0;
  const month =
    typeof obj.month === "string" && /^\d{4}-\d{1,2}$/.test(obj.month)
      ? obj.month
      : lastDay
        ? monthOfDay(lastDay)
        : undefined;
  const monthDays = month ? Math.min(31, Math.max(1, toNonNegativeInt(obj.monthDays, 1))) : 0;
  return {
    totalMs: toNonNegativeInt(obj.totalMs, 0),
    days: lastDay ? Math.max(1, toNonNegativeInt(obj.days, 1)) : 0,
    currentStreak,
    bestStreak: Math.max(currentStreak, toNonNegativeInt(obj.bestStreak, currentStreak)),
    lastDay,
    month,
    monthDays,
  };
}

function dayIndex(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y!, (m ?? 1) - 1, d ?? 1) / 86400000;
}

/** 记录一次前台活跃：换日时累计游玩天数/连续天数、当月活跃天数，并累加本次前台时长。 */
export function recordActivity(state: FarmState, now = Date.now(), addMs = 0): FarmState {
  const base = state.activity ?? defaultActivity();
  const today = localDay(now);
  const ym = monthKey(now);
  let { days, currentStreak, bestStreak, lastDay, month, monthDays } = base;
  monthDays = Math.max(0, monthDays ?? 0);
  if (lastDay !== today) {
    const gap = lastDay ? dayIndex(today) - dayIndex(lastDay) : Number.NaN;
    currentStreak = gap === 1 ? currentStreak + 1 : 1;
    days += 1;
    lastDay = today;
    bestStreak = Math.max(bestStreak, currentStreak);
    if (month === ym) monthDays = Math.min(31, monthDays + 1);
    else {
      month = ym;
      monthDays = 1;
    }
  } else if (month !== ym || monthDays < 1) {
    // 旧存档或首次跨月当天打开但还没有当月记录：今天至少算 1 天。
    month = ym;
    monthDays = 1;
  }
  const extra = Number.isFinite(addMs) ? Math.max(0, addMs) : 0;
  let next: FarmState = {
    ...state,
    activity: {
      totalMs: Math.max(0, Math.floor(base.totalMs + extra)),
      days,
      currentStreak,
      bestStreak,
      lastDay,
      month,
      monthDays,
    },
  };
  if (monthDays >= FLOWER_REQUIRED_DAYS) {
    next = unlockFlowerForMonth(next, new Date(now).getMonth() + 1);
  }
  return next;
}

/** 当前仍有效的连续游玩天数：昨天来过但今天还没打开，连续记录暂不中断。 */
export function streakNow(activity: ActivityStats | undefined, now = Date.now()): number {
  if (!activity?.lastDay) return 0;
  const gap = dayIndex(localDay(now)) - dayIndex(activity.lastDay);
  return gap === 0 || gap === 1 ? activity.currentStreak : 0;
}

export interface FarmState {
  /** 存档版本：6 = 合并精简作物和收获数；2.7.0 起追加 activity 活跃统计。 */
  version: 6;
  coins: number;
  xp: number;
  /** 已开垦的格子数量，4 → 12。 */
  unlocked: number;
  plots: (Planted | null)[];
  /** 每块地的品阶，0 普通 → 3 金土地。 */
  grades: PlotGrade[];
  /** 旧版字段：2.2.6 及以前只记道具水的当日购买数，读取时迁移进 propBought。 */
  waterDay?: string;
  waterBought?: number;
  /** 限购道具的当日购买数：道具水 / 化肥，按设备本地自然日重置。 */
  propDay?: string;
  propBought?: Partial<Record<"water2" | "fert1", number>>;
  /** 活动作物（节日限定 / 十二花神）的当日种植数：cropId → 次数，按设备本地自然日重置。 */
  festDay?: string;
  festPlanted?: Record<string, number>;
  /** 已永久解锁的十二花神作物 id（每月活跃 10 天解锁当月花神）。 */
  flowersUnlocked?: string[];
  /** 种过的作物 id（只要种过就点亮图鉴，后续铲掉/收获都不熄灭）。 */
  grownCrops?: string[];
  /** 道具库存：购买入库存，使用时消耗。 */
  props: Partial<Record<PropId, number>>;
  /** 当前进行中的持续事件（干旱 / 害虫）。 */
  events: PlotEvent[];
  /** 下一轮事件检查时刻（每 10 分钟一轮，逐块 20% 概率）。 */
  nextEventAt?: number;
  stats: FarmStats;
  /** 活跃统计（2.7.0 新增，旧存档缺省为 0）。 */
  activity?: ActivityStats;
  createdAt: number;
}

export function defaultState(now = Date.now()): FarmState {
  return {
    version: 6,
    coins: 100,
    props: {},
    xp: 0,
    unlocked: START_PLOTS,
    plots: Array.from({ length: PLOT_COUNT }, () => null),
    grades: Array.from({ length: PLOT_COUNT }, () => 0 as PlotGrade),
    events: [],
    flowersUnlocked: [],
    grownCrops: [],
    stats: { planted: 0, watered: 0, harvested: 0, bigHarvests: 0, perCrop: {} },
    activity: defaultActivity(),
    createdAt: now,
  };
}

function toNonNegativeInt(value: unknown, fallback: number): number {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.floor(value) : fallback;
  return Math.max(0, n);
}

function normalizePlanted(raw: unknown, now: number): Planted | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.crop !== "string") return null;
  const id = mapCrop(item.crop);
  const crop = Object.hasOwn(CROP_BY_ID,id) ? id : "weeds";
  const def = CROP_BY_ID[crop]!;
  const plantedAt = typeof item.plantedAt === "number" && Number.isFinite(item.plantedAt) ? item.plantedAt : now;
  let readyAt =
    typeof item.readyAt === "number" && Number.isFinite(item.readyAt) ? item.readyAt : plantedAt + def.growMs;
  // 异常时间戳兜底：不让一块地永远长不大，也不让它瞬间凭空成熟得太离谱。
  if (readyAt < plantedAt) readyAt = plantedAt + def.growMs;
  const maxRemain = Math.max(def.growMs * 2, 48*3600000);
  if (readyAt > now + maxRemain) readyAt = now + def.growMs;
  return {
    crop: crop as CropId,
    plantedAt,
    readyAt,
    watered: item.watered === true,
    bonus: item.bonus === true,
    boostWater: item.boostWater === true,
    fertilized: item.fertilized === true,
    droughtProof: item.droughtProof === true,
    activityCoins:
      typeof item.activityCoins === "number" && Number.isFinite(item.activityCoins) && item.activityCoins > 0
        ? Math.round(item.activityCoins)
        : undefined,
    activityXp:
      typeof item.activityXp === "number" && Number.isFinite(item.activityXp) && item.activityXp > 0
        ? Math.round(item.activityXp)
        : undefined,
  };
}

// v2.1 base sale prices for one-time compensation of existing crops.
const oldPrices: Record<string,number> = {"weeds":2,"radish":33,"sunflower":118,"fx_newyear":99,"x91008075":118,"bokchoy":43,"x19203308":125,"x61258402":52,"lettuce":134,"x14085530":120,"x62805981":333,"x90005":356,"fx_lantern":385,"strawberry":130,"cilantro":358,"x7339544":139,"cherry_tomato":384,"x13672366":149,"x60734383":412,"x37002500":160,"cucumber":444,"x90010":1136,"x59173936":345,"x79685357":954,"x8433037":345,"fx_cny":1105,"x48286269":372,"x23111310":1025,"chrysanthemum":1025,"x44936274":399,"x98601507":1102,"x90015":2117,"bamboo_shoot":399,"chili":429,"x57751801":1183,"x169019":1183,"eggplant":459,"x68925405":1269,"x43727540":459,"x72131406":737,"x47528222":2039,"cotton":2039,"fx_qingming":2352,"onion":789,"x51191847":2182,"x90020":4191,"lingzhi":789,"x33849975":843,"garlic":2332,"x80610579":2332,"x89973368":900,"x92127716":2488,"x17737588":900,"x32862592":1279,"x15123255":3537,"x90025":6606,"foti":3537,"x57090010":1362,"x68471517":3764,"snow_lotus":1362,"fx_labor":4314,"x50629137":1447,"x84085571":4003,"x98589365":4003,"x85814573":1921,"sweet_potato":5312,"blue_rose":1921,"x59771315":2037,"x60037315":5633,"x90030":11303,"x21129714":5633,"watermelon":2157,"cauliflower":5965,"x60416855":2157,"x71828316":2739,"x92013496":7572,"golden_corn":7572,"fx_duanwu":8623,"x76621260":2894,"x99558774":7999,"x90035":15937,"x62605893":2894,"x17879891":3052,"tomato":8440,"x4340602":8440,"x48007845":3754,"bell_pepper":10378,"x98154541":3754,"x22998599":3952,"pea":10926,"x90798084":10926,"grape":4751,"x85139335":13133,"x90040":24181,"x14136461":4751,"fx_qixi":14873,"x14399476":4991,"apple":13797,"x45647824":13797,"x59632968":5238,"pear":14480,"x82816762":5238,"x23601518":6179,"x63758059":17080,"x90045":32006,"x32185671":17080,"peach":6471,"x20263867":17892,"x30888517":6471,"x19333397":7524,"x94749945":20804,"x64421933":20804,"fx_midautumn":23447,"x85562148":7867,"x40066284":21752,"x18245878":7867,"x65600318":9041,"x65508436":24996,"x90050":45114,"x91351294":24996,"x98846420":9438,"x87298650":26092,"x2672600":9438,"x65892257":10738,"pomelo":29686,"x98362169":29686,"x62689915":11190,"x38516571":30937,"x90055":57789,"x93276970":11190,"fx_national":37622,"x11294810":12624,"x83099112":34902,"x17721037":34902,"x66536666":13137,"cherry":36319,"x46548346":13137,"x59673519":14712,"walnut":40672,"x85222967":40672,"pumpkin":15287,"x3794769":42263,"x90060":77334,"x9691572":15287,"x51226624":17008,"mango":47023,"x88383358":47023,"fx_chongyang":52602,"x76323247":17652,"x91057566":48800,"x50269935":17652,"x30988104":19527,"x66285659":53986,"x90065":95080,"x17584079":53986,"banana":20240,"x92451357":55957,"x49221471":20240,"coconut":22277,"x61141419":61587,"x19420682":61587,"mushroom":23063,"x39635946":63762,"x46492098":23063,"fx_winter":75300,"shiitake":25268,"x54950840":69856,"x90070":122617,"x13557026":69856,"x83634569":27583,"x95207708":76257,"x40362440":27583,"x83592945":28511,"x9841587":78822,"x43258345":78822,"x86351342":31005,"x62230398":85717,"x90075":147303,"x1042000":31005,"x63580314":32015,"x51750666":88511,"x28297561":88511,"fx_laba":103393,"x49376554":34694,"x27473836":95918,"x11757548":34694,"x95040263":37495,"x8622848":103663,"x14605986":103663,"x63135458":38664,"tulip":106893,"x90080":185665,"x71511755":38664,"lily":41662,"x28593766":115181,"x89173854":115181,"x37897422":42922,"lavender":118666,"x78868564":42922,"fx_xmas":137453,"baby_breath":46123,"x45245823":127517,"x90085":217776,"x8617899":127517};
export function normalizeState(raw: unknown, now = Date.now()): FarmState {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaultState(now);
  const obj = raw as Record<string, unknown>;
  const unlockedRaw = toNonNegativeInt(obj.unlocked, START_PLOTS);
  const unlocked = Math.min(PLOT_COUNT, Math.max(START_PLOTS, unlockedRaw));
  const rawPlots = Array.isArray(obj.plots) ? obj.plots : [];
  const plots: (Planted | null)[] = Array.from({ length: PLOT_COUNT }, (_, i) => normalizePlanted(rawPlots[i], now));
  let compensation = 0;
  if (obj.version === 5) {
    for (let index=0;index<unlocked;index++) {
      const previous=rawPlots[index]?.crop;
      const current=plots[index];
      if(current && typeof previous==="string" && Object.hasOwn(oldPrices,previous))
        compensation += Math.max(0,oldPrices[previous]!-CROP_BY_ID[current.crop]!.price);
    }
  }
  const rawGrades = Array.isArray(obj.grades) ? obj.grades : [];
  const grades: PlotGrade[] = Array.from({ length: PLOT_COUNT }, (_, i) => {
    const g = rawGrades[i];
    const n = typeof g === "number" && Number.isFinite(g) ? Math.round(g) : 0;
    return Math.min(3, Math.max(0, n)) as PlotGrade;
  });
  const rawStats = obj.stats && typeof obj.stats === "object" && !Array.isArray(obj.stats) ? (obj.stats as Record<string, unknown>) : {};
  const rawPer = rawStats.perCrop && typeof rawStats.perCrop === "object" && !Array.isArray(rawStats.perCrop) ? (rawStats.perCrop as Record<string, unknown>) : {};
  const perCrop: Record<string, CropStat> = {};
  for (const [source, v] of Object.entries(rawPer)) {
    const id=mapCrop(source);
    if (!v || typeof v !== "object" || !Object.hasOwn(CROP_BY_ID,id)) continue;
    const r = v as Record<string, unknown>;
    const h = toNonNegativeInt(r.harvests, 0);
    const b = Math.min(h, toNonNegativeInt(r.big, 0));
    if (h > 0) perCrop[id] = { harvests: h+(perCrop[id]?.harvests??0), big: b+(perCrop[id]?.big??0) };
  }
  const rawSpec = rawStats.specimens && typeof rawStats.specimens === "object" && !Array.isArray(rawStats.specimens) ? (rawStats.specimens as Record<string, unknown>) : {};
  const specimens: Record<string, number> = {};
  for (const bug of BUGS) {
    const n = toNonNegativeInt(rawSpec[bug.id], 0);
    if (n > 0) specimens[bug.id] = n;
  }
  const rawEvents = Array.isArray(obj.events) ? obj.events : [];
  const rawNextEventAt =
    typeof obj.nextEventAt === "number" && Number.isFinite(obj.nextEventAt) && obj.nextEventAt > 0
      ? obj.nextEventAt
      : undefined;
  const nextEventAt =
    rawNextEventAt !== undefined && rawNextEventAt <= now + EVENT_INTERVAL_MS ? rawNextEventAt : undefined;
  const events: PlotEvent[] = [];
  for (const ev of rawEvents) {
    if (!ev || typeof ev !== "object") continue;
    const r = ev as Record<string, unknown>;
    const idx = toNonNegativeInt(r.i, -1);
    const kind = r.kind;
    if (idx < 0 || idx >= PLOT_COUNT || (kind !== "drought" && kind !== "pest")) continue;
    if (!plots[idx] || events.some((e) => e.i === idx)) continue;
    const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
    const at = num(r.at);
    const startAt = num(r.startAt);
    // 没有起止时间的异常事件无法过期，直接丢弃，避免永久占住地块
    if (at === undefined && startAt === undefined) continue;
    const clean: PlotEvent = kind === "pest"
      ? { i: idx, kind, bug: BUGS.some((b) => b.id === r.bug) ? (r.bug as string) : undefined, at, startAt }
      : { i: idx, kind, at, startAt };
    events.push(clean);
  }
  const rawProps = obj.props && typeof obj.props === "object" && !Array.isArray(obj.props) ? (obj.props as Record<string, unknown>) : {};
  const props: Partial<Record<PropId, number>> = {};
  for (const pr of PROPS) {
    const n = toNonNegativeInt(rawProps[pr.id], 0);
    if (n > 0) props[pr.id] = n;
  }
  const today = localDay(now);
  const rawBought = obj.propBought && typeof obj.propBought === "object" && !Array.isArray(obj.propBought) ? (obj.propBought as Record<string, unknown>) : {};
  const propBought: Partial<Record<"water2" | "fert1", number>> = {};
  if (obj.propDay === today) {
    for (const k of ["water2", "fert1"] as const) {
      const n = Math.min(DAILY_PROP_LIMITS[k]!, toNonNegativeInt(rawBought[k], 0));
      if (n > 0) propBought[k] = n;
    }
  } else if (obj.waterDay === today) {
    // 2.2.6 及以前的存档只有 waterDay/waterBought，按旧上限截断后转成新计数。
    const n = Math.min(WATER_LIMIT, toNonNegativeInt(obj.waterBought, 0));
    if (n > 0) propBought.water2 = n;
  }
  const rawFest = obj.festPlanted && typeof obj.festPlanted === "object" && !Array.isArray(obj.festPlanted) ? (obj.festPlanted as Record<string, unknown>) : {};
  const festPlanted: Record<string, number> = {};
  if (obj.festDay === today) {
    for (const [k, v] of Object.entries(rawFest)) {
      if (!CROP_BY_ID[k]?.fest && !CROP_BY_ID[k]?.flower) continue;
      const n = Math.min(FEST_DAILY_LIMIT, toNonNegativeInt(v, 0));
      if (n > 0) festPlanted[k] = n;
    }
  }
  const rawFlowers = Array.isArray(obj.flowersUnlocked) ? obj.flowersUnlocked : [];
  const flowersUnlocked = [
    ...new Set(
      rawFlowers.filter((k): k is string => typeof k === "string" && Boolean(CROP_BY_ID[k]?.flower)),
    ),
  ];
  const rawGrown = Array.isArray(obj.grownCrops) ? obj.grownCrops : [];
  const grownSet = new Set(rawGrown.filter((k): k is string => typeof k === "string" && Object.hasOwn(CROP_BY_ID, k)));
  // 旧存档没有 grownCrops：用历史收获记录和当前在田作物回填「种过」。
  for (const [id, v] of Object.entries(perCrop)) if (v.harvests > 0) grownSet.add(id);
  for (const pl of plots) if (pl) grownSet.add(pl.crop);
  const grownCrops = [...grownSet];
  const activity = normalizeActivity(obj.activity);
  let state: FarmState = {
    version: 6,
    propDay: today, propBought,
    festDay: today, festPlanted,
    flowersUnlocked,
    grownCrops,
    coins: toNonNegativeInt(obj.coins, 30)+compensation,
    xp: toNonNegativeInt(obj.xp, 0),
    unlocked,
    plots,
    grades,
    props,
    events,
    nextEventAt,
    stats: {
      planted: toNonNegativeInt(rawStats.planted, 0),
      watered: toNonNegativeInt(rawStats.watered, 0),
      harvested: toNonNegativeInt(rawStats.harvested, 0),
      bigHarvests: toNonNegativeInt(rawStats.bigHarvests, 0),
      perCrop,
      specimens,
    },
    activity,
    createdAt: typeof obj.createdAt === "number" && Number.isFinite(obj.createdAt) ? obj.createdAt : now,
  };
  if (activity.month === monthKey(now) && (activity.monthDays ?? 0) >= FLOWER_REQUIRED_DAYS) {
    state = unlockFlowerForMonth(state, new Date(now).getMonth() + 1);
  }
  return state;
}

/** 账号升到 level 需要的累计经验：need(L)=round(10·L^1.6)，L=1..59；1 级 0。 */
const XP_TABLE: number[] = (() => {
  const t = [0];
  for (let l = 1; l < 60; l++) t.push(t[l - 1]! + Math.round(10 * l ** 1.6));
  return t;
})();
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return XP_TABLE[Math.min(60, Math.floor(level)) - 1] ?? XP_TABLE[59]!;
}

export interface LevelInfo {
  level: number;
  base: number;
  next: number;
  progress: number;
  toNext: number;
}

export function levelInfo(xp: number): LevelInfo {
  let level = 1;
  while (level < 60 && xp >= xpForLevel(level + 1)) level++;
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return {
    level,
    base,
    next,
    progress: level===60 ? 1 : Math.min(1, Math.max(0, (xp - base) / Math.max(1, next - base))),
    toNext: Math.max(0, next - xp),
  };
}

export function plotCost(index: number): number | null {
  return PLOT_COSTS[index] ?? null;
}

export interface CropStatus {
  def: CropDef;
  progress: number;
  stage: 0 | 1 | 2;
  mature: boolean;
  remainingMs: number;
}

export function cropStatus(planted: Planted, now = Date.now()): CropStatus {
  const def = CROP_BY_ID[planted.crop]!;
  const total = Math.max(1, planted.readyAt - planted.plantedAt);
  const progress = Math.min(1, Math.max(0, (now - planted.plantedAt) / total));
  const remainingMs = Math.max(0, planted.readyAt - now);
  const mature = remainingMs <= 0;
  const stage: 0 | 1 | 2 = mature ? 2 : progress < 0.36 ? 0 : 1;
  return { def, progress, stage, mature, remainingMs };
}

export function formatRemaining(ms: number, lang: Lang = "zh"): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  // 挂机作物周期最长 3 天，超过一天不再显示 72:00:00 这种读数。
  if (h >= 24) {
    const d = Math.floor(h / 24), rh = h % 24;
    return lang === "en" ? `${d}d ${rh}h` : `${d} 天 ${rh} 时`;
  }
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatDuration(ms: number, lang: Lang): string {
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) return lang === "en" ? `${totalSec}s` : `${totalSec} 秒`;
  const m = Math.floor(totalSec / 60);
  if (m < 60) {
    const sec = totalSec % 60;
    if (sec === 0) return lang === "en" ? `${m}m` : `${m} 分钟`;
    return lang === "en" ? `${m}m ${sec}s` : `${m} 分 ${sec} 秒`;
  }
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (h >= 48) {
    const d = Math.floor(h / 24);
    const rh = h % 24;
    if (rh === 0) return lang === "en" ? `${d}d` : `${d} 天`;
    return lang === "en" ? `${d} 天 ${rh} 小时` : `${d}d ${rh}h`;
  }
  if (rest === 0) return lang === "en" ? `${h}h` : `${h} 小时`;
  return lang === "en" ? `${h}h ${rest}m` : `${h} 小时 ${rest} 分`;
}

export function plant(state: FarmState, index: number, cropId: CropId, now = Date.now()):
  | { ok: true; state: FarmState; def: CropDef }
  | { ok: false; reason: "locked" | "occupied" | "level" | "season" | "coins" | "limit" | "flower"; def: CropDef } {
  const def = Object.hasOwn(CROP_BY_ID,cropId) ? CROP_BY_ID[cropId]! : CROP_BY_ID.weeds!;
  if (def.fest && !festivalActive(def.fest,now)) return {ok:false, reason:"season",def};
  if (def.flower && !flowerUnlocked(state, def)) return {ok:false, reason:"flower",def};
  if ((def.fest || def.flower) && festLeft(state, def.id, now) <= 0) return {ok:false, reason:"limit",def};
  if (index < 0 || index >= PLOT_COUNT || index >= state.unlocked) return { ok: false, reason: "locked", def };
  if (state.plots[index]) return { ok: false, reason: "occupied", def };
  const lv = levelInfo(state.xp).level;
  if (!def.fest && !def.flower && lv < def.level) return { ok: false, reason: "level", def };
  const cost = cropCost(def, lv);
  if (state.coins < cost) return { ok: false, reason: "coins", def };
  const plots = state.plots.slice();
  const baseReady = now + growTimeMs(def, state.grades[index] ?? 0);
  plots[index] = {
    crop: def.id, plantedAt: now, readyAt: baseReady, watered: false,
    ...(def.flower ? { activityCoins: cropPrice(def, lv), activityXp: cropXp(def, lv) } : {}),
  };
  const today = localDay(now);
  const eventFields = def.fest || def.flower
    ? { festDay: today, festPlanted: { ...(state.festDay === today ? state.festPlanted ?? {} : {}), [def.id]: (state.festDay === today ? state.festPlanted?.[def.id] ?? 0 : 0) + 1 } }
    : {};
  const grown = state.grownCrops ?? [];
  const grownCrops = grown.includes(def.id) ? grown : [...grown, def.id];
  return {
    ok: true,
    def,
    state: {
      ...state,
      coins: state.coins - cost,
      plots,
      ...eventFields,
      grownCrops,
      stats: { ...state.stats, planted: state.stats.planted + 1 },
    },
  };
}

export function water(state: FarmState, index: number, now = Date.now()):
  | { ok: true; state: FarmState; def: CropDef; savedMs: number }
  | { ok: false; reason: "empty" | "mature" | "already" | "locked" } {
  if (index < 0 || index >= PLOT_COUNT || index >= state.unlocked) return { ok: false, reason: "locked" };
  const planted = state.plots[index];
  if (!planted) return { ok: false, reason: "empty" };
  if (planted.watered) return { ok: false, reason: "already" };
  const def = CROP_BY_ID[planted.crop]!;
  if (now >= planted.readyAt) return { ok: false, reason: "mature" };
  const before = planted.readyAt;
  // 干旱期间 readyAt 已被逐秒冻结（settleEvents），这里只需正常减 5%
  const after = Math.max(now, planted.readyAt - Math.round(def.growMs * 0.05));
  const plots = state.plots.slice();
  plots[index] = { ...planted, watered: true, readyAt: after };
  const events = (state.events ?? []).filter((e) => !(e.i === index && e.kind === "drought"));
  return {
    ok: true,
    def,
    savedMs: Math.max(0, before - after),
    state: {
      ...state,
      plots,
      events,
      stats: { ...state.stats, watered: state.stats.watered + 1 },
    },
  };
}

export interface HarvestResult {
  /** 收获时地块上还有害虫：按害虫种类打了折。 */
  pestPenalty?: boolean;
  /** 触发惩罚的害虫种类。 */
  pestBug?: BugDef | null;
  state: FarmState;
  def: CropDef;
  grade: GradeDef;
  double: boolean;
  /** 本次收获是否消耗了增产签（金币 ×1.5）。 */
  bonus: boolean;
  coins: number;
  xp: number;
  levelBefore: number;
  levelAfter: number;
}

export function harvest(
  state: FarmState,
  index: number,
  now = Date.now(),
  rng: () => number = Math.random,
): { ok: true; result: HarvestResult } | { ok: false; reason: "empty" | "immature" | "locked" } {
  if (index < 0 || index >= PLOT_COUNT || index >= state.unlocked) return { ok: false, reason: "locked" };
  const planted = state.plots[index];
  if (!planted) return { ok: false, reason: "empty" };
  if (now < planted.readyAt) return { ok: false, reason: "immature" };
  const def = CROP_BY_ID[planted.crop]!;
  const gd = gradeDef(state.grades[index] ?? 0);
  const double = rng() < 0.12;
  const prevStat = state.stats.perCrop[planted.crop] ?? { harvests: 0, big: 0 };
  const bonus = planted.bonus === true;
  // 害虫惩罚：只要害虫还在地块上，收获时就按种类结算（驱逐/杀虫剂后无惩罚）
  const pest = (state.events ?? []).find((e) => e.i === index && e.kind === "pest");
  const pestBug = pest ? bugDef(pest.bug) : null;
  const pestActive = Boolean(pest && pestBug);
  const basePrice = planted.activityCoins ?? def.price;
  const baseXp = planted.activityXp ?? def.xp;
  const coins = Math.round(Math.round(basePrice * gd.yieldMult) * (bonus ? 1.5 : 1)) * (double ? 2 : 1) * (pestActive ? pestBug!.goldPenalty : 1);
  const xp = Math.round((double ? baseXp * 1.5 : baseXp) * gd.xpMult * (pestActive ? pestBug!.xpPenalty : 1));
  const result = { coins: Math.round(coins), xp, pestPenalty: pestActive, pestBug: pestActive ? pestBug : null };
  const levelBefore = levelInfo(state.xp).level;
  const nextXp = state.xp + xp;
  const levelAfter = levelInfo(nextXp).level;
  const plots = state.plots.slice();
  plots[index] = null;
  const next: FarmState = {
    ...state,
    coins: state.coins + Math.round(coins),
    events: (state.events ?? []).filter((e) => e.i !== index),
    xp: nextXp,
    plots,
    stats: {
      ...state.stats,
      harvested: state.stats.harvested + 1,
      bigHarvests: state.stats.bigHarvests + (double ? 1 : 0),
      perCrop: {
        ...state.stats.perCrop,
        [planted.crop]: { harvests: prevStat.harvests + 1, big: prevStat.big + (double ? 1 : 0) },
      },
    },
  };
  return { ok: true, result: { ...result, state: next, def, grade: gd, double, bonus, coins: Math.round(coins), levelBefore, levelAfter } };
}

/** 升级一块已开垦土地的品阶：普通 → 红 → 黑 → 金。只能在空地上升级。 */
export function upgradePlot(state: FarmState, index: number, now = Date.now()):
  | { ok: true; state: FarmState; index: number; from: GradeDef; to: GradeDef }
  | { ok: false; reason: "locked" | "max" | "occupied" | "level" | "coins"; to?: GradeDef } {
  if (index < 0 || index >= PLOT_COUNT || index >= state.unlocked) return { ok: false, reason: "locked" };
  const from = gradeDef(state.grades[index] ?? 0);
  if (from.id >= 3) return { ok: false, reason: "max" };
  const to: GradeDef = GRADES[from.id + 1]!;
  if (state.plots[index]) return { ok: false, reason: "occupied", to };
  if (levelInfo(state.xp).level < to.level) return { ok: false, reason: "level", to };
  if (state.coins < to.cost) return { ok: false, reason: "coins", to };
  void now;
  const grades = state.grades.slice();
  grades[index] = to.id;
  return {
    ok: true,
    index,
    from,
    to,
    state: { ...state, coins: state.coins - to.cost, grades },
  };
}

export function unlockPlot(state: FarmState, index: number, now = Date.now()):
  | { ok: true; state: FarmState; index: number; cost: number }
  | { ok: false; reason: "full" | "coins" | "order" } {
  if (state.unlocked >= PLOT_COUNT) return { ok: false, reason: "full" };
  if (index !== state.unlocked) return { ok: false, reason: "order" };
  const cost = plotCost(state.unlocked) ?? 0;
  if (state.coins < cost) return { ok: false, reason: "coins" };
  void now;
  return {
    ok: true,
    index: state.unlocked,
    cost,
    state: { ...state, coins: state.coins - cost, unlocked: state.unlocked + 1 },
  };
}
