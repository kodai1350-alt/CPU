import { mapRawShopNameToId } from './shops.mjs';
import { isNewInStockDiscreteCpu } from './classifier.mjs';

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ja,en-US;q=0.9,en;q=0.8'
};

export function decodeHtmlEntities(str = '') {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&yen;/gi, '¥')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(html = '') {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function parsePrice(str = '') {
  const m = decodeHtmlEntities(str).match(/[¥￥]?\s*([1-9]\d{0,2}(?:,\d{3})+|[1-9]\d{3,6})/);
  if (!m) return null;
  const n = parseInt(m[1].replace(/,/g, ''), 10);
  return Number.isFinite(n) ? n : null;
}

async function fetchHtml(url, { charset = null, timeoutMs = 12000 } = {}) {
  const res = await fetch(url, {
    headers: DEFAULT_HEADERS,
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = await res.arrayBuffer();
  let enc = charset;
  if (!enc) {
    const ct = res.headers.get('content-type') || '';
    const m = ct.match(/charset=([^\s;]+)/i);
    enc = m ? m[1].toLowerCase() : 'utf-8';
  }
  if (enc.includes('sjis') || enc.includes('shift_jis')) enc = 'shift_jis';
  if (enc.includes('euc-jp')) enc = 'euc-jp';
  return new TextDecoder(enc, { fatal: false }).decode(buf);
}

async function mapPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      try {
        results[i] = await fn(items[i], i);
      } catch {
        results[i] = null;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

// ============================================================
// 1. 価格.com (CPU generation/series lists + round-robin verified in-stock shop tables)
//    Covers all 11 shops (incl. Amazon, BicCamera, Edion, Joshin, PC Koubou, Applied, etc.)
// ============================================================
function parseKakakuItemShopTable(html, itemUrl, itemTitle) {
  const offers = [];
  const items = html.split('p-priceList_item ').slice(1);
  for (const block of items) {
    const priceM = block.match(/class="p-priceList_price"[^>]*>([\s\S]*?)<\/p>/i);
    const priceYen = priceM ? parsePrice(stripTags(priceM[1])) : null;
    if (!priceYen) continue;

    // Strict in-stock check aligned with Kakaku's delivery/stock labels
    const stockM = block.match(/p-priceList_data-(?:promptDelivery|stock)[^>]*>([\s\S]*?)<\/div>/i);
    const stockTxt = stockM ? stripTags(stockM[1]) : '';
    const btnAreaTxt = stripTags(block.match(/p-priceList_data-shopBtn[^>]*>([\s\S]*?)<\/div>/i)?.[1] || '');
    if (/問合せ|在庫なし|品切|売切|取り寄せ|予約|確認/.test(stockTxt)) continue;
    if (/問い合わせる/.test(btnAreaTxt)) continue;
    const isPositiveStock =
      /在庫あり|あり|有|即納|○|〇|出荷|発送|当日|翌日|[1-7]営業日以内|[1-7]日以内/.test(stockTxt);
    if (!isPositiveStock) continue;

    const shopM =
      block.match(/class="p-priceList_shopName[^"]*"[^>]*>[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>/i) ||
      block.match(/class="p-priceList_shopName[^"]*"[^>]*>([\s\S]*?)<\/a>/i) ||
      block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) ||
      block.match(/p-priceList_data-shop[^>]*>([\s\S]{0,400})<\/div>/i);
    const rawShopName = (shopM ? stripTags(shopM[1]) : '')
      .replace(/(?:ショップの売り場へ行く|店舗情報|クチコミ|評価).*$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 32);
    if (!rawShopName) continue;
    const mappedId = mapRawShopNameToId(rawShopName);
    const shopId = mappedId || 'kakaku_other';

    const btnM = block.match(/class="p-shopBtn[^"]*"[^>]+href="([^"]+)"/i);
    const url = btnM ? decodeHtmlEntities(btnM[1]) : itemUrl;

    const fullText = stripTags(block);
    const ptMatch = fullText.match(/([\d,]+)\s*(?:円相当|ポイント|pt)/i);
    const explicitPointYen = ptMatch ? parseInt(ptMatch[1].replace(/,/g, ''), 10) : null;

    offers.push({
      shopId,
      shopName: mappedId ? null : rawShopName,
      rawShopName,
      title: itemTitle,
      priceYen,
      explicitPointYen: Number.isFinite(explicitPointYen) && explicitPointYen < priceYen * 0.5 ? explicitPointYen : null,
      isSale: /セール|特価|限定|値下げ/i.test(fullText),
      stockText: stockTxt.slice(0, 16) || '在庫あり',
      url,
      source: 'kakaku'
    });
  }
  return offers;
}

const KAKAKU_CPU_LIST_URLS = [
  // Popular / active CPUs across all new series
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_se=2&pdf_so=e2',
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_se=2&pdf_so=e2&pdf_pg=2',
  // Intel generations (pdf_Spec103)
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=15&pdf_se=2&pdf_so=p1', // Core Ultra 200S
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=14&pdf_se=2&pdf_so=p1', // 14th Gen
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=13&pdf_se=2&pdf_so=p1', // 13th Gen
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=12&pdf_se=2&pdf_so=p1', // 12th Gen
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=11&pdf_se=2&pdf_so=p1', // 11th Gen
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=10&pdf_se=2&pdf_so=p1', // 10th Gen
  // AMD Ryzen generations (pdf_Spec103)
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=106&pdf_se=2&pdf_so=p1', // Ryzen 9000
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=105&pdf_se=2&pdf_so=p1', // Ryzen 8000
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=104&pdf_se=2&pdf_so=p1', // Ryzen 7000
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=103&pdf_se=2&pdf_so=p1', // Ryzen 5000
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=102&pdf_se=2&pdf_so=p1', // Ryzen 4000
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec103=101&pdf_se=2&pdf_so=p1', // Ryzen 3000
  // Workstation / HEDT (pdf_Spec101)
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec101=89&pdf_se=2&pdf_so=p1', // Threadripper PRO
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec101=73&pdf_se=2&pdf_so=p1', // Threadripper
  'https://kakaku.com/pc/cpu/itemlist.aspx?pdf_Spec101=17&pdf_se=2&pdf_so=p1'  // Xeon
];

export async function fetchKakaku(matchCpu, onLog = () => {}) {
  const offers = [];
  const kakakuMeta = {}; // cpuId -> { lowestPrice, lowestShop, itemUrl, title }

  onLog(`価格.com: ${KAKAKU_CPU_LIST_URLS.length} 世代・シリーズ別CPU一覧を取得中...`);

  // Collect per-CPU ranked cheapest Kakaku items so we inspect round-robin
  const itemsByCpu = new Map(); // cpuId -> Array<{ cpuId, itemUrl, title, priceYen }>

  await mapPool(KAKAKU_CPU_LIST_URLS, 5, async (url) => {
    const html = await fetchHtml(url, { charset: 'shift_jis', timeoutMs: 12000 });
    const chunks = html.split('<td class="ckitemLink">').slice(1);

    for (const chunk of chunks) {
      const linkM = chunk.match(/<a[^>]+href="(https:\/\/kakaku\.com\/item\/K\d+\/)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!linkM) continue;
      const itemUrl = linkM[1];
      const title = stripTags(linkM[2]);
      const priceM = chunk.match(/<li class="pryen">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
      const priceYen = priceM ? parsePrice(stripTags(priceM[1])) : null;
      if (!priceYen) continue;

      const shopM = chunk.match(/<li class="prshop">([\s\S]*?)<\/li>/i);
      const rawShop = shopM ? stripTags(shopM[1]).replace(/（全\d+店舗）.*/, '').trim() : '';

      if (!isNewInStockDiscreteCpu(title)) continue;
      const matched = matchCpu(title, priceYen);
      if (!matched) continue;

      if (!kakakuMeta[matched.id] || priceYen < kakakuMeta[matched.id].lowestPrice) {
        kakakuMeta[matched.id] = {
          lowestPrice: priceYen,
          lowestShop: rawShop || '価格.com掲載店',
          itemUrl,
          title
        };
      }

      if (!itemsByCpu.has(matched.id)) itemsByCpu.set(matched.id, []);
      const arr = itemsByCpu.get(matched.id);
      if (!arr.some((x) => x.itemUrl === itemUrl)) {
        arr.push({ cpuId: matched.id, itemUrl, title, priceYen });
      }
    }
  });

  // Sort each CPU's items by price ascending and build round-robin queue (rank 0 of every CPU first, then rank 1)
  const itemsByRank = [[], []];
  for (const arr of itemsByCpu.values()) {
    arr.sort((a, b) => a.priceYen - b.priceYen);
    if (arr[0]) itemsByRank[0].push(arr[0]);
    if (arr[1]) itemsByRank[1].push(arr[1]);
  }

  const uniqueItems = [];
  const seenUrl = new Set();
  for (const bucket of itemsByRank) {
    for (const it of bucket) {
      if (seenUrl.has(it.itemUrl)) continue;
      seenUrl.add(it.itemUrl);
      uniqueItems.push(it);
      if (uniqueItems.length >= 240) break;
    }
    if (uniqueItems.length >= 240) break;
  }

  onLog(`価格.com: 上位 ${uniqueItems.length} 商品の全掲載ショップ在庫・価格表を検証中...`);
  await mapPool(uniqueItems, 10, async (it) => {
    const html = await fetchHtml(it.itemUrl, { charset: 'shift_jis', timeoutMs: 10000 });
    const shopOffers = parseKakakuItemShopTable(html, it.itemUrl, it.title);
    for (const o of shopOffers) {
      offers.push({ ...o, cpuId: it.cpuId });
    }
  });

  return { offers, kakakuMeta };
}

// ============================================================
// 2. ドスパラ (Direct CPU categories /BR10 AMD & /BR11 Intel)
// ============================================================
export async function fetchDospara(matchCpu, onLog = () => {}) {
  const offers = [];
  onLog('ドスパラ: 新品CPU（AMD / Intel）一覧を取得中...');
  const categories = ['BR10', 'BR11'];

  for (const cat of categories) {
    for (const start of [0, 100]) {
      try {
        const url = `https://www.dospara.co.jp/${cat}?srule=08&start=${start}&sz=100`;
        const html = await fetchHtml(url, { timeoutMs: 12000 });
        const blocks = html.split('class="product p-products-all-item-product"').slice(1);
        if (blocks.length === 0) break;

        for (const b of blocks) {
          const hrefM = b.match(/href="(\/SBR\d+\/IC\d+\.html)"/i);
          const altM = b.match(/alt="([^"]+)"/i);
          if (!hrefM || !altM) continue;
          const title = decodeHtmlEntities(altM[1]).trim();
          const text = stripTags(b.replace(/<script[\s\S]*?<\/script>/gi, ''));
          if (!/カートに入れる/.test(text)) continue;
          if (/在庫なし|品切|完売|お取り寄せ|入荷待|予約/.test(text)) continue;

          const priceM = text.match(/([1-9]\d{0,2}(?:,\d{3})+)\s*円/);
          const priceYen = priceM ? parseInt(priceM[1].replace(/,/g, ''), 10) : null;
          if (!priceYen) continue;

          if (!isNewInStockDiscreteCpu(title, '')) continue;
          const cpu = matchCpu(title, priceYen);
          if (!cpu) continue;

          offers.push({
            cpuId: cpu.id,
            shopId: 'dospara',
            title,
            priceYen,
            explicitPointYen: null,
            isSale: /セール|特価|OFF|値下げ|期間限定|タイムセール/i.test(text),
            stockText: '在庫あり',
            url: `https://www.dospara.co.jp${hrefM[1]}`,
            source: 'direct'
          });
        }
        if (blocks.length < 95) break;
      } catch {
        break;
      }
    }
  }
  return offers;
}

// ============================================================
// 3. ヨドバシカメラ (Direct CPU category 19531/252001/252012)
// ============================================================
export async function fetchYodobashi(matchCpu, onLog = () => {}) {
  const offers = [];
  onLog('ヨドバシカメラ: CPU一覧（価格・ポイント）を取得中...');
  const urls = [
    'https://www.yodobashi.com/category/19531/252001/252012/?sorttyp=SELL_RANKING',
    'https://www.yodobashi.com/category/19531/252001/252012/p2/?sorttyp=SELL_RANKING',
    'https://www.yodobashi.com/category/19531/252001/252012/?sorttyp=LOWEST_PRICE',
    'https://www.yodobashi.com/category/19531/252001/252012/p2/?sorttyp=LOWEST_PRICE'
  ];

  await mapPool(urls, 2, async (url) => {
    const html = await fetchHtml(url, { timeoutMs: 12000 });
    const blocks = html.split('srcResultItem_block').slice(1);
    for (const b of blocks) {
      const hrefM = b.match(/href="(\/product\/\d+\/)"/i);
      const nameM = b.match(/<div class="pName[^"]*">([\s\S]*?)<\/div>/i);
      if (!hrefM || !nameM) continue;
      const title = stripTags(nameM[1]);
      const text = stripTags(b);

      if (/販売休止|予定数の販売を終了|販売を終了|お取り寄せ|在庫なし|予約受付|生産終了/.test(text)) continue;
      if (!/在庫あり|在庫残少|お届けできます|今日中|明日中/.test(text)) continue;
      if (!isNewInStockDiscreteCpu(title, '')) continue;

      const priceM = text.match(/[￥¥]\s*([1-9]\d{0,2}(?:,\d{3})+)/);
      const priceYen = priceM ? parseInt(priceM[1].replace(/,/g, ''), 10) : null;
      if (!priceYen) continue;

      const ptM = text.match(/([\d,]+)\s*ポイント/);
      const explicitPointYen = ptM ? parseInt(ptM[1].replace(/,/g, ''), 10) : null;

      const cpu = matchCpu(title, priceYen);
      if (!cpu) continue;

      offers.push({
        cpuId: cpu.id,
        shopId: 'yodobashi',
        title,
        priceYen,
        explicitPointYen: Number.isFinite(explicitPointYen) ? explicitPointYen : null,
        isSale: /特価|セール|値下げ/i.test(text),
        stockText: /在庫残少/.test(text) ? '在庫残少' : '在庫あり',
        url: `https://www.yodobashi.com${hrefM[1]}`,
        source: 'direct'
      });
    }
  });
  return offers;
}

// ============================================================
// 4. ツクモ (Direct search in PCパーツ category — STRICT IN-STOCK ONLY)
// ============================================================
export async function fetchTsukumo(matchCpu, onLog = () => {}) {
  const offers = [];
  onLog('ツクモ: 新品CPU在庫を取得中...');
  const queries = [
    'Ryzen 9',
    'Ryzen 7',
    'Ryzen 5',
    'Core Ultra',
    'Core i9',
    'Core i7',
    'Core i5',
    'Core i3'
  ];

  await mapPool(queries, 3, async (q) => {
    // NEVER pass end_of_sales=1 (includes discontinued / out-of-stock items!)
    const url = `https://shop.tsukumo.co.jp/search/?keyword=${encodeURIComponent(q)}&c1=201800000000000`;
    const html = await fetchHtml(url, { timeoutMs: 12000 });
    const blocks = html.split('<div class="search-box__product">').slice(1);
    for (const rawBlock of blocks) {
      const b = rawBlock.split('<!-- Champ Link -->')[0];
      const hrefM = b.match(/href="(https:\/\/shop\.tsukumo\.co\.jp\/goods\/\d+\/)"/i);
      const titleM = b.match(/title="([^"]+)"/i);
      if (!hrefM || !titleM) continue;
      const title = decodeHtmlEntities(titleM[1]).trim();
      const text = stripTags(b);

      const availM = b.match(/itemprop="availability"[^>]+content="([^"]+)"/i);
      if (!availM || !/InStock/i.test(availM[1])) continue;
      if (/在庫なし|品切|売切|販売終了|お取り寄せ|入荷待|予約|確認/.test(text)) continue;
      if (!/在庫あり|在庫わずか|即日出荷|最短1～3日/.test(text)) continue;

      const priceM = b.match(/itemprop="price"[^>]+content="([^"]+)"/i) || b.match(/[¥￥&yen;]\s*([\d,]{4,})/);
      const priceYen = priceM ? parsePrice(priceM[1] || priceM[0]) : null;
      if (!priceYen) continue;

      if (!isNewInStockDiscreteCpu(title, '')) continue;
      const cpu = matchCpu(title, priceYen);
      if (!cpu) continue;

      offers.push({
        cpuId: cpu.id,
        shopId: 'tsukumo',
        title,
        priceYen,
        explicitPointYen: null,
        isSale: /セール|特価|週末|限定価格|値下げ/i.test(text),
        stockText: /在庫わずか/.test(text) ? '在庫わずか' : '在庫あり',
        url: hrefM[1],
        source: 'direct'
      });
    }
  });
  return offers;
}

// ============================================================
// 5. ソフマップ (Direct search, Shift_JIS)
// ============================================================
export async function fetchSofmap(matchCpu, onLog = () => {}) {
  const offers = [];
  onLog('ソフマップ: CPU一覧を取得中...');
  const urls = [
    'https://www.sofmap.com/search_result.aspx?gid=001030010&order_by=PRICE_ASC',
    'https://www.sofmap.com/search_result.aspx?gid=001030010&order_by=DEFAULT'
  ];

  await mapPool(urls, 2, async (url) => {
    const html = await fetchHtml(url, { charset: 'shift_jis', timeoutMs: 12000 });
    const matches = html.matchAll(/<a[^>]+href="(\/product_detail\.aspx\?sku=\d+[^"]*)"[^>]*class="product_name"[^>]*>([\s\S]*?)<\/a>([\s\S]{0,900})/gi);
    for (const m of matches) {
      const href = decodeHtmlEntities(m[1]);
      const title = stripTags(m[2]);
      const tail = stripTags(m[3]);
      if (/中古|売り切れ|販売終了|在庫切れ|お取り寄せ/.test(tail)) continue;
      if (!isNewInStockDiscreteCpu(title, '')) continue;

      const priceYen = parsePrice(tail);
      if (!priceYen) continue;

      const ptM = tail.match(/([\d,]+)\s*ポイント/);
      const explicitPointYen = ptM ? parseInt(ptM[1].replace(/,/g, ''), 10) : null;

      const cpu = matchCpu(title, priceYen);
      if (!cpu) continue;

      offers.push({
        cpuId: cpu.id,
        shopId: 'sofmap',
        title,
        priceYen,
        explicitPointYen: Number.isFinite(explicitPointYen) ? explicitPointYen : null,
        isSale: /セール|特価|値下げ/i.test(tail),
        stockText: '在庫あり',
        url: `https://www.sofmap.com${href}`,
        source: 'direct'
      });
    }
  });
  return offers;
}

// ============================================================
// 6. PCワンズ (Direct product search)
// ============================================================
export async function fetchPcOnes(matchCpu, onLog = () => {}) {
  const offers = [];
  onLog('PCワンズ: 新品CPU在庫を取得中...');
  const queries = ['Ryzen 9', 'Ryzen 7', 'Ryzen 5', 'Core Ultra', 'Core i7', 'Core i5'];

  await mapPool(queries, 2, async (q) => {
    const url = `https://www.1-s.jp/products/list?name=${encodeURIComponent(q)}`;
    const html = await fetchHtml(url, { timeoutMs: 12000 });
    const rows = html.split('<td class="list_name"').slice(1);
    for (const r of rows) {
      const linkM = r.match(/href="(\/products\/detail\/\d+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!linkM) continue;
      const href = linkM[1];
      const title = stripTags(linkM[2]);
      const snippet = stripTags(r.slice(0, 1800));
      if (/品切|売切|完売|入荷待|お取り寄せ|中古/.test(snippet)) continue;
      if (!isNewInStockDiscreteCpu(title, snippet)) continue;

      const priceM = snippet.match(/販売価格\s*:?\s*([\d,]+)\s*円/);
      const priceYen = priceM ? parseInt(priceM[1].replace(/,/g, ''), 10) : null;
      if (!priceYen) continue;

      const cpu = matchCpu(title, priceYen);
      if (!cpu) continue;

      offers.push({
        cpuId: cpu.id,
        shopId: 'pcones',
        title,
        priceYen,
        explicitPointYen: null,
        isSale: /特価|セール|値下げ/i.test(snippet),
        stockText: '在庫あり',
        url: `https://www.1-s.jp${href}`,
        source: 'direct'
      });
    }
  });
  return offers;
}

// ============================================================
// 7. Amazon.co.jp (Direct search for active desktop CPU series)
// ============================================================
export async function fetchAmazon(matchCpu, onLog = () => {}) {
  const offers = [];
  onLog('Amazon: 主要CPUシリーズの新品実売価格・セールを取得中...');
  const queries = [
    'Ryzen 9 9950X CPU',
    'Ryzen 7 9800X3D CPU',
    'Ryzen 7 9700X CPU',
    'Ryzen 5 9600X CPU',
    'Ryzen 7 7800X3D CPU',
    'Ryzen 5 7600 CPU',
    'Ryzen 7 5700X CPU',
    'Ryzen 5 5600 CPU',
    'Core Ultra 9 285K CPU',
    'Core Ultra 7 265K CPU',
    'Core Ultra 5 245K CPU',
    'Core i9 14900K CPU',
    'Core i7 14700K CPU',
    'Core i5 14600K CPU',
    'Core i5 14400F CPU',
    'Core i5 12400F CPU'
  ];

  await mapPool(queries, 3, async (q) => {
    const url = `https://www.amazon.co.jp/s?k=${encodeURIComponent(q)}`;
    const html = await fetchHtml(url, { timeoutMs: 12000 });
    const cards = html.split('data-component-type="s-search-result"').slice(1);
    for (const c of cards) {
      const asinM = c.match(/data-asin="([A-Z0-9]{10})"/i);
      if (!asinM) continue;
      const asin = asinM[1];
      const cleaned = c.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');

      const titleM =
        cleaned.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i) ||
        cleaned.match(/class="[^"]*a-text-normal[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
      const title = titleM ? stripTags(titleM[1]) : '';
      const text = stripTags(cleaned);

      if (!title || !isNewInStockDiscreteCpu(title, '')) continue;
      if (/現在在庫切れ|一時的に在庫切れ|通常.*週間|在庫状況について/.test(text)) continue;

      const priceM = cleaned.match(/class="a-offscreen">([￥¥][\d,]+)<\/span>/i);
      const priceYen = priceM ? parsePrice(priceM[1]) : null;
      if (!priceYen) continue;
      if (!/お届け|配送|プライム|無料|ポイント|カート/.test(text)) continue;

      const refM = text.match(/参考\s*:\s*[￥¥]\s*([\d,]+)/);
      const refYen = refM ? parseInt(refM[1].replace(/,/g, ''), 10) : null;
      const isSale =
        (Number.isFinite(refYen) && refYen > priceYen * 1.03) ||
        /タイムセール|スマイルSALE|プライム感謝祭|ブラックフライデー|セール価格|OFF/i.test(text);

      const ptM = text.match(/([\d,]+)\s*ポイント\s*\((\d+)%\)/);
      const explicitPointYen = ptM ? parseInt(ptM[1].replace(/,/g, ''), 10) : null;

      const cpu = matchCpu(title, priceYen);
      if (!cpu) continue;

      offers.push({
        cpuId: cpu.id,
        shopId: 'amazon',
        title,
        priceYen,
        originalPriceYen: Number.isFinite(refYen) && refYen > priceYen ? refYen : null,
        explicitPointYen: Number.isFinite(explicitPointYen) ? explicitPointYen : null,
        isSale,
        stockText: '在庫あり',
        url: `https://www.amazon.co.jp/dp/${asin}`,
        source: 'direct'
      });
    }
  });
  return offers;
}
