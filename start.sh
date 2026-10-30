#!/usr/bin/env bash
# ==========================================
# 家計簿アプリ (kakeibo) 起動・オープン用スクリプト
# ==========================================

# スクリプトのディレクトリへ移動
cd "$(dirname "$0")"

echo "==> 既存のNext.jsサーバー（ポート3000）をクリーンアップ中..."
pkill -9 -f "next dev" 2>/dev/null
lsof -ti:3000 | xargs kill -9 2>/dev/null

echo "==> 開発サーバーを起動中..."
npm run dev &
DEV_PID=$!

echo "==> サーバーの起動を待っています (3秒)..."
sleep 3

echo "==> Google Chromeでアプリを開いています..."
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  open -a "Google Chrome" "http://localhost:3000"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
  # Linux
  google-chrome "http://localhost:3000" 2>/dev/null || xdg-open "http://localhost:3000"
else
  echo "手動で http://localhost:3000 をブラウザで開いてください。"
fi

echo "=========================================="
echo " 起動完了しました！"
echo " 終了するにはターミナルで Ctrl+C を押してください。"
echo "=========================================="

# サーバープロセスの終了を待機
wait $DEV_PID
