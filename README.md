# CPU価格・性能比較（国内11ショップ最安 & PassMark / Cinebench R23）

国内11主要ショップ（Amazon / パソコン工房 / ドスパラ / PCワンズ / Joshin / ビックカメラ / ソフマップ / エディオン / ツクモ / アプライド / ヨドバシカメラ）の**新品・在庫ありCPU実売価格（セール対象）**と、**世代（第何世代 / Zen世代）・PassMark / Cinebench R23スコア・ソケット・コア/スレッド・クロック・L3キャッシュ・TDP・内蔵GPU有無・コスパ**を一画面で比較できる完全無料のWebアプリです。

## 起動方法（ローカル）
- `起動.bat` をダブルクリック、または PowerShell で `node server.js`
- ブラウザで `http://localhost:3457` を開きます（日付が変わっていれば自動で当日価格に更新されます）。

## 手動で最新価格を取得
```powershell
node scripts/update-prices.mjs
```

## 無料クラウド公開（Cloudflare Pages + GitHub Actions）
- `public/` をそのまま Cloudflare Pages の出力ディレクトリに設定できます。
- `.github/workflows/update-prices.yml` により毎日 09:00 / 19:00 JST に価格データが自動更新されます。
