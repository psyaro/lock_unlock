// 設定ファイルのサンプル
// このファイルをconfig.jsにコピーして、実際の値を設定してください
// config.jsは.gitignoreに含まれており、リポジトリにはコミットされません

window.CONFIG = {
  // Google Cloud Functions または他のサーバーのエンドポイントURL
  BASE_URL: 'https://your-cloud-function-url.cloudfunctions.net/switchbot_lock',
  
  // ローカル開発用URL（通常は変更不要）
  LOCAL_URL: 'http://localhost:8080/lock_control'
};

// 使用方法：
// 1. このファイルをconfig.jsにコピー
// 2. 実際のURLを設定
// 3. index.htmlで以下のように読み込み：
//    <script src="./config.js"></script>
//    <script src="./app.js"></script>