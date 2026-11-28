#!/bin/bash
# usage: fshot.sh <index.html> <out.png> <WxH> [js run inside the app before capture]
# Renders the app in an iframe of exactly WxH (so 320/390 px work) and crops the screenshot to it.
S="$(cd "$(dirname "$0")" && pwd)"; sz=$3; w=${sz%x*}; h=${sz#*x}
python3 - "$1" "$S" "${4:-}" <<'EOF'
import sys; F,S,js=sys.argv[1],sys.argv[2],sys.argv[3]
s=open(F).read()
open(S+"/fs_app.html","w").write(s.replace("</body>","<script>setTimeout(function(){"+js+"},80)</script></body>",1))
EOF
ww=$(( w<520 ? 520 : w ))
cat > "$S/fs_wrap.html" <<HTML
<!doctype html><html><body style="margin:0;background:#fff"><iframe src="fs_app.html" width="$w" height="$h" style="border:0;display:block;margin:0 auto"></iframe></body></html>
HTML
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-first-run --hide-scrollbars --allow-file-access-from-files --user-data-dir="$S/chprof" --virtual-time-budget=2500 --window-size=$ww,$h --screenshot="$S/fs_raw.png" "file://$S/fs_wrap.html" 2>/dev/null
sips -c $h $w --cropOffset 0 0 "$S/fs_raw.png" --out "$2" >/dev/null && echo "$2"
