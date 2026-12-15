import { runPriceUpdate } from '../scraper/engine.mjs';

console.log('[CPU Tracker] 最新価格の一括取得を開始します...');
const t0 = Date.now();

const { latest } = await runPriceUpdate({
  onProgress: (p) => {
    console.log(`[${String(p.percent).padStart(3)}%] ${p.message}`);
  }
});

console.log('\n=== 取得結果サマリー ===');
console.log(`日付: ${latest.date} / 所要時間: ${(latest.durationMs / 1000).toFixed(1)}秒`);
console.log(`マッチ商品数: ${latest.totalOffersMatched}件 / 価格取得CPU数: ${latest.cpusWithPrices}モデル`);
for (const [k, st] of Object.entries(latest.shopStats)) {
  console.log(`  - ${st.label}: ${st.ok ? `OK (${st.count}件, ${(st.ms / 1000).toFixed(1)}s)` : `ERR (${st.error})`}`);
}
console.log(`完了 (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
