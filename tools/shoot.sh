#!/bin/bash
# LETTERLOOM screenshot shooter — one real render per staged state.
# Usage: bash tools/shoot.sh   (server must be up on :8080)
set -euo pipefail
CHROME="$HOME/.cache/puppeteer/chrome/linux-158.0.8127.88/chrome-linux64/chrome"
cd "$(dirname "$0")/.."
for spec in "1-cover.jpg:cover" "2-howto.jpg:howto" "3-fullwarp.jpg:fullwarp" "4-end.jpg:end"; do
  OUT="${spec%%:*}"; SHOT="${spec##*:}"
  TMP="$(mktemp /tmp/loom_XXXXXX.png)"
  "$CHROME" --headless=new --no-sandbox --disable-gpu --window-size=1280,720 \
    --virtual-time-budget=6000 --screenshot="$TMP" \
    "http://localhost:8080/?shot=${SHOT}" >/dev/null 2>&1
  python3 - "$TMP" "screenshots/$OUT" <<'EOF'
import sys, os
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
assert im.size == (1280, 720), im.size
im.save(sys.argv[2], 'JPEG', quality=84, optimize=True)
print(sys.argv[2], os.path.getsize(sys.argv[2]), 'bytes')
EOF
  rm -f "$TMP"
done
