import urllib.request, urllib.parse, json, time, sys

CLIENT_ID = "1d3be81d-343e-4fd8-ab83-cae70729e811"
TENANT = "55997c5f-3853-427e-8bdd-2bc57e41c7d9"
BASE = "https://login.microsoftonline.com/" + TENANT + "/oauth2/v2.0"
SCOPES = "offline_access User.Read Mail.Read Mail.Send Mail.ReadWrite Calendars.Read Calendars.ReadWrite Contacts.Read Tasks.ReadWrite"

data = urllib.parse.urlencode({"client_id": CLIENT_ID, "scope": SCOPES}).encode()
resp = urllib.request.urlopen(urllib.request.Request(BASE + "/devicecode", data=data))
dc = json.loads(resp.read().decode())
print(">>> CODE: " + dc["user_code"])
print(">>> URL: https://login.microsoft.com/device")
print(">>> " + str(dc["expires_in"] // 60) + " minutes")
sys.stdout.flush()

device_code = dc["device_code"]
interval = dc.get("interval", 5)

for i in range(180):
    time.sleep(interval)
    data = urllib.parse.urlencode({
        "grant_type": "urn:ietf:params:oauth:grant-type:device_code",
        "client_id": CLIENT_ID,
        "device_code": device_code
    }).encode()
    try:
        resp = urllib.request.urlopen(urllib.request.Request(BASE + "/token", data=data))
        result = json.loads(resp.read().decode())
        tokens = {
            "access_token": result["access_token"],
            "refresh_token": result.get("refresh_token", ""),
            "expires_in": result.get("expires_in", 3600),
            "token_type": result.get("token_type", "Bearer"),
            "scope": result.get("scope", ""),
            "expires_at": int(time.time() * 1000) + (result.get("expires_in", 3600) * 1000)
        }
        with open("/home/lorys/.outlook-mcp-tokens.json", "w") as f:
            json.dump(tokens, f, indent=2)
        print("")
        print("TOKEN SAVED OK")
        print("Scopes: " + result.get("scope", "n/a"))
        sys.exit(0)
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read().decode())
            err = body.get("error", "unknown")
        except Exception:
            print("HTTP " + str(e.code))
            sys.exit(1)
        if err == "authorization_pending":
            print(".", end="", flush=True)
            continue
        elif err == "slow_down":
            interval += 5
            continue
        elif err == "expired_token":
            print("EXPIRED")
            sys.exit(1)
        else:
            print("Error: " + err)
            print(body.get("error_description", ""))
            sys.exit(1)
print("TIMEOUT")
