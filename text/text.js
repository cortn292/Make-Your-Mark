/* Ink layer for the text pages. Marks are saved per page, in this visitor's browser. */
(function(){
  var f=document.createElement('div');
  f.innerHTML='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="inkfx" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6" result="d"/><feGaussianBlur in="d" stdDeviation="1.7" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"/></filter></svg><canvas id="ink"></canvas><div class="hud" id="hud">marks: 0</div><button id="reset" type="button" aria-label="Erase all marks">reset</button><button id="mode" type="button">mode: pen</button>';
  while(f.firstChild)document.body.appendChild(f.firstChild);
  var $=function(id){return document.getElementById(id);};
  var cv=$('ink'),cx=cv.getContext('2d'),hud=$('hud'),root=document.body;
  var KEY='make-your-mark-v2-text-'+location.pathname.split('/').pop();
  var MAX=9000,dots=[],W=0,H=0,dpr=1,dirty=true,down=false,last=null,lastT=0,saveT=0;
  if(window.matchMedia&&matchMedia('(pointer:coarse)').matches){document.body.classList.add('scroll');$('mode').textContent='mode: scroll';}
  try{dots=JSON.parse(localStorage.getItem(KEY)||'[]')||[];}catch(e){dots=[];}
  function size(){dpr=Math.min(window.devicePixelRatio||1,2);W=window.innerWidth;H=window.innerHeight;cv.width=W*dpr;cv.height=H*dpr;dirty=true;}
  window.addEventListener('resize',size);window.addEventListener('scroll',function(){dirty=true;},{passive:true});size();
  function save(){try{localStorage.setItem(KEY,JSON.stringify(dots.map(function(d){return [+d[0].toFixed(4),+d[1].toFixed(4),+d[2].toFixed(1),d[3]];})));}catch(e){}}
  function add(x,y,r){if(dots.length>=MAX)return;var b=root.getBoundingClientRect();dots.push([(x-b.left)/b.width,(y-b.top)/b.width,r,Date.now()]);dirty=true;}
  function ago(s){if(s<60)return Math.floor(s)+'s';if(s<3600)return Math.floor(s/60)+'m';if(s<86400)return Math.floor(s/3600)+'h';return Math.floor(s/86400)+'d';}
  function render(){
    var now=Date.now(),b=root.getBoundingClientRect();
    cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);
    cx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()||'#0c0c0c';
    for(var i=0;i<dots.length;i++){
      var d=dots[i],x=b.left+d[0]*b.width,y=b.top+d[1]*b.width;
      if(y<-40||y>H+40||x<-40||x>W+40)continue;
      var age=(now-d[3])/1000,bleed=1+0.55*(1-Math.exp(-age/120))+0.04*Math.log(1+age/600);
      cx.beginPath();cx.arc(x,y,d[2]*bleed,0,6.2832);cx.fill();
    }
    hud.textContent='marks: '+dots.length+(dots.length?' · oldest '+ago((now-dots[0][3])/1000):'');
  }
  window.addEventListener('pointerdown',function(e){
    if(e.target.closest&&e.target.closest('#reset,#mode,a'))return;
    if(e.pointerType==='touch'&&document.body.classList.contains('scroll'))return;
    down=true;last={x:e.clientX,y:e.clientY};lastT=performance.now();add(e.clientX,e.clientY,3.5);
  });
  window.addEventListener('pointermove',function(e){
    if(!down)return;
    var t=performance.now(),dx=e.clientX-last.x,dy=e.clientY-last.y,dist=Math.hypot(dx,dy),speed=dist/Math.max(t-lastT,1);
    var r=Math.max(1.6,Math.min(8,8.5-speed*5.5)),steps=Math.max(1,Math.ceil(dist/(r*0.6)));
    for(var i=1;i<=steps;i++)add(last.x+dx*i/steps,last.y+dy*i/steps,r);
    last={x:e.clientX,y:e.clientY};lastT=t;
  });
  function up(){down=false;last=null;save();}
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);window.addEventListener('blur',up);
  var rb=$('reset'),rt=null,mb=$('mode');
  rb.addEventListener('click',function(){
    if(rb.textContent==='reset'){rb.textContent='really?';rb.style.opacity='.8';rt=setTimeout(function(){rb.textContent='reset';rb.style.opacity='';},3000);}
    else{clearTimeout(rt);dots=[];try{localStorage.removeItem(KEY);}catch(e){}rb.textContent='reset';rb.style.opacity='';dirty=true;}
  });
  mb.addEventListener('click',function(){var s=document.body.classList.toggle('scroll');mb.textContent=s?'mode: scroll':'mode: pen';});
  var tick=0;
  function frame(t){
    if(down&&last&&dots.length){var d=dots[dots.length-1];if(performance.now()-lastT>90&&d[2]<26){d[2]+=0.22;dirty=true;}}
    if(t-tick>500){tick=t;dirty=true;}
    if(dirty){dirty=false;render();}
    if(t-saveT>8000){saveT=t;if(dots.length)save();}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
