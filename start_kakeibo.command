#!/usr/bin/env bash
# ==========================================
# 家計簿アプリ (kakeibo) 起動・オープン用コマンド
# ダブルクリックで起動可能 (macOS専用)
# ==========================================

# スクリプトのディレクトリへ移動
cd "$(dirname "$0")"

# ターミナルウィンドウで実行することを前提に出力
echo "=========================================="
echo " 家計簿アプリ (kakeibo) を起動します"
echo "=========================================="
echo ""

echo "==> 既存のNext.jsサーバー（ポート3000）をクリーンアップ中..."
pkill -9 -f "next dev" 2>/dev/null
lsof -ti:3000 | xargs kill -9 2>/dev/null

echo "==> 依存関係を確認中..."
if [ ! -d "node_modules" ]; then
  echo "==> node_modules が見つかりません。npm install を実行します..."
  npm install
fi

echo "==> 開発サーバーを起動中..."
npm run dev &
DEV_PID=$!

echo "==> サーバーの起動を待っています (5秒)..."
sleep 5

echo "==> Google Chromeでアプリを開いています..."
open -a "Google Chrome" "http://localhost:3000"

echo ""
echo "=========================================="
echo " 起動完了しました！"
echo " Chrome が開かれ、http://localhost:3000 が表示されます。"
echo ""
echo " 終了するには、このターミナルウィンドウで"
echo " Ctrl+C を押してください。"
echo "=========================================="

# サーバープロセスの終了を待機
wait $DEV_PID