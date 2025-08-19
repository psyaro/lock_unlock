# セキュリティ注意事項

## 機密情報の管理

### 環境変数で管理すべき情報
- `SWITCHBOT_TOKEN`: SwitchBot APIトークン
- `SWITCHBOT_SECRET`: SwitchBot APIシークレット
- `SWITCHBOT_DEVICE_ID`: デバイスID
- `TOKEN`: 認証用トークン
- `FUNCTION_NAME`: Google Cloud Functionsの関数名
- `REGION`: デプロイリージョン（オプション、デフォルト: asia-northeast1）
- `RUNTIME`: Pythonランタイム（オプション、デフォルト: python312）

### コード内の機密情報
- `pwa/app.js`内のBASE_URLは実際のCloud FunctionsのURLを含まないこと
- 実際のURLは`pwa/config.js`ファイルに記載（.gitignoreで除外済み）

### 設定ファイルの作成方法

#### 1. 環境変数設定
1. `.env.example`を`.env`にコピー
2. `.env`内の設定値を実際の値に変更

#### 2. PWA設定
1. `pwa/config.example.js`を`pwa/config.js`にコピー
2. `config.js`内の設定値を実際の値に変更
3. `index.html`で`config.js`を`app.js`より前に読み込み

#### 3. デプロイ
1. `.env`ファイルが正しく設定されていることを確認
2. `bash gfunctions_setup.bash`でデプロイ実行

### .gitignoreで保護されているファイル
- `.env*` - 環境変数ファイル
- `config.js` - 設定ファイル
- `config.*.js` - 環境別設定ファイル
- `secrets.json` - 秘密情報ファイル
- `credentials.json` - 認証情報ファイル
- `*.key`, `*.pem` - 証明書・鍵ファイル

## 注意点
- 機密情報を含むファイルは絶対にGitリポジトリにコミットしないこと
- 本番環境では環境変数による設定を推奨
- 定期的に`.gitignore`の内容を見直すこと