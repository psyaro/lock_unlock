# SwitchBot Lock Controller

SwitchBot Lockを制御するWebアプリケーション（PWA対応）とGoogle Cloud Functions APIサーバー。

## 🚀 機能

- **PWAアプリ**: ブラウザから施錠・解錠・状態確認
- **セキュア設計**: 機密情報は環境変数で管理
- **オフライン対応**: Service Workerによるキャッシング
- **パスワードマネージャー対応**: 認証情報の自動保存

## 📱 PWA機能

- ホーム画面に追加可能
- オフライン動作
- プッシュ通知対応（将来機能）
- レスポンシブデザイン

## 🛠️ 技術スタック

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Python (Flask), Google Cloud Functions
- **API**: SwitchBot Cloud API v1.1
- **Cache**: Service Worker

## 📋 必要な設定

### 1. SwitchBot API

1. [SwitchBot公式サイト](https://www.switch-bot.com/)でアカウント作成
2. APIトークンとシークレットを取得
3. デバイスIDを確認

### 2. 環境変数設定

```bash
# .env.example を .env にコピー
cp .env.example .env

# .env ファイルを編集
SWITCHBOT_TOKEN=your_token_here
SWITCHBOT_SECRET=your_secret_here
SWITCHBOT_DEVICE_ID=your_device_id_here
TOKEN=your_auth_token_here
FUNCTION_NAME=your_function_name_here
```

### 3. PWA設定

```bash
# PWA設定ファイルをコピー
cp pwa/config.example.js pwa/config.js

# config.js を編集してエンドポイントURLを設定
```

## 🚀 デプロイ

### Google Cloud Functions

```bash
# 必要な環境変数が .env に設定されていることを確認
bash gfunctions_setup.bash
```

### ローカル開発

```bash
# Python依存関係をインストール
pip install -r requirements.txt

# ローカルサーバー起動
python main.py
```

PWAアプリは `http://localhost:8080/pwa/` でアクセス可能。

## 📂 プロジェクト構造

```
├── README.md                 # このファイル
├── SECURITY.md              # セキュリティガイド
├── main.py                  # メインAPIサーバー
├── requirements.txt         # Python依存関係
├── gfunctions_setup.bash    # デプロイスクリプト
├── .env.example            # 環境変数テンプレート
├── .gitignore              # Git除外設定
└── pwa/                    # PWAアプリ
    ├── index.html          # メインページ
    ├── app.js              # アプリロジック
    ├── sw.js               # Service Worker
    ├── manifest.webmanifest # PWAマニフェスト
    ├── config.example.js   # 設定テンプレート
    └── icons/              # アプリアイコン
```

## 🔐 セキュリティ

- 機密情報は `.env` ファイルで管理（Git除外済み）
- PWA設定は `config.js` で分離（Git除外済み）
- 認証トークンによるAPI保護
- CORS対応済み

詳細は [SECURITY.md](SECURITY.md) を参照。

## 🎮 使用方法

### 1. PWAアプリを開く

ブラウザで PWA にアクセス後：

1. **ユーザーID**: 任意の識別子を入力
2. **認証パスワード**: 設定したTOKENを入力
3. **ログイン**: パスワードマネージャーに保存
4. **🔒 施錠** / **🔓 解錠**: ボタンクリックで実行
5. **状態確認**: 現在のロック状態をチェック

### 2. API直接呼び出し

```bash
# 施錠
curl -X POST "https://your-function-url/function_name" \
  -H "Content-Type: application/json" \
  -d '{"mode": "lock", "auth_token": "your_token"}'

# 解錠  
curl -X POST "https://your-function-url/function_name" \
  -H "Content-Type: application/json" \
  -d '{"mode": "unlock", "auth_token": "your_token"}'

# 状態確認
curl -X POST "https://your-function-url/function_name" \
  -H "Content-Type: application/json" \
  -d '{"mode": "status", "auth_token": "your_token"}'
```

## 🔧 開発者向け

### バージョン管理

JSファイル更新時は `index.html` のバージョン番号を更新：

```html
<script src="./app.js?v=2025-01-28-6" defer></script>
```

### Service Worker

キャッシュ更新時は `sw.js` のバージョンを更新：

```javascript
const CACHE_VERSION = '2025-01-28-6';
```

## 📄 ライセンス

このプロジェクトは個人用途です。

## 🤝 コントリビューション

セキュリティに関する問題を発見した場合は、適切な方法で報告してください。

---

**⚠️ 注意事項**
- このアプリケーションは個人使用を想定しています
- 機密情報は適切に管理してください
- 定期的にAPIトークンを更新することを推奨します