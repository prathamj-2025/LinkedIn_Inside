#!/bin/bash
# usage: resp.sh <index.html>   -> runs resp.js inside an iframe at each required size
S="$(cd "$(dirname "$0")" && pwd)"
python3 - "$1" "$S" <<'EOF'
import sys; F,S=sys.argv[1],sys.argv[2]
s=open(F).read(); t=open(S+"/resp.js").read()
pre='<script>window.__errs=[];window.addEventListener("error",function(e){window.__errs.push(e.message+" @"+e.lineno);});</script>\n'
s=s.replace("<script>\n(function(){",pre+"<script>\n(function(){",1)
open(S+"/resp_app.html","w").write(s.replace("</body>",t+"</body>",1))
EOF
for sz in 320x568 390x844 768x1024 1024x768 1366x768 1440x900; do
 w=${sz%x*}; h=${sz#*x}; ww=$(( w<520 ? 520 : w )); wh=$(( h+20 ))
 cat > "$S/resp_wrap.html" <<HTML
<!doctype html><html><body style="margin:0"><iframe src="resp_app.html" width="$w" height="$h" style="border:0;display:block"></iframe>
<script>window.addEventListener("message",function(e){var p=document.createElement("pre");p.id="__R";p.textContent=e.data;document.body.appendChild(p);});</script></body></html>
HTML
 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-first-run --hide-scrollbars --allow-file-access-from-files --user-data-dir="$S/chprof" --virtual-time-budget=4000 --window-size=$ww,$wh --dump-dom "file://$S/resp_wrap.html" 2>/dev/null \
 | python3 -c 'import sys,re,html;m=re.search(r"<pre id=\"__R\">(.*?)</pre>",sys.stdin.read(),re.S);print(html.unescape(m.group(1)) if m else "NO RESULTS '$sz'")'
done
