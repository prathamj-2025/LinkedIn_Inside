#!/bin/bash
# usage: lay.sh <index.html>
S="$(cd "$(dirname "$0")" && pwd)"
python3 - "$1" "$S" <<'EOF'
import sys; F,S=sys.argv[1],sys.argv[2]
s=open(F).read(); t=open(S+"/lay.js").read()
open(S+"/lay.html","w").write(s.replace("</body>",t+"</body>",1))
EOF
for w in 1280 1176 1100 1060 1024 1001 1000 960 910 880 861 860 820 768 700 600 500; do
 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-first-run --hide-scrollbars --user-data-dir="$S/chprof" --virtual-time-budget=2000 --window-size=$w,900 --dump-dom "file://$S/lay.html" 2>/dev/null \
 | python3 -c 'import sys,re,html;m=re.search(r"<pre id=\"__R\">(.*?)</pre>",sys.stdin.read(),re.S);print(html.unescape(m.group(1)) if m else "NO RESULTS")'
done
