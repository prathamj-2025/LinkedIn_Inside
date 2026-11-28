<script>
/* QA-23 probe: run with an invalid chatTool. PASS = profiles still open and LinkedIn Message works. */
(function(){
var R=[];
function ok(n,c,d){R.push((c?"PASS ":"FAIL ")+n+(d!==undefined?" :: "+d:""));}
function $(s){return document.querySelector(s);}
try{
 ["ana","fatima","kofi"].forEach(function(id){
   var b=document.createElement("button"); b.className="opro"; b.setAttribute("data-per",id); document.body.appendChild(b); b.click(); b.parentNode.removeChild(b);
   var open=!$("#profModal").hidden, msg=$("#profModal .jmsg"), chat=$("#profModal .jchat");
   ok("QA-23 "+id+" profile opens with Message and no broken chat button", open&&!!msg&&!chat, "open="+open+" msg="+!!msg+" chat="+!!chat);
   if(msg){ msg.click(); ok("QA-23 "+id+" LinkedIn Message opens", !$("#convo").hidden); $("#cvClose").click(); }
   var x=$("#profModal [data-close]"); if(x&&!$("#profModal").hidden) x.click();
 });
}catch(err){R.push("FAIL exception :: "+err.message);}
(window.__errs||[]).forEach(function(e){R.push("FAIL jserror :: "+e);});
var pre=document.createElement("pre"); pre.id="__R"; pre.textContent=R.join("\n"); document.body.appendChild(pre);
})();
</script>
