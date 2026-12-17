// Papéis de parede da prévia aprovada (desenhos originais): os de textura em canvas, os de paisagem em SVG.
const PAPEIS={Teclado:'#5fd8ff',Fendas:'#4ee6a0',Brasas:'#ff7ad1',Lajes:'#6fe3ff',Mosaico:'#ffab3d',Cristais:'#b78bff',Prismas:'#4fe3d6'};
const cache={};
function papel(nome,w,h){const k=nome+w+'x'+h;if(cache[k])return cache[k];
const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
let sem=7;for(const ch of nome)sem=sem*31+ch.charCodeAt(0)>>>0;
const rnd=()=>(sem=(sem*1664525+1013904223)>>>0)/4294967296,entre=(a,b)=>a+rnd()*(b-a),um=l=>l[rnd()*l.length|0];
const u=Math.min(w,h)/400;
const ruido=document.createElement('canvas');ruido.width=ruido.height=160;{const r=ruido.getContext('2d'),d=r.createImageData(160,160);
for(let y=0;y<160;y++)for(let i=0;i<160;i++){const p=(y*160+i)*4,v=rnd()<.5?255:0;d.data[p]=d.data[p+1]=d.data[p+2]=v;d.data[p+3]=rnd()*34}r.putImageData(d,0,0)}
const pedra=x.createPattern(ruido,'repeat');
const fundo=(a,b)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,w,h)};
const caminho=p=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath()};
const brilho=(cor,b)=>{x.shadowColor=cor;x.shadowBlur=b*u};
const bola=(px,py,r,cor,a)=>{const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,cor);g.addColorStop(1,'transparent');x.globalAlpha=a;x.fillStyle=g;x.fillRect(px-r,py-r,2*r,2*r);x.globalAlpha=1};
/* bloco de pedra com luz vazando por um lado */
const pedaco=(p,tom,cor,lado)=>{const [a,b]=[p[lado%p.length],p[(lado+1)%p.length]];
x.save();x.shadowOffsetX=6*u;x.shadowOffsetY=10*u;brilho('#000',22);x.fillStyle=tom;caminho(p);x.fill();x.restore();
x.save();caminho(p);x.clip();if(cor){const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;bola(mx,my,Math.hypot(b[0]-a[0],b[1]-a[1])*.75,cor,.55)}
const g=x.createLinearGradient(p[0][0],p[0][1],p[2][0],p[2][1]);g.addColorStop(0,'rgba(255,255,255,.09)');g.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle=pedra;x.fillRect(0,0,w,h);x.restore();
if(cor){x.save();brilho(cor,18);x.strokeStyle=cor;x.lineWidth=3*u;x.lineCap='round';x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();x.stroke();x.restore()}};

if(nome==='Fendas'){fundo('#0c1018','#05070c');const s=105*u,cols=Math.ceil(w/s)+2,lin=Math.ceil(h/s)+2;
const P=[];for(let j=0;j<=lin;j++){P[j]=[];for(let i=0;i<=cols;i++)P[j][i]=[(i-1)*s+entre(-.38,.38)*s,(j-1)*s+entre(-.38,.38)*s]}
const cores=['#ff4a1c','#39e75f','#27d3ff','#ff9d1f','#8a3dff',null,null];
for(let j=0;j<lin;j++)for(let i=0;i<cols;i++){const q=[P[j][i],P[j][i+1],P[j+1][i+1],P[j+1][i]];
(rnd()<.5?[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]:[[q[0],q[1],q[3]],[q[1],q[2],q[3]]]).forEach(t=>pedaco(t,um(['#222c3d','#2a3344','#1b2435','#33303a']),um(cores),rnd()*3|0))}}

else if(nome==='Lajes'){fundo('#3d4650','#1d2229');const col=132*u,r=20*u,v=16*u;
const forma=(a,b,c,d)=>{x.beginPath();x.roundRect(a,b,c,d,r)};
for(let i=-1;i*col<w;i++){for(let py=-entre(20,170)*u;py<h;){const alt=entre(110,230)*u,px=i*col+(i&1?8:-4)*u,lw=col-v,lh=alt-v;
if(rnd()<.45){x.save();brilho('#4fe4ff',55);x.fillStyle='#8af2ff';forma(px+(rnd()<.5?-10:10)*u,py+(rnd()<.5?-10:12)*u,lw,lh);x.fill();x.fill();x.restore()}
x.save();x.shadowOffsetY=12*u;brilho('#000',18);const g=x.createLinearGradient(px,py,px+lw,py+lh);g.addColorStop(0,um(['#56606b','#4a535e']));g.addColorStop(1,'#2e353e');x.fillStyle=g;forma(px,py,lw,lh);x.fill();x.shadowColor='transparent';forma(px,py,lw,lh);x.clip();x.fillStyle=pedra;x.fillRect(px,py,lw,lh);x.fillStyle=pedra;x.fillRect(px,py,lw,lh);x.restore();py+=alt}}}

else if(nome==='Mosaico'){fundo('#14161b','#0a0b0f');x.save();x.translate(w/2,h/2);x.rotate(-.72);const R=Math.hypot(w,h)/2+90*u,s=98*u;
const luz=['#ff9a1f','#7a2cff','#e61fd0','#ff3d6e'];
for(let py=-R;py<R;py+=s){for(let px=-R;px<R;){const l=s*entre(.7,1.9),g=7*u,j=()=>entre(-4,4)*u;
const p=[[px+g+j(),py+g+j()],[px+l-g+j(),py+g+j()],[px+l-g+j(),py+s-g+j()],[px+g+j(),py+s-g+j()]];
const cor=rnd()<.36?um(luz):null;x.save();if(cor)brilho(cor,26);x.shadowOffsetY=cor?0:8*u;if(!cor)brilho('#000',14);
const gr=x.createLinearGradient(px,py,px+l,py+s);gr.addColorStop(0,cor||'#343a43');gr.addColorStop(1,cor?cor+'55':'#171a20');x.fillStyle=gr;caminho(p);x.fill();x.restore();
x.save();caminho(p);x.clip();x.fillStyle=pedra;x.fillRect(px,py,l,s);x.strokeStyle=rnd()<.25?'#ff8a2a99':'#ffffff26';x.lineWidth=u;x.beginPath();let cx=px+entre(0,l),cy=py;x.moveTo(cx,cy);while(cy<py+s){cx+=entre(-14,14)*u;cy+=entre(8,20)*u;x.lineTo(cx,cy)}x.stroke();x.restore();px+=l}}x.restore()}

else if(nome==='Prismas'){fundo('#23262d','#0e1015');const l=150*u,a=l*.866;
const cores=['#21e6d0','#d63cff','#ff9b25','#ff3b4e','#ffe03a',null,null,null];
for(let j=-1;j*a<h+a;j++)for(let i=-1;i*l/2<w+l;i++){const cima=(i+j&1)===0,px=i*l/2,py=j*a;
const p=cima?[[px,py+a],[px+l/2,py],[px+l,py+a]]:[[px,py],[px+l,py],[px+l/2,py+a]];
const cx=(p[0][0]+p[1][0]+p[2][0])/3,cy=(p[0][1]+p[1][1]+p[2][1])/3,e=entre(.76,.94);
const q=p.map(([m,n])=>[cx+(m-cx)*e,cy+(n-cy)*e]),cor=um(cores);
pedaco(q,um(['#343840','#2b2f37','#3d414a']),cor,rnd()*3|0)}}

else if(nome==='Cristais'){fundo('#1b1c2b','#06070d');
const cores=['#ff4fd8','#ff8a2a','#2dff9a','#22c8ff','#8a4dff'];
for(let n=0;n<46;n++){const px=entre(0,w),py=entre(0,h*.9),len=entre(20,110)*u,cor=um(cores);const g=x.createLinearGradient(0,py,0,py+len);g.addColorStop(0,'transparent');g.addColorStop(.5,cor);g.addColorStop(1,'transparent');x.fillStyle=g;x.globalAlpha=.5;x.fillRect(px,py,2*u,len);x.globalAlpha=1}
const gema=(cx,cy,r,cor)=>{const v=(k,n,g)=>Array.from({length:n},(_,i)=>{const t=i/n*6.283+g;return[cx+Math.cos(t)*r*k*entre(.88,1.1),cy+Math.sin(t)*r*k*entre(.88,1.1)]});
const fora=v(1,6,entre(0,1)),meio=v(.55,6,entre(0,1));x.save();brilho('#000',30);x.fillStyle='#14152a';caminho(fora);x.fill();x.restore();
x.save();x.strokeStyle=cor+'66';x.lineWidth=1.3*u;caminho(meio);x.stroke();meio.forEach((m,i)=>{[fora[i],fora[(i+1)%6],[cx,cy]].forEach(t=>{x.beginPath();x.moveTo(...m);x.lineTo(...t);x.stroke()})});x.restore();
x.save();brilho(cor,24);x.strokeStyle=cor;x.lineWidth=3.2*u;x.lineJoin='round';caminho(fora);x.stroke();x.stroke();x.restore()};
for(let i=0;i<7;i++){const t=i/6;gema(w*(.82-.3*Math.sin(t*3.1))+entre(-20,20)*u,h*(.02+t*.96),entre(58,88)*u,cores[i%5])}
for(let i=0;i<26;i++){x.fillStyle='#2a2c42';const px=w*entre(.2,.7),py=h*entre(.1,.9),r=entre(3,11)*u;caminho([[px,py-r],[px+r,py],[px+r*.2,py+r],[px-r,py+r*.3]]);x.fill()}}

else if(nome==='Brasas'){fundo('#1a0c24','#07040c');bola(w*.55,h*.74,h*.45,'#c4259f',.6);bola(w*.4,h*.86,h*.3,'#ff6a1f',.7);bola(w*.75,h*.3,h*.3,'#3b2f8f',.5);
x.save();x.globalCompositeOperation='lighter';for(let n=0;n<70;n++){const px=w*.55+entre(-.3,.3)*w*entre(0,1),py=h*entre(.38,.86);bola(px,py,entre(14,55)*u,um(['#ff3fa4','#8b2cff','#ff7a1f']),.22)}x.restore();
const tora=(px,py,lw,lh,ang)=>{x.save();x.translate(px,py);x.rotate(ang);const p=[];for(let i=0;i<=8;i++)p.push([-lw/2+lw*i/8,-lh/2+entre(-9,9)*u]);for(let i=8;i>=0;i--)p.push([-lw/2+lw*i/8,lh/2+entre(-9,9)*u]);
x.save();brilho('#ff2fb0',34);x.fillStyle='#120b1c';caminho(p);x.fill();x.restore();caminho(p);x.clip();x.fillStyle=pedra;x.fillRect(-lw,-lh,2*lw,2*lh);x.lineCap='round';
for(let n=0;n<34;n++){const cor=um(['#ff4fb8','#9b3cff','#ff8a2a','#2b3a8f','#05040a','#05040a']);x.save();if(cor!=='#05040a')brilho(cor,9);x.strokeStyle=cor;x.lineWidth=entre(1,4)*u;x.beginPath();let cx=entre(-lw/2,lw/2),cy=entre(-lh/2,lh/2);x.moveTo(cx,cy);for(let i=0;i<4;i++){cx+=entre(8,30)*u;cy+=entre(-5,5)*u;x.lineTo(cx,cy)}x.stroke();x.restore()}x.restore()};
tora(w*.28,h*.74,230*u,70*u,.28);tora(w*.52,h*.73,270*u,86*u,-1.38);tora(w*.73,h*.8,250*u,84*u,-.62);
for(let n=0;n<55;n++)bola(entre(0,w),h*entre(.9,1),entre(5,18)*u,um(['#000','#2a1b3d','#000']),.9);
x.save();x.globalCompositeOperation='lighter';for(let n=0;n<260;n++){const py=h*entre(.02,.7),px=w*.56+entre(-1,1)*w*.55*(1-py/h)*rnd();bola(px,py,entre(1.5,4.5)*u,um(['#ffd27a','#ff8a2a','#ff5aa8']),entre(.5,1))}
for(let n=0;n<16;n++)bola(entre(0,w),entre(0,h*.5),entre(8,20)*u,um(['#ff8a2a','#ff5aa8']),.4);x.restore()}

else if(nome==='Teclado'){fundo('#0b0f2e','#06061a');
const P=['.##...##.|#########|#########|.#######.|..#####..|...###...|....#....','..###..|.#####.|##.#.##|#######|#######|#.#.#.#','....##.|...##..|..##...|.#####.|...##..|..##...|.##....','#......|###....|#####..|#######|#####..|###....|#......','.#####.|#.###.#|#######|##...##|.#####.','...#...|..###..|#######|.#####.|.##.##.|##...##'];
const s=78*u;x.save();x.translate(w/2,h/2);x.rotate(-.16);const R=Math.hypot(w,h)/2+s;
for(let py=-R,j=0;py<R;py+=s,j++)for(let px=-R+(j%2)*s*.45;px<R;){const larga=rnd()<.18,l=s*(larga?1.9:1),cor=um(['#3b3fd1','#4a2fb8','#2f56d6','#23306e','#d6339f','#1d2348']),luz=um(['#ff9a1f','#ff2fb0','#22e0ff','#5dff6a']);
x.save();brilho(luz,24);x.fillStyle=luz;x.beginPath();x.roundRect(px+9*u,py+16*u,l-18*u,s-18*u,10*u);x.fill();x.restore();
x.fillStyle='#14163f';x.beginPath();x.roundRect(px+4*u,py+4*u,l-8*u,s-8*u,12*u);x.fill();
const g=x.createLinearGradient(px,py,px,py+s);g.addColorStop(0,cor);g.addColorStop(1,'#1a1b55');x.fillStyle=g;x.beginPath();x.roundRect(px+10*u,py+7*u,l-20*u,s-25*u,9*u);x.fill();x.strokeStyle='#ffffff33';x.lineWidth=u;x.stroke();
const tinta=um(['#ffffff','#ffb04a','#6ff3ff','#ff7ad1','#8dff7a']),cy=py+7*u+(s-25*u)/2;x.save();brilho(tinta,7);x.fillStyle=tinta;
if(larga){x.font=`700 ${15*u}px ui-monospace,monospace`;x.textAlign='center';x.textBaseline='middle';x.fillText(um(['VETORIAL','JOGAR','CENTRAL','LEVEL UP']),px+l/2,cy)}
else{const m=um(P).split('|'),q=4.2*u,mw=m[0].length*q,mh=m.length*q;m.forEach((lin,b)=>[...lin].forEach((v,a)=>{if(v==='#')x.fillRect(px+l/2-mw/2+a*q,cy-mh/2+b*q,q+.5,q+.5)}))}
x.restore();px+=l}x.restore()}

/* escurece topo e base para o relógio e a barra ficarem legíveis */
const v=x.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(0,0,0,.5)');v.addColorStop(.35,'rgba(0,0,0,.18)');v.addColorStop(.75,'rgba(0,0,0,.05)');v.addColorStop(1,'rgba(0,0,0,.45)');x.fillStyle=v;x.fillRect(0,0,w,h);
return cache[k]=c.toDataURL('image/jpeg',.86)}
const CORES={...PAPEIS,Dunas:'#ffb45c',Aurora:'#6ff5c8',Boreal:'#a3f76b',Nebulosa:'#ff8fd0',Oceano:'#5cc8ff',Ondas:'#c49bff'};
const grad=(id,cs,v=true)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${v?0:1}" y2="${v?1:0}">${cs.map((c,i)=>`<stop offset="${i/(cs.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const R=(d,f,o=1)=>`<path d="${d}" fill="${f}" opacity="${o}"/>`;
const SVGS={};
function paisagem(nome){let s;
if(nome==='Dunas')s=`<defs>${grad('a',['#27305f','#8a5a86','#f29a6b','#ffd9a0'])}${grad('b',['#c2603f','#4a1f2b'])}${grad('c',['#f0a04e','#7a3220'])}${grad('d',['#8a3b24','#1d0b10'])}</defs><rect width="1600" height="1000" fill="url(#a)"/><circle cx="1180" cy="520" r="90" fill="#ffe9bd" opacity=".9"/>${R('M0 620L150 560L260 600L420 500L560 590L700 530L860 610L1010 520L1180 600L1340 510L1470 570L1600 530V1000H0Z','#7d4259',.8)}${R('M0 690L190 620L330 690L520 600L680 700L880 640L1080 720L1280 630L1450 690L1600 650V1000H0Z','url(#b)')}${R('M0 800C300 690 560 830 860 770C1150 710 1360 740 1600 700V1000H0Z','url(#c)')}${R('M0 850C350 930 700 800 1050 870C1300 920 1500 870 1600 840V1000H0Z','url(#d)')}`;
else if(nome!=='Ondas'){const cs={Aurora:['#3ef0b0','#4cc9f0','#8b5cf6','#f472b6','#3ef0b0'],Boreal:['#b6ff6a','#2fe58a','#12c9a8','#7ef7c0','#e8ff8a'],Nebulosa:['#ff6ec7','#a855f7','#ff9a8b','#6d5dfc','#f472b6'],Oceano:['#38bdf8','#2563eb','#22d3ee','#818cf8','#5eead4']}[nome];s=`<defs>${grad('a',['#030718','#0b2440','#12384a'])}${cs.map((c,i)=>`<linearGradient id="u${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".65" stop-color="${c}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('')}<filter id="f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter></defs><rect width="1600" height="1000" fill="url(#a)"/><g filter="url(#f)">${Array.from({length:22},(_,i)=>`<rect x="${i*76-20}" y="${90+Math.sin(i*.8)*110}" width="${50+i%3*18}" height="${560+i%4*40}" fill="url(#u${i%5})"/>`).join('')}</g>${R('M0 760L170 640L300 730L480 580L640 750L820 660L980 770L1200 590L1380 740L1500 670L1600 720V1000H0Z','#0a1b2b')}${R('M0 830C400 790 800 860 1600 810V1000H0Z','#050d18')}`}
else s=`<defs>${grad('a',['#140a2e','#2a1260'],false)}${grad('b',['#c4a5ff','#4c1dbe','#14083a'],false)}${grad('c',['#2a0f7a','#8b5cf6','#f0d6ff'])}</defs><rect width="1600" height="1000" fill="url(#a)"/><g fill="none" stroke-linecap="round"><path d="M-100 250C300 -50 500 750 900 450S1350 0 1700 300" stroke="url(#b)" stroke-width="190"/><path d="M-100 800C250 950 450 250 850 600S1400 1000 1700 600" stroke="url(#c)" stroke-width="170"/><path d="M200 -100C100 400 900 300 800 700S1200 1100 1300 1100" stroke="url(#b)" stroke-width="130" opacity=".85"/></g>`;
return s}
export const CENAS_VIVAS=['Aurora','Boreal','Nebulosa','Oceano','Ondas','Dunas',...Object.keys(PAPEIS)];
export const COR_DA_CENA=CORES;
export function imagemDaCena(nome,w,h){
  if(nome in PAPEIS)return papel(nome,w,h);
  return SVGS[nome]||(SVGS[nome]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">'+paisagem(nome)+'</svg>'));
}
