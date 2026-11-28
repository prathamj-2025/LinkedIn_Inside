#!/bin/bash
# usage: find.sh <index.html> [chatTool-override]
S="$(cd "$(dirname "$0")" && pwd)"
python3 - "$1" "$S" "${2:-}" <<'EOF'
import sys; F,S,tool=sys.argv[1],sys.argv[2],sys.argv[3]
s=open(F).read()
if tool: s=s.replace('chatTool:"gchat"','chatTool:'+tool,1)
pre='<script>window.__errs=[];window.addEventListener("error",function(e){window.__errs.push(e.message+" @"+e.lineno);});</script>\n'
s=s.replace("<script>\n(function(){",pre+"<script>\n(function(){",1)
t=open(S+"/find23.js").read() if tool else open(S+"/find.js").read()
open(S+"/find.html","w").write(s.replace("</body>",t+"</body>",1))
EOF
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-first-run --hide-scrollbars --user-data-dir="$S/chprof" --virtual-time-budget=3000 --window-size=1366,768 --dump-dom "file://$S/find.html" 2>/dev/null \
 | python3 -c 'import sys,re,html;m=re.search(r"<pre id=\"__R\">(.*?)</pre>",sys.stdin.read(),re.S);print(html.unescape(m.group(1)) if m else "NO RESULTS")'
