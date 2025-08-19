"""

SwitchBot Cloud API v1.1 を使った施錠/解錠サービス

環境変数に必要情報をセットしてください。

SWITCHBOT_TOKEN
SWITCHBOT_SECRET
SWITCHBOT_DEVICE_ID
TOKEN

Google Cloud Functions (Gen2) と、ローカルのFlaskで動作します。

Functionsへのデプロイは、
gfunctions_setup.bash を参照

"""


import os, time, uuid, hmac, hashlib, base64, requests, json
from dotenv import load_dotenv
try:
    load_dotenv()
except FileNotFoundError:
    pass
from flask import Flask, request, jsonify, make_response

# ==== 必要情報をセット ====
TOKEN  = os.getenv("SWITCHBOT_TOKEN")  or "YOUR_TOKEN"
SECRET = os.getenv("SWITCHBOT_SECRET") or "YOUR_SECRET"
DEVICE_ID = os.getenv("SWITCHBOT_DEVICE_ID") or "YOUR_DEVICE_ID"
OWN_TOKEN = os.getenv("TOKEN")
BASE_URL = "https://api.switch-bot.com"

app = Flask(__name__)

def build_headers(token: str, secret: str) -> dict:
    """SwitchBot Cloud API v1.1 の署名付ヘッダ"""
    t = str(int(time.time() * 1000))          # 13桁ミリ秒
    nonce = str(uuid.uuid4())
    raw = (token + t + nonce).encode("utf-8")
    sign = base64.b64encode(hmac.new(secret.encode("utf-8"), raw, hashlib.sha256).digest()).decode()
    return {
        "Authorization": token,
        "t": t,
        "nonce": nonce,
        "sign": sign,
        "Content-Type": "application/json; charset=utf8",
    }

def _handle_lock_control(req) -> dict:
    """ロックコントロールのメイン処理（Flask/GCF 共通）"""
    mode = None
    device_id = DEVICE_ID

    if req.method == "POST":
        payload = {}
        try:
            payload = req.get_json(silent=True) or {}
        except Exception:
            payload = {}
        # POST 時は body または query から取得
        mode = payload.get("mode") or req.args.get("mode") or "lock"
        if not payload.get("auth_token") == OWN_TOKEN and not mode == 'lock':
            return cors(make_response(jsonify({"message": "Forbidden"}), 403))
        device_id = (
            payload.get("device_id")
            or req.args.get("device_id")
            or DEVICE_ID
        )

    # 安全側に倒す（未知値は "lock"）
    mode = (mode or "lock").lower()
    if mode not in ("lock", "unlock", "status"):
        mode = "lock"
    if mode == "status":
        url = f"{BASE_URL}/v1.1/devices/{device_id}/status"
        r = requests.get(url, headers=build_headers(TOKEN, SECRET), timeout=10)
        r.raise_for_status()
        return cors(make_response(jsonify(r.json()), 200))
    elif mode in ("lock", "unlock"):
        url = f"{BASE_URL}/v1.1/devices/{device_id}/commands"
        body = {
            "command": "lock" if mode == "lock" else "unlock",
            "parameter": "default",
            "commandType": "command",
        }
        r = requests.post(url, headers=build_headers(TOKEN, SECRET), json=body, timeout=10)
        r.raise_for_status()
        data = r.json()
        # 成功時はだいたい statusCode=100
        if data.get("statusCode") != 100:
            raise RuntimeError(f"SwitchBot API error: {data}")
        return cors(make_response(jsonify(data), 200))
    else:
        return cors(make_response(jsonify({"message": "Bad Request"}), 400))

@app.route("/lock_control", methods=["POST", "OPTIONS"])
def lock_control_route():
    """ローカル Flask 用のエンドポイント"""
    if request.method == "OPTIONS":
        # プリフライトリクエストに対応
        return cors(make_response("", 200))
    return _handle_lock_control(request)


def lock_control(request):
    """Google Cloud Functions (Gen2) エントリポイント"""
    if request.method == "OPTIONS":
        # プリフライトリクエストに対応
        return cors(make_response("", 200))
    return _handle_lock_control(request)

def cors(response):
    """CORS対応のヘッダーを設定"""
    response.headers.add("Access-Control-Allow-Origin", "*")
    response.headers.add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    response.headers.add("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization")
    response.headers.add("Access-Control-Max-Age", "3600")
    return response

def view_device_list() -> dict:
    """デバイス一覧"""
    url = f"{BASE_URL}/v1.1/devices"
    r = requests.get(url, headers=build_headers(TOKEN, SECRET), timeout=10)
    r.raise_for_status()
    return r.json()

@app.route('/html-form-for-test')
def html_form_for_test():
    html = f"""
    <!DOCTYPE html>
    <html>  
    <body>
    <form action="/lock_control" method="post">
    <input type="hidden" name="auth_token" value="{OWN_TOKEN}">
    <input type="hidden" name="device_id" value="{DEVICE_ID}">
    <input type="hidden" name="mode" value="lock">
    <input type="submit" value="送信">
    </form>
    </body>
    </html>
    """
    return html

if __name__ == "__main__":
    # Run the local development server
    app.run(host="127.0.0.1", port=8080, debug=True)
