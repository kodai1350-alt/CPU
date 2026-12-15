// Strict CPU product title classifier & non-CPU / BTO / motherboard-bundle / used filter

const REJECT_PATTERNS = [
  /中古|【中古】|\bUSED\b|アウトレット|ジャンク|再生品|リファビッシュ|整備済み品|Amazon\s*Renewed|リユース|新古品|展示品|訳あり|訳アリ|未開封中古/i,
  /ゲーミング\s*PC|デスクトップ\s*PC|クリエイター\s*PC|ノート\s*PC|ゲーミングノート|BTO|タワー\s*PC|ミニ\s*PC|パソコン本体|ベアボーン|Mini\s*PC|NUC/i,
  /\b(GALLERIA|G-GEAR|LEVEL∞|ZEFT|FRONTIER|OMEN|Legion|ROG\s+Strix|ROG\s+Zephyrus|ThinkPad|IdeaPad|Inspiron|XPS|Pavilion|Victus|Surface|MacBook|iMac|Mac\s+mini|Mac\s+Studio)\b/i,
  /Windows\s*1[01]|RTX\s*\d{4}|RX\s*\d{4}|SSD\s*\d+\s*(GB|TB)|メモリ\s*:?\s*(16|32|64|128)GB/i,
  /マザーボード\s*セット|マザボ\s*セット|マザーボード(?!別売)|Motherboard|\b(?:Z890|Z790|Z690|B860|B760|B660|H610|X870E?|X670E?|B850|B650E?|A620|B550|A520)\b|セット商品|バンドル|2点セット|3点セット/i,
  /CPUクーラー|水冷クーラー|空冷クーラー|簡易水冷|ヒートシンク|グリス|サーマルペースト|反り防止|コンタクトフレーム|固定フレーム|ソケットカバー|リテンション|ブラケット|ステッカー|キーホルダー|ケース単体|電源ユニット|マザーボード単体/i,
  /品切れ|在庫切れ|完売|売り切れ|販売終了|予定数の販売を終了|生産終了|お取り寄せ|予約受付/i
];

export function isNewInStockDiscreteCpu(title, extraText = '') {
  const combined = `${title || ''} ${extraText || ''}`;
  if (!title || title.trim().length < 5) return false;
  for (const re of REJECT_PATTERNS) {
    if (re.test(combined)) return false;
  }
  return true;
}

function isPlausibleCpuPrice(cpu, priceYen) {
  if (!Number.isFinite(priceYen) || priceYen < 3500 || priceYen > 3000000) return false;
  if (cpu.series === 'ripper' || cpu.series === 'xeon') return priceYen >= 40000 && priceYen <= 3000000;
  const pm = cpu.bench?.pm || 0;
  if (pm >= 55000) return priceYen >= 45000 && priceYen <= 260000; // Ryzen 9 9950X / Core Ultra 9 / i9
  if (pm >= 35000) return priceYen >= 22000 && priceYen <= 170000; // Ryzen 7 / Core Ultra 7 / i7
  if (pm >= 18000) return priceYen >= 10000 && priceYen <= 110000; // Ryzen 5 / i5
  return priceYen >= 3500 && priceYen <= 70000;
}

export function createCpuMatcher(cpus) {
  const entries = cpus
    .filter((c) => c.vendor === 'intel' || c.vendor === 'amd')
    .map((c) => {
      // Extract clean model key (e.g., "Ryzen 7 9800X3D" -> "9800X3D" + vendor guard, "Core Ultra 7 265K" -> "Ultra 7 265K" / "265K")
      const fullClean = c.name
        .replace(/^(Intel|AMD)\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim();

      const patterns = [];

      // Exact full name pattern (flexible spacing & hyphen)
      const fullEsc = fullClean
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/[\s\-]+/g, '[\\s\\-]*');
      patterns.push(new RegExp(`(?<![a-z0-9])${fullEsc}(?![a-z0-9])`, 'i'));

      // Model-number shorthand for common shop titles (e.g., "AMD 9800X3D", "Intel i7-14700KF", "Ultra 7 265KF")
      const ryzenM = fullClean.match(/Ryzen\s+(?:Threadripper\s+(?:PRO\s+)?|\d\s+)(\d{4}[A-Z0-9]*)/i);
      if (ryzenM) {
        const code = ryzenM[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        patterns.push(new RegExp(`Ryzen[\\s\\S]{0,20}(?<![a-z0-9])${code}(?![a-z0-9])`, 'i'));
      }

      const ultraM = fullClean.match(/Core\s+Ultra\s+([579])\s+(\d{3}[A-Z]*)/i);
      if (ultraM) {
        const tier = ultraM[1];
        const code = ultraM[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        patterns.push(new RegExp(`Ultra\\s*${tier}(?:\\s*(?:プロセッサー?|Processor))?[\\s\\-]*${code}(?![a-z0-9])`, 'i'));
      }

      const coreIM = fullClean.match(/Core\s+(i[3579])[\s\-]+(\d{4,5}[A-Z]*)/i);
      if (coreIM) {
        const tier = coreIM[1];
        const code = coreIM[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        patterns.push(new RegExp(`${tier}[\\s\\-]*${code}(?![a-z0-9])`, 'i'));
      }

      // Specificity: longer model suffixes (X3D, KF, KS, XT, WX, PRO) MUST win over shorter ones!
      const modelCode = ryzenM?.[1] || ultraM?.[2] || coreIM?.[2] || fullClean;
      return {
        cpu: c,
        patterns,
        specificity: modelCode.length * 10 + fullClean.length
      };
    })
    .sort((a, b) => b.specificity - a.specificity);

  return function matchCpu(title, priceYen) {
    if (!title) return null;
    for (const entry of entries) {
      let matched = false;
      for (const re of entry.patterns) {
        if (re.test(title)) {
          matched = true;
          break;
        }
      }
      if (!matched) continue;
      if (!isPlausibleCpuPrice(entry.cpu, priceYen)) return null;
      return entry.cpu;
    }
    return null;
  };
}
