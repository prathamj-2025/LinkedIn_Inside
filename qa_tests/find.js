<script>
/* Findings probe: PASS = finding no longer reproduces, FAIL = still reproduces. Run at 1366x768. */
(function(){
var R=[];
function ok(n,c,d){R.push((c?"PASS ":"FAIL ")+n+(d!==undefined?" :: "+d:""));}
function $(s){return document.querySelector(s);} function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s));}
function clk(el){if(typeof el==="string")el=$(el); el.click();}
function typ(el,v){if(typeof el==="string")el=$(el); el.value=v; el.dispatchEvent(new Event("input",{bubbles:true}));}
function nav(h){location.hash=h; window.dispatchEvent(new HashChangeEvent("hashchange"));}
function closeAll(){for(var k=0;k<6;k++){var o=$$(".scrim").filter(function(s){return !s.hidden;}); if(!o.length)break; var c=o[o.length-1].querySelector("[data-close]"); if(c)c.click(); else break;}}
function openPro(id){var b=document.createElement("button"); b.className="opro"; b.setAttribute("data-per",id); document.body.appendChild(b); b.click(); b.parentNode.removeChild(b);}
function visible(el){return !!el&&el!==document.body&&el.offsetParent!==null;}
function tabFrom(el,shift){ el.focus(); var ev=new KeyboardEvent("keydown",{key:"Tab",shiftKey:!!shift,bubbles:true,cancelable:true}); el.dispatchEvent(ev); return ev.defaultPrevented; }
function pub(text){ clk("#openComp"); typ("#ptext",text); clk("#pub"); }
try{
 // QA-17 search matching
 typ("#fs","Sao Paulo"); var ppl=$$("#feed .pprow").map(function(b){return b.getAttribute("data-per");});
 ok("QA-17a accent folding finds Ana for 'Sao Paulo'", ppl.indexOf("ana")>-1, "people="+ppl.join(","));
 typ("#fs","Ana"); var posts=$$("#feed article.post"), byAna=posts.filter(function(a){return /Ana Ribeiro/.test(a.querySelector(".pname,.nm,.n,b")?a.textContent:"");}).length;
 ok("QA-17b 'Ana' shows Ana as a person", $$("#feed .pprow")[0]&&$$("#feed .pprow")[0].getAttribute("data-per")==="ana", "posts="+posts.length);
 ok("QA-17c result count shown", !!$("#feed .rcount"), $("#feed .rcount")?$("#feed .rcount").textContent:"none");
 typ("#fs","payments berlin"); R.push("INFO QA-17 'payments berlin' posts="+$$("#feed article.post").length+" people="+$$("#feed .pprow").length);
 clk("#fclear");
 // QA-18 linked search inputs
 typ("#fs","kubern"); var g1=$("#gs").value; clk("#fclear"); var g2=$("#gs").value;
 typ("#gs","data"); var f3=$("#fs").value;
 typ("#gs",""); var f4=$("#fs").value, clrHidden=$("#fclear").hidden;
 ok("QA-18 feed/top-bar search stay in sync", g1==="kubern"&&g2===""&&f3==="data"&&f4===""&&clrHidden, [g1,g2,f3,f4,clrHidden].join("|"));
 // QA-34 spaces-only query, self search, wording
 typ("#fs","   "); ok("QA-34a spaces-only hides clear button", $("#fclear").hidden);
 typ("#fs","Khush Nandecha"); ok("QA-34b searching yourself returns something", $$("#feed .pprow").length+$$("#feed article.post").length>0, "people="+$$("#feed .pprow").length+" posts="+$$("#feed article.post").length);
 typ("#fs","zzqqxx"); ok("QA-34c search-specific empty state", /No people or posts match/.test($("#feed").textContent));
 clk("#fclear");
 // QA-20 saved count with hidden posts
 var a=$$("#feed article.post")[2], id=a.getAttribute("data-p"); clk(a.querySelector('[data-a="save"]'));
 var c1=+$("#savedCt").textContent;
 clk($('#feed [data-p="'+id+'"] .pmore')); var hideItem=$$("#menu [data-mi]").filter(function(b){return /Hide this post|Delete post/.test(b.textContent);})[0];
 if(hideItem) clk(hideItem);
 var c2=+$("#savedCt").textContent; clk("#lkSaved"); var inSaved=!!$('#feed article.post[data-p="'+id+'"]')||!!$('#feed .hidp[data-p="'+id+'"]');
 ok("QA-20 hidden post leaves saved count and saved view", c2===c1-1&&!inSaved, "count "+c1+"->"+c2+" inSavedView="+inSaved);
 clk("#lkSaved"); var u=$('#feed .jundo[data-p="'+id+'"]'); if(u) clk(u); else { var po2=null; }
 // re-unsave
 var a3=$('#feed article.post[data-p="'+id+'"]'); if(a3&&a3.querySelector('[data-a="save"]').getAttribute("aria-pressed")==="true") clk(a3.querySelector('[data-a="save"]'));
 // QA-21 reactions only present types
 pub("[QA TEST] reaction check"); var mine=$("#feed article.post"); clk(mine.querySelector('[data-a="like"]')); mine=$("#feed article.post");
 var rxn=mine.querySelectorAll(".rxs .rx").length; ok("QA-21 own post with 1 like shows 1 reaction icon", rxn===1, "icons="+rxn);
 // QA-22 long word wraps
 var long="[QA TEST] "+new Array(31).join("abcdefghij")+" https://example.com/"+new Array(21).join("verylongpath");
 pub(long); var pb=$("#feed article.post .pbody"); ok("QA-22 long word wraps", pb.scrollWidth<=pb.clientWidth+1, "scrollW="+pb.scrollWidth+" clientW="+pb.clientWidth);
 // QA-28 focus after vote and menu save
 var pv=$$("#feed article.post").filter(function(x){return x.querySelector(".jvote");})[0];
 if(pv){ var pid=pv.getAttribute("data-p"); pv.querySelector(".jvote").focus(); clk(pv.querySelector(".jvote"));
   ok("QA-28a focus kept after voting", visible(document.activeElement)&&!!document.activeElement.closest('[data-p="'+pid+'"]'), document.activeElement.tagName+"."+document.activeElement.className); }
 var ms=$$("#feed article.post")[5], msid=ms.getAttribute("data-p"); ms.querySelector(".pmore").focus(); clk(ms.querySelector(".pmore"));
 var sv=$$("#menu [data-mi]").filter(function(b){return /^Save|^Unsave/.test(b.textContent.trim());})[0]; if(sv) clk(sv);
 ok("QA-28b focus kept after Save from post menu", visible(document.activeElement)&&!!document.activeElement.closest('[data-p="'+msid+'"]'), document.activeElement.tagName+"."+document.activeElement.className);
 ms=$('#feed [data-p="'+msid+'"]'); clk(ms.querySelector(".pmore")); sv=$$("#menu [data-mi]").filter(function(b){return /^Save|^Unsave/.test(b.textContent.trim());})[0]; if(sv) clk(sv);
 // QA-27 dialog focus trap (keydown handled)
 clk("#openComp"); var fo=$$("#compModal .mdl button, #compModal .mdl textarea, #compModal .mdl select, #compModal .mdl input").filter(function(e){return e.offsetParent!==null&&!e.disabled;});
 var last=fo[fo.length-1], first=fo[0];
 var trapped=tabFrom(last,false)&&document.activeElement===first; var trapped2=tabFrom(first,true)&&document.activeElement===last;
 var bgInert=!!$(".gnav").inert;
 ok("QA-27 Tab stays inside the open dialog", (trapped&&trapped2)||bgInert, "fwd="+trapped+" back="+trapped2+" inert="+bgInert);
 closeAll();
 // QA-26 route change closes overlays
 openPro("ana"); nav("#home"); var still=!$("#profModal").hidden, ov=document.body.style.overflow;
 ok("QA-26 route change closes profile and unlocks scroll", !still&&ov!=="hidden", "modalOpen="+still+" overflow="+ov);
 closeAll(); nav("#inside");
 // QA-24 message drafts per recipient
 openPro("ana"); clk("#profModal .jmsg"); typ("#cvText","[QA TEST] draft for Ana");
 openPro("diego"); clk("#profModal .jmsg"); var dv=$("#cvText").value; typ("#cvText","[QA TEST] draft for Diego");
 openPro("ana"); clk("#profModal .jmsg"); var av1=$("#cvText").value;
 nav("#messaging"); var row=$('[data-mt="ana"]'); if(!row){ clk("#mNew"); row=$('#listModal [data-per="ana"]'); } if(row) clk(row); var av2=$("#mText").value;
 ok("QA-24 drafts kept per recipient", dv===""&&av1==="[QA TEST] draft for Ana"&&av2==="[QA TEST] draft for Ana", "diegoStart="+JSON.stringify(dv)+" anaPopup="+JSON.stringify(av1)+" anaPage="+JSON.stringify(av2));
 // QA-25 messaging Back focus with a new conversation
 clk("#mNew"); var pick=$$("#listModal [data-per], #listModal .lrow, #newMsg [data-per]").filter(function(b){return b.offsetParent!==null;});
 var target=pick.filter(function(b){return ["owen","fatima","marcus","hannah"].indexOf(b.getAttribute("data-per"))>-1;})[0]||pick[pick.length-1];
 if(target){ clk(target); clk("#mBack"); ok("QA-25 focus on a visible control after Back", visible(document.activeElement), document.activeElement.tagName+"#"+document.activeElement.id+"."+document.activeElement.className); }
 else R.push("UNTESTED QA-25 no new-message picker found");
 closeAll(); nav("#inside");
 // QA-29 right rail reachable at 1366x768
 var rr=$("#v-inside .rail-right"), cs=getComputedStyle(rr);
 var topPx=parseFloat(cs.top)||0, bottomGap=window.innerHeight-(topPx+rr.offsetHeight);
 window.scrollTo(0,document.documentElement.scrollHeight); var lastCard=rr.lastElementChild.getBoundingClientRect(); window.scrollTo(0,0);
 ok("QA-29 whole right rail reachable, clear of the dock", !(cs.position==="sticky"&&bottomGap<48), "pos="+cs.position+" top="+cs.top+" railH="+rr.offsetHeight+" vh="+window.innerHeight+" gapBelowRail="+Math.round(bottomGap));
 window.scrollTo(0,600); var rb=rr.getBoundingClientRect(); window.scrollTo(0,0);
 ok("QA-29 rail bottom visible after a short scroll (600px)", rb.bottom<=window.innerHeight-48, "railBottom="+Math.round(rb.bottom)+" vh="+window.innerHeight);
 // QA-30 structure
 var noH1=["home","network","jobs","notifications","messaging","inside"].filter(function(v){return !$("#v-"+v+" h1");});
 ok("QA-30a every page has an h1", !noH1.length, "missing="+noH1.join(","));
 ok("QA-30b Messaging has a main landmark", !!$("#v-messaging main, #v-messaging [role=main]"));
 ok("QA-30c filter pills expose aria-pressed", $$("#pills .pill").every(function(p){return p.hasAttribute("aria-pressed");}) && $$("#types .pill").every(function(p){return p.hasAttribute("aria-pressed");}));
 clk($('.gitem[data-nav="Me"]')); ok("QA-30d menu has an accessible name", !!($("#menu").getAttribute("aria-label")||$("#menu").getAttribute("aria-labelledby")), $("#menu").getAttribute("aria-label")); document.body.click();
 clk("#openComp"); $("#ptext").focus(); var ts=getComputedStyle($("#ptext"));
 ok("QA-30e composer textarea shows focus", ts.outlineStyle!=="none"||ts.boxShadow!=="none", "outline="+ts.outlineStyle+" shadow="+ts.boxShadow); closeAll();
 // QA-31 reduced motion (static check of CSS + JS)
 var css=Array.prototype.map.call(document.querySelectorAll("style"),function(s){return s.textContent;}).join("");
 var rm=(css.match(/prefers-reduced-motion:\s*reduce\)\s*\{[^@]*/g)||[]).join(" ");
 ok("QA-31a reduced motion stops highlight + smooth scroll", /flash/.test(rm)&&/scroll-behavior/.test(rm), rm.slice(0,160));
}catch(err){R.push("FAIL exception :: "+err.message+" "+(err.stack||"").split("\n")[1]);}
(window.__errs||[]).forEach(function(e){R.push("FAIL jserror :: "+e);});
var pre=document.createElement("pre"); pre.id="__R"; pre.textContent=R.join("\n"); document.body.appendChild(pre);
})();
</script>
