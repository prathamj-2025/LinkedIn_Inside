<script>
setTimeout(function(){
var R=[], W=window.innerWidth;
function vis(el){if(!el)return false; var r=el.getBoundingClientRect(); return el.offsetParent!==null && r.width>0 && r.right<=W+1 && r.left>=-1;}
function nav(h){location.hash=h; window.dispatchEvent(new HashChangeEvent("hashchange"));}
["inside","home","network","jobs","messaging","notifications"].forEach(function(v){
  nav("#"+v);
  var sw=document.documentElement.scrollWidth;
  if(sw>W) R.push("FAIL "+W+" "+v+" overflow scrollW="+sw);
});
nav("#inside");
var names=Array.prototype.map.call(document.querySelectorAll(".gnav-right .gitem"),function(b){
  if(getComputedStyle(b).display==="none") return null;
  var l=b.querySelector(".lbl"); var named=b.getAttribute("aria-label")||(l&&getComputedStyle(l).display!=="none"&&l.textContent.trim());
  return named?null:(b.getAttribute("data-nav"));}).filter(Boolean);
if(names.length) R.push("FAIL "+W+" nav without name: "+names.join(","));
var need=["#lkSaved","#lkGroups","#lkDir"];
if(W<=860) need.push("#lkTopics");
need.forEach(function(s){ if(!vis(document.querySelector(s))) R.push("FAIL "+W+" not reachable "+s); });
if(!vis(document.querySelector("#topics .jtop"))&&document.querySelector("#topics .jtop").getBoundingClientRect().width===0) R.push("FAIL "+W+" topics hidden");
nav("#home"); ["#hkSaved","#hkGroups","#hkEvents","#hkNews"].forEach(function(s){ if(!vis(document.querySelector(s))) R.push("FAIL "+W+" home not reachable "+s); });
nav("#jobs"); ["#jbPrefs","#jbMy"].forEach(function(s){ if(!vis(document.querySelector(s))) R.push("FAIL "+W+" jobs not reachable "+s); });
nav("#notifications"); if(!vis(document.querySelector("#nfSettings"))) R.push("FAIL "+W+" notif settings not reachable");
nav("#inside");
if(W<=860){ document.querySelector("#lkTopics").click();
  var tt=document.querySelector("#topics").getBoundingClientRect().top;
  if(!(tt>40&&tt<window.innerHeight)||!document.activeElement.classList.contains("jtop")) R.push("FAIL "+W+" topics jump: top="+Math.round(tt)+" focus="+document.activeElement.className);
  window.scrollTo(0,0); }
if(!R.length) R.push("PASS "+W);
var pre=document.createElement("pre"); pre.id="__R"; pre.textContent=R.join("\n"); document.body.appendChild(pre);
},100);
</script>
