/*
  施錠/解錠 PWA クライアントスクリプト
  - 画面遷移なしでGETを発行
  - 結果は上部に表示
  - キャッシュ残り対策: fetchにno-store + タイムスタンプ付与
*/

(() => {
  // ===== 設定: config.jsから読み込み =====
  let BASE_URL;
  
  // config.jsが読み込まれているかチェック
  if (typeof window.CONFIG !== 'undefined') {
    // config.jsから設定を読み込み
    BASE_URL = window.CONFIG.BASE_URL;
    if (location.hostname === 'localhost') {
      BASE_URL = window.CONFIG.LOCAL_URL;
    }
  } else {
    // config.jsが見つからない場合のフォールバック
    console.warn('config.js not found. Using default URLs.');
    BASE_URL = 'https://your-cloud-function-url.cloudfunctions.net/switchbot_lock';
    if (location.hostname === 'localhost') {
      BASE_URL = 'http://localhost:8080/lock_control';
    }
  }
  
  console.log('Using BASE_URL:', BASE_URL);
  // ========================================================

  const resultEl = document.getElementById('result');
  const headEl = document.getElementById('statusHead');
  const bodyEl = document.getElementById('statusBody');
  const timeEl = document.getElementById('statusTime');
  const lockBtn = document.getElementById('lockBtn');
  const unlockBtn = document.getElementById('unlockBtn');
  const chkLockStatusBtn = document.getElementById('chkLockStatusBtn');
  
  // フォーム要素
  const credentialsForm = document.getElementById('credentialsForm');
  const idInput = document.getElementById('idInput');
  const passwordInput = document.getElementById('passwordInput');
  const togglePasswordBtn = document.getElementById('togglePassword');

  // ローカルストレージのキー
  const STORAGE_KEYS = {
    username: 'switchbot-username',
    password: 'switchbot-password'
  };

  // 保存されたクレデンシャルを読み込む
  function loadCredentials() {
    const savedUsername = localStorage.getItem(STORAGE_KEYS.username) || 'switchbot-lock-user';
    
    // セキュリティ対策：既存のパスワードを削除
    if (localStorage.getItem(STORAGE_KEYS.password)) {
      localStorage.removeItem(STORAGE_KEYS.password);
    }
    
    // デフォルト値を設定（パスワードはセキュリティ上保存しない）
    if (idInput) idInput.value = savedUsername;
    if (passwordInput) passwordInput.value = '';
    
    // 保存されていなければデフォルトユーザー名を保存
    if (!localStorage.getItem(STORAGE_KEYS.username)) {
      localStorage.setItem(STORAGE_KEYS.username, savedUsername);
    }
  }

  // クレデンシャルを保存（ユーザー名のみ）
  function saveCredentials() {
    if (idInput && idInput.value.trim()) {
      localStorage.setItem(STORAGE_KEYS.username, idInput.value.trim());
    }
    // パスワードはセキュリティ上LocalStorageに保存しない
  }

  function setStatus(headText, detailText = '') {
    const now = new Date();
    if (headEl) headEl.textContent = String(headText);
    if (bodyEl) bodyEl.textContent = detailText ? String(detailText).slice(0, 4000) : '';
    if (timeEl) timeEl.textContent = now.toLocaleString();
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  async function sendPostRequest(url, data, authToken, label) {
    const ucLabel = label || '実行';
    lockBtn.disabled = true;
    unlockBtn.disabled = true;
    setStatus(`${ucLabel}中…`);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout
      
      data = { ...data, auth_token: authToken };
      const res = await fetch(url, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',           // ブラウザキャッシュを利用しない
        redirect: 'follow',
        credentials: 'omit',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/plain, */*'
        },
        body: JSON.stringify(data)
      });
      clearTimeout(timeout);

      // レスポンス本文を判定して出力
      const ct = res.headers.get('content-type') || '';
      let bodyText = '';
      try {
        if (ct.includes('application/json')) {
          const j = await res.json();
          if (data.mode === 'status'){
            bodyText = `doorState: ${j.body.doorState}, lockState: ${j.body.lockState}`;
          } else {
            bodyText = JSON.stringify(j, null, 2);
          }
        } else {
          bodyText = await res.text();
        }
      } catch (e) {
        bodyText = '(本文の読み取りに失敗)';
      }

      const head = `${ucLabel} 完了: HTTP ${res.status}${res.ok ? ' OK' : ''}`;
      setStatus(head, bodyText);
      return res;
    } catch (err) {
      const msg = (err && err.name === 'AbortError') ? 'タイムアウト' : (err && err.message) ? err.message : String(err);
      setStatus(`${ucLabel} 失敗: ${msg}`);
    } finally {
      lockBtn.disabled = false;
      unlockBtn.disabled = false;
    }
  }

  // 施錠ボタンのクリック処理
  if (lockBtn) {
    lockBtn.addEventListener('click', () => {
      const authToken = passwordInput.value.trim();
      saveCredentials();
      sendPostRequest(BASE_URL, {mode: 'lock'}, authToken, '施錠');
    });
  }

  // 解錠ボタンのクリック処理
  if (unlockBtn) {
    unlockBtn.addEventListener('click', () => {
      const authToken = passwordInput.value.trim();
      if (!authToken) {
        setStatus('認証パスワードを入力してください。');
        return;
      }
      saveCredentials();
      sendPostRequest(BASE_URL, {mode: 'unlock'}, authToken, '解錠');
    });
  }

  if (chkLockStatusBtn) {
    chkLockStatusBtn.addEventListener('click', () => {
      const authToken = passwordInput.value.trim();
      if (!authToken) {
        setStatus('認証パスワードを入力してください。');
        return;
      }
      saveCredentials();
      sendPostRequest(BASE_URL, {mode: 'status'}, authToken, '現在のlock状態を確認');
    });
  }

  // フォームサブミット処理（パスワードマネージャー用）
  if (credentialsForm) {
    credentialsForm.addEventListener('submit', (e) => {
      e.preventDefault(); // フォーム送信を完全に停止
      
      // 入力値を確認
      const username = idInput.value.trim();
      const password = passwordInput.value.trim();
      
      if (!username || !password) {
        setStatus('ユーザーIDとパスワードを入力してください。');
        return;
      }
      
      // 認証情報を保存
      saveCredentials();
      setStatus('ログイン成功', '認証情報が保存されました。');
      
      // パスワードマネージャー用に別の方法を試行
      // 方法1: Credential Management API を使用（対応ブラウザのみ）
      if ('credentials' in navigator && 'PasswordCredential' in window) {
        try {
          const cred = new PasswordCredential({
            id: username,
            password: password,
            name: username
          });
          navigator.credentials.store(cred);
          console.log('Credential stored via API');
        } catch (err) {
          console.log('Credential API not supported:', err);
        }
      }
      
      // 方法2: 従来型パスワードマネージャーのため、フォーム要素を一時的に変更
      // パスワードが変更された時のみ動作するトリガー
      if (passwordInput.value !== passwordInput.defaultValue) {
        // フォームデータ変更イベントをトリガー
        passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
        passwordInput.dispatchEvent(new Event('change', { bubbles: true }));
        
        // フォーカス離脱イベントも発生させる
        passwordInput.blur();
        setTimeout(() => {
          idInput.focus();
          setTimeout(() => {
            passwordInput.focus();
          }, 100);
        }, 100);
      }
      
      setTimeout(() => {
        setStatus('準備完了', '施錠/解錠操作が可能です。');
      }, 1500);
    });
  }

  // 入力値の変更を監視して自動保存
  if (passwordInput) {
    passwordInput.addEventListener('input', () => {
      if (passwordInput.value.trim()) {
        saveCredentials();
      }
    });
  }

  if (idInput) {
    idInput.addEventListener('input', () => {
      if (idInput.value.trim()) {
        saveCredentials();
      }
    });
  }

  // パスワード表示/非表示切り替え
  if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      togglePasswordBtn.textContent = isPassword ? '👁️' : '🙈';
      togglePasswordBtn.setAttribute('aria-label', isPassword ? 'パスワードを表示' : 'パスワードを隠す');
    });
  }

  // Service Worker登録
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(registration => {
        console.log('SW: Registered successfully');
      })
      .catch(error => {
        console.error('SW: Registration failed', error);
      });
  }

  // ページ読み込み時に保存されたクレデンシャルを復元
  loadCredentials();

  // 初期表示
  setStatus('準備完了。必要に応じて app.js の URL を設定してください。');
})();
