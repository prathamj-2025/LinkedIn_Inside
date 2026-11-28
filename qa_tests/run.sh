#!/bin/bash
# usage: run.sh <index.html>
S="$(cd "$(dirname "$0")" && pwd)"
python3 - "$1" "$S" <<'EOF'
import sys; F,S=sys.argv[1],sys.argv[2]
s=open(F).read(); t=open(S+"/t.js").read()
pre='<script>window.__errs=[];window.addEventListener("error",function(e){window.__errs.push(e.message+" @"+e.lineno);});</script>\n'
s=s.replace("<script>\n(function(){",pre+"<script>\n(function(){",1)
s=s.replace("</body>",t+"</body>",1)
open(S+"/test.html","w").write(s)
EOF
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-first-run --user-data-dir="$S/chprof" --virtual-time-budget=3000 --dump-dom "file://$S/test.html" 2>/dev/null \
 | python3 -c 'import sys,re,html;m=re.search(r"<pre id=\"__R\">(.*?)</pre>",sys.stdin.read(),re.S);print(html.unescape(m.group(1)) if m else "NO RESULTS")'
