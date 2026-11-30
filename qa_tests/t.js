<script>
(function(){
var R=[],E=window.__errs||[];
function ok(n,c,d){R.push((c?"PASS ":"FAIL ")+n+(c?"":" :: "+(d||"")));}
function $(s){return document.querySelector(s);} function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s));}
function clk(el){if(typeof el==="string")el=$(el); el.click();}
function typ(el,v){if(typeof el==="string")el=$(el); el.value=v; el.dispatchEvent(new Event("input",{bubbles:true}));}
function feedIds(){return $$("#feed article.post").map(function(a){return a.getAttribute("data-p");});}
function tx(){return $("#toast .tx").textContent;}
function nav(h){location.hash=h; window.dispatchEvent(new HashChangeEvent("hashchange"));}
function openPro(id){var b=document.createElement("button"); b.className="opro"; b.setAttribute("data-per",id); document.body.appendChild(b); b.click(); b.parentNode.removeChild(b);}
function closeAll(){for(var k=0;k<6;k++){var o=$$(".scrim").filter(function(s){return !s.hidden;}); if(!o.length)break; var c=o[o.length-1].querySelector("[data-close]"); if(c)c.click(); else break;}}
try{
 ok("default route is Inside", !$("#v-inside").hidden, "inside hidden");
 ok("prototype note removed", !$("#protoNote"));
 ok("site-wide prototype disclaimer above the header", !!$("#pbar")&&/Not affiliated with/.test($("#pbar").innerText)&&$("#pbar").compareDocumentPosition($(".gnav"))&Node.DOCUMENT_POSITION_FOLLOWING);
 ok("tab title names the prototype, not LinkedIn or Google", !/LinkedIn|Google/.test(document.title), document.title);
 var ids=feedIds();
 ok("other-office posts hidden", ["e1","e3","e4","e5"].every(function(i){return ids.indexOf(i)<0;}), ids.join(","));
 ok("LA office posts visible", ids.indexOf("e2")>-1&&ids.indexOf("c6")>-1, ids.join(","));
 ok("42 posts visible", ids.length===42, ids.length);
 ok("office label", /My Office \(Los Angeles\)/.test($('#feed article[data-p="e2"] .pmeta').textContent), $('#feed article[data-p="e2"] .pmeta').textContent);
 // Post card: counts row, labelled actions, "...more"
 var pc=$$("#feed article.post")[0], pcid=pc.getAttribute("data-p");
 ok("card has counts row + 4 labelled actions", !!pc.querySelector(".psoc .rxn") && $$('#feed [data-p="'+pcid+'"] .pacts .act .lb').map(function(l){return l.textContent;}).join()==="Like,Comment,Save,Send");
 var sm=pc.querySelector(".seemore"); ok("long post is clamped with ...more", !!sm && pc.querySelector(".pbody").classList.contains("clamp"));
 if(sm){ clk(sm); ok("...more expands and takes focus", !$('#feed [data-p="'+pcid+'"] .pbody').classList.contains("clamp") && document.activeElement===$('#feed [data-p="'+pcid+'"] .pbody'));
   clk($('#feed [data-p="'+pcid+'"] [data-a="like"]')); ok("expanded post stays expanded after a like", !$('#feed [data-p="'+pcid+'"] .pbody').classList.contains("clamp") && !$('#feed [data-p="'+pcid+'"] .seemore'));
   clk($('#feed [data-p="'+pcid+'"] [data-a="like"]')); }
 var short=$$("#feed article.post").filter(function(a){return a.querySelector(".pbody").textContent.length<120&&a.querySelector(".pbody").textContent.indexOf("\n")<0;})[0];
 ok("short post has no ...more", !short || !short.querySelector(".seemore"));
 var cb=$('#feed [data-p="'+pcid+'"] .pacts [data-a="comment"]'); clk(cb);
 ok("comment button reports expanded", $('#feed [data-p="'+pcid+'"] .pacts [data-a="comment"]').getAttribute("aria-expanded")==="true");
 clk($('#feed [data-p="'+pcid+'"] .pacts [data-a="comment"]'));
 // QA-07: like keeps order, second click unlikes same post
 var o1=feedIds(), p2=function(){return $('#feed [data-p="p2"]');};
 var rx0=+(($('#feed [data-p="i3"] .psoc .rxn')||{}).textContent||0);
 clk(p2().querySelector('[data-a="like"]'));
 ok("like keeps feed order", feedIds().join()===o1.join(), o1.indexOf("p2")+" -> "+feedIds().indexOf("p2"));
 ok("like keeps focus", document.activeElement===p2().querySelector('[data-a="like"]') && p2().querySelector('[data-a="like"]').getAttribute("aria-pressed")==="true");
 clk(p2().querySelector('[data-a="like"]'));
 ok("second click unlikes same post", p2().querySelector('[data-a="like"]').getAttribute("aria-pressed")==="false" && +(($('#feed [data-p="i3"] .psoc .rxn')||{}).textContent||0)===rx0);
 // QA-08: comment draft survives other actions
 var c1=$$("#feed article.post")[1], cid=c1.getAttribute("data-p");
 clk(c1.querySelector('[data-a="comment"]')); typ(c1.querySelector(".cform input"),"[QA TEST] half-typed comment");
 clk($$("#feed article.post")[3].querySelector('[data-a="like"]'));
 clk($$("#feed article.post")[4].querySelector('[data-a="save"]'));
 var c1b=$('#feed [data-p="'+cid+'"]');
 ok("comment box stays open", !c1b.querySelector(".cwrap").hidden);
 ok("comment draft kept", c1b.querySelector(".cform input").value==="[QA TEST] half-typed comment", c1b.querySelector(".cform input").value);
 clk($$("#feed article.post")[4].querySelector('[data-a="save"]'));
 clk($$("#feed article.post")[3].querySelector('[data-a="like"]'));
 // QA-09: Enter posts; thread stays open; draft cleared
 c1b=$('#feed [data-p="'+cid+'"]'); var n0=c1b.querySelectorAll(".clist > *").length;
 c1b.querySelector(".cform input").focus();
 c1b.querySelector(".cform input").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));
 var c1c=$('#feed [data-p="'+cid+'"]');
 ok("Enter posts comment", c1c.querySelectorAll(".clist > *").length===n0+1, n0+" -> "+c1c.querySelectorAll(".clist > *").length);
 ok("thread stays open after post", !c1c.querySelector(".cwrap").hidden);
 ok("comment input cleared+focused", c1c.querySelector(".cform input").value==="" && document.activeElement===c1c.querySelector(".cform input"));
 ok("new comment visible", /half-typed comment/.test(c1c.querySelector(".clist").textContent));
 clk(c1c.querySelector('[data-a="comment"]')); ok("comment toggle closes", $('#feed [data-p="'+cid+'"] .cwrap').hidden);
 // QA-10: Recent is newest first
 clk("#sortBtn");
 var ages=$$("#feed article.post .pmeta").map(function(m){var x=/^(\d+)\s*(m|h|d|w)/.exec(m.textContent.trim()); return x?+x[1]*({m:1,h:60,d:1440,w:10080})[x[2]]:0;});
 var sorted=ages.every(function(a,i){return i===0||a>=ages[i-1];});
 ok("Recent newest first", sorted, ages.join(","));
 clk("#sortBtn"); ok("Top restored", feedIds().join()===o1.join());
 var tr=$$("#topics .jtop"); var counts=tr.map(function(b){return b.querySelector(".c").textContent;});
 ok("topic counts real", counts.join("|")==="2 posts|3 posts|3 posts|3 posts|2 posts|3 posts", counts.join("|"));
 clk($$("#pills .pill")[4]);
 clk(tr[2]);
 var t=feedIds();
 ok("topic returns its posts", t.slice().sort().join()==="i3,p4,pl2", t.join());
 ok("pill reset to All", $$("#pills .pill")[0].classList.contains("on")&&$$("#pills .pill.on").length===1);
 ok("topic banner", /Topic: Design system v3/.test($("#feed").textContent));
 $$("#topics .jtop").forEach(function(b,i){ clk(b); var n=feedIds().length, c=parseInt(b.querySelector(".c").textContent,10); ok("topic "+i+" count matches", n===c, n+" vs "+c); });
 clk("#topicClear"); ok("topic cleared", feedIds().length===42 && !$("#topicClear"));
 typ("#fs","Kubernetes");
 ok("Kubernetes finds people", $$("#feed .pprow").length>0, $("#feed").textContent.slice(0,200));
 ok("why chip skills", /Skills:/.test(($("#feed .ppl")||{}).textContent||""));
 typ("#fs","pricing");
 var pn=$$("#feed .pprow").map(function(b){return b.getAttribute("data-per");});
 ok("pricing finds Ana", pn.indexOf("ana")>-1, pn.join());
 typ("#fs","onboarding"); ok("onboarding people", $$("#feed .pprow").length>=1, $$("#feed .pprow").length);
 typ("#fs","product"); var np=$$("#feed .pprow").length, all=$(".jallp");
 if(all){ clk(all); ok("show all people", $$("#feed .pprow").length>np, np+" -> "+$$("#feed .pprow").length); } else ok("show all toggle n/a", np<=3, np);
 typ("#fs","zzqqxx"); ok("no-match empty state", /No people or posts match/.test($("#feed").textContent));
 clk("#fclear"); ok("search cleared", feedIds().length===42, feedIds().length);
 clk("#dirBtn"); ok("directory search box", !!$("#dirQ"));
 var before=$$("#dirList .lrow").length; typ("#dirQ","kubernetes");
 ok("directory filters", $$("#dirList .lrow").length>0 && $$("#dirList .lrow").length<before, before+" -> "+$$("#dirList .lrow").length);
 typ("#dirQ","zzqqxx"); ok("directory no-match", !!$("#dirList .lempty"));
 closeAll();
 clk("#openComp"); typ("#ptext","[QA TEST] internal secret draft");
 closeAll();
 nav("#home");
 clk($(".jpub")); ok("public composer empty", $("#ptext").value==="", $("#ptext").value);
 ok("public publish disabled", $("#pub").disabled);
 typ("#ptext","[QA TEST] public hello"); closeAll();
 nav("#inside");
 clk("#openComp"); ok("internal draft restored", $("#ptext").value==="[QA TEST] internal secret draft", $("#ptext").value);
 var aud=$("#aud"); aud.value="Selected Employee Groups"; aud.dispatchEvent(new Event("change",{bubbles:true}));
 ok("group picker shown", !$("#grpBox").hidden && $$("#grpBox input").length===4);
 clk("#pub"); ok("needs a group", /at least one employee group/.test(tx()) && !$("#compModal").hidden, tx());
 clk($$("#grpBox input")[1]); ok("chip shows group", $("#audChip").textContent==="Product Strategy Guild", $("#audChip").textContent);
 clk("#pub");
 var np0=$("#feed article.post"); ok("group post published", np0 && /Group: Product Strategy Guild/.test(np0.querySelector(".pmeta").textContent), np0&&np0.querySelector(".pmeta").textContent);
 ok("composer reset", $("#aud").value==="Entire Organization" && $("#grpBox").hidden && $$("#grpBox input:checked").length===0);
 clk("#openComp"); ok("draft cleared after publish", $("#ptext").value==="", $("#ptext").value); closeAll();
 clk(np0.querySelector('[data-a="send"]'));
 var names=$$("#shList .n").map(function(n){return n.textContent;});
 ok("share list limited to group", names.length===4, names.join(","));
 clk($("#shList .shbox")); clk("#shSend");
 ok("send toast honest", /^Prototype: nothing was sent/.test(tx()), tx());
 closeAll();
 var e2=$('#feed article[data-p="e2"]'); clk(e2.querySelector('[data-a="send"]'));
 var n2=$$("#shList .n").map(function(n){return n.textContent;});
 ok("office post share limited", n2.length>0 && n2.length<15, n2.length+": "+n2.join(","));
 closeAll();
 nav("#home");
 clk($(".jpub")); ok("public draft kept", $("#ptext").value==="[QA TEST] public hello", $("#ptext").value);
 clk("#pub"); ok("public published", /LinkedIn feed/.test(tx()), tx());
 var h1=$$("#homeFeed article.post")[2], hid=h1.getAttribute("data-p");
 clk(h1.querySelector('[data-a="comment"]')); var hi=h1.querySelector(".cform input"); typ(hi,"[QA TEST] home comment"); hi.focus();
 hi.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));
 var h2=$('#homeFeed [data-p="'+hid+'"]');
 ok("home comment via Enter, thread open", /home comment/.test(h2.querySelector(".clist").textContent) && !h2.querySelector(".cwrap").hidden);
 nav("#inside");
 ["ana","lars","fatima"].forEach(function(id){
   openPro(id);
   ok("profile "+id+" opens", !$("#profModal").hidden);
   var ch=$("#profModal .jchat"); ok("chat btn "+id, !!ch);
   if(ch&&id!=="fatima"){ ch.click(); ok("handoff "+id, /Google Chat/.test(document.body.innerText)); }
   closeAll();
 });
 openPro("kofi"); ok("ext no chat btn", !$("#profModal .jchat")); closeAll();
}catch(err){R.push("FAIL exception :: "+err.message+" "+err.stack);}
R=R.concat(E.map(function(e){return "FAIL jserror :: "+e;}));
var pre=document.createElement("pre"); pre.id="__R"; pre.textContent=R.join("\n"); document.body.appendChild(pre);
})();
</script>
