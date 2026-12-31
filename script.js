"use strict";
const $ = id => document.getElementById(id);
const person = new URLSearchParams(location.search).get("person");
const recipient = [...document.querySelectorAll("#recipients [data-person]")]
  .find(el => el.dataset.person === person);

if (!recipient) {
  $("invalid").hidden = false;
} else {
  document.querySelectorAll("[data-fill]").forEach(el => {
    el.textContent = recipient.dataset[el.dataset.fill] || "";
  });
  $("personal-message").textContent = recipient.textContent.trim();
  $("experience").hidden = false;
  initEnvelope();
  initMusic();
  initLogo();
}

function initEnvelope() {
  const envelope = $("envelope");
  envelope.addEventListener("click", () => {
    if (envelope.classList.contains("open")) return;
    envelope.classList.add("open");
    envelope.setAttribute("aria-expanded", "true");
    $("envelope-hint").style.opacity = "0";
    $("journey").hidden = false;
    setTimeout(() => $("letter").scrollIntoView({behavior:"smooth",block:"start"}), 1750);
  });
}

function initMusic() {
  const arm = $("tonearm"), pivot = $("pivot"), vinyl = $("vinyl");
  const audio = $("background-music"), button = $("music-toggle"), status = $("music-status");
  let angle = -8, pointer = null, offset = 0, placed = false, startX, startY, moved = false;
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  function setAngle(v) {
    angle = v;
    arm.style.setProperty("--angle", v + "deg");
  }
  function pointerAngle(e) {
    const r = pivot.getBoundingClientRect();
    return Math.atan2(-(e.clientX-r.left-r.width/2), e.clientY-r.top-r.height/2)*180/Math.PI;
  }
  function overRecord() {
    const tip = arm.querySelector(".needle").getBoundingClientRect(), record = vinyl.getBoundingClientRect();
    const dx = tip.left+tip.width/2-record.left-record.width/2;
    const dy = tip.top+tip.height/2-record.top-record.height/2;
    const d = Math.hypot(dx,dy), r = record.width/2;
    return d >= r*.25 && d <= r*.98;
  }
  function place() {
    placed = true;
    arm.classList.remove("dragging","ready");
    setAngle(34);
    audio.play().catch(() => { status.textContent=status.dataset.error; });
  }
  arm.addEventListener("pointerdown", e => {
    if (placed || pointer !== null || e.button !== 0) return;
    e.preventDefault();
    pointer=e.pointerId; startX=e.clientX; startY=e.clientY; moved=false;
    offset=angle-pointerAngle(e);
    arm.setPointerCapture(pointer);
    arm.classList.add("dragging");
  });
  arm.addEventListener("pointermove", e => {
    if (e.pointerId !== pointer) return;
    if (Math.hypot(e.clientX-startX,e.clientY-startY)>5) moved=true;
    const next=pointerAngle(e)+offset;
    setAngle(clamp(next,-12,72));
    arm.classList.toggle("ready",overRecord());
  });
  function release(e,cancelled=false) {
    if (pointer !== e.pointerId) return;
    const hit=overRecord(), id=pointer;
    pointer=null;
    arm.classList.remove("dragging","ready");
    if(arm.hasPointerCapture(id)) arm.releasePointerCapture(id);
    if (!cancelled && moved && hit) place();
    else setAngle(-8);
  }
  arm.addEventListener("pointerup", e => release(e));
  arm.addEventListener("pointercancel", e => release(e,true));
  arm.addEventListener("lostpointercapture", e => release(e,true));
  arm.addEventListener("keydown", e => {
    if (e.key==="Enter" || e.key===" ") {e.preventDefault(); if (!placed || audio.paused) place();}
  });
  button.addEventListener("click", () => {
    if (audio.paused) place();
    else audio.pause();
  });
  audio.addEventListener("playing", () => {
    placed=true; vinyl.classList.add("spinning");
    status.textContent=status.dataset.playing;
    button.textContent=button.dataset.pause;
  });
  audio.addEventListener("pause", () => {
    vinyl.classList.remove("spinning");
    status.textContent=status.dataset.paused;
    button.textContent=button.dataset.play;
  });
  audio.addEventListener("error", () => {
    vinyl.classList.remove("spinning");
    status.textContent=status.dataset.error;
    button.textContent=button.dataset.play;
  });
}

function initLogo() {
  const canvas=$("constellation"), stage=$("logo-stage"), dots=$("dots");
  const ctx=canvas.getContext("2d");
  const size=360;
  // Straight-line silhouette of the supplied Enactus symbol.
  const pts=[[132,28],[200,96],[268,164],[336,232],[247,232],
    [189,289],[132,346],[76,289],[20,232],[76,232],
    [132,232],[132,164],[132,96]];
  let step=0, completed=false;
  const buttons=pts.map(([x,y],i)=>{
    const b=document.createElement("button");
    b.type="button"; b.className="dot"; b.setAttribute("aria-label","Dot "+(i+1)+" of "+pts.length);
    b.style.left=x/size*100+"%"; b.style.top=y/size*100+"%";
    b.disabled=i!==0; b.classList.toggle("active",i===0);
    b.addEventListener("click",()=>{
      if(completed || i!==step) return;
      b.classList.remove("active");
      b.classList.add("done"); b.disabled=true; step++;
      if(step===pts.length){
        completed=true;
        $("star-instruction").textContent=$("star-instruction").dataset.complete;
        $("finale").hidden=false;
        fireworks();
        setTimeout(()=>$("finale").scrollIntoView({behavior:"smooth",block:"nearest"}),400);
      }else{
        buttons[step].classList.add("active");
        buttons[step].disabled=false;
        if (document.activeElement===document.body) buttons[step].focus({preventScroll:true});
      }
      draw();
    });
    dots.appendChild(b);
    return b;
  });
  function polygon(points,fill) {
    ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath(); ctx.fillStyle=fill; ctx.fill();
  }
  function draw(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    ctx.setTransform(canvas.width/size,0,0,canvas.height/size,0,0);
    if(completed){
      ctx.save(); ctx.shadowColor="#ffc530"; ctx.shadowBlur=14;
      polygon([[20,232],[132,232],[132,346]],"#d69c18");
      polygon([[132,28],[336,232],[247,232],[132,346]],"#ffc530");
      ctx.restore();
      polygon([[20,232],[132,232],[132,346]],"#e9a91c");
      polygon([[247,232],[290,186],[336,232]],"#e6a51b");
      polygon([[132,28],[290,186],[132,346]],"#ffd247");
      polygon([[120,232],[132,232],[132,346]],"#b97d10");
      polygon([[247,232],[290,186],[267,232]],"#c48a18");
    }
    if(step>0){
      ctx.beginPath(); ctx.moveTo(...pts[0]);
      for(let i=1;i<step;i++)ctx.lineTo(...pts[i]);
      if(completed)ctx.closePath();
      ctx.lineWidth=2.7; ctx.strokeStyle="#ffe49a";
      ctx.lineJoin="round"; ctx.lineCap="round"; ctx.shadowColor="#ffc530";
      ctx.shadowBlur=10; ctx.stroke(); ctx.shadowBlur=0;
    }
  }
  new ResizeObserver(draw).observe(stage);
  draw();
}

function fireworks(){
  const canvas=$("fireworks"),ctx=canvas.getContext("2d");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce)return;
  let w,h,dpr;
  function resize(){
    w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  resize(); window.addEventListener("resize",resize);
  const colors=["#ffc530","#ffe6a1","#fff8df","#79aefb"];
  let particles=[],start=performance.now(),last=0;
  function burst(x,y){
    for(let i=0;i<65;i++){
      const a=Math.random()*Math.PI*2,s=1+Math.random()*4.8;
      particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,
        color:colors[Math.floor(Math.random()*colors.length)]});
    }
  }
  burst(w*.2,h*.28);burst(w*.8,h*.32);burst(w*.5,h*.16);
  function frame(t){
    ctx.clearRect(0,0,w,h);
    if(t-start<7500 && t-last>420){
      burst(w*(.08+Math.random()*.84),h*(.10+Math.random()*.75));last=t;
    }
    particles=particles.filter(p=>p.life>0);
    for(const p of particles){
      p.x+=p.vx;p.y+=p.vy;p.vy+=.035;p.vx*=.985;p.vy*=.985;p.life-=.012;
      ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;
      ctx.beginPath();ctx.arc(p.x,p.y,1.8,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    if(t-start<7500 || particles.length)requestAnimationFrame(frame);
    else{ctx.clearRect(0,0,w,h);window.removeEventListener("resize",resize);}
  }
  requestAnimationFrame(frame);
}
