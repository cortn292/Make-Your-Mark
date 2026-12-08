
var SUPABASE_URL = ''; 
var SUPABASE_KEY = '';   

(function(){
  var remote = !!(SUPABASE_URL && SUPABASE_KEY);
  var $ = function(id){return document.getElementById(id);};
  var board=$('board'),hud=$('hud'),hint=$('hint');
  function clamp(v,a,b){v=+v;if(!isFinite(v))v=a;return Math.max(a,Math.min(b,v));}

 
  function api(path,opts){
    opts=opts||{};
    opts.headers=Object.assign({apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'Content-Type':'application/json'},opts.headers||{});
    return fetch(SUPABASE_URL+'/rest/v1/'+path,opts);
  }
  function localList(){try{return JSON.parse(localStorage.getItem('mym-sigs')||'[]');}catch(e){return [];}}
  function loadSigs(){
    if(!remote)return Promise.resolve(localList());
    return api('signatures?select=id,x,y,r,w,strokes&order=id.asc&limit=1000').then(function(r){if(!r.ok)throw new Error(r.status);return r.json();});
  }
  function saveSig(s){
    if(!remote){
      var a=localList();s.id='local'+Date.now();a.push(s);
      try{localStorage.setItem('mym-sigs',JSON.stringify(a));}catch(e){return Promise.reject(e);}
      return Promise.resolve();
    }
    return api('signatures',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(s)}).then(function(r){if(!r.ok)throw new Error(r.status);});
  }

  var shown={},sigCount=0,NS='http://www.w3.org/2000/svg',STROKE=1.4;
  function addSig(s){
    var id=String(s.id);if(shown[id])return;shown[id]=1;
    var el=document.createElement('div');el.className='sig';
    el.style.left=clamp(s.x,0,90)+'%';el.style.top=clamp(s.y,0,175)+'cqw';el.style.width=clamp(s.w,10,20)+'cqw';
    el.style.setProperty('--r',clamp(s.r,-12,12)+'deg');
    var band=document.createElement('div');band.className='sband';band.textContent='hello my name is';
    var svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 100 55');
    (Array.isArray(s.strokes)?s.strokes:[]).slice(0,40).forEach(function(st){
      if(!Array.isArray(st))return;var d='';
      st.slice(0,800).forEach(function(p){
        var px=+p[0],py=+p[1];if(!isFinite(px)||!isFinite(py))return;
        d+=(d?'L':'M')+clamp(px,0,100).toFixed(1)+' '+clamp(py,0,55).toFixed(1);
      });
      if(!d)return;if(d.indexOf('L')<0)d+='l0.01 0';
      var p=document.createElementNS(NS,'path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke','#0c0c0c');
      p.setAttribute('stroke-width',STROKE);p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.appendChild(p);
    });
    el.appendChild(band);el.appendChild(svg);board.appendChild(el);sigCount++;dirty=true;
  }
  function refresh(){loadSigs().then(function(list){list.forEach(addSig);}).catch(function(){});}


  var overlay=$('overlay'),pad=$('pad'),pcx=pad.getContext('2d'),signBtn=$('sign'),padMsg=$('padMsg'),submit=$('padSubmit');
  var strokes=[],cur=null,padDown=false,pts=0;
  function signed(){try{return localStorage.getItem('mym-signed')==='1';}catch(e){return false;}}
  function lockSignBtn(){signBtn.textContent='you’ve signed';signBtn.disabled=true;}
  if(signed())lockSignBtn();

  function openPad(){
    strokes=[];cur=null;pts=0;padMsg.textContent='';overlay.hidden=false;
    var d=Math.min(window.devicePixelRatio||1,2),r=pad.getBoundingClientRect();
    pad.width=r.width*d;pad.height=r.height*d;drawPad();
  }
  function closePad(){overlay.hidden=true;}
  function drawPad(){
    var d=Math.min(window.devicePixelRatio||1,2),k=pad.width/100;
    pcx.setTransform(1,0,0,1,0,0);pcx.clearRect(0,0,pad.width,pad.height);
    pcx.setTransform(k,0,0,k,0,0);pcx.strokeStyle='#0c0c0c';pcx.fillStyle='#0c0c0c';pcx.lineWidth=STROKE;pcx.lineCap='round';pcx.lineJoin='round';
    strokes.forEach(function(st){
      if(st.length===1){pcx.beginPath();pcx.arc(st[0][0],st[0][1],STROKE/2,0,6.2832);pcx.fill();return;}
      pcx.beginPath();pcx.moveTo(st[0][0],st[0][1]);for(var i=1;i<st.length;i++)pcx.lineTo(st[i][0],st[i][1]);pcx.stroke();
    });
  }
  function padPt(e){var r=pad.getBoundingClientRect();return [+((e.clientX-r.left)/r.width*100).toFixed(1),+((e.clientY-r.top)/r.height*55).toFixed(1)];}
  pad.addEventListener('pointerdown',function(e){
    if(pts>1500)return;padDown=true;try{pad.setPointerCapture(e.pointerId);}catch(x){}
    cur=[padPt(e)];strokes.push(cur);pts++;drawPad();
  });
  pad.addEventListener('pointermove',function(e){
    if(!padDown||!cur||pts>1500)return;var p=padPt(e),l=cur[cur.length-1];
    if(Math.hypot(p[0]-l[0],p[1]-l[1])<0.6)return;cur.push(p);pts++;drawPad();
  });
  function padUp(){padDown=false;cur=null;}
  pad.addEventListener('pointerup',padUp);pad.addEventListener('pointercancel',padUp);
  signBtn.addEventListener('click',openPad);
  $('padCancel').addEventListener('click',closePad);
  $('padClear').addEventListener('click',function(){strokes=[];pts=0;padMsg.textContent='';drawPad();});
  window.addEventListener('keydown',function(e){if(e.key==='Escape'&&!overlay.hidden)closePad();});
  submit.addEventListener('click',function(){
    if(!strokes.length){padMsg.textContent='Sign first.';return;}
    submit.disabled=true;padMsg.textContent='';
    var sig={x:+(4+Math.random()*74).toFixed(1),y:+(4+Math.random()*165).toFixed(1),r:+(-8+Math.random()*16).toFixed(1),w:+(12+Math.random()*5).toFixed(1),strokes:strokes};
    saveSig(sig).then(function(){
      try{localStorage.setItem('mym-signed','1');}catch(e){}
      lockSignBtn();closePad();refresh();
    }).catch(function(){padMsg.textContent='Could not save. Try again.';}).then(function(){submit.disabled=false;});
  });

 
  var cv=$('ink'),cx=cv.getContext('2d');
  var KEY='make-your-mark-v2',MAX=9000,dots=[],W=0,H=0,dpr=1,dirty=true,down=false,last=null,lastT=0,saveT=0;
  try{var s0=localStorage.getItem(KEY);if(s0){dots=JSON.parse(s0)||[];if(dots.length)hint.classList.add('gone');}}catch(e){dots=[];}
  function size(){dpr=Math.min(window.devicePixelRatio||1,2);W=window.innerWidth;H=window.innerHeight;cv.width=W*dpr;cv.height=H*dpr;dirty=true;}
  window.addEventListener('resize',size);window.addEventListener('scroll',function(){dirty=true;},{passive:true});size();
  function save(){try{localStorage.setItem(KEY,JSON.stringify(dots.map(function(d){return [+d[0].toFixed(4),+d[1].toFixed(4),+d[2].toFixed(1),d[3]];})));}catch(e){}}
  function add(x,y,r){if(dots.length>=MAX)return;var b=board.getBoundingClientRect();dots.push([(x-b.left)/b.width,(y-b.top)/b.width,r,Date.now()]);dirty=true;}
  function ago(s){if(s<60)return Math.floor(s)+'s';if(s<3600)return Math.floor(s/60)+'m';if(s<86400)return Math.floor(s/3600)+'h';return Math.floor(s/86400)+'d';}
  function render(){
    var now=Date.now(),b=board.getBoundingClientRect();
    cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);
    cx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()||'#0c0c0c';
    for(var i=0;i<dots.length;i++){
      var d=dots[i],x=b.left+d[0]*b.width,y=b.top+d[1]*b.width;
      if(y<-40||y>H+40||x<-40||x>W+40)continue;
      var age=(now-d[3])/1000,bleed=1+0.55*(1-Math.exp(-age/120))+0.04*Math.log(1+age/600);
      cx.beginPath();cx.arc(x,y,d[2]*bleed,0,6.2832);cx.fill();
    }
    hud.textContent='marks: '+dots.length+' · signatures: '+sigCount+(dots.length?' · oldest '+ago((now-dots[0][3])/1000):'');
  }
  window.addEventListener('pointerdown',function(e){
    if(e.target.closest&&e.target.closest('#reset,#mode,#sign,#overlay,a'))return;
    if(e.pointerType==='touch'&&document.body.classList.contains('scroll'))return;
    down=true;last={x:e.clientX,y:e.clientY};lastT=performance.now();add(e.clientX,e.clientY,3.5);hint.classList.add('gone');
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
    else{
      clearTimeout(rt);dots=[];try{localStorage.removeItem(KEY);}catch(e){}
      if(!remote){try{localStorage.removeItem('mym-sigs');localStorage.removeItem('mym-signed');}catch(e){}location.reload();return;}
      rb.textContent='reset';rb.style.opacity='';hint.classList.remove('gone');dirty=true;
    }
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
  refresh();
  if(remote)setInterval(refresh,45000);
})();
