<script>
/* Responsive probe, runs inside an iframe of the target size and posts results to the wrapper. */
setTimeout(function(){
var R=[], W=window.innerWidth, H=window.innerHeight, tag=W+"x"+H;
function $(s){return document.querySelector(s);} function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s));}
function ok(n,c,d){R.push((c?"PASS ":"FAIL ")+tag+" "+n+(c||d===undefined?"":" :: "+d));}
function vis(el){if(!el)return false; var r=el.getBoundingClientRect(); return el.offsetParent!==null&&r.width>0&&r.right<=W+1&&r.left>=-1;}
function inView(el){ if(!el) return false; el.scrollIntoView({block:"nearest"}); var r=el.getBoundingClientRect(); return el.offsetParent!==null&&r.top>=-1&&r.bottom<=H+1&&r.left>=-1&&r.right<=W+1; }
function nav(h){location.hash=h; window.dispatchEvent(new HashChangeEvent("hashchange"));}
function closeAll(){for(var k=0;k<6;k++){var o=$$(".scrim").filter(function(s){return !s.hidden;}); if(!o.length)break; var c=o[o.length-1].querySelector("[data-close]"); if(c)c.click(); else break;}}
function openPro(id){var b=document.createElement("button"); b.className="opro"; b.setAttribute("data-per",id); document.body.appendChild(b); b.click(); b.parentNode.removeChild(b);}
try{
 // 1. overflow on every page
 var over=[];
 ["inside","home","network","jobs","messaging","notifications"].forEach(function(v){ nav("#"+v); var sw=document.documentElement.scrollWidth; if(sw>W) over.push(v+"="+sw); });
 ok("no sideways scroll on any page", !over.length, over.join(" "));
 nav("#inside");
 // 2. navigation: every visible nav button named and inside the screen
 var navBad=$$(".gnav-right .gitem").filter(function(b){return getComputedStyle(b).display!=="none";}).filter(function(b){
   var l=b.querySelector(".lbl"); var named=b.getAttribute("aria-label")||(l&&l.textContent.trim()); return !named||!vis(b);}).map(function(b){return b.getAttribute("data-nav");});
 ok("nav buttons named and on screen", !navBad.length, navBad.join(","));
 // 3. directory access + dialog fits
 var dirEntry=[$("#lkDir"),$("#dirBtn")].filter(vis)[0];
 ok("company directory entry visible", !!dirEntry);
 if(dirEntry){ dirEntry.click(); var m=$("#listModal .mdl").getBoundingClientRect();
   ok("directory dialog fits the width", m.left>=-1&&m.right<=W+1, Math.round(m.left)+".."+Math.round(m.right));
   ok("directory search usable", inView($("#dirQ"))); closeAll(); }
 // 4. sidebar reachability
 if(W<=860){ var tb=$("#lkTopics"); ok("Topics & events shortcut visible", vis(tb));
   if(tb){ tb.click(); var tt=$("#topics").closest(".card").getBoundingClientRect(); ok("shortcut lands on topics", tt.top>=40&&tt.top<H, Math.round(tt.top)); window.scrollTo(0,0);} }
 else { var rr=$("#v-inside .rail-right"), cs=getComputedStyle(rr), gap=H-((parseFloat(cs.top)||0)+rr.offsetHeight);
   ok("right rail fully reachable, clear of dock", !(cs.position==="sticky"&&gap<48), "top="+cs.top+" railH="+rr.offsetHeight); }
 ["#lkSaved","#lkGroups","#lkDir"].forEach(function(s){ ok("rail link "+s+" visible", vis($(s))); });
 // 5. dialogs: composer Post button reachable, profile buttons on screen
 $("#openComp").click(); var pm=$("#compModal .mdl").getBoundingClientRect();
 ok("composer fits the width", pm.left>=-1&&pm.right<=W+1); ok("composer Post button reachable", inView($("#pub")));
 closeAll();
 openPro("ana"); ok("profile Message button reachable", inView($("#profModal .jmsg"))); ok("profile Google Chat button reachable", inView($("#profModal .jchat")));
 // 6. messaging controls: pop-up from profile, then the Messaging page
 $("#profModal .jmsg").click();
 var cvOK=!$("#convo").hidden&&inView($("#cvText"))&&inView($("#cvSend"));
 ok("message pop-up input and Send on screen", cvOK);
 $("#cvClose").click(); closeAll();
 nav("#messaging"); var row=$("#mRows .mrow"); if(row) row.click();
 ok("Messaging page input and Send on screen", inView($("#mText"))&&inView($("#mSend")));
 if(W<=860){ ok("Messaging Back visible on narrow screens", vis($("#mBack"))); $("#mBack").click(); ok("Back leaves focus on a visible control", vis(document.activeElement)&&document.activeElement!==document.body, document.activeElement.id||document.activeElement.className); }
 nav("#inside");
}catch(err){R.push("FAIL "+tag+" exception :: "+err.message);}
(window.__errs||[]).forEach(function(e){R.push("FAIL "+tag+" jserror :: "+e);});
parent.postMessage(R.join("\n"),"*");
},150);
</script>
