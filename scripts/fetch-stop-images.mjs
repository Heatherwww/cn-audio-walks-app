#!/usr/bin/env node
/**
 * fetch-stop-images.mjs — 为 routes.js 全部点位抓取 Wikimedia 真实照片，转 webp 入库。
 *
 * 用法:
 *   node scripts/fetch-stop-images.mjs                  # 全量跑（断点续跑：已完成的点位自动跳过）
 *   node scripts/fetch-stop-images.mjs --route yungang  # 只跑指定路线（逗号可传多个）
 *   node scripts/fetch-stop-images.mjs --limit 10       # 只处理前 N 个未完成点位（测试用）
 *
 * 断点续跑 / 修正错配:
 *   - 已写入 data/stop-images.json 且 images/stops/<routeId>/<i>.webp 存在的点位一律跳过。
 *   - 发现某点位错配：从 data/stop-images.json 删掉对应键（并删 webp 文件），重跑脚本即会重新查找。
 *   - 上次没找到图的点位不在 JSON 中，每次重跑都会自动重试。
 *
 * 图片来源策略（宁缺毋错）:
 *   stop 级: 词条名候选（原名/去括号/拆「与·、」/去位置后缀）→ zh.wikipedia 精确词条（重定向视为人工建立的别名，接受；
 *           非重定向精确命中要求词条名足够独特）→ zh 搜索「候选名+城市」（结果标题须包含候选核心名，且标题/摘要
 *           含城市别名或候选名足够独特）→ Commons 文件搜索（文件名/描述须含核心名，排除地图/logo）。
 *   route 级: stop 级全部失败时用母景点词条/图片（手维护的路线主景点表 + 路线标题去修饰词兜底）。
 *   city 级: route 级也失败时用城市代表图。都没有则该点位不写入 JSON，运行结束时列入缺失报告。
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const routesData = require(path.join(ROOT, 'miniprogram', 'miniprogram', 'data', 'routes.js'));

const OUT_JSON = path.join(ROOT, 'data', 'stop-images.json');
const IMG_BASE = path.join(ROOT, 'images', 'stops');
const UA = 'cn-audio-walks-research/1.0 (local research project; contact: heather.wang)';
const MIN_INTERVAL_MS = 150;
const MAX_RETRY = 2;
const MAX_FILE_BYTES = 150 * 1024;

const ZH_API = 'https://zh.wikipedia.org/w/api.php';
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';

// ---------------------------------------------------------------------------
// 参数
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
function argValue(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
}
const routeFilter = argValue('--route') ? new Set(argValue('--route').split(',').map(s => s.trim())) : null;
const limit = argValue('--limit') ? parseInt(argValue('--limit'), 10) : Infinity;

// ---------------------------------------------------------------------------
// 城市别名（用于校验搜索结果与目标地点同属一地，防错配）
// ---------------------------------------------------------------------------
const CITY_ALIASES = {
  datong: ['大同', '浑源'],
  jinzhong: ['晋中', '平遥', '祁县', '介休', '灵石', '太谷', '榆次'],
  taiyuan: ['太原'],
  xinzhou: ['忻州', '五台', '五台山', '代县', '繁峙'],
  shuozhou: ['朔州', '应县', '右玉', '山阴', '马邑'],
  yuncheng: ['运城', '永济', '芮城', '万荣', '解州', '蒲州'],
  beijing: ['北京'],
  shanghai: ['上海'],
  xian: ['西安', '长安'],
  chengdu: ['成都', '都江堰'],
  hangzhou: ['杭州', '西湖'],
  suzhou: ['苏州'],
  nanjing: ['南京', '金陵'],
  guilin: ['桂林', '阳朔', '兴安', '恭城'],
  chongqing: ['重庆', '合川', '大足', '奉节'],
  guangzhou: ['广州', '番禺'],
};

// 路线主景点（route 级兜底的优先候选；启发式提取的路线核心名会追加在后面）
const ROUTE_CORE_OVERRIDES = {
  'yungang': ['云冈石窟'],
  'datong-city': ['华严寺', '善化寺'],
  'datong-wall': ['大同古城墙', '大同城墙'],
  'datong-axis': ['大同鼓楼', '鼓楼'],
  'xuankong-temple': ['悬空寺', '恒山悬空寺'],
  'datong-museum': ['大同市博物馆'],
  'pingyao': ['平遥古城'],
  'shuanglin-temple': ['双林寺'],
  'zhenguo-temple': ['镇国寺'],
  'qiao-compound': ['乔家大院'],
  'wang-compound': ['王家大院'],
  'zhangbi-fortress': ['张壁古堡'],
  'jinci': ['晋祠'],
  'shanxi-museum': ['山西博物院'],
  'yongzuo-shuangta': ['永祚寺'],
  'tianlongshan': ['天龙山石窟'],
  'fucheng-walk': ['崇善寺', '太原文庙'],
  'guxiancheng': ['太原古县城'],
  'wutai': ['五台山', '台怀镇'],
  'foguang-temple': ['佛光寺'],
  'nanchan-temple': ['南禅寺'],
  'xinzhou-ancient-city': ['忻州古城'],
  'yanmenguan-pass': ['雁门关'],
  'daixian-ancient-city': ['边靖楼', '代州文庙'],
  'yingxian-pagoda': ['应县木塔', '佛宫寺释迦塔'],
  'chongfu-temple': ['崇福寺'],
  'shuozhou-old-city': ['朔州老城', '朔州古城'],
  'jingtu-temple': ['净土寺'],
  'guangwu-great-wall': ['旧广武城', '广武明长城', '新广武城'],
  'shahukou-west': ['杀虎口'],
  'yongle-murals': ['永乐宫'],
  'haizhou-guandi': ['解州关帝庙', '关帝庙'],
  'pujiu-temple': ['普救寺'],
  'guanque-tower': ['鹳雀楼'],
  'pujin-ferry': ['蒲津渡', '蒲津渡遗址'],
  'feiyun-tower': ['飞云楼', '万荣东岳庙'],
  'beijing-axis': ['天安门', '前门'],
  'beijing-hutong': ['什刹海'],
  'beijing-forbidden-city': ['故宫', '紫禁城'],
  'beijing-temple-of-heaven': ['天坛'],
  'beijing-summer-palace': ['颐和园'],
  'beijing-lama-confucius': ['雍和宫', '北京国子监', '国子监'],
  'shanghai-bund': ['外滩'],
  'shanghai-shikumen': ['石库门', '上海新天地', '新天地'],
  'shanghai-yuyuan': ['豫园'],
  'shanghai-longhua': ['龙华塔', '龙华寺'],
  'shanghai-wukang': ['武康大楼', '武康路'],
  'shanghai-suzhou-creek': ['四行仓库', '苏州河'],
  'xian-wall': ['西安城墙', '西安碑林', '碑林'],
  'xian-muslim-quarter': ['西安钟楼', '化觉巷清真大寺', '回民街'],
  'xian-dayan-pagoda': ['大雁塔', '大慈恩寺'],
  'xian-xiaoyan-temple': ['小雁塔', '荐福寺', '西安博物院'],
  'xian-daming-palace': ['大明宫', '大明宫遗址'],
  'xian-qinglong-temple': ['青龙寺', '乐游原'],
  'chengdu-tea': ['宽窄巷子', '锦里', '成都人民公园', '人民公园'],
  'chengdu-wenshu-taikoo': ['文殊院', '春熙路', '大慈寺'],
  'chengdu-dufu': ['杜甫草堂'],
  'chengdu-jinsha': ['金沙遗址'],
  'chengdu-qingyang': ['青羊宫'],
  'chengdu-dujiangyan': ['都江堰'],
  'hangzhou-westlake': ['西湖', '杭州西湖'],
  'hangzhou-canal': ['拱宸桥', '桥西历史街区'],
  'hangzhou-lingyin': ['灵隐寺', '飞来峰'],
  'hangzhou-hefang': ['清河坊', '河坊街', '南宋御街'],
  'hangzhou-liangzhu': ['良渚古城遗址', '良渚遗址'],
  'hangzhou-qiantang': ['六和塔', '钱塘江大桥'],
  'suzhou-garden': ['拙政园', '平江路'],
  'suzhou-shantang': ['虎丘', '山塘街'],
  'suzhou-liuyuan': ['留园'],
  'suzhou-hanshan': ['寒山寺', '枫桥'],
  'suzhou-panmen': ['盘门'],
  'suzhou-canglang': ['沧浪亭'],
  'nanjing-wall': ['南京城墙', '南京总统府', '总统府', '台城'],
  'nanjing-qinhuai': ['夫子庙', '秦淮河'],
  'nanjing-mingxiaoling': ['明孝陵'],
  'nanjing-linggu': ['灵谷寺'],
  'nanjing-yihe': ['颐和路'],
  'nanjing-chaotiangong': ['朝天宫'],
  'guilin-river': ['象鼻山', '靖江王城'],
  'guilin-yangshuo': ['阳朔西街', '西街', '漓江'],
  'guilin-wangcheng': ['靖江王城', '独秀峰'],
  'guilin-lingqu': ['灵渠'],
  'guilin-daxu': ['大圩古镇', '大圩'],
  'guilin-gongcheng': ['恭城文庙', '恭城武庙'],
  'chongqing-hill': ['洪崖洞', '十八梯', '山城步道'],
  'chongqing-ciqikou': ['磁器口', '磁器口古镇'],
  'chongqing-dazu': ['大足石刻', '宝顶山'],
  'chongqing-diaoyucheng': ['钓鱼城'],
  'chongqing-huguang': ['重庆湖广会馆', '湖广会馆', '东水门'],
  'chongqing-baidicheng': ['白帝城', '夔门'],
  'guangzhou-xiguan': ['荔枝湾', '永庆坊', '沙面'],
  'guangzhou-yuexiu': ['镇海楼', '中山纪念堂', '越秀公园', '五羊雕像'],
  'guangzhou-chen-clan': ['陈家祠'],
  'guangzhou-twin-temples': ['光孝寺', '六榕寺'],
  'guangzhou-nanyue-beijinglu': ['南越王墓', '西汉南越王博物馆', '北京路'],
  'guangzhou-shishi-yanjiang': ['石室圣心大教堂', '石室', '爱群大厦'],
};

// 手工定点修正表：键 "<routeId>/<stopIndex>" → 可信 Commons 文件（自动解析确定性错配时使用）
const STOP_OVERRIDES = {
  'beijing-temple-of-heaven/1': 'File:圜丘坛北望皇穹宇和祈年殿.jpg',      // zh「圜丘坛」词条配图是首尔圜丘坛
  'suzhou-canglang/2': 'File:沧浪亭·苏州·全景.jpg',                      // 自动解析命中五百名贤像人物拓片
  'haizhou-guandi/0': 'File:20260504 Haizhou Emperor Guan Temple 01.jpg', // 自动解析命中曲阜寿丘南门
  'fucheng-walk/4': 'File:太原文庙.jpg',                                 // zh「太原文庙」词条配图误用曲阜孔庙
  'guilin-gongcheng/1': 'File:Gongcheng Wenmiao 2012.09.29 16-04-57.jpg', // 同上误用曲阜孔庙大成殿
  'guilin-gongcheng/3': 'File:Gongcheng Wumiao 2012.09.29 16-59-38.jpg',  // 武庙误用恭城文庙照片
  'hangzhou-qiantang/0': 'File:Liuhe Pagoda in Hangzhou.jpg',             // zh「六和塔」词条配图是1936集体婚礼照
  'nanjing-wall/0': 'File:南京明城墙-台城段 - panoramio.jpg',              // zh「南京城墙」词条配图是明代地图
  'nanjing-wall/2': 'File:南京鸡鸣寺.jpg',                                // 同上，路线兜底命中地图
  'nanjing-wall/3': 'File:南京长江路江苏省美术馆 - panoramio.jpg',          // 同上
  'guangwu-great-wall/4': 'File:广武长城月亮门2.jpg',                      // 月亮门实景
  'beijing-forbidden-city/1': 'File:北京故宫太和殿.jpg',                    // 太和殿广场自动兜底成神武门照片，建筑不符
  'chongqing-dazu/2': 'File:宝顶山千手观音.JPG',                            // 千手观音本尊（2006 摄），原为 route 级大佛湾其他龛像
};

// 手工路线级修正表：routeId → 可信 Commons 文件（该路线自动解析只能到 city 级且确有实景图时）
const ROUTE_FILE_OVERRIDES = {
  'shahukou-west': 'File:Greatwall Shahukou Datong Shanxi.jpg',
  'guangwu-great-wall': 'File:Guangwu Great Wall 2014-03-26.jpg',
};

// 城市代表图修正表：cityId → 备用词条（城市词条 pageimage 被站点图过滤规则拦掉时，改用代表景观词条）
const CITY_IMAGE_OVERRIDES = {
  jinzhong: ['平遥古城', '榆次老城'], // 晋中市词条配图为晋中站站台，被 STATION_IMG_RE 拦截
};

// 纯通用词：这些名称单独做精确词条查询容易命中泛概念/他地条目，禁止走精确词条通道
const GENERIC = new Set([
  '入口', '出口', '广场', '入口广场', '寺前广场', '前广场', '山门', '牌坊', '照壁', '戏台',
  '序厅', '展厅', '花园', '主街', '甬道', '栈道', '步道', '码头', '城墙', '古城墙', '瓮城',
  '角楼', '东南角楼', '鼓楼', '钟楼', '天王殿', '大雄宝殿', '大殿', '大成殿', '崇圣殿',
  '县衙', '城隍庙', '观景台', '观景平台', '平台', '公园', '博物馆', '四合院', '墓室',
  '佛坛', '草坪', '正房', '大桥', '桥面', '遗址', '碑廊', '棂星门',
]);

// 路线标题尾部修饰词（去修饰后得到路线核心名的兜底候选）
const ROUTE_MODS = [
  '登高远望', '明堡暗道', '依山堡院', '晋商宅院', '五代木构', '最早木构', '金代艺术',
  '水源木构', '工业遗产', '城市层', '古运河', '古建筑', '无梁殿', '半日', '一日',
  '漫步', '慢行', '步行', '听走', '慢走', '登高', '远望', '祭天', '湖山', '文人',
  '诗圣', '古蜀', '道观', '引水', '借景', '听钟', '深院', '府学', '生活', '建筑',
  '山水', '街区', '遗址', '中轴', '街巷', '彩塑', '木构', '票号', '壁画', '千年',
  '骑楼', '神道', '码头', '佛宫寺', '故事', '西厢', '规制', '帝王', '遗珠', '辽金',
  '西口', '精华', '秀容', '三宝', '马邑', '儒释道', '府城', '寺院', '艺术', '双塔',
  '十字街', '无坝',
];

// 点位名尾部位置/部分词（剥离后得到母景点候选）
const STRIP_SUFFIX = /(观景平台|观景台|观景处|远望点|回望点|遗址博物馆|博物馆入口|公园望塔|望塔|展厅|展柜|陈列区|展区|前广场|广场远望|入口广场|入口|出口|外侧|内侧|下城|城外|中轴|立面|门面|屋脊|塔基|台基|基址区|基址|视点|桥头|桥边|桥上|岸边|湖边|街口|巷口|路口|坡道|环岛|高台|月台|楼底|塔下|塔前|门前|殿前|寺前|村口|北口|南口|东口|西口|北缘|南缘|远望|回望|俯瞰|仰视|远眺|望江|平台|步道|山门|牌坊|大悲殿|大雄宝殿|大成殿|天王殿|胜境|文物|造像群|金饰|黄墙|远眺|岸|边|旁|侧|段|区|前|后|下|上|内|外)$/;

// ---------------------------------------------------------------------------
// 基础工具
// ---------------------------------------------------------------------------
const sleep = ms => new Promise(r => setTimeout(r, ms));

// 自适应限速：基准 150ms；遇到 429 时上调间隔（封顶 1200ms），成功后逐步回落
let lastReqAt = 0;
let currentInterval = MIN_INTERVAL_MS;
async function throttle() {
  const d = Date.now() - lastReqAt;
  if (d < currentInterval) await sleep(currentInterval - d);
  lastReqAt = Date.now();
}
function onRateLimited() { currentInterval = Math.min(1200, currentInterval + 150); netStats.r429++; }
function onSuccess() { currentInterval = Math.max(MIN_INTERVAL_MS, currentInterval - 10); }
const netStats = { req: 0, r429: 0, failed: 0, zhFail: 0, t0: Date.now() };
/** 请求彻底失败时记账；zh.wikipedia 单独计数，用于 429 期间自动降级 Commons */
function markFailed(api) { netStats.failed++; if (api === ZH_API) netStats.zhFail++; }
function netTick() {
  netStats.req++;
  if (netStats.req % 25 === 0) {
    const mins = ((Date.now() - netStats.t0) / 60000).toFixed(1);
    console.log(`  [net] ${netStats.req} 请求, 429×${netStats.r429}, 当前间隔 ${currentInterval}ms, 已运行 ${mins}min`);
  }
}

const BACKOFF_MS = [2000, 5000, 15000, 30000, 60000, 60000];

async function fetchJson(api, params) {
  const url = api + '?' + new URLSearchParams(params).toString();
  const maxAttempts = MAX_RETRY + 3; // 普通错误重试 2 次；429/5xx 走更长退避，多等几轮
  for (let attempt = 0; attempt <= maxAttempts; attempt++) {
    await throttle(); netTick();
    let res;
    try {
      res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
    } catch (e) {
      if (attempt >= MAX_RETRY) { markFailed(api); console.warn(`\n  [warn] API 失败(${e.message}) ${api} ${params.titles || params.srsearch || ''}`); return null; }
      await sleep(attempt === 0 ? 1000 : 3000);
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      onRateLimited();
      if (attempt === maxAttempts) { markFailed(api); console.warn(`\n  [warn] API 失败(HTTP ${res.status}) ${api} ${params.titles || params.srsearch || ''}`); return null; }
      const retryAfter = parseInt(res.headers.get('retry-after') || '0', 10);
      await sleep(Math.max(retryAfter * 1000, BACKOFF_MS[attempt]));
      continue;
    }
    if (!res.ok) return null;
    onSuccess();
    try {
      return await res.json();
    } catch {
      // 限流时 Wikimedia 可能返回 200 + 纯文本报错，按瞬时错误重试
      if (attempt === maxAttempts) { markFailed(api); console.warn(`\n  [warn] API 返回非 JSON ${api} ${params.titles || params.srsearch || ''}`); return null; }
      await sleep(BACKOFF_MS[attempt]);
      continue;
    }
  }
  return null;
}

async function downloadBuffer(url) {
  const maxAttempts = MAX_RETRY + 3;
  for (let attempt = 0; attempt <= maxAttempts; attempt++) {
    await throttle(); netTick();
    let res;
    try {
      res = await fetch(url, { headers: { 'User-Agent': UA } });
    } catch (e) {
      if (attempt >= MAX_RETRY) { netStats.failed++; console.warn(`\n  [warn] 下载失败(${e.message}) ${url.slice(0, 120)}`); return null; }
      await sleep(attempt === 0 ? 1000 : 3000);
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      onRateLimited();
      if (attempt === maxAttempts) { netStats.failed++; console.warn(`\n  [warn] 下载失败(HTTP ${res.status}) ${url.slice(0, 120)}`); return null; }
      const retryAfter = parseInt(res.headers.get('retry-after') || '0', 10);
      await sleep(Math.max(retryAfter * 1000, BACKOFF_MS[attempt]));
      continue;
    }
    if (!res.ok) return null;
    onSuccess();
    const buf = Buffer.from(await res.arrayBuffer());
    // 限流时可能返回 200 + 文本报错页，按瞬时错误重试
    if (buf.length < 300 && !buf.slice(0, 16).includes(0) && /too many requests|error/i.test(buf.toString('utf8', 0, Math.min(buf.length, 200)))) {
      if (attempt === maxAttempts) { netStats.failed++; console.warn(`\n  [warn] 下载返回错误页 ${url.slice(0, 120)}`); return null; }
      await sleep(BACKOFF_MS[attempt]);
      continue;
    }
    return buf;
  }
  return null;
}

function stripHtml(s) {
  if (!s) return '';
  return s
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&mdash;/g, '—')
    .replace(/&amp;/g, '&')
    .trim();
}

/** 相关性归一化：去括号内容、空白与标点、小写化 */
function normalize(s) {
  return String(s || '')
    .replace(/[（(][^)）]*[)）]/g, '')
    .replace(/[\s·・、，,。.!！?？:：;；'‘’"“”「」『』\-_—–/\\|]+/g, '')
    .toLowerCase();
}

/** 词条标题与目标核心名强相关：归一化后包含核心名且长度差 ≤8 */
function titleRelevant(pageTitle, coreNorm) {
  if (!coreNorm || coreNorm.length < 2) return false;
  const t = normalize(pageTitle);
  return t.includes(coreNorm) && (t.length - coreNorm.length) <= 8;
}

const IMG_FILE_RE = /\.(jpe?g|png)$/i;
const BAD_FILE_RE = /(locator|location[ _-]?map|map[ _-]?of|logo|seal|flag[ _-]?of|coat[ _-]?of[ _-]?arms|plan[ _-]?of|icon|satellite|model[ _-]of|wedding|婚礼|婚禮)/i;
// 景点导览配图永远不该是地铁/火车站台：此类文件名一律判为不可用配图
const STATION_IMG_RE = /(platform|subway|metro|[ _-]station([ _(-]|$)|站台|站厅|地铁|火车站|高铁站|城铁站|站前广场)/i;

// ---------------------------------------------------------------------------
// Wikimedia API 封装
// ---------------------------------------------------------------------------
async function zhQueryPage(title) {
  const j = await fetchJson(ZH_API, {
    action: 'query', format: 'json', prop: 'pageimages|pageprops',
    pithumbsize: '1000', redirects: '1', titles: title,
  });
  const pages = j?.query?.pages;
  if (!pages) return null;
  const p = Object.values(pages)[0];
  if (!p || p.missing !== undefined) return null;
  const redirected = (j.query.redirects || []).length > 0;
  const disambig = p.pageprops?.disambiguation !== undefined;
  const usableImage = p.pageimage && IMG_FILE_RE.test(p.pageimage) && !BAD_FILE_RE.test(p.pageimage) && !STATION_IMG_RE.test(p.pageimage) && p.thumbnail?.source;
  return { title: p.title, redirected, disambig, pageimage: usableImage ? p.pageimage : null, pageThumb: usableImage ? p.thumbnail.source : null };
}

async function zhSearch(term, limitN = 6) {
  const j = await fetchJson(ZH_API, {
    action: 'query', format: 'json', list: 'search', srlimit: String(limitN), srsearch: term,
  });
  return j?.query?.search || [];
}

/** 批量精确词条查询：一次请求查多个候选名，按顺序取第一个可接受的（重定向视为人工别名，直接接受；非重定向要求 ≥4 字） */
async function zhQueryPagesBatch(titles) {
  const j = await fetchJson(ZH_API, {
    action: 'query', format: 'json', prop: 'pageimages|pageprops',
    pithumbsize: '1000', redirects: '1', titles: titles.join('|'),
  });
  const pages = j?.query?.pages;
  if (!pages) return null;
  const byTitle = new Map(Object.values(pages).map(p => [p.title, p]));
  const normMap = new Map((j.query.normalized || []).map(x => [x.from, x.to]));
  const redMap = new Map((j.query.redirects || []).map(x => [x.from, x.to]));
  return titles.map(t => {
    let cur = t;
    if (normMap.has(cur)) cur = normMap.get(cur);
    let redirected = false;
    if (redMap.has(cur)) { cur = redMap.get(cur); redirected = true; }
    const p = byTitle.get(cur);
    if (!p || p.missing !== undefined) return null;
    const disambig = p.pageprops?.disambiguation !== undefined;
    const usableImage = p.pageimage && IMG_FILE_RE.test(p.pageimage) && !BAD_FILE_RE.test(p.pageimage) && !STATION_IMG_RE.test(p.pageimage) && p.thumbnail?.source;
    return { title: p.title, redirected, disambig, pageimage: usableImage ? p.pageimage : null, pageThumb: usableImage ? p.thumbnail.source : null };
  });
}

async function imageinfoOn(api, fileTitle) {
  const j = await fetchJson(api, {
    action: 'query', format: 'json', prop: 'imageinfo',
    iiprop: 'url|extmetadata', iiurlwidth: '1000', titles: fileTitle,
  });
  const pages = j?.query?.pages;
  if (!pages) return null;
  const p = Object.values(pages)[0];
  const ii = p?.imageinfo?.[0];
  if (!ii) return null;
  const em = ii.extmetadata || {};
  return {
    thumb: ii.thumburl || ii.url,
    url: ii.url,
    artist: stripHtml(em.Artist?.value || ''),
    license: stripHtml(em.LicenseShortName?.value || ''),
    desc: stripHtml(em.ImageDescription?.value || ''),
  };
}

async function fileInfo(fileName) {
  const t = /^File:/i.test(fileName) ? fileName : 'File:' + fileName;
  let info = await imageinfoOn(COMMONS_API, t);
  if (!info) info = await imageinfoOn(ZH_API, t);
  return info;
}

// ---------------------------------------------------------------------------
// 候选名生成
// ---------------------------------------------------------------------------
function stripParens(title) {
  const inner = [];
  const cleaned = title.replace(/[（(]([^)）]*)[)）]/g, (_, g) => { inner.push(g); return ''; }).trim();
  return { cleaned, inner };
}

function stripSuffixesOnce(s) {
  const m = s.match(STRIP_SUFFIX);
  if (!m) return null;
  const out = s.slice(0, s.length - m[0].length);
  return out.length >= 2 ? out : null;
}

/** 点位词条候选名（有序、去重） */
function stopCandidates(title) {
  const out = [];
  const push = s => {
    s = String(s || '').trim();
    const n = normalize(s);
    if (s.length >= 2 && n.length >= 2 && !out.some(x => normalize(x) === n)) out.push(s);
  };
  push(title);
  push(title.replace(/\s+/g, '')); // 「第 20 窟」→「第20窟」
  const { cleaned, inner } = stripParens(title.replace(/\s+/g, ''));
  push(cleaned);
  inner.forEach(push);
  // 拆「与 · 、」复合名
  const parts = cleaned.split(/[与·、＆&]+/).map(s => s.trim()).filter(s => s.length >= 2);
  if (parts.length > 1) parts.forEach(push);
  // 逐层剥位置后缀（原名与拆分部分都剥）
  const seeds = [...(parts.length > 1 ? parts : []), cleaned];
  for (const seed of seeds) {
    let cur = seed;
    for (let k = 0; k < 3; k++) {
      const next = stripSuffixesOnce(cur);
      if (!next) break;
      push(next);
      cur = next;
    }
  }
  return out.slice(0, 7); // 候选上限，防止慢点位消耗过多请求
}

/** 路线核心名候选（手维护表优先，启发式去修饰词兜底） */
function routeCandidates(route) {
  const out = [];
  const push = s => {
    s = String(s || '').trim();
    const n = normalize(s);
    if (s.length >= 2 && n.length >= 2 && !out.some(x => normalize(x) === n)) out.push(s);
  };
  (ROUTE_CORE_OVERRIDES[route.id] || []).forEach(push);
  let t = route.title.replace(/线$/, '');
  push(t);
  for (let k = 0; k < 4; k++) {
    const mod = ROUTE_MODS.find(m => t.endsWith(m) && t.length - m.length >= 2);
    if (!mod) break;
    t = t.slice(0, t.length - mod.length);
    push(t);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 三级解析
// ---------------------------------------------------------------------------
async function resolveArticleImage(page, source) {
  // page: zhQueryPage 结果（已有 pageimage）；补 fileInfo 拿 1000px thumb + 作者/协议
  const info = page.pageimage ? await fileInfo(page.pageimage) : null;
  return {
    name: page.pageimage || page.title,
    thumbUrl: info?.thumb || page.pageThumb,
    artist: info?.artist || '',
    license: info?.license || '',
    match: source,
  };
}

/** 精确词条（仅路线级使用，路线核心名是人工/启发式的专名）：重定向命中直接接受；非重定向要求核心名 ≥3 字且非通用词 */
async function tryExact(core, source) {
  const coreNorm = normalize(core);
  if (GENERIC.has(coreNorm)) return null;
  const page = await zhQueryPage(core);
  if (!page || page.disambig || !page.pageimage) return null;
  if (page.redirected) return resolveArticleImage(page, source);
  if (coreNorm.length >= 3) return resolveArticleImage(page, source);
  return null;
}

/** 批量版精确词条（点位级用）：全部候选一次查询，规则同 tryExact */
async function tryExactBatch(cores, source) {
  const eligible = [];
  const seen = new Set();
  for (const c of cores) {
    const n = normalize(c);
    if (n.length < 2 || GENERIC.has(n) || seen.has(n)) continue;
    seen.add(n);
    eligible.push(c);
  }
  if (!eligible.length) return null;
  const results = await zhQueryPagesBatch(eligible);
  if (!results) return null;
  for (let i = 0; i < eligible.length; i++) {
    const page = results[i];
    if (!page || page.disambig || !page.pageimage) continue;
    if (page.redirected || normalize(eligible[i]).length >= 4) return resolveArticleImage(page, source);
  }
  return null;
}

/** 搜索「核心名+城市」：标题强相关 +（城市别名证据 或 核心名 ≥5 字独特名）；通用词同 tryExact/tryCommons 一律跳过 */
async function trySearch(core, route, source) {
  const coreNorm = normalize(core);
  if (coreNorm.length < 2 || GENERIC.has(coreNorm)) return null;
  const aliases = CITY_ALIASES[route.cityId] || [route.cityName];
  const hits = await zhSearch(`${core} ${route.cityName}`);
  const distinctive = coreNorm.length >= 5 && !GENERIC.has(coreNorm);
  let checked = 0;
  for (const h of hits) {
    if (/消歧义|列表/.test(h.title)) continue;
    // 地铁/火车站条目（如「文殊院站」「什刹海站」）的配图是站台而非景点，跳过
    if (/站$/.test(h.title.replace(/[（(][^)）]*[)）]/g, '')) && !core.replace(/\s+/g, '').endsWith('站')) continue;
    if (!titleRelevant(h.title, coreNorm)) continue;
    // 短名的裸词条（无括号限定语、标题与核心名完全等同）多为泛概念词条，
    // 其 pageimage 可能是任意城市的同类建筑（如「鼓楼」词条配图是天津鼓楼）——
    // 但仅当摘要缺少同城别名证据时才拒绝（「天坛」摘要含「北京」则可接受）
    const qualified = /[（(]/.test(h.title);
    const bareExact = !qualified && h.title.replace(/\s+/g, '') === core.replace(/\s+/g, '');
    const evidenceText = h.title + ' ' + stripHtml(h.snippet);
    const hasAlias = aliases.some(a => evidenceText.includes(a));
    if (bareExact && coreNorm.length < 4 && !hasAlias) continue;
    if (!hasAlias && !distinctive) continue;
    const page = await zhQueryPage(h.title);
    checked++;
    if (page && !page.disambig && page.pageimage) return resolveArticleImage(page, source);
    if (checked >= 3) break;
  }
  return null;
}

/** Commons 文件搜索：文件名/描述须含核心名或路线核心名（含则按对应级别标注）；spend 回调上报查询配额消耗 */
async function tryCommons(core, routeCore, route, source, spend = () => {}) {
  const coreNorm = normalize(core);
  const routeNorm = normalize(routeCore || '');
  if (coreNorm.length < 2) return { result: null };
  if (GENERIC.has(coreNorm)) return { result: null }; // 通用词搜 Commons 只会得到无关图，直接跳过
  const queries = [];
  if (routeNorm && routeNorm !== coreNorm) queries.push(`${core} ${routeCore}`);
  queries.push(`${core} ${route.cityName}`);
  for (const q of queries.slice(0, 2)) {
    spend(1);
    const j = await fetchJson(COMMONS_API, {
      action: 'query', format: 'json', list: 'search', srlimit: '6',
      srnamespace: '6', srsearch: q,
    });
    const hits = (j?.query?.search || []).filter(h => IMG_FILE_RE.test(h.title) && !BAD_FILE_RE.test(h.title) && !STATION_IMG_RE.test(h.title));
    const aliases = CITY_ALIASES[route.cityId] || [route.cityName];
    const distinctive = coreNorm.length >= 5 && !GENERIC.has(coreNorm);
    let checked = 0;
    for (const h of hits) {
      const tNorm = normalize(h.title);
      let level = null;
      if (coreNorm.length >= 2 && tNorm.includes(coreNorm)) level = source;
      else if (routeNorm && tNorm.includes(routeNorm)) level = 'route';
      const info = await fileInfo(h.title);
      checked++;
      if (!level && info?.desc) {
        const dNorm = normalize(info.desc);
        // 描述匹配要求同城别名证据（独特名除外），防止「鼓楼」命中天津鼓楼这类错配
        const aliasOk = distinctive || aliases.some(a => (h.title + ' ' + info.desc).includes(a));
        if (aliasOk) {
          if (coreNorm.length >= 2 && dNorm.includes(coreNorm)) level = source;
          else if (routeNorm && dNorm.includes(routeNorm)) level = 'route';
        }
      }
      if (level && info?.thumb) {
        return { result: { name: h.title.replace(/^File:/i, ''), thumbUrl: info.thumb, artist: info.artist, license: info.license, match: level } };
      }
      if (checked >= 2) break;
    }
  }
  return { result: null };
}

/** 按候选名依次尝试 精确词条 → zh 搜索 → Commons（Commons 每次解析最多花 2 次查询配额，防止慢点位拖垮全程） */
async function resolveByCores(cores, route, routeCore, source, budget = { commons: 2 }) {
  for (const core of cores) {
    let r = await tryExact(core, source);
    if (r) return r;
    r = await trySearch(core, route, source);
    if (r) return r;
    if (budget.commons > 0) {
      const used = await tryCommons(core, routeCore, route, source, n => { budget.commons -= n; });
      if (used.result) return used.result;
    }
  }
  return null;
}

async function resolveRoute(route, cache) {
  if (cache.has(route.id)) return cache.get(route.id);
  // 手工路线级修正优先（自动解析在该路线上已验证只能得到弱结果）
  const ovFile = ROUTE_FILE_OVERRIDES[route.id];
  if (ovFile) {
    const info = await fileInfo(ovFile);
    if (info?.thumb) {
      const r = { name: ovFile.replace(/^File:/i, ''), thumbUrl: info.thumb, artist: info.artist, license: info.license, match: 'route' };
      cache.set(route.id, r);
      return r;
    }
    console.log(`[warn] ${route.id} 路线覆盖文件不可用: ${ovFile}，回退自动解析`);
  }
  const failMark = netStats.failed;
  const cores = routeCandidates(route);
  const r = await resolveByCores(cores, route, cores[0] || route.title, 'route');
  if (netStats.failed === failMark) cache.set(route.id, r || null); // 被限流降级过的结果不缓存
  return r;
}

async function resolveCity(route, cache) {
  if (cache.has(route.cityId)) return cache.get(route.cityId);
  const failMark = netStats.failed;
  let result = null;
  const titles = [...(CITY_IMAGE_OVERRIDES[route.cityId] || []), route.cityName + '市', route.cityName];
  for (const title of titles) {
    const page = await zhQueryPage(title);
    const isOverride = (CITY_IMAGE_OVERRIDES[route.cityId] || []).includes(title);
    if (page && !page.disambig && page.pageimage && (isOverride || normalize(page.title).includes(normalize(route.cityName)))) {
      result = await resolveArticleImage(page, 'city');
      break;
    }
  }
  if (netStats.failed === failMark) cache.set(route.cityId, result);
  return result;
}

async function resolveStop(stop, route, routeCache, cityCache, key) {
  // 手工定点修正：自动解析已验证会确定性错配的点位，直接指定可信 Commons 文件
  const ov = key && STOP_OVERRIDES[key];
  if (ov) {
    const info = await fileInfo(ov);
    if (info?.thumb) {
      return { name: ov.replace(/^File:/i, ''), thumbUrl: info.thumb, artist: info.artist, license: info.license, match: 'stop' };
    }
    console.log(`[warn] ${key} 覆盖文件不可用: ${ov}，回退自动解析`);
  }
  const cores = stopCandidates(stop.title);
  const routeCores = routeCandidates(route);
  // stop 级候选与母景点同名时，先解析 route 级并直接复用（如「华严寺山门」→ 华严寺），
  // 避免同一母景点在不同点位解析出不同照片
  const routeFirstNorm = normalize(routeCores[0] || '');
  if (routeFirstNorm && cores.some(c => normalize(c) === routeFirstNorm)) {
    const rr = await resolveRoute(route, routeCache);
    if (rr) return rr;
  }
  // 点位级：精确词条批量一次查完，再逐候选走 搜索/Commons（Commons 受配额限制）
  const r0 = await tryExactBatch(cores, 'stop');
  if (r0) return r0;
  const budget = { commons: 2 };
  let zhSick = false; // 本点位 zh 搜索遇彻底失败（429 退避耗尽）：后续候选跳过 zh 搜索直接走 Commons
  for (const core of cores) {
    if (!zhSick) {
      const zhMark = netStats.zhFail;
      const r = await trySearch(core, route, 'stop');
      if (netStats.zhFail > zhMark) zhSick = true; // zh 在限流，降级
      if (r) return r;
    }
    if (budget.commons > 0) {
      const used = await tryCommons(core, routeCores[0] || '', route, 'stop', n => { budget.commons -= n; });
      if (used.result) return used.result;
    }
  }
  const rr = await resolveRoute(route, routeCache);
  if (rr) return rr;
  return resolveCity(route, cityCache);
}

// ---------------------------------------------------------------------------
// 转码：优先 ffmpeg；无 ffmpeg 时建隔离 venv 装 Pillow
// ---------------------------------------------------------------------------
async function ensureConverter() {
  try {
    await execFileP('ffmpeg', ['-version']);
    return { kind: 'ffmpeg' };
  } catch { /* fall through */ }
  const venv = path.join(ROOT, '.venv-img');
  const py = process.platform === 'win32' ? path.join(venv, 'Scripts', 'python.exe') : path.join(venv, 'bin', 'python');
  if (!fs.existsSync(py)) {
    console.log('[setup] 未发现 ffmpeg，创建隔离环境 .venv-img 并安装 Pillow ...');
    await execFileP(process.platform === 'win32' ? 'py' : 'python3', ['-m', 'venv', venv]);
    await execFileP(py, ['-m', 'pip', 'install', '--quiet', 'Pillow']);
  }
  const helper = path.join(ROOT, 'scripts', '_img2webp.py');
  if (!fs.existsSync(helper)) {
    fs.writeFileSync(helper, [
      'import sys',
      'from PIL import Image',
      'src, dst = sys.argv[1], sys.argv[2]',
      'im = Image.open(src).convert("RGB")',
      'im.thumbnail((1000, 1000))',
      'for q in (72, 60, 48, 38, 30):',
      '    im.save(dst, "WEBP", quality=q)',
      '    import os',
      '    if os.path.getsize(dst) <= 150 * 1024:',
      '        break',
      '',
    ].join('\n'));
  }
  return { kind: 'pillow', py, helper };
}

async function convertToWebp(converter, buf, dest) {
  const tmp = dest.replace(/\.webp$/, '.tmp-img');
  fs.writeFileSync(tmp, buf);
  try {
    if (converter.kind === 'ffmpeg') {
      for (const [scale, q] of [[1000, 72], [1000, 60], [1000, 48], [850, 52], [700, 48], [560, 45]]) {
        await execFileP('ffmpeg', [
          '-hide_banner', '-loglevel', 'error', '-y', '-i', tmp,
          '-vf', `scale=${scale}:${scale}:force_original_aspect_ratio=decrease:force_divisible_by=2`,
          '-c:v', 'libwebp', '-quality', String(q), dest,
        ], { timeout: 60000 });
        const size = fs.statSync(dest).size;
        if (size <= MAX_FILE_BYTES) return size;
      }
      return fs.statSync(dest).size;
    }
    await execFileP(converter.py, [converter.helper, tmp, dest], { timeout: 60000 });
    return fs.statSync(dest).size;
  } finally {
    // Windows 上杀软/索引器可能短暂占用临时文件：重试若干次，失败也不影响主流程
    try { fs.rmSync(tmp, { force: true, maxRetries: 8, retryDelay: 300 }); } catch { /* 残留临时文件无害 */ }
  }
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------
function loadEntries() {
  try { return JSON.parse(fs.readFileSync(OUT_JSON, 'utf8')); } catch { return {}; }
}
function saveEntries(entries) {
  const tmp = OUT_JSON + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(entries, null, 2) + '\n');
  fs.renameSync(tmp, OUT_JSON);
}

async function main() {
  const converter = await ensureConverter();
  console.log(`[setup] 转码器: ${converter.kind}`);
  fs.mkdirSync(IMG_BASE, { recursive: true });
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });

  const entries = loadEntries();
  const routeCache = new Map();
  const cityCache = new Map();
  const missing = [];
  const stats = { done: 0, skipped: 0, stop: 0, route: 0, city: 0 };
  const downloadCache = new Map(); // url -> Buffer（同一路线多点位复用母景点图时避免重复下载）

  let processed = 0;
  outer:
  for (const route of routesData.routes) {
    if (routeFilter && !routeFilter.has(route.id)) continue;
    for (let i = 0; i < route.stops.length; i++) {
      const key = `${route.id}/${i}`;
      const rel = `images/stops/${route.id}/${i}.webp`;
      const abs = path.join(ROOT, rel);
      if (entries[key] && fs.existsSync(abs)) { stats.skipped++; continue; }
      if (++processed > limit) break outer;

      const stop = route.stops[i];
      try {
        const failMark = netStats.failed;
        const res = await resolveStop(stop, route, routeCache, cityCache, key);
        // 本轮解析中有请求彻底失败（限流/网络）：结果可能偏低级，非 stop 级时不落盘，留待重跑
        if (netStats.failed > failMark && (!res || res.match !== 'stop')) {
          missing.push(`${key} ${stop.title} [限流降级,待重跑]`);
          console.log(`[defer] ${key} 「${stop.title}」请求失败,本次不落盘,重跑时重试`);
          continue;
        }
        if (!res || !res.thumbUrl) {
          missing.push(`${key} ${stop.title}`);
          console.log(`[miss] ${key} 「${stop.title}」(${route.title})`);
          continue;
        }
        let buf = downloadCache.get(res.thumbUrl);
        if (!buf) {
          const dlMark = netStats.failed;
          buf = await downloadBuffer(res.thumbUrl);
          if (buf && netStats.failed === dlMark) downloadCache.set(res.thumbUrl, buf);
        }
        if (!buf) {
          missing.push(`${key} ${stop.title} [下载失败]`);
          console.log(`[miss] ${key} 「${stop.title}」下载失败`);
          continue;
        }
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        const size = await convertToWebp(converter, buf, abs);
        entries[key] = {
          file: rel,
          name: res.name,
          match: res.match,
          ...(res.artist ? { artist: res.artist } : {}),
          ...(res.license ? { license: res.license } : {}),
        };
        saveEntries(entries);
        stats.done++;
        stats[res.match]++;
        console.log(`[ok] ${key} 「${stop.title}」← ${res.match}:${res.name} (${Math.round(size / 1024)}KB)`);
      } catch (e) {
        // 单个点位的意外错误（如临时文件被占用）不中断全程
        missing.push(`${key} ${stop.title} [异常:${e.code || e.message}]`);
        console.warn(`[err] ${key} 「${stop.title}」${e.message}`);
        continue;
      }
    }
  }

  const total = routesData.routes
    .filter(r => !routeFilter || routeFilter.has(r.id))
    .reduce((n, r) => n + r.stops.length, 0);
  console.log('\n================ 运行小结 ================');
  console.log(`点位总数(本次范围): ${total} | 新完成: ${stats.done} | 跳过(已完成): ${stats.skipped}`);
  console.log(`本次命中级别 — stop: ${stats.stop}, route: ${stats.route}, city: ${stats.city}`);
  console.log(`JSON 累计条目: ${Object.keys(entries).length}`);
  if (missing.length) {
    console.log(`缺失 ${missing.length} 个:`);
    missing.forEach(m => console.log('  - ' + m));
  } else {
    console.log('缺失: 0');
  }
}

main().catch(e => { console.error(e); process.exit(1); });
