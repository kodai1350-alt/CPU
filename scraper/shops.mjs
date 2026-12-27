export const SHOPS = [
  {
    id: 'amazon',
    name: 'Amazon',
    shortName: 'Amazon',
    color: '#ff9900',
    defaultPointRate: 1,
    directFetch: true,
    searchUrl: (q) => `https://www.amazon.co.jp/s?k=${encodeURIComponent(q + ' CPU')}&s=price-asc-rank`
  },
  {
    id: 'pckoubou',
    name: 'パソコン工房',
    shortName: 'PC工房',
    color: '#00a0e9',
    defaultPointRate: 0,
    directFetch: false,
    searchUrl: (q) => `https://www.pc-koubou.jp/search/search.php?search_word=${encodeURIComponent(q)}`
  },
  {
    id: 'dospara',
    name: 'ドスパラ',
    shortName: 'ドスパラ',
    color: '#3b82f6',
    defaultPointRate: 0.5,
    directFetch: true,
    searchUrl: (q) => `https://www.dospara.co.jp/BR10?q=${encodeURIComponent(q)}&srule=08`
  },
  {
    id: 'pcones',
    name: 'PCワンズ',
    shortName: 'PCワンズ',
    color: '#ef4444',
    defaultPointRate: 0,
    directFetch: true,
    searchUrl: (q) => `https://www.1-s.jp/products/list?name=${encodeURIComponent(q)}`
  },
  {
    id: 'joshin',
    name: 'Joshin',
    shortName: 'Joshin',
    color: '#e11d48',
    defaultPointRate: 1,
    directFetch: false,
    searchUrl: (q) => `https://joshinweb.jp/srhzs.html?KEYWORD=${encodeURIComponent(q + ' CPU')}`
  },
  {
    id: 'biccamera',
    name: 'ビックカメラ',
    shortName: 'ビック',
    color: '#f43f5e',
    defaultPointRate: 10,
    directFetch: false,
    searchUrl: (q) => `https://www.biccamera.com/bc/category/?q=${encodeURIComponent(q + ' CPU')}&sort=02`
  },
  {
    id: 'sofmap',
    name: 'ソフマップ',
    shortName: 'ソフマップ',
    color: '#0ea5e9',
    defaultPointRate: 10,
    directFetch: true,
    searchUrl: (q) => `https://www.sofmap.com/search_result.aspx?keyword=${encodeURIComponent(q + ' CPU')}&order_by=PRICE_ASC`
  },
  {
    id: 'edion',
    name: 'エディオン',
    shortName: 'エディオン',
    color: '#2563eb',
    defaultPointRate: 1,
    directFetch: false,
    searchUrl: (q) => `https://www.edion.com/item_list.html?keyword=${encodeURIComponent(q + ' CPU')}`
  },
  {
    id: 'tsukumo',
    name: 'ツクモ',
    shortName: 'ツクモ',
    color: '#f59e0b',
    defaultPointRate: 1,
    directFetch: true,
    searchUrl: (q) => `https://shop.tsukumo.co.jp/search/?keyword=${encodeURIComponent(q)}&c1=201800000000000`
  },
  {
    id: 'applied',
    name: 'アプライド',
    shortName: 'アプライド',
    color: '#8b5cf6',
    defaultPointRate: 1,
    directFetch: false,
    searchUrl: (q) => `https://shop.applied-net.co.jp/view/search?search_keyword=${encodeURIComponent(q)}`
  },
  {
    id: 'yodobashi',
    name: 'ヨドバシカメラ',
    shortName: 'ヨドバシ',
    color: '#dc2626',
    defaultPointRate: 10,
    directFetch: true,
    searchUrl: (q) => `https://www.yodobashi.com/category/19531/252001/252012/?word=${encodeURIComponent(q)}`
  },
  {
    id: 'kakaku_other',
    name: '価格.com掲載店（その他）',
    shortName: '価格.com他',
    color: '#059669',
    defaultPointRate: 0,
    directFetch: false,
    searchUrl: (q) => `https://kakaku.com/search_results/${encodeURIComponent(q)}/`
  }
];

export const SHOP_BY_ID = Object.fromEntries(SHOPS.map((s) => [s.id, s]));

export function mapRawShopNameToId(rawName) {
  if (!rawName) return null;
  const s = rawName.toLowerCase().replace(/\s+/g, '');
  if (s.includes('amazon') || s.includes('アマゾン')) return 'amazon';
  if (s.includes('パソコン工房') || s.includes('pc工房') || s.includes('ユニットコム') || s.includes('グッドウィル')) return 'pckoubou';
  if (s.includes('ドスパラ') || s.includes('dospara')) return 'dospara';
  if (s.includes('ワンズ') || s.includes('1-s') || s.includes('pc1')) return 'pcones';
  if (s.includes('joshin') || s.includes('上新') || s.includes('ジョーシン')) return 'joshin';
  if (s.includes('ビックカメラ') || s.includes('biccamera') || s.includes('コジマネット')) return 'biccamera';
  if (s.includes('ソフマップ') || s.includes('sofmap') || s.includes('アキバ☆ソフマップ')) return 'sofmap';
  if (s.includes('エディオン') || s.includes('edion')) return 'edion';
  if (s.includes('ツクモ') || s.includes('tsukumo') || s.includes('九十九')) return 'tsukumo';
  if (s.includes('アプライド') || s.includes('applied')) return 'applied';
  if (s.includes('ヨドバシ') || s.includes('yodobashi')) return 'yodobashi';
  return null;
}
