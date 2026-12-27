// CPU PRICE x BENCH — Frontend Application (Local Server + Static Hosting Ready)

const SHOPS_META = [
  { id: 'amazon', name: 'Amazon', shortName: 'Amazon', color: '#ff9900', defaultPointRate: 1, group: 'mass', searchUrl: (q) => `https://www.amazon.co.jp/s?k=${encodeURIComponent(q + ' CPU')}&s=price-asc-rank` },
  { id: 'pckoubou', name: 'パソコン工房', shortName: 'PC工房', color: '#00a0e9', defaultPointRate: 0, group: 'pc', searchUrl: (q) => `https://www.pc-koubou.jp/search/search.php?search_word=${encodeURIComponent(q)}` },
  { id: 'dospara', name: 'ドスパラ', shortName: 'ドスパラ', color: '#3b82f6', defaultPointRate: 0.5, group: 'pc', searchUrl: (q) => `https://www.dospara.co.jp/BR10?q=${encodeURIComponent(q)}&srule=08` },
  { id: 'pcones', name: 'PCワンズ', shortName: 'PCワンズ', color: '#ef4444', defaultPointRate: 0, group: 'pc', searchUrl: (q) => `https://www.1-s.jp/products/list?name=${encodeURIComponent(q)}` },
  { id: 'joshin', name: 'Joshin', shortName: 'Joshin', color: '#e11d48', defaultPointRate: 1, group: 'mass', searchUrl: (q) => `https://joshinweb.jp/srhzs.html?KEYWORD=${encodeURIComponent(q + ' CPU')}` },
  { id: 'biccamera', name: 'ビックカメラ', shortName: 'ビック', color: '#f43f5e', defaultPointRate: 10, group: 'mass', searchUrl: (q) => `https://www.biccamera.com/bc/category/?q=${encodeURIComponent(q + ' CPU')}&sort=02` },
  { id: 'sofmap', name: 'ソフマップ', shortName: 'ソフマップ', color: '#0ea5e9', defaultPointRate: 10, group: 'mass', searchUrl: (q) => `https://www.sofmap.com/search_result.aspx?keyword=${encodeURIComponent(q + ' CPU')}&order_by=PRICE_ASC` },
  { id: 'edion', name: 'エディオン', shortName: 'エディオン', color: '#2563eb', defaultPointRate: 1, group: 'mass', searchUrl: (q) => `https://www.edion.com/item_list.html?keyword=${encodeURIComponent(q + ' CPU')}` },
  { id: 'tsukumo', name: 'ツクモ', shortName: 'ツクモ', color: '#f59e0b', defaultPointRate: 1, group: 'pc', searchUrl: (q) => `https://shop.tsukumo.co.jp/search/?keyword=${encodeURIComponent(q)}&c1=201800000000000` },
  { id: 'applied', name: 'アプライド', shortName: 'アプライド', color: '#8b5cf6', defaultPointRate: 1, group: 'pc', searchUrl: (q) => `https://shop.applied-net.co.jp/view/search?search_keyword=${encodeURIComponent(q)}` },
  { id: 'yodobashi', name: 'ヨドバシカメラ', shortName: 'ヨドバシ', color: '#dc2626', defaultPointRate: 10, group: 'mass', searchUrl: (q) => `https://www.yodobashi.com/category/19531/252001/252012/?word=${encodeURIComponent(q)}` },
  { id: 'kakaku_other', name: '価格.com掲載店（その他）', shortName: '価格.com全店', color: '#059669', defaultPointRate: 0, group: 'kakaku', searchUrl: (q) => `https://kakaku.com/search_results/${encodeURIComponent(q)}/` }
];

const SHOP_MAP = Object.fromEntries(SHOPS_META.map((s) => [s.id, s]));
const MAJOR_SHOP_IDS = SHOPS_META.filter((s) => s.id !== 'kakaku_other').map((s) => s.id);

function getOfferShopName(offer, short = false) {
  if (!offer) return '';
  if (offer.shopName) return offer.shopName;
  const s = SHOP_MAP[offer.shopId];
  return (short ? s?.shortName : s?.name) || offer.shopId;
}
const POINT_RATES_KEY = 'cpu_tracker_point_rates_v1';
const PINNED_CPUS_KEY = 'cpu_tracker_pinned_cpus_v1';
const PINNED_COLS_KEY = 'cpu_tracker_pinned_cols_v1';

const DATA_COLUMNS = [
  { key: 'gen', thClass: 'col-gen', title: '第何世代 / アーキテクチャ世代' },
  { key: 'bench', thClass: 'col-bench', title: '' },
  { key: 'price', thClass: 'col-price', title: '' },
  { key: 'cospa', thClass: 'col-cospa', title: 'スコア ÷ 価格 × 1000' },
  { key: 'socket', thClass: 'col-socket', title: '対応ソケット形状' },
  { key: 'cores', thClass: 'col-cores', title: '物理コア / 論理スレッド数' },
  { key: 'clock', thClass: 'col-clock', title: '定格 – 最大ブーストクロック' },
  { key: 'l3', thClass: 'col-l3', title: 'L3キャッシュ容量' },
  { key: 'tdp', thClass: 'col-tdp', title: '' },
  { key: 'igpu', thClass: 'col-igpu', title: '内蔵グラフィックス有無' },
  { key: 'eff', thClass: 'col-eff', title: 'スコア ÷ TDP(W)' }
];
const VALID_COL_KEYS = new Set(DATA_COLUMNS.map((c) => c.key));
const TOTAL_TABLE_COLS = 3 + DATA_COLUMNS.length + 1; // 15

const BENCH_VERSIONS = {
  cb24: { label: 'CB 2024', mKey: 'cb24m', sKey: 'cb24s' },
  cb23: { label: 'CB R23', mKey: 'cbm', sKey: 'cbs' },
  cb20: { label: 'CB R20', mKey: 'cb20m', sKey: 'cb20s' },
  cb15: { label: 'CB R15', mKey: 'cb15m', sKey: 'cb15s' },
  pm:   { label: 'PassMark', mKey: 'pm', sKey: null }
};

function getCombinedScore(benchObj, mKey, sKey) {
  const m = benchObj?.[mKey];
  const s = benchObj?.[sKey];
  if (Number.isFinite(m) && m > 0 && Number.isFinite(s) && s > 0) {
    return Math.round(Math.sqrt(m * s));
  }
  return null;
}

function getBenchScoreForCpu(cpu, meta) {
  if (!cpu?.bench) return null;
  if (meta.isCombined) return getCombinedScore(cpu.bench, meta.mKey, meta.sKey);
  return cpu.bench[meta.key] ?? null;
}

function getActiveBenchMeta() {
  const v = BENCH_VERSIONS[state.benchVer] || BENCH_VERSIONS.cb23;
  if (!v.sKey) {
    return { key: v.mKey, mKey: v.mKey, sKey: null, isCombined: false, altKey: null, altPrefix: '', label: v.label };
  }
  if (state.benchScope === 'avg') {
    return {
      key: `${state.benchVer}_avg`,
      mKey: v.mKey,
      sKey: v.sKey,
      isCombined: true,
      altKey: null,
      altPrefix: '',
      label: `${v.label} 総合`
    };
  }
  const isSingle = state.benchScope === 's';
  return {
    key: isSingle ? v.sKey : v.mKey,
    mKey: v.mKey,
    sKey: v.sKey,
    isCombined: false,
    altKey: isSingle ? v.mKey : v.sKey,
    altPrefix: isSingle ? 'マルチ' : 'シングル',
    label: `${v.label} ${isSingle ? 'シングル' : 'マルチ'}`
  };
}

const SOCKET_PRIORITY = [
  'AM5', 'LGA1851', 'LGA1700', 'AM4', 'LGA1200', 'LGA1151',
  'LGA1150', 'LGA1155', 'sTR5', 'sTRX4', 'sWRX8', 'TR4',
  'LGA2066', 'LGA2011', 'LGA4677', 'SoC', 'AM3+', 'FM2+/AM4',
  'サーバーソケット', '旧ソケット'
];

// Unified monochrome stroke SVG icons (matching index.html, stroke-width 1.75)
const ICO_PIN = (active) =>
  `<svg class="ico ico-sm ico-pin${active ? ' is-active' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`;
const ICO_EXT = `<svg class="ico ico-sm ico-ext" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;
const ICO_CLOSE = `<svg class="ico ico-sm" viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
const ICO_CHEVRON = (open) =>
  `<svg class="ico ico-sm chevron-ico${open ? ' rotated' : ''}" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;

// Application state
const state = {
  mode: 'local-server',
  today: '',
  catalog: [],
  latest: null,
  history: { byCpu: {} },
  priceMode: 'tax', // 'tax' | 'eff'
  benchVer: 'pm',   // 'pm' (main default) | 'cb23' | 'cb24' | 'cb20' | 'cb15'
  benchScope: 'm',  // 'm' (Multi) | 's' (Single) | 'avg' (Geometric Mean of Multi & Single)
  selectedVendors: new Set(),
  selectedSeries: new Set(),
  inStockOnly: false,
  budgetMin: 0,
  budgetMax: 0,
  selectedSockets: new Set(),
  selectedCores: new Set(),
  igpuFilter: 'all', // 'all' | 'yes' | 'no'
  enabledShops: new Set(SHOPS_META.map((s) => s.id)),
  pointRates: loadSavedPointRates(),
  searchQuery: '',
  sortBy: 'bench',
  sortDir: 'desc',
  expandedCpuIds: new Set(),
  pinnedCpuIds: new Set(loadSavedPins()),
  pinnedCols: loadSavedPinnedCols(),
  compareCpuIds: [],
  pollTimer: null
};

const $ = (id) => document.getElementById(id);

function loadSavedPins() {
  try {
    const raw = localStorage.getItem(PINNED_CPUS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function savePins() {
  try {
    localStorage.setItem(PINNED_CPUS_KEY, JSON.stringify([...state.pinnedCpuIds]));
  } catch {
    // ignore
  }
}

function loadSavedPinnedCols() {
  try {
    const raw = localStorage.getItem(PINNED_COLS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => VALID_COL_KEYS.has(x)) : [];
  } catch {
    return [];
  }
}

function savePinnedCols() {
  try {
    localStorage.setItem(PINNED_COLS_KEY, JSON.stringify(state.pinnedCols));
  } catch {
    // ignore
  }
}

function loadSavedPointRates() {
  const defaults = Object.fromEntries(SHOPS_META.map((s) => [s.id, s.defaultPointRate]));
  try {
    const raw = localStorage.getItem(POINT_RATES_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    for (const s of SHOPS_META) {
      if (typeof parsed[s.id] === 'number' && Number.isFinite(parsed[s.id]) && parsed[s.id] >= 0 && parsed[s.id] <= 50) {
        defaults[s.id] = parsed[s.id];
      }
    }
  } catch {
    // ignore
  }
  return defaults;
}

function savePointRates() {
  try {
    localStorage.setItem(POINT_RATES_KEY, JSON.stringify(state.pointRates));
  } catch {
    // ignore
  }
}

function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtYen(n) {
  if (!Number.isFinite(n)) return '—';
  return `¥${Math.round(n).toLocaleString('ja-JP')}`;
}

function fmtNum(n, digits = 0) {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('ja-JP', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}

function splitGeneration(genStr = '') {
  const m = String(genStr).match(/^([^(]+?)\s*\(([^)]+)\)$/);
  if (m) return { main: m[1].trim(), sub: m[2].trim() };
  return { main: genStr || '—', sub: '' };
}

function computeOfferMetrics(offer) {
  const rate = state.pointRates[offer.shopId] ?? SHOP_MAP[offer.shopId]?.defaultPointRate ?? 0;
  const defaultRate = SHOP_MAP[offer.shopId]?.defaultPointRate ?? 0;
  const userCustomized = Math.abs(rate - defaultRate) > 0.001;

  let pointYen;
  let pointLabel;
  if (!userCustomized && Number.isFinite(offer.explicitPointYen) && offer.explicitPointYen > 0) {
    pointYen = offer.explicitPointYen;
    const pct = ((pointYen / offer.priceYen) * 100).toFixed(1).replace(/\.0$/, '');
    pointLabel = `${fmtYen(pointYen)} (${pct}%実表記)`;
  } else {
    pointYen = Math.round((offer.priceYen * rate) / 100);
    pointLabel = rate > 0 ? `${fmtYen(pointYen)} (${rate}%)` : 'なし (0%)';
  }

  const effPriceYen = Math.max(1, offer.priceYen - pointYen);
  return {
    ...offer,
    pointYen,
    pointLabel,
    effPriceYen,
    activePriceYen: state.priceMode === 'eff' ? effPriceYen : offer.priceYen
  };
}

function computeCpuRow(cpu) {
  const priceSlot = state.latest?.byCpu?.[cpu.id] || { offers: {}, kakakuLowest: null };
  const rawOffers = Object.values(priceSlot.offers || {});

  const computedOffers = rawOffers
    .filter((o) => state.enabledShops.has(o.shopId))
    .map(computeOfferMetrics)
    .sort((a, b) => a.activePriceYen - b.activePriceYen);

  const bestOffer = computedOffers[0] || null;
  const activePrice = bestOffer ? bestOffer.activePriceYen : null;

  const histList = state.history?.byCpu?.[cpu.id] || [];
  let prevDayDiff = null;
  let allTimeLow = null;
  let isAllTimeLow = false;

  if (histList.length > 0 && activePrice !== null) {
    const field = state.priceMode === 'eff' ? 'minEffPrice' : 'minTaxPrice';
    const values = histList.map((h) => h[field]).filter((v) => Number.isFinite(v));
    if (values.length > 0) {
      allTimeLow = Math.min(...values);
      isAllTimeLow = values.length >= 2 && activePrice <= allTimeLow;
    }
    if (histList.length >= 2) {
      const prev = histList[histList.length - 2][field];
      if (Number.isFinite(prev)) prevDayDiff = activePrice - prev;
    }
  }

  const fallbackSearchUrl =
    priceSlot.kakakuLowest?.itemUrl ||
    SHOPS_META.find((s) => state.enabledShops.has(s.id))?.searchUrl(cpu.searchQuery) ||
    SHOP_MAP.amazon.searchUrl(cpu.searchQuery);

  const benchMeta = getActiveBenchMeta();
  const benchScore = getBenchScoreForCpu(cpu, benchMeta);
  const cospa = benchScore && activePrice ? (benchScore / activePrice) * 1000 : null;
  const eff = benchScore && cpu.tdpW ? benchScore / cpu.tdpW : null;

  return {
    cpu,
    benchScore,
    offers: computedOffers,
    allShopOffersCount: computedOffers.length,
    bestOffer,
    activePrice,
    primaryUrl: bestOffer ? bestOffer.url : fallbackSearchUrl,
    primaryUrlLabel: bestOffer
      ? `${getOfferShopName(bestOffer)} 最安ページへ`
      : priceSlot.kakakuLowest
      ? `価格.com掲載店 (${fmtYen(priceSlot.kakakuLowest.lowestPrice)})`
      : '新品在庫を検索',
    kakakuLowest: priceSlot.kakakuLowest,
    cospa,
    eff,
    histList,
    prevDayDiff,
    allTimeLow,
    isAllTimeLow,
    hasSale: computedOffers.some((o) => o.isSale)
  };
}

function getFilteredRows() {
  const tokens = state.searchQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const computed = state.catalog.map(computeCpuRow);

  const SERIES_BY_VENDOR = {
    intel: new Set(['ultra200', 'gen14', 'gen13', 'gen12', 'gen11', 'gen10', 'gen9', 'gen8', 'intel_old', 'xeon']),
    amd: new Set(['ryzen9000', 'ryzen8000', 'ryzen7000', 'ryzen5000', 'ryzen4000', 'ryzen3000', 'ryzen2000', 'ryzen1000', 'ripper', 'amd_old']),
    apple: new Set(['apple'])
  };

  const matchesFilter = (row) => {
    const c = row.cpu;

    if (state.selectedVendors.size > 0 || state.selectedSeries.size > 0) {
      const inSeries = state.selectedSeries.has(c.series);
      const inVendor = state.selectedVendors.has(c.vendor);
      if (state.selectedVendors.size > 0 && state.selectedSeries.size > 0) {
        const vendorSeries = SERIES_BY_VENDOR[c.vendor];
        const vendorHasSeriesPicked = vendorSeries && [...state.selectedSeries].some((s) => vendorSeries.has(s));
        const matchByVendor = inVendor && (!vendorHasSeriesPicked || inSeries);
        if (!matchByVendor && !inSeries) return false;
      } else if (state.selectedVendors.size > 0) {
        if (!inVendor) return false;
      } else {
        if (!inSeries) return false;
      }
    }

    if (state.inStockOnly && row.activePrice === null) return false;

    if (state.budgetMin > 0) {
      if (row.activePrice === null || row.activePrice < state.budgetMin) return false;
    }
    if (state.budgetMax > 0) {
      if (row.activePrice === null || row.activePrice > state.budgetMax) return false;
    }

    if (state.selectedSockets.size > 0) {
      if (!c.socket || !state.selectedSockets.has(c.socket)) return false;
    }

    if (state.selectedCores.size > 0) {
      if (!Number.isFinite(c.cores) || !state.selectedCores.has(c.cores)) return false;
    }

    if (state.igpuFilter === 'yes' && !c.igpu) return false;
    if (state.igpuFilter === 'no' && c.igpu) return false;

    if (tokens.length > 0) {
      const hay = `${c.name} ${c.generation || ''} ${c.socket || ''} ${c.series} ${c.vendor} ${row.bestOffer ? getOfferShopName(row.bestOffer) : ''}`.toLowerCase();
      if (!tokens.some((tok) => hay.includes(tok))) return false;
    }

    return true;
  };

  const filtered = [];
  for (const row of computed) {
    const isPinned = state.pinnedCpuIds.has(row.cpu.id);
    const matched = matchesFilter(row);
    if (isPinned || matched) {
      row.isPinned = isPinned;
      row.matchedFilter = matched;
      filtered.push(row);
    }
  }

  const dir = state.sortDir === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;

    let va, vb;
    switch (state.sortBy) {
      case 'name':
        return a.cpu.name.localeCompare(b.cpu.name, 'ja') * dir;
      case 'gen':
        va = a.cpu.genOrder;
        vb = b.cpu.genOrder;
        if (va === vb) return (b.benchScore || 0) - (a.benchScore || 0);
        break;
      case 'bench':
        va = a.benchScore;
        vb = b.benchScore;
        break;
      case 'price':
        va = a.activePrice;
        vb = b.activePrice;
        break;
      case 'cospa':
        va = a.cospa;
        vb = b.cospa;
        break;
      case 'socket':
        return String(a.cpu.socket || '').localeCompare(String(b.cpu.socket || ''), 'en') * dir;
      case 'cores':
        va = a.cpu.cores;
        vb = b.cpu.cores;
        if (va === vb) {
          va = a.cpu.threads;
          vb = b.cpu.threads;
        }
        break;
      case 'clock':
        va = a.cpu.maxClockGhz;
        vb = b.cpu.maxClockGhz;
        break;
      case 'l3':
        va = a.cpu.l3Mb;
        vb = b.cpu.l3Mb;
        break;
      case 'tdp':
        va = a.cpu.tdpW;
        vb = b.cpu.tdpW;
        break;
      case 'igpu':
        va = a.cpu.igpu ? 1 : 0;
        vb = b.cpu.igpu ? 1 : 0;
        break;
      case 'eff':
        va = a.eff;
        vb = b.eff;
        break;
      default:
        va = a.benchScore;
        vb = b.benchScore;
    }
    const aNull = va === null || va === undefined;
    const bNull = vb === null || vb === undefined;
    if (aNull && bNull) return 0;
    if (aNull) return 1;
    if (bNull) return -1;
    return (va - vb) * dir;
  });

  return filtered;
}

// ==================== SVG HISTORY CHART ====================
function buildHistorySvg(histList, mode = 'tax') {
  const field = mode === 'eff' ? 'minEffPrice' : 'minTaxPrice';
  const modeLabel = mode === 'eff' ? '実質最安' : '税込最安';
  const pts = (histList || [])
    .map((h) => ({ date: h.date, val: h[field] }))
    .filter((p) => Number.isFinite(p.val));

  if (pts.length === 0) {
    return `<div class="empty-cell" style="padding:24px 8px;">価格履歴データはまだありません。更新ごとに日別最安値が記録されます。</div>`;
  }

  const w = 460;
  const h = 192;
  const padL = 72;
  const padR = 24;
  const padT = 28;
  const padB = 32;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vals = pts.map((p) => p.val);
  const rawMin = Math.min(...vals);
  const rawMax = Math.max(...vals);
  let minV = rawMin;
  let maxV = rawMax;
  if (minV === maxV) {
    minV = Math.max(0, Math.round((minV * 0.94) / 1000) * 1000);
    maxV = Math.round((maxV * 1.06) / 1000) * 1000;
  } else {
    const pad = Math.max(1000, Math.round((maxV - minV) * 0.15));
    minV = Math.max(0, minV - pad);
    maxV = maxV + pad;
  }

  const xOf = (i) => (pts.length === 1 ? padL + plotW / 2 : padL + (i / (pts.length - 1)) * plotW);
  const yOf = (v) => padT + plotH - ((v - minV) / (maxV - minV || 1)) * plotH;
  const shortDate = (d) => (d && d.length >= 10 ? d.slice(5).replace('-', '/') : d || '');

  const coords = pts.map((p, i) => ({ x: xOf(i), y: yOf(p.val), ...p }));
  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');

  const midV = Math.round((minV + maxV) / 2);
  const yTicks = [maxV, midV, minV];
  const xTickIndices =
    pts.length === 1
      ? [0]
      : pts.length === 2
      ? [0, 1]
      : [0, Math.floor((pts.length - 1) / 2), pts.length - 1];

  const last = coords[coords.length - 1];
  const minIdx = vals.indexOf(rawMin);
  const minCoord = coords[minIdx];

  return `
    <svg class="svg-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${modeLabel}の日別推移グラフ（単位：円）">
      <text x="${padL - 8}" y="14" text-anchor="end" fill="#768194" font-size="10">単位: 円</text>
      <text x="${w - padR}" y="14" text-anchor="end" fill="#4b5565" font-size="10">${modeLabel}（${esc(pts[0].date)} 〜 ${esc(pts[pts.length - 1].date)}）</text>

      ${yTicks
        .map((tv) => {
          const y = yOf(tv).toFixed(1);
          return `
            <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e6ed" stroke-width="1"/>
            <text x="${padL - 8}" y="${Number(y) + 3.5}" text-anchor="end" fill="#768194" font-size="10">${fmtYen(tv)}</text>
          `;
        })
        .join('')}

      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#cbd2de" stroke-width="1"/>
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#cbd2de" stroke-width="1"/>

      ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="#2563eb" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : ''}

      ${coords
        .map((c, idx) => {
          const isLast = idx === coords.length - 1;
          const isMin = idx === minIdx && pts.length > 1;
          const fill = isMin ? '#15803d' : '#2563eb';
          return `
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isLast || isMin ? 4 : 2.5}" fill="${fill}" stroke="#ffffff" stroke-width="1.5">
              <title>${c.date}: ${fmtYen(c.val)}</title>
            </circle>
          `;
        })
        .join('')}

      <text x="${Math.min(w - padR, last.x).toFixed(1)}" y="${Math.max(padT + 10, last.y - 9).toFixed(1)}" text-anchor="${pts.length === 1 ? 'middle' : 'end'}" fill="#1a1f2b" font-size="10.5" font-weight="600">${fmtYen(last.val)}</text>
      ${
        pts.length > 1 && minIdx !== coords.length - 1
          ? `<text x="${Math.max(padL + 4, minCoord.x).toFixed(1)}" y="${Math.min(padT + plotH - 6, minCoord.y + 15).toFixed(1)}" text-anchor="${minIdx === 0 ? 'start' : 'middle'}" fill="#15803d" font-size="10">最安 ${fmtYen(minCoord.val)}</text>`
          : ''
      }

      ${xTickIndices
        .map((idx, pos) => {
          const c = coords[idx];
          const anchor = pts.length === 1 ? 'middle' : pos === 0 ? 'start' : pos === xTickIndices.length - 1 ? 'end' : 'middle';
          return `
            <line x1="${c.x.toFixed(1)}" y1="${padT + plotH}" x2="${c.x.toFixed(1)}" y2="${padT + plotH + 4}" stroke="#cbd2de" stroke-width="1"/>
            <text x="${c.x.toFixed(1)}" y="${h - 10}" text-anchor="${anchor}" fill="#4b5565" font-size="10">${esc(shortDate(c.date))}</text>
          `;
        })
        .join('')}
    </svg>
  `;
}

// ==================== RENDERING ====================
function renderSocketFilters() {
  const wrap = $('socketGroup');
  if (!wrap) return;
  const distinct = [...new Set(state.catalog.map((c) => c.socket).filter((s) => s && s !== '—'))].sort((a, b) => {
    const ia = SOCKET_PRIORITY.indexOf(a);
    const ib = SOCKET_PRIORITY.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib) || a.localeCompare(b, 'en');
  });
  const allActive = state.selectedSockets.size === 0;
  wrap.innerHTML = [
    `<button type="button" class="pill pill-sm ${allActive ? 'active' : ''}" data-socket="all">すべて</button>`,
    ...distinct.map(
      (s) => `<button type="button" class="pill pill-sm ${state.selectedSockets.has(s) ? 'active' : ''}" data-socket="${esc(s)}">${esc(s)}</button>`
    )
  ].join('');
}

function renderCoreFilters() {
  const wrap = $('coreGroup');
  if (!wrap) return;
  const distinct = [...new Set(state.catalog.map((c) => c.cores).filter((v) => Number.isFinite(v)))].sort((a, b) => a - b);
  const allActive = state.selectedCores.size === 0;
  wrap.innerHTML = [
    `<button type="button" class="pill pill-sm ${allActive ? 'active' : ''}" data-cores="all">すべて</button>`,
    ...distinct.map(
      (v) => `<button type="button" class="pill pill-sm ${state.selectedCores.has(v) ? 'active' : ''}" data-cores="${v}">${v}コア</button>`
    )
  ].join('');
}

function renderShopFilters() {
  const wrap = $('shopFilterGroup');
  wrap.innerHTML = SHOPS_META.map((s) => {
    const active = state.enabledShops.has(s.id);
    const rate = state.pointRates[s.id] ?? s.defaultPointRate;
    return `
      <button type="button" class="pill shop-pill ${active ? 'active' : ''}" data-shop="${s.id}">
        <span>${esc(s.shortName)}</span>
        ${rate > 0 ? `<small>${rate}%</small>` : ''}
      </button>
    `;
  }).join('');
}

function renderDetailRowHtml(row) {
  const c = row.cpu;
  const matchedShopIds = new Set(row.offers.map((o) => o.shopId));
  const missingShops = SHOPS_META.filter((s) => s.id !== 'kakaku_other' && state.enabledShops.has(s.id) && !matchedShopIds.has(s.id));

  const offerRows =
    row.offers.length > 0
      ? row.offers
          .map((o, idx) => {
            const shopDispName = getOfferShopName(o);
            return `
              <tr class="${idx === 0 ? 'best-offer-row' : ''}">
                <td>
                  <span class="shop-name-plain">${esc(shopDispName)}</span>
                  ${idx === 0 ? '<span class="tag tag-atl" style="margin-left:6px;">最安</span>' : ''}
                  ${o.isSale ? '<span class="tag tag-sale" style="margin-left:4px;">SALE</span>' : ''}
                </td>
                <td><div class="offer-title" title="${esc(o.title)}">${esc(o.title)}</div></td>
                <td class="num-cell">${fmtYen(o.priceYen)}</td>
                <td style="color:var(--text-secondary);font-size:11px;">${esc(o.pointLabel)}</td>
                <td class="num-cell" style="color:var(--text);">${fmtYen(o.effPriceYen)}</td>
                <td style="font-size:11px;color:var(--text-muted);">${o.source === 'direct' ? '直接取得' : '価格.com経由'}</td>
                <td>
                  <a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer" class="offer-btn">販売ページ ${ICO_EXT}</a>
                </td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="7" style="padding:16px;color:var(--text-secondary);">選択中のショップで新品在庫の一致がありませんでした。下の各ショップ検索リンクから直接確認できます。</td></tr>`;

  const field = state.priceMode === 'eff' ? 'minEffPrice' : 'minTaxPrice';
  const histVals = row.histList.map((h) => h[field]).filter((v) => Number.isFinite(v));
  const minHist = histVals.length ? Math.min(...histVals) : row.activePrice;
  const maxHist = histVals.length ? Math.max(...histVals) : row.activePrice;

  return `
    <tr class="detail-row" data-detail-for="${esc(c.id)}">
      <td colspan="${TOTAL_TABLE_COLS}">
        <div class="detail-wrap">
          <div>
            <div class="detail-section-title">
              <span>${esc(c.name)} — ショップ別 新品価格（${state.priceMode === 'eff' ? '実質価格順' : '税込価格順'}）</span>
              ${
                row.kakakuLowest
                  ? `<a href="${esc(row.kakakuLowest.itemUrl)}" target="_blank" rel="noopener noreferrer" class="mini-link">価格.com最安: ${fmtYen(row.kakakuLowest.lowestPrice)} (${esc(row.kakakuLowest.lowestShop)})</a>`
                  : ''
              }
            </div>
            <div style="overflow-x:auto;">
              <table class="shop-offers-table">
                <thead>
                  <tr>
                    <th>ショップ</th>
                    <th>商品名</th>
                    <th>税込価格</th>
                    <th>ポイント還元</th>
                    <th>実質価格</th>
                    <th>取得元</th>
                    <th>リンク</th>
                  </tr>
                </thead>
                <tbody>${offerRows}</tbody>
              </table>
            </div>

            ${
              missingShops.length > 0
                ? `
                  <div class="fallback-shops">
                    <div class="fallback-label">未ヒット店舗で新品・在庫ありを直接検索</div>
                    <div class="fallback-links">
                      ${missingShops
                        .map(
                          (s) => `
                          <a href="${esc(s.searchUrl(c.searchQuery))}" target="_blank" rel="noopener noreferrer" class="fallback-link">
                            <span>${esc(s.name)}</span>
                            ${ICO_EXT}
                          </a>`
                        )
                        .join('')}
                    </div>
                  </div>
                `
                : ''
            }
          </div>

          <div class="chart-card">
            <div class="detail-section-title" style="margin-bottom:0;">
              <span>日別最安値推移（${state.priceMode === 'eff' ? '実質価格' : '税込価格'}）</span>
              <span style="font-size:11px;font-weight:400;color:var(--text-muted);">記録 ${row.histList.length}日</span>
            </div>
            <div class="chart-stats">
              <div class="chart-stat">
                <div class="chart-stat-label">最新最安</div>
                <div class="chart-stat-val">${fmtYen(row.activePrice)}</div>
              </div>
              <div class="chart-stat">
                <div class="chart-stat-label">記録最安</div>
                <div class="chart-stat-val" style="color:var(--down);">${fmtYen(minHist)}</div>
              </div>
              <div class="chart-stat">
                <div class="chart-stat-label">記録最高</div>
                <div class="chart-stat-val" style="color:var(--up);">${fmtYen(maxHist)}</div>
              </div>
            </div>
            ${buildHistorySvg(row.histList, state.priceMode)}
          </div>
        </div>
      </td>
    </tr>
  `;
}

function renderTable() {
  const rows = getFilteredRows();

  const benchMeta = getActiveBenchMeta();
  const maxBench = Math.max(
    1,
    ...state.catalog.map((c) => getBenchScoreForCpu(c, benchMeta) || 0)
  );

  const cospaVals = rows.map((r) => r.cospa).filter((v) => Number.isFinite(v)).sort((a, b) => b - a);
  const cospaHighThreshold = cospaVals[Math.min(5, Math.max(0, cospaVals.length - 1))] || Infinity;
  const cospaMidThreshold = cospaVals[Math.min(15, Math.max(0, cospaVals.length - 1))] || Infinity;

  // Update Summary Strip
  const kpiBaseRows = rows.some((r) => r.matchedFilter) ? rows.filter((r) => r.matchedFilter) : rows;
  const pricedRows = kpiBaseRows.filter((r) => r.activePrice !== null);
  $('kpiShown').textContent = kpiBaseRows.length;
  $('kpiPriced').textContent = pricedRows.length;
  $('kpiSaleCount').textContent = pricedRows.filter((r) => r.hasSale).length;
  $('kpiAtlCount').textContent = pricedRows.filter((r) => r.isAllTimeLow).length;
  const majorEnabledCount = MAJOR_SHOP_IDS.filter((id) => state.enabledShops.has(id)).length;
  const hasKakakuAll = state.enabledShops.has('kakaku_other');
  $('kpiActiveShops').innerHTML = hasKakakuAll
    ? `${majorEnabledCount}<span class="summary-unit">店＋価格.com全店</span>`
    : `${majorEnabledCount}<span class="summary-unit"> / ${MAJOR_SHOP_IDS.length} 店舗</span>`;
  $('kpiPriceModeDesc').textContent = state.priceMode === 'eff' ? '実質価格基準（ポイント込）' : '税込価格基準';

  const bestCospaRow = [...pricedRows].filter((r) => r.cospa).sort((a, b) => b.cospa - a.cospa)[0];
  if (bestCospaRow) {
    const c = bestCospaRow.cpu;
    const genShort = splitGeneration(c.generation).main;
    const specBadge = `<span class="summary-spec-tag">${esc(genShort)} / ${esc(c.socket)}</span>`;
    $('kpiBestValueName').innerHTML = `<a href="${esc(bestCospaRow.primaryUrl)}" target="_blank" rel="noopener noreferrer" class="summary-best-link" title="${esc(c.name)}">${esc(c.name)}</a>${specBadge}`;
    $('kpiBestValueMeta').textContent = `${fmtYen(bestCospaRow.activePrice)}（${getOfferShopName(bestCospaRow.bestOffer)}） / コスパ ${fmtNum(bestCospaRow.cospa, 1)}`;
  } else {
    $('kpiBestValueName').textContent = '—';
    $('kpiBestValueMeta').textContent = '在庫ありデータなし';
  }

  // Mobile active-filter badge count
  const activeFilterCount =
    state.selectedVendors.size +
    state.selectedSeries.size +
    (state.budgetMin > 0 || state.budgetMax > 0 ? 1 : 0) +
    state.selectedSockets.size +
    state.selectedCores.size +
    (state.igpuFilter !== 'all' ? 1 : 0) +
    (state.inStockOnly ? 1 : 0) +
    (state.enabledShops.size < SHOPS_META.length ? 1 : 0);
  const mfBadge = $('mobileActiveFilterBadge');
  if (mfBadge) {
    if (activeFilterCount > 0) {
      mfBadge.textContent = `${activeFilterCount}`;
      mfBadge.classList.remove('hidden');
    } else {
      mfBadge.classList.add('hidden');
    }
  }

  const pinnedCount = rows.filter((r) => r.isPinned).length;
  const pinnedStatusWrap = $('pinnedStatusWrap');
  if (pinnedCount > 0) {
    pinnedStatusWrap.classList.remove('hidden');
    $('pinnedCountText').textContent = `行固定: ${pinnedCount}機種`;
  } else {
    pinnedStatusWrap.classList.add('hidden');
  }

  const pinnedColsStatusWrap = $('pinnedColsStatusWrap');
  if (pinnedColsStatusWrap) {
    if (state.pinnedCols.length > 0) {
      pinnedColsStatusWrap.classList.remove('hidden');
      $('pinnedColsCountText').textContent = `列固定: ${state.pinnedCols.length}列`;
    } else {
      pinnedColsStatusWrap.classList.add('hidden');
    }
  }

  $('tableCountText').textContent = `${rows.length} 機種（在庫あり ${rows.filter((r) => r.activePrice !== null).length}）`;

  // Compute ordered data columns: pinned horizontal columns first (right after CPU名称), then unpinned
  const pinnedColSet = new Set(state.pinnedCols);
  const orderedCols = [
    ...state.pinnedCols.map((k) => DATA_COLUMNS.find((c) => c.key === k)).filter(Boolean),
    ...DATA_COLUMNS.filter((c) => !pinnedColSet.has(c.key))
  ];
  const lastPinnedColKey = state.pinnedCols.length > 0 ? state.pinnedCols[state.pinnedCols.length - 1] : null;

  const colLabel = (key) => {
    switch (key) {
      case 'gen': return '世代';
      case 'bench': return benchMeta.label;
      case 'price': return state.priceMode === 'eff' ? '実質最安' : '税込最安';
      case 'cospa': return 'コスパ';
      case 'socket': return 'ソケット';
      case 'cores': return 'コア/スレッド';
      case 'clock': return 'クロック';
      case 'l3': return 'L3';
      case 'tdp': return 'TDP';
      case 'igpu': return '内蔵GPU';
      case 'eff': return '電力効率';
      default: return key;
    }
  };

  // Dynamic table header with horizontal column pin buttons
  const thead = $('cpuTableHead');
  if (thead) {
    const sortClass = (key) => (state.sortBy === key ? (state.sortDir === 'asc' ? 'sorted-asc' : 'sorted-desc') : '');
    const sortInd = (key) => (state.sortBy === key ? (state.sortDir === 'asc' ? '▲' : '▼') : '');
    const nameEdgeClass = state.pinnedCols.length === 0 ? 'sticky-edge' : '';
    thead.innerHTML = `
      <tr>
        <th class="col-pin" title="最上位に行固定（絞り込み中も常時表示）">固定</th>
        <th class="col-compare" title="チェックした機種を並べて比較">比較</th>
        <th class="col-name sticky-col ${nameEdgeClass} sortable ${sortClass('name')}" data-sort="name">CPU名称 <span class="sort-ind">${sortInd('name')}</span></th>
        ${orderedCols
          .map((col) => {
            const isColPinned = pinnedColSet.has(col.key);
            const edgeCls = col.key === lastPinnedColKey ? 'sticky-edge' : '';
            return `
              <th class="${col.thClass} ${isColPinned ? 'sticky-data-col col-pinned' : ''} ${edgeCls} sortable ${sortClass(col.key)}" data-sort="${col.key}" data-col-key="${col.key}" ${col.title ? `title="${esc(col.title)}"` : ''}>
                <span class="th-inner">
                  <span>${esc(colLabel(col.key))}</span>
                  <span class="sort-ind">${sortInd(col.key)}</span>
                  <button type="button" class="col-pin-btn ${isColPinned ? 'active' : ''}" data-col-pin="${col.key}" title="${isColPinned ? 'この列の固定を解除' : 'この列をCPU名の右に固定（横スクロール時に便利）'}" aria-label="${esc(colLabel(col.key))}列を固定">${ICO_PIN(isColPinned)}</button>
                </span>
              </th>
            `;
          })
          .join('')}
        <th class="col-expand">店舗一覧</th>
      </tr>
    `;
  }

  const tbody = $('cpuTableBody');
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${TOTAL_TABLE_COLS}" class="empty-cell">該当するCPUがありません。絞り込み条件を変更するか「リセット」を押してください。</td></tr>`;
    syncStickyColumnOffsets();
    return;
  }

  const htmlParts = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const c = r.cpu;
    const isPinned = r.isPinned;
    const isLastPinned = isPinned && (i === rows.length - 1 || !rows[i + 1].isPinned);
    const isCompared = state.compareCpuIds.includes(c.id);
    const isExpanded = state.expandedCpuIds.has(c.id);
    const barPct = r.benchScore ? Math.max(3, Math.min(100, (r.benchScore / maxBench) * 100)) : 0;

    let diffHtml = '';
    if (r.prevDayDiff !== null && r.prevDayDiff !== 0) {
      const cls = r.prevDayDiff < 0 ? 'down' : 'up';
      const arrow = r.prevDayDiff < 0 ? '▼' : '▲';
      diffHtml = `<span class="price-diff ${cls}">${arrow}${fmtYen(Math.abs(r.prevDayDiff))}</span>`;
    }

    let priceHtml;
    if (r.bestOffer) {
      const altText =
        state.priceMode === 'eff'
          ? `税込 ${fmtYen(r.bestOffer.priceYen)} / pt -${fmtYen(r.bestOffer.pointYen)}`
          : r.bestOffer.pointYen > 0
          ? `実質 ${fmtYen(r.bestOffer.effPriceYen)} (pt -${fmtYen(r.bestOffer.pointYen)})`
          : '';
      priceHtml = `
        <div class="price-main-row">
          <span class="price-amount">${fmtYen(r.activePrice)}</span>
          ${diffHtml}
        </div>
        <div class="price-meta-row">
          <span class="shop-name-plain">${esc(getOfferShopName(r.bestOffer, true))}</span>
          ${r.bestOffer.isSale ? '<span class="tag tag-sale">SALE</span>' : ''}
          ${r.isAllTimeLow ? '<span class="tag tag-atl">過去最安</span>' : ''}
        </div>
        ${altText ? `<div class="price-alt-note">${esc(altText)}</div>` : ''}
      `;
    } else if (r.kakakuLowest) {
      priceHtml = `
        <div class="price-main-row">
          <span class="price-amount no-stock">11店外 ${fmtYen(r.kakakuLowest.lowestPrice)}</span>
        </div>
        <div class="price-alt-note">${esc(r.kakakuLowest.lowestShop)}（参考）</div>
      `;
    } else {
      priceHtml = `
        <div class="price-main-row"><span class="price-amount no-stock">新品在庫なし</span></div>
        ${c.refPriceYen ? `<div class="price-alt-note">参考 ${fmtYen(c.refPriceYen)}</div>` : ''}
      `;
    }

    let cospaHtml = '<span style="color:var(--text-muted);">—</span>';
    if (r.cospa !== null) {
      const cls = r.cospa >= cospaHighThreshold ? 'tier-high' : r.cospa >= cospaMidThreshold ? 'tier-mid' : '';
      cospaHtml = `<span class="cospa-val ${cls}">${fmtNum(r.cospa, 1)}</span>`;
    }

    const genParts = splitGeneration(c.generation);

    const renderDataCell = (colKey) => {
      const isColPinned = pinnedColSet.has(colKey);
      const pinClasses = `${isColPinned ? 'sticky-data-col col-pinned' : ''} ${colKey === lastPinnedColKey ? 'sticky-edge' : ''}`.trim();
      const attr = `data-col-key="${colKey}"`;
      switch (colKey) {
        case 'gen':
          return `<td class="gen-cell ${pinClasses}" ${attr} title="${esc(c.generation)}"><div class="gen-main">${esc(genParts.main)}</div>${genParts.sub ? `<div class="gen-sub">${esc(genParts.sub)}</div>` : ''}</td>`;
        case 'bench': {
          let subScore = '';
          if (state.benchVer === 'pm') {
            if (Number.isFinite(c.bench?.cbm)) {
              const sPart = Number.isFinite(c.bench?.cbs) ? ` / S ${fmtNum(c.bench.cbs)}` : '';
              subScore = `<div class="bench-sub-score">CB R23: ${fmtNum(c.bench.cbm)}${sPart}</div>`;
            } else if (Number.isFinite(c.bench?.cb24m)) {
              const sPart = Number.isFinite(c.bench?.cb24s) ? ` / S ${fmtNum(c.bench.cb24s)}` : '';
              subScore = `<div class="bench-sub-score">CB 2024: ${fmtNum(c.bench.cb24m)}${sPart}</div>`;
            }
          } else if (benchMeta.isCombined && Number.isFinite(c.bench?.[benchMeta.mKey]) && Number.isFinite(c.bench?.[benchMeta.sKey])) {
            subScore = `<div class="bench-sub-score">M ${fmtNum(c.bench[benchMeta.mKey])} / S ${fmtNum(c.bench[benchMeta.sKey])}</div>`;
          } else {
            const altVal = benchMeta.altKey ? c.bench?.[benchMeta.altKey] : null;
            if (Number.isFinite(altVal)) {
              subScore = `<div class="bench-sub-score">${benchMeta.altPrefix} ${fmtNum(altVal)}</div>`;
            }
          }
          return `<td class="bench-cell ${pinClasses}" ${attr}>${
            r.benchScore
              ? `<div class="bench-inline"><span class="bench-score-num">${fmtNum(r.benchScore)}</span><div class="bench-bar-track"><div class="bench-bar-fill ${c.vendor}" style="width:${barPct.toFixed(1)}%"></div></div></div>${subScore}`
              : '<span style="color:var(--text-muted);">—</span>'
          }</td>`;
        }
        case 'price':
          return `<td class="price-cell ${pinClasses}" ${attr}>${priceHtml}</td>`;
        case 'cospa':
          return `<td class="${pinClasses}" ${attr}>${cospaHtml}</td>`;
        case 'socket':
          return `<td class="${pinClasses}" ${attr}>${c.socket ? `<span class="socket-badge">${esc(c.socket)}</span>` : '—'}</td>`;
        case 'cores':
          return `<td class="num-cell ${pinClasses}" ${attr}>${Number.isFinite(c.cores) ? `${c.cores}C / ${c.threads || c.cores}T` : '—'}</td>`;
        case 'clock':
          return `<td class="num-cell ${pinClasses}" ${attr}>${c.clockStr ? esc(c.clockStr) : '—'}</td>`;
        case 'l3':
          return `<td class="num-cell ${pinClasses}" ${attr}>${Number.isFinite(c.l3Mb) ? `${c.l3Mb}MB` : '—'}</td>`;
        case 'tdp':
          return `<td class="num-cell ${pinClasses}" ${attr}>${Number.isFinite(c.tdpW) ? `${c.tdpW}W` : '—'}</td>`;
        case 'igpu':
          return `<td class="${pinClasses}" ${attr}>${c.igpu ? '<span class="igpu-yes">あり</span>' : '<span class="igpu-no">なし</span>'}</td>`;
        case 'eff':
          return `<td class="num-cell ${pinClasses}" ${attr}>${r.eff ? fmtNum(r.eff, 1) : '—'}</td>`;
        default:
          return '<td>—</td>';
      }
    };

    const rowClasses = [
      'cpu-row',
      isPinned ? 'is-pinned' : '',
      isLastPinned ? 'is-pinned-last' : '',
      isCompared ? 'is-compared' : ''
    ]
      .filter(Boolean)
      .join(' ');

    const nameEdgeClass = state.pinnedCols.length === 0 ? 'sticky-edge' : '';

    htmlParts.push(`
      <tr class="${rowClasses}" data-cpu-id="${esc(c.id)}">
        <td class="col-pin">
          <button type="button" class="row-pin-btn ${isPinned ? 'active' : ''}" data-row-pin="${esc(c.id)}" title="${isPinned ? 'ピン固定を解除' : '最上位に固定（絞り込み中も常時表示）'}" aria-label="${esc(c.name)}を最上位に固定">${ICO_PIN(isPinned)}</button>
        </td>
        <td class="col-compare">
          <input type="checkbox" class="pin-checkbox" data-compare="${esc(c.id)}" ${isCompared ? 'checked' : ''} aria-label="${esc(c.name)}を比較に追加" />
        </td>
        <td class="sticky-col ${nameEdgeClass}">
          <div class="cpu-name-cell">
            <span class="vendor-bar ${c.vendor}"></span>
            <div class="cpu-link-wrap">
              <div class="cpu-name-line">
                <a href="${esc(r.primaryUrl)}" target="_blank" rel="noopener noreferrer" class="cpu-name-link" title="${esc(r.bestOffer ? `${r.bestOffer.title} (${r.primaryUrlLabel})` : r.primaryUrlLabel)}">
                  <span>${esc(c.name)}</span>
                  ${ICO_EXT}
                </a>
                ${isPinned ? `<span class="tag tag-pin">${r.matchedFilter ? '固定' : '固定・条件外'}</span>` : ''}
              </div>
              <span class="cpu-link-sub">${esc(r.primaryUrlLabel)}</span>
            </div>
          </div>
        </td>
        ${orderedCols.map((col) => renderDataCell(col.key)).join('')}
        <td>
          <button type="button" class="expand-btn ${isExpanded ? 'open' : ''}" data-expand="${esc(c.id)}">
            <span>${r.allShopOffersCount > 0 ? `${r.allShopOffersCount}店` : '検索'}</span>
            ${ICO_CHEVRON(isExpanded)}
          </button>
        </td>
      </tr>
    `);

    if (isExpanded) {
      htmlParts.push(renderDetailRowHtml(r));
    }
  }

  tbody.innerHTML = htmlParts.join('');
  syncStickyColumnOffsets();
}

// Compute exact left offsets for horizontally pinned columns right beside sticky CPU名称
// and sync expanded detail viewport width to exact .table-scroll clientWidth
function syncStickyColumnOffsets() {
  const table = $('cpuTable');
  if (!table) return;
  const scroller = table.closest('.table-scroll');
  if (scroller && scroller.clientWidth > 0) {
    scroller.style.setProperty('--table-viewport-w', `${scroller.clientWidth}px`);
  }
  const nameTh = table.querySelector('thead th.col-name');
  if (!nameTh) return;
  let offset = Math.round(nameTh.getBoundingClientRect().width);
  for (const key of state.pinnedCols) {
    const th = table.querySelector(`thead th[data-col-key="${key}"]`);
    if (!th) continue;
    const leftVal = `${offset}px`;
    th.style.left = leftVal;
    table.querySelectorAll(`tbody td[data-col-key="${key}"]`).forEach((td) => {
      td.style.left = leftVal;
    });
    offset += Math.round(th.getBoundingClientRect().width);
  }
}

function renderCompareDock() {
  const dock = $('compareDock');
  if (state.compareCpuIds.length === 0) {
    dock.classList.add('hidden');
    return;
  }
  dock.classList.remove('hidden');
  $('compareDockItems').innerHTML = state.compareCpuIds
    .map((id) => {
      const c = state.catalog.find((x) => x.id === id);
      if (!c) return '';
      return `
        <span class="dock-chip">
          <span>${esc(c.name)}</span>
          <button type="button" data-uncompare="${esc(id)}" aria-label="${esc(c.name)}を比較から解除">${ICO_CLOSE}</button>
        </span>
      `;
    })
    .join('');

  const btn = $('openCompareModalBtn');
  btn.disabled = state.compareCpuIds.length < 2;
  btn.textContent = `並べて比較 (${state.compareCpuIds.length}機種)`;
}

function openCompareModal() {
  const rows = state.compareCpuIds
    .map((id) => state.catalog.find((c) => c.id === id))
    .filter(Boolean)
    .map(computeCpuRow);

  if (rows.length < 2) return;

  const benchMeta = getActiveBenchMeta();
  const bestPrice = Math.min(...rows.map((r) => r.activePrice ?? Infinity));
  const bestCospa = Math.max(...rows.map((r) => r.cospa || 0));
  const bestCores = Math.max(...rows.map((r) => r.cpu.cores || 0));
  const bestClock = Math.max(...rows.map((r) => r.cpu.maxClockGhz || 0));
  const bestL3 = Math.max(...rows.map((r) => r.cpu.l3Mb || 0));
  const bestEff = Math.max(...rows.map((r) => r.eff || 0));
  const minTdp = Math.min(...rows.map((r) => r.cpu.tdpW ?? Infinity));

  const benchBarRow = (label, valFn, alwaysShow = false) => {
    const vals = rows.map((r) => (typeof valFn === 'function' ? valFn(r) : r.cpu.bench?.[valFn]));
    const maxVal = Math.max(...vals.map((v) => v || 0));
    if (!alwaysShow && maxVal <= 0) return '';
    return `
    <tr>
      <th>${label}</th>
      ${rows
        .map((r, idx) => {
          const val = vals[idx];
          const pct = val && maxVal ? Math.round((val / maxVal) * 100) : 0;
          return `
            <td class="${val === maxVal && maxVal > 0 ? 'compare-best' : ''}">
              ${
                val
                  ? `
                  <div class="compare-bar-wrap">
                    <div class="compare-bar-meta">
                      <span>${fmtNum(val)}</span>
                      <span style="color:var(--text-muted);">${pct}%</span>
                    </div>
                    <div class="bench-bar-track">
                      <div class="bench-bar-fill ${r.cpu.vendor}" style="width:${pct}%"></div>
                    </div>
                  </div>
                  `
                  : '—'
              }
            </td>
          `;
        })
        .join('')}
    </tr>
  `;
  };

  $('compareModalBody').innerHTML = `
    <div style="overflow-x:auto;">
      <table class="compare-grid">
        <thead>
          <tr>
            <th>項目</th>
            ${rows
              .map(
                (r) => `
                <th>
                  <a href="${esc(r.primaryUrl)}" target="_blank" rel="noopener noreferrer" class="cpu-name-link">
                    <span>${esc(r.cpu.name)}</span>
                    ${ICO_EXT}
                  </a>
                </th>
              `
              )
              .join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>${state.priceMode === 'eff' ? '実質最安' : '税込最安'}</th>
            ${rows
              .map(
                (r) => `
                <td class="${r.activePrice === bestPrice ? 'compare-best' : ''}">
                  <div style="font-size:15px;font-weight:600;">${fmtYen(r.activePrice)}</div>
                  <div style="font-size:11px;color:var(--text-muted);">${r.bestOffer ? esc(getOfferShopName(r.bestOffer)) : '在庫なし'}</div>
                </td>
              `
              )
              .join('')}
          </tr>
          <tr>
            <th>コスパ（${esc(benchMeta.label)}）</th>
            ${rows.map((r) => `<td class="${r.cospa && r.cospa === bestCospa ? 'compare-best' : ''}">${r.cospa ? fmtNum(r.cospa, 1) : '—'}</td>`).join('')}
          </tr>
          <tr>
            <th>世代</th>
            ${rows.map((r) => `<td>${esc(r.cpu.generation || '—')}</td>`).join('')}
          </tr>
          ${benchBarRow('PassMark (メイン)', 'pm', true)}
          ${benchBarRow('Cinebench R23 総合', (r) => getCombinedScore(r.cpu.bench, 'cbm', 'cbs'), true)}
          ${benchBarRow('Cinebench R23 マルチ', 'cbm', true)}
          ${benchBarRow('Cinebench R23 シングル', 'cbs', true)}
          ${benchBarRow('Cinebench 2024 総合', (r) => getCombinedScore(r.cpu.bench, 'cb24m', 'cb24s'))}
          ${benchBarRow('Cinebench 2024 マルチ', 'cb24m')}
          ${benchBarRow('Cinebench 2024 シングル', 'cb24s')}
          ${benchBarRow('Cinebench R20 総合', (r) => getCombinedScore(r.cpu.bench, 'cb20m', 'cb20s'))}
          ${benchBarRow('Cinebench R20 マルチ', 'cb20m')}
          ${benchBarRow('Cinebench R20 シングル', 'cb20s')}
          ${benchBarRow('Cinebench R15 総合', (r) => getCombinedScore(r.cpu.bench, 'cb15m', 'cb15s'))}
          ${benchBarRow('Cinebench R15 マルチ', 'cb15m')}
          ${benchBarRow('Cinebench R15 シングル', 'cb15s')}
          <tr>
            <th>ソケット</th>
            ${rows.map((r) => `<td><span class="socket-badge">${esc(r.cpu.socket || '—')}</span></td>`).join('')}
          </tr>
          <tr>
            <th>コア / スレッド</th>
            ${rows.map((r) => `<td class="${r.cpu.cores === bestCores ? 'compare-best' : ''}">${r.cpu.cores ? `${r.cpu.cores}C / ${r.cpu.threads || r.cpu.cores}T` : '—'}</td>`).join('')}
          </tr>
          <tr>
            <th>クロック</th>
            ${rows.map((r) => `<td class="${r.cpu.maxClockGhz === bestClock && bestClock > 0 ? 'compare-best' : ''}">${esc(r.cpu.clockStr || '—')}</td>`).join('')}
          </tr>
          <tr>
            <th>L3キャッシュ</th>
            ${rows.map((r) => `<td class="${r.cpu.l3Mb === bestL3 && bestL3 > 0 ? 'compare-best' : ''}">${Number.isFinite(r.cpu.l3Mb) ? `${r.cpu.l3Mb}MB` : '—'}</td>`).join('')}
          </tr>
          <tr>
            <th>TDP</th>
            ${rows.map((r) => `<td class="${r.cpu.tdpW === minTdp ? 'compare-best' : ''}">${Number.isFinite(r.cpu.tdpW) ? `${r.cpu.tdpW}W` : '—'}</td>`).join('')}
          </tr>
          <tr>
            <th>内蔵GPU</th>
            ${rows.map((r) => `<td>${r.cpu.igpu ? '<span class="igpu-yes">あり</span>' : '<span class="igpu-no">なし</span>'}</td>`).join('')}
          </tr>
          <tr>
            <th>電力効率</th>
            ${rows.map((r) => `<td class="${r.eff && r.eff === bestEff ? 'compare-best' : ''}">${r.eff ? fmtNum(r.eff, 1) : '—'}</td>`).join('')}
          </tr>
        </tbody>
      </table>
    </div>
  `;

  $('compareModal').classList.remove('hidden');
}

function openPointsModal() {
  $('pointRateList').innerHTML = SHOPS_META.filter((s) => s.id !== 'kakaku_other').map((s) => {
    const val = state.pointRates[s.id] ?? s.defaultPointRate;
    return `
      <div class="point-rate-row">
        <div class="point-rate-name">${esc(s.name)}</div>
        <div class="point-rate-input-wrap">
          <input type="number" class="point-rate-input" data-rate-shop="${s.id}" min="0" max="50" step="0.5" value="${val}" />
          <span>%</span>
        </div>
      </div>
    `;
  }).join('');
  $('pointsModal').classList.remove('hidden');
}

// ==================== STATUS & DATA LOADING ====================
function updateStatusUI({ isUpdating = false, progress = null, error = null }) {
  const dot = $('statusDot');
  const txt = $('statusText');
  const track = $('progressTrack');
  const fill = $('progressFill');
  const btn = $('refreshBtn');
  const btnIcon = btn.querySelector('.refresh-icon');
  const btnText = $('refreshBtnText');

  dot.classList.remove('updating', 'error');

  if (state.mode === 'static') {
    $('sourceModeBadge').textContent = '1日2回自動更新';
    btn.classList.add('hidden');
  } else {
    $('sourceModeBadge').textContent = 'ローカル実行';
    btn.classList.remove('hidden');
  }

  if (state.latest?.date) {
    const tStr = state.latest.updatedAt
      ? new Date(state.latest.updatedAt).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
      : '';
    $('lastUpdatedBadge').textContent = `${state.latest.date} ${tStr} 更新`;
  } else {
    $('lastUpdatedBadge').textContent = '未取得';
  }

  if (isUpdating) {
    dot.classList.add('updating');
    track.classList.remove('hidden');
    fill.style.width = `${Math.max(8, progress?.percent || 10)}%`;
    txt.textContent = progress?.message || '11ショップから価格を取得中...';
    btn.disabled = true;
    btnIcon.classList.add('spinning');
    btnText.textContent = '取得中...';
  } else if (error) {
    dot.classList.add('error');
    track.classList.add('hidden');
    txt.textContent = `取得エラー: ${error}`;
    btn.disabled = false;
    btnIcon.classList.remove('spinning');
    btnText.textContent = '再試行';
  } else {
    track.classList.add('hidden');
    const matched = state.latest?.totalOffersMatched || 0;
    const cpuCnt = state.latest?.cpusWithPrices || 0;
    txt.textContent = state.latest
      ? `${cpuCnt}機種 / ${matched}件の新品在庫を集計済`
      : '「価格を更新」で11ショップから当日価格を取得できます';
    btn.disabled = false;
    btnIcon.classList.remove('spinning');
    btnText.textContent = '価格を更新';
  }
}

function startPollingStatus() {
  if (state.pollTimer) clearInterval(state.pollTimer);
  state.pollTimer = setInterval(async () => {
    try {
      const res = await fetch('/api/status', { cache: 'no-store' });
      if (!res.ok) return;
      const st = await res.json();
      updateStatusUI({ isUpdating: st.isUpdating, progress: st.progress, error: st.lastError });
      if (!st.isUpdating) {
        clearInterval(state.pollTimer);
        state.pollTimer = null;
        await loadBootstrap(false);
      }
    } catch {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }, 1400);
}

async function loadBootstrap(allowAutoTrigger = true) {
  const isLocalHost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';

  if (isLocalHost) {
    try {
      const res = await fetch(`/api/bootstrap?auto=${allowAutoTrigger ? '1' : '0'}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('API unavailable');
      const data = await res.json();
      state.mode = 'local-server';
      state.today = data.today;
      state.catalog = data.catalog?.cpus || [];
      state.latest = data.latest || null;
      state.history = data.history || { byCpu: {} };

      renderSocketFilters();
      renderCoreFilters();
      renderShopFilters();
      renderTable();
      renderCompareDock();
      updateStatusUI({ isUpdating: data.isUpdating, progress: data.progress, error: data.lastError });

      if (data.isUpdating) {
        startPollingStatus();
      }
      return;
    } catch {
      // fall through to static JSON mode
    }
  }

  // Static hosting mode (Cloudflare Pages / GitHub Pages)
  state.mode = 'static';
  const cb = Date.now();
  const [cat, latest, hist] = await Promise.all([
    fetch(`./data/cpus.json?t=${cb}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { cpus: [] })),
    fetch(`./data/prices_latest.json?t=${cb}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch(`./data/history.json?t=${cb}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { byCpu: {} })).catch(() => ({ byCpu: {} }))
  ]);
  state.catalog = cat.cpus || [];
  state.latest = latest;
  state.history = hist || { byCpu: {} };
  renderSocketFilters();
  renderCoreFilters();
  renderShopFilters();
  renderTable();
  renderCompareDock();
  updateStatusUI({ isUpdating: false });
}

// ==================== EVENT WIRING ====================
function bindEvents() {
  const mobileToggleBtn = $('mobileFilterToggleBtn');
  if (mobileToggleBtn) {
    mobileToggleBtn.addEventListener('click', () => {
      const wrap = $('advancedFiltersWrap');
      const isOpen = wrap.classList.toggle('open');
      mobileToggleBtn.setAttribute('aria-expanded', String(isOpen));
      $('mobileFilterArrow').classList.toggle('rotated', isOpen);
    });
  }

  $('modeTaxBtn').addEventListener('click', () => {
    state.priceMode = 'tax';
    $('modeTaxBtn').classList.add('active');
    $('modeEffBtn').classList.remove('active');
    renderTable();
  });

  $('modeEffBtn').addEventListener('click', () => {
    state.priceMode = 'eff';
    $('modeEffBtn').classList.add('active');
    $('modeTaxBtn').classList.remove('active');
    renderTable();
  });

  $('refreshBtn').addEventListener('click', async () => {
    try {
      updateStatusUI({ isUpdating: true, progress: { percent: 5, message: '最新価格の取得を開始しています...' } });
      await fetch('/api/refresh', { method: 'POST' });
      startPollingStatus();
    } catch (e) {
      updateStatusUI({ isUpdating: false, error: e.message });
    }
  });

  const syncScopeToggleState = () => {
    const scopeGroup = $('cbScopeGroup');
    if (!scopeGroup) return;
    const isPm = state.benchVer === 'pm';
    scopeGroup.classList.toggle('is-disabled', isPm);
  };

  $('benchGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-bench-ver]');
    if (!btn) return;
    state.benchVer = btn.dataset.benchVer;
    $('benchGroup').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
    syncScopeToggleState();
    renderTable();
  });

  $('cbScopeGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-scope]');
    if (!btn || state.benchVer === 'pm') return;
    state.benchScope = btn.dataset.scope;
    $('cbScopeGroup').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
    renderTable();
  });

  document.querySelector('.series-groups').addEventListener('click', (e) => {
    const vBtn = e.target.closest('button[data-vendor]');
    if (vBtn) {
      const v = vBtn.dataset.vendor;
      if (state.selectedVendors.has(v)) {
        state.selectedVendors.delete(v);
        vBtn.classList.remove('active');
      } else {
        state.selectedVendors.add(v);
        vBtn.classList.add('active');
      }
      renderTable();
      return;
    }

    const btn = e.target.closest('button[data-series]');
    if (!btn) return;
    const s = btn.dataset.series;
    if (state.selectedSeries.has(s)) {
      state.selectedSeries.delete(s);
      btn.classList.remove('active');
    } else {
      state.selectedSeries.add(s);
      btn.classList.add('active');
    }
    renderTable();
  });

  $('inStockOnlyCheck').addEventListener('change', (e) => {
    state.inStockOnly = e.target.checked;
    renderTable();
  });

  const syncBudgetUI = (minVal, maxVal, updateInputs = true) => {
    const parsedMin = Math.max(0, parseInt(minVal, 10) || 0);
    const parsedMax = Math.max(0, parseInt(maxVal, 10) || 0);
    state.budgetMin = parsedMin;
    state.budgetMax = parsedMax;

    if (updateInputs) {
      $('budgetMinInput').value = parsedMin > 0 ? String(parsedMin) : '';
      $('budgetMaxInput').value = parsedMax > 0 ? String(parsedMax) : '';
    }

    if (parsedMin > 0 && parsedMax > 0) {
      $('budgetReadout').textContent = `${fmtYen(parsedMin)} 〜 ${fmtYen(parsedMax)}`;
    } else if (parsedMin > 0) {
      $('budgetReadout').textContent = `${fmtYen(parsedMin)} 以上`;
    } else if (parsedMax > 0) {
      $('budgetReadout').textContent = `${fmtYen(parsedMax)} 以下`;
    } else {
      $('budgetReadout').textContent = '指定なし';
    }

    $('budgetPresetGroup').querySelectorAll('button').forEach((b) => {
      const bm = Number(b.dataset.min) || 0;
      const bx = Number(b.dataset.max) || 0;
      b.classList.toggle('active', bm === parsedMin && bx === parsedMax);
    });
    renderTable();
  };

  $('budgetPresetGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-min]');
    if (!btn) return;
    syncBudgetUI(btn.dataset.min, btn.dataset.max, true);
  });

  $('budgetMinInput').addEventListener('input', (e) => {
    syncBudgetUI(e.target.value, $('budgetMaxInput').value, false);
  });

  $('budgetMaxInput').addEventListener('input', (e) => {
    syncBudgetUI($('budgetMinInput').value, e.target.value, false);
  });

  $('socketGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-socket]');
    if (!btn) return;
    const raw = btn.dataset.socket;
    if (raw === 'all') {
      state.selectedSockets.clear();
    } else {
      if (state.selectedSockets.has(raw)) state.selectedSockets.delete(raw);
      else state.selectedSockets.add(raw);
    }
    renderSocketFilters();
    renderTable();
  });

  $('coreGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cores]');
    if (!btn) return;
    const raw = btn.dataset.cores;
    if (raw === 'all') {
      state.selectedCores.clear();
    } else {
      const v = parseInt(raw, 10);
      if (state.selectedCores.has(v)) state.selectedCores.delete(v);
      else state.selectedCores.add(v);
    }
    renderCoreFilters();
    renderTable();
  });

  $('igpuGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-igpu]');
    if (!btn) return;
    state.igpuFilter = btn.dataset.igpu;
    $('igpuGroup').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
    renderTable();
  });

  $('shopFilterGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-shop]');
    if (!btn) return;
    const id = btn.dataset.shop;
    if (state.enabledShops.has(id)) {
      if (state.enabledShops.size === 1) return;
      state.enabledShops.delete(id);
    } else {
      state.enabledShops.add(id);
    }
    renderShopFilters();
    renderTable();
  });

  $('shopsAllOnBtn').addEventListener('click', () => {
    state.enabledShops = new Set(SHOPS_META.map((s) => s.id));
    renderShopFilters();
    renderTable();
  });

  const shopsMajor11Btn = $('shopsMajor11Btn');
  if (shopsMajor11Btn) {
    shopsMajor11Btn.addEventListener('click', () => {
      state.enabledShops = new Set(MAJOR_SHOP_IDS);
      renderShopFilters();
      renderTable();
    });
  }

  $('shopsPcSpecialtyBtn').addEventListener('click', () => {
    state.enabledShops = new Set(SHOPS_META.filter((s) => s.group === 'pc').map((s) => s.id));
    renderShopFilters();
    renderTable();
  });

  $('shopsMassRetailBtn').addEventListener('click', () => {
    state.enabledShops = new Set(SHOPS_META.filter((s) => s.group === 'mass').map((s) => s.id));
    renderShopFilters();
    renderTable();
  });

  $('searchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderTable();
  });

  $('clearFiltersBtn').addEventListener('click', () => {
    state.selectedVendors.clear();
    state.selectedSeries.clear();
    state.searchQuery = '';
    state.budgetMin = 0;
    state.budgetMax = 0;
    state.selectedSockets.clear();
    state.selectedCores.clear();
    state.igpuFilter = 'all';
    state.inStockOnly = false;
    state.enabledShops = new Set(SHOPS_META.map((s) => s.id));
    $('searchInput').value = '';
    $('inStockOnlyCheck').checked = false;
    document.querySelectorAll('.series-groups button[data-vendor]').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.series-groups button[data-series]').forEach((b) => b.classList.remove('active'));
    $('igpuGroup').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.igpu === 'all'));
    renderSocketFilters();
    renderCoreFilters();
    syncBudgetUI(0, 0, true);
    renderShopFilters();
    renderTable();
  });

  // Suppress stale hover highlight & stray focus ring when rows shift under a stationary cursor
  const clearPostClickArtifacts = (targetEl) => {
    if (targetEl && typeof targetEl.blur === 'function') targetEl.blur();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const tbl = $('cpuTable');
    if (tbl) {
      tbl.classList.add('suppress-hover');
      window.addEventListener(
        'pointermove',
        () => tbl.classList.remove('suppress-hover'),
        { once: true, passive: true }
      );
    }
  };

  // Table column sorting & horizontal column pinning
  document.querySelector('#cpuTable thead').addEventListener('click', (e) => {
    const colPinBtn = e.target.closest('button[data-col-pin]');
    if (colPinBtn) {
      e.stopPropagation();
      const key = colPinBtn.dataset.colPin;
      if (state.pinnedCols.includes(key)) {
        state.pinnedCols = state.pinnedCols.filter((k) => k !== key);
      } else {
        state.pinnedCols.push(key);
      }
      savePinnedCols();
      renderTable();
      clearPostClickArtifacts(colPinBtn);
      return;
    }

    const th = e.target.closest('th.sortable');
    if (!th) return;
    const key = th.dataset.sort;
    if (state.sortBy === key) {
      state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
    } else {
      state.sortBy = key;
      state.sortDir = key === 'price' || key === 'tdp' || key === 'name' || key === 'socket' ? 'asc' : 'desc';
    }
    renderTable();
  });

  const clearAllColPinsBtn = $('clearAllColPinsBtn');
  if (clearAllColPinsBtn) {
    clearAllColPinsBtn.addEventListener('click', (e) => {
      state.pinnedCols = [];
      savePinnedCols();
      renderTable();
      clearPostClickArtifacts(e.currentTarget);
    });
  }

  window.addEventListener('resize', () => {
    syncStickyColumnOffsets();
  });

  $('cpuTableBody').addEventListener('click', (e) => {
    const pinBtn = e.target.closest('button[data-row-pin]');
    if (pinBtn) {
      const id = pinBtn.dataset.rowPin;
      if (state.pinnedCpuIds.has(id)) state.pinnedCpuIds.delete(id);
      else state.pinnedCpuIds.add(id);
      savePins();
      renderTable();
      clearPostClickArtifacts(pinBtn);
      return;
    }

    const expBtn = e.target.closest('button[data-expand]');
    if (expBtn) {
      const id = expBtn.dataset.expand;
      if (state.expandedCpuIds.has(id)) state.expandedCpuIds.delete(id);
      else state.expandedCpuIds.add(id);
      renderTable();
      if (e.detail > 0) clearPostClickArtifacts(expBtn);
      return;
    }

    const cmpBox = e.target.closest('input[data-compare]');
    if (cmpBox) {
      const id = cmpBox.dataset.compare;
      if (cmpBox.checked) {
        if (!state.compareCpuIds.includes(id)) state.compareCpuIds.push(id);
      } else {
        state.compareCpuIds = state.compareCpuIds.filter((x) => x !== id);
      }
      renderTable();
      renderCompareDock();
      if (e.detail > 0) clearPostClickArtifacts(cmpBox);
    }
  });

  $('clearAllPinsBtn').addEventListener('click', (e) => {
    state.pinnedCpuIds.clear();
    savePins();
    renderTable();
    clearPostClickArtifacts(e.currentTarget);
  });

  $('compareDockItems').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-uncompare]');
    if (!btn) return;
    state.compareCpuIds = state.compareCpuIds.filter((x) => x !== btn.dataset.uncompare);
    renderTable();
    renderCompareDock();
  });

  $('clearPinsBtn').addEventListener('click', () => {
    state.compareCpuIds = [];
    renderTable();
    renderCompareDock();
  });

  $('openCompareModalBtn').addEventListener('click', openCompareModal);
  $('openPointsBtn').addEventListener('click', openPointsModal);

  $('savePointRatesBtn').addEventListener('click', () => {
    document.querySelectorAll('#pointRateList input[data-rate-shop]').forEach((inp) => {
      const v = parseFloat(inp.value);
      if (Number.isFinite(v) && v >= 0 && v <= 50) {
        state.pointRates[inp.dataset.rateShop] = v;
      }
    });
    savePointRates();
    $('pointsModal').classList.add('hidden');
    renderShopFilters();
    renderTable();
  });

  $('resetPointRatesBtn').addEventListener('click', () => {
    for (const s of SHOPS_META) {
      state.pointRates[s.id] = s.defaultPointRate;
    }
    savePointRates();
    openPointsModal();
    renderShopFilters();
    renderTable();
  });

  document.addEventListener('click', (e) => {
    const closeId = e.target.closest('[data-close-modal]')?.dataset.closeModal;
    if (closeId) $(closeId).classList.add('hidden');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $('compareModal').classList.add('hidden');
      $('pointsModal').classList.add('hidden');
    }
  });
}

// Init
bindEvents();
loadBootstrap(true);
