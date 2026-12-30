/* KAYATO cards, MIT License. Source: card/src */
var ei=Object.defineProperty;var ti=(a,t,i)=>t in a?ei(a,t,{enumerable:!0,configurable:!0,writable:!0,value:i}):a[t]=i;var h=(a,t,i)=>ti(a,typeof t!="symbol"?t+"":t,i);function c(a,t={},...i){let e=document.createElement(a);for(let[s,r]of Object.entries(t))r!==void 0&&e.setAttribute(s,r);return e.append(...i.filter(s=>!!s)),e}var w=(a,t)=>(a.addEventListener("click",t),a),pe=a=>`${Math.floor(a/60)}:${String(Math.floor(a%60)).padStart(2,"0")}`,Ae="ABCDEFGHIJKLMNOPQRSTUVWXYZ",ii={play:"M7 4.5v15l12-7.5z",stop:"M6 6h12v12H6z",next:"M5 5v14l10-7zM16.5 5h2.5v14h-2.5z",back:"M19 5v14L9 12zM5 5h2.5v14H5z",lift:"M12 4l6 7h-4v5h-4v-5H6zM5 18h14v2H5z",turn:"M12 5a7 7 0 0 1 6.7 5H21l-3.6 4.4L13.8 10h2.7A5 5 0 0 0 8 8.9L6.6 7.4A7 7 0 0 1 12 5zM6.6 9.6L10.2 14H7.5a5 5 0 0 0 8.5 1.1l1.4 1.5A7 7 0 0 1 5.3 14H3z",lid:"M4 17h16v2.5H4zM5 14.5L17.6 4.6l1.3 1.6-10.5 8.3z",off:"M12 4l5.5 7H6.500zM5 13.500h14V16H5zM5 18h14v2H5z",gear:"M10.4 3h3.2l.5 2.4 1.7.7 2-1.3 2.3 2.3-1.3 2 .7 1.7 2.4.5v3.200l-2.4.5-.7 1.7 1.3 2-2.3 2.3-2-1.3-1.7.7-.5 2.400h-3.200l-.5-2.4-1.7-.7-2 1.3-2.3-2.3 1.3-2-.7-1.700L2.1 14.500v-3.200l2.4-.5.7-1.7-1.3-2 2.3-2.3 2 1.3 1.7-.7zM12 9.300a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",speaker:"M4 9.500h3.500L12 5.500v13l-4.5-4H4zM14.5 8.500a5 5 0 0 1 0 7l-1-1a3.5 3.5 0 0 0 0-5zM17 6a8.5 8.5 0 0 1 0 12l-1-1a7 7 0 0 0 0-10z",search:"M10.5 4a6.5 6.5 0 0 1 5.2 10.400l4.3 4.3-1.3 1.3-4.3-4.300A6.5 6.5 0 1 1 10.5 4zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z"};function B(a){let t=document.createElementNS("http://www.w3.org/2000/svg","svg"),i=document.createElementNS("http://www.w3.org/2000/svg","path");return t.setAttribute("viewBox","0 0 24 24"),t.setAttribute("aria-hidden","true"),i.setAttribute("d",ii[a]),i.setAttribute("fill-rule","evenodd"),t.append(i),t}function fe(a,t,i){let e=c("input",{type:"range",min:"0",max:"100",step:"1","aria-label":a}),s=0,r=()=>e.style.setProperty("--at",`${100*Number(e.value)/Number(e.max||100)}%`);return e.addEventListener("input",()=>{s=Date.now(),r(),t(Number(e.value))}),e.addEventListener("change",()=>{s=Date.now(),i(Number(e.value))}),{root:e,follow(n,o){Date.now()-s<1200||(e.max=String(o),e.value=String(n),r())}}}function Re(a,t){let i=0,e=null,s=()=>{if(i=0,e){let{v:r}=e;e=null,t(r),i=window.setTimeout(s,a)}};return r=>{e={v:r},i||s()}}var Pe=class{constructor(t,i,e){this.hass=t;this.news=i;this.failed=e;h(this,"state",null);h(this,"stop",null);h(this,"ahead",[]);h(this,"closed",!1);t.connection.subscribeMessage(s=>{this.ahead=[...this.ahead.slice(-19),s.now-Date.now()/1e3],this.state=s,i(s)},{type:"kayato/subscribe"}).then(s=>{this.closed?s():this.stop=s},()=>e(""))}now(){return Date.now()/1e3+(this.ahead.length?Math.max(...this.ahead):0)}place(){let t=this.state;if(!t)return 0;let i=t.runs?t.at+Math.max(0,this.now()-t.stamp):t.at;return t.hold===null?i:Math.min(i,t.hold)}do(t,i){this.hass.connection.sendMessagePromise({type:"kayato/do",what:t,...i===void 0?{}:{value:i}}).catch(e=>this.failed(e?.message??""))}search(t){return this.hass.connection.sendMessagePromise({type:"kayato/search",words:t})}players(){return this.hass.connection.sendMessagePromise({type:"kayato/players"})}stand(t){return this.hass.connection.sendMessagePromise({type:"kayato/stand",library:t})}versions(t,i){let e=!1,s=null;return this.hass.connection.subscribeMessage(r=>{e||i(r)},{type:"kayato/versions",uri:t}).then(r=>{e?r():s=r},r=>this.failed(r?.message??"")),()=>{e=!0,s?.().catch(()=>{})}}logo(t){return this.hass.connection.sendMessagePromise({type:"kayato/logo",png:t})}close(){this.closed=!0,this.stop?.().catch(()=>{})}};var ye=["plain","marble","splatter","halves","rays","rings"],mt=["Black","White","Clear","Grey","Red","Orange","Yellow","Gold","Green","Turquoise","Blue","Purple","Pink","Brown"],et={Black:"#0c0c0d",White:"#eeeeea",Clear:"#9ba0a2",Grey:"#84868a",Red:"#c6161c",Orange:"#f07014",Yellow:"#f6d420",Gold:"#c49634",Green:"#1a8a42",Turquoise:"#1ca8b0",Blue:"#1c54be",Purple:"#64268e",Pink:"#f484b0",Brown:"#603822"};function we(a){let t=a.inks.map(([e,s,r,n])=>`rgb(${[e,s,r].map(o=>Math.round(o*(.45+.55*n))).join(" ")})`),i=t.length;if(a.look==="picture"||!i)return"conic-gradient(#c8452e, #e8b23a, #2b7a4b, #2f62a8, #c8452e)";if(a.look==="halves"||a.look==="rays"){let e=a.look==="halves"?i:i*3;return`conic-gradient(${Array.from({length:e},(s,r)=>`${t[r%i]} ${r*360/e}deg ${(r+1)*360/e}deg`).join(",")})`}return a.look==="rings"?`radial-gradient(${[...t].reverse().map((e,s)=>`${e} ${s*70/i}% ${(s+1)*70/i}%`).join(",")})`:a.look==="splatter"?`${Array.from({length:26},(e,s)=>{let r=24+21*Math.sqrt(s*7%26/26),n=s*2.39996;return`radial-gradient(circle at ${(50+r*Math.cos(n)).toFixed(1)}% ${(50+r*Math.sin(n)).toFixed(1)}%, ${t[a.base+s%Math.max(1,i-a.base)]??t[0]} 0 ${1.2+s%3*.5}%, transparent ${2+s%3*.5}%)`}).join(",")}, ${t[0]}`:i>1?`radial-gradient(circle at 30% 35%, ${t[1]} 0, transparent 45%), radial-gradient(circle at 70% 72%, ${t[i-1]} 0, transparent 40%), ${t[0]}`:t[0]}var ne=1024,gt=`
uniform vec4 inks[6];
uniform int look, under, count, base;
uniform float rim;
uniform uint seed;
out vec4 result;
const float TAU = 6.2831853;
float chance(int x, int y, uint s) {
  uint h = s * 0x9E3779B9u ^ uint(x + 100003) * 0xD6E8FEB9u ^ uint(y + 200003) * 0xC2B2AE35u;
  h = (h ^ (h >> 15)) * 0xBF58476Du; h = (h ^ (h >> 13)) * 0x94D049BBu;
  return float((h ^ (h >> 16)) & 0xFFFFFFu) / 16777216.0;
}
float cloud(float x, float y, uint s) {
  int i = int(floor(x)), j = int(floor(y));
  float a = x - floor(x), b = y - floor(y);
  a = a * a * (3.0 - 2.0 * a); b = b * b * (3.0 - 2.0 * b);
  return mix(mix(chance(i, j, s), chance(i + 1, j, s), a), mix(chance(i, j + 1, s), chance(i + 1, j + 1, s), a), b);
}
float clouds(float x, float y, uint s) { return cloud(x, y, s) * 0.5 + cloud(x * 2.1 + 7.0, y * 2.1, s) * 0.27 + cloud(x * 4.3, y * 4.3 + 3.0, s) * 0.15 + cloud(x * 8.9, y * 8.9, s) * 0.08; }
// an ink that hides more also gives more of its colour
vec4 blend(vec4 a, vec4 b, float k) {
  float t = mix(a.w, b.w, k), q = t > 0.001 ? b.w * k / t : k;
  return vec4(mix(a.xyz, b.xyz, q), t);
}
float soft(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
// crumbs of vinyl that were strewn round the label and pressed outwards: each leaves a thin, pale ray behind it and lies
// at its end as a drop
vec2 drops(float turn, float r, int n, float wide_apart, float thick, uint s, int kinds) {
  float a = (turn / TAU + 0.5) * float(n), b = r / wide_apart, best = 0.0, kind = 0.0;
  int i = int(floor(a)), j = int(floor(b));
  for (int dj = -1; dj < 2; dj++) for (int di = -1; di < 2; di++) {
    int p = i + di, q = j + dj, home = (p + n) % n;
    float head = (float(q) + chance(home, q, s + 2u)) * wide_apart;
    if (chance(home, q, s) > 0.12 + 0.50 * (1.0 - soft(52.0, 118.0, head))) continue;
    float size = chance(home, q, s + 3u), wide = thick * (0.35 + 0.65 * size * size), along = r - head;
    float sway = (cloud(r / 16.0, float(home) * 3.0, s + 4u) - 0.5) * 1.6;
    float across = (a - float(p) - chance(home, q, s + 1u)) / float(n) * TAU * r + sway;
    float rough = 0.75 + 0.5 * cloud(across / wide * 1.3 + float(home) * 9.0, along / wide + float(q) * 5.0, s + 6u);
    float d = length(vec2(across / wide, along / (wide * (1.5 + size)))) * rough;
    float k = 1.0 - soft(1.0 - 0.3 / wide, 1.0 + 0.3 / wide, d);
    float t = -along / (wide_apart * (0.45 + 0.5 * chance(home, q, s + 7u)));
    if (t > 0.0 && t < 1.0) {
      float slim = max(0.28, wide * 0.62 * (1.0 - 0.6 * t));
      k = max(k, (1.0 - soft(slim * 0.5, slim * 1.3, abs(across))) * (0.8 - 0.6 * t) * rough);
    }
    if (k > best) { best = min(k, 1.0); kind = floor(chance(home, q, s + 5u) * float(kinds)); }
  }
  return vec2(best, kind);
}
vec4 lay(int how, int n, vec2 at) {
  if (n < 2) return inks[0];
  float r = length(at), turn = atan(at.y, at.x);
  if (how == 1) { // the vinyl flows outwards from the middle when it is pressed
    vec2 p = at / (26.0 + r * 0.22), w = vec2(clouds(p.x + 11.0, p.y + 5.0, seed + 20u), clouds(p.x + 3.0, p.y + 17.0, seed + 21u)) - 0.5;
    float v = clouds(p.x * 1.1 + w.x * 5.0, p.y * 1.1 + w.y * 5.0, seed + 22u), fine = clouds(p.x * 4.0 + w.x * 9.0, p.y * 4.0 + w.y * 9.0, seed + 30u) - 0.5;
    float flow = look == 2 ? (r / rim - 0.66) * 0.42 : 0.0;
    vec4 c = inks[0];
    for (int i = 1; i < n; i++) {
      float x = i == 1 ? v : clouds(p.x * 1.3 + w.y * 4.0 + 31.0 * float(i), p.y * 1.3 - w.x * 4.0, seed + 23u + uint(i));
      // where they flow into each other, no colour stays quite clean
      float dull = 0.50 * (1.0 - soft(0.40, 0.62, clouds(p.x * 2.0 + w.y * 6.0, p.y * 2.0 - w.x * 6.0, seed + 34u)));
      c = blend(c, vec4(mix(inks[i].xyz, inks[0].xyz, dull), inks[i].w), soft(0.42, 0.60, x + fine * 0.16 + flow));
    }
    return c;
  }
  if (how == 3 || how == 4) {
    int parts = how == 3 ? n : n * max(1, 10 / n);
    float sway = (clouds(at.x / 22.0, at.y / 22.0, seed + 70u) - 0.5) * (how == 3 ? 9.0 : 14.0) / max(r, 8.0), a = (turn + sway) / TAU + 1.0 + chance(1, 2, seed);
    float p = (a - floor(a)) * float(parts);
    int i = min(int(p), parts - 1);
    float left = (p - float(i)) * TAU * r / float(parts), run = 0.6 + 1.6 * cloud(at.x / 5.0, at.y / 5.0, seed + 71u);
    return blend(inks[(i + parts - 1) % parts % n], inks[i % n], soft(-run, run, left));
  }
  if (how == 5) {
    vec4 c = inks[0];
    for (int i = 1; i < n; i++) {
      float edge = rim / 3.0 + rim * 0.651 * float(n - i) / float(n);
      float sway = (clouds(cos(turn) * 1.6 + 4.0, sin(turn) * 1.6 + 4.0, seed + 80u + uint(i)) - 0.5) * 34.0 + (clouds(at.x / 9.0, at.y / 9.0, seed + 90u) - 0.5) * 7.0;
      c = blend(c, inks[i], 1.0 - soft(-0.9, 0.9, r - edge - sway));
    }
    return c;
  }
  return inks[0];
}
void main() {
  vec2 at = (gl_FragCoord.xy / ${ne}.0 * 2.0 - 1.0) * rim;
  vec4 c;
  if (look == 2) {
    float r = length(at), turn = atan(at.y, at.x);
    int kinds = count - base;
    c = lay(under, base, at);
    vec2 k = drops(turn, r, 120, 15.0, 0.8, seed + 40u, kinds);
    c = blend(c, inks[base + min(int(k.y), kinds - 1)], k.x);
    k = drops(turn, r, 62, 27.0, 1.5, seed + 50u, kinds);
    c = blend(c, inks[base + min(int(k.y), kinds - 1)], k.x);
    k = drops(turn, r, 22, 40.0, 2.9, seed + 60u, kinds);
    c = blend(c, inks[base + min(int(k.y), kinds - 1)], k.x);
  } else c = lay(look, count, at);
  // the lit picture of the turntable lifts middle tones: this takes it back, so that colours come out as they are named
  vec3 v = pow(max(c.xyz, 0.0), vec3(1.25));
  result = vec4(mix(v / 12.92, pow((v + 0.055) / 1.055, vec3(2.4)), step(0.04045, v)), c.w);
}`;var Le=[1040,160],me=[432,66],si=[564,22,224,37];function ze(a,t){let i=document.createElement("canvas");i.width=a,i.height=t;let e=i.getContext("2d");return e.imageSmoothingQuality="high",[i,e]}async function bt(a){let t=URL.createObjectURL(a);try{let i=new Image;i.src=t,await i.decode();let e=i.naturalWidth||Le[0],s=i.naturalHeight||Le[1],r=Math.min(Le[0]/e,Le[1]/s,a.type.includes("svg")?1/0:1),[n,o]=ze(Math.max(1,Math.round(e*r)),Math.max(1,Math.round(s*r)));return o.drawImage(i,0,0,n.width,n.height),n.toDataURL("image/png").split(",")[1]}finally{URL.revokeObjectURL(t)}}function vt(a){let[t,i]=ze(me[0],me[1]),e=Math.min(me[0]/a.width,me[1]/a.height),s=a.width*e,r=a.height*e;return i.drawImage(a,(me[0]-s)/2,(me[1]-r)/2,s,r),t}function xt(a,t){let[i,e]=ze(a.width,a.height),[s,r,n,o]=si,l=Math.min(n/t.width,o/t.height),d=Math.max(1,Math.round(t.width*l)),u=Math.max(1,Math.round(t.height*l)),[f,p]=ze(d,u);p.drawImage(t,0,0,d,u);let g=p.getImageData(0,0,d,u),x=g.data,b=[x[0],x[1],x[2]];if(x.every((m,y)=>y%4!==3||m>250))for(let m=0;m<x.length;m+=4)x[m+3]=Math.min(255,(Math.abs(x[m]-b[0])+Math.abs(x[m+1]-b[1])+Math.abs(x[m+2]-b[2]))*1.2);return p.putImageData(g,0,0),e.drawImage(a,0,0),e.clearRect(s,r,n,o),e.drawImage(f,s,Math.round(r+(o-u)/2)),i}var Ce=class{constructor(t,i,e,s){this.link=t;this.t=i;this.say=e;this.known=s;h(this,"dialog",c("dialog"));h(this,"names",new Map);h(this,"asked",0);h(this,"leave",null);h(this,"again",null);h(this,"mix",{look:"plain",first:"Red",second:"White",through:!1});this.dialog.addEventListener("close",()=>this.end()),this.dialog.addEventListener("click",r=>{r.target===this.dialog&&this.dialog.close()}),this.players()}close(){this.end(),this.dialog.open&&this.dialog.close()}follow(t){this.dialog.open&&this.again?.(t)}player(t){return t.player?this.names.get(t.player)??t.player.replace("media_player.",""):this.t("none")}end(){this.leave?.(),this.leave=this.again=null,this.asked++}show(t,...i){let e=w(c("button",{class:"shut","aria-label":this.t("close")},"\u2715"),()=>this.dialog.close());this.dialog.replaceChildren(c("header",{},c("h2",{},t),e),...i.filter(s=>!!s)),this.dialog.open||this.dialog.showModal()}async players(){let t=await this.link.players().catch(()=>null);return t&&(this.names=new Map(t.map(i=>[i.id,i.name])),this.known()),t}async speakers(){let t=await this.players();if(!t){this.say(this.t("off_line"));return}this.end(),this.show(this.t("none"),c("div",{class:"list"},...t.map(i=>{let e=w(c("button",{"aria-current":String(i.id===this.link.state?.player)},i.name),()=>{this.link.do("player",i.id),this.dialog.close()});return e.disabled=!i.there,e})))}menu(){let t=this.link.state;if(!t){this.say(this.t("off_line"));return}if(!t.record||!t.groove){this.choose();return}let i=t.record,e=(o,l)=>()=>{this.link.do(o,l),this.dialog.close()},s=t.side>>1,r=i.sides>2?Array.from({length:Math.ceil(i.sides/2)},(o,l)=>l).filter(o=>o!==s):[],n=i.pages[0]??i.image;this.end(),this.show(i.name,c("div",{class:"record"},n&&w(c("button",{class:"look","aria-label":this.t("look")},c("img",{src:n,alt:""})),()=>this.pages(i.name,i.pages,i.discogs)),c("div",{},c("p",{},i.artist),c("p",{class:"dim"},`${this.t("side")} ${Ae[t.side%26]} \xB7 ${i.rpm>40?45:"33\u2153"} \xB7 ${pe(t.groove.secs)}`),i.dye&&c("p",{class:"dim"},i.dye))),c("div",{class:"acts"},(t.side^1)<i.sides&&w(c("button",{},this.t("turn")),e("turn")),...r.map(o=>w(c("button",{},`${this.t("record")} ${o+1}`),e("side",o*2))),w(c("button",{},this.t("off")),e("off")),w(c("button",{},this.t("pressing")),()=>this.versions(i.uri,i.name)),w(c("button",{},this.t("colour")),()=>this.dye()),w(c("button",{class:"main"},this.t("other")),()=>this.choose())),c("div",{class:"list"},...t.groove.cuts.map((o,l)=>w(c("button",{"aria-current":String(t.phase==="play"&&t.cut===l)},c("span",{},`${l+1}  ${o.title}`),c("span",{class:"dim"},pe(o.secs))),e("title",l?o.at:0)))))}choose(){let t=c("input",{type:"search",placeholder:this.t("search"),"aria-label":this.t("search"),autocomplete:"off"}),i=c("p",{class:"dim"}),e=c("div",{class:"grid"}),s=0,r=async()=>{let n=t.value.trim(),o=++this.asked;i.textContent=this.t("loading");let l=await this.link.search(n).catch(d=>(o===this.asked&&(i.textContent=d?.message??this.t("off_line")),null));o!==this.asked||!l||(i.textContent=l.length?n?"":this.t("library"):this.t("nothing"),e.replaceChildren(...l.map(d=>w(c("button",{class:"album",title:`${d.name} \xB7 ${d.artist}`},d.image?c("img",{src:d.image,alt:"",loading:"lazy"}):c("div",{class:"blank"}),c("b",{},d.name),c("span",{class:"dim"},[d.artist,d.year].filter(Boolean).join(" \xB7 "))),()=>{this.link.do("put",d.uri),this.dialog.close()}))))};t.addEventListener("input",()=>{clearTimeout(s),s=window.setTimeout(r,450)}),t.addEventListener("keydown",n=>{n.stopPropagation(),n.key==="Enter"&&(clearTimeout(s),r())}),this.end(),this.show(this.t("choose"),t,i,e),t.focus(),r()}versions(t,i){let e=c("p",{class:"dim",role:"status"},this.t("versions_busy")),s=c("div",{class:"grid versions"}),r=c("input",{type:"checkbox"}),n=c("label",{class:"only"},r,this.t("coloured_only")),o=c("p",{class:"dim"}),l=null;n.hidden=!0;let d=()=>{if(!l)return;let u=l,f=u.list.some(x=>x.dye),p=u.list.filter(x=>!r.checked||x.dye);e.textContent=u.end?u.short?this.t("versions_short"):u.list.length?`${u.list.length} ${this.t("versions")}`:this.t("versions_none"):this.t("versions_busy"),n.hidden=!f,o.replaceChildren(...u.list.some(x=>/^\d+$/.test(x.id))?[c("a",{href:"https://www.discogs.com",target:"_blank",rel:"noopener"},"Data provided by Discogs")]:[]);let g=(x,b,m,y=null)=>{let T=y&&c("i",{class:"spot"});return T&&(T.style.background=we(y)),w(c("button",{class:"album","aria-current":String(x===u.pick)},c("div",{class:"pic"},m?c("img",{src:m,alt:"",loading:"lazy"}):c("div",{class:"blank"}),T),c("span",{},b)),()=>{this.link.do("version",{uri:t,id:x}),this.dialog.close(),this.say(this.t(x?"pick_comes":"pick_auto"))})};s.replaceChildren(...r.checked?[]:[g("",this.t("auto"),u.auto??u.own),g("own",this.t("own_cover"),u.own)],...p.map(x=>g(x.id,x.fits?x.note:`${this.t("front_only")} \xB7 ${x.note}`,x.image,x.dye)))};r.addEventListener("change",d),this.end(),this.show(`${this.t("pressing")} \xB7 ${i}`,e,n,s,o),this.leave=this.link.versions(t,u=>{l=u,d()})}dye(){let t=i=>{let e=i.record;if(!e){this.dialog.close();return}let s=this.mix,r=f=>{f&&(this.mix={...s,...f}),this.link.do("dye",{uri:e.uri,mix:f?this.mix:null})},n=e.own_dye&&e.dye==="Black",o=(f,p,g)=>w(c("button",{"aria-pressed":String(f)},this.t(p)),g),l=f=>c("div",{class:"swatches",role:"group","aria-label":this.t(f)},...mt.map(p=>{let g=w(c("button",{"aria-pressed":String(e.own_dye&&s[f]===p),title:this.t(`c_${p}`),"aria-label":this.t(`c_${p}`)}),()=>r(f==="second"&&s.look==="plain"?{second:p,look:"splatter"}:{[f]:p}));return g.style.background=et[p],g})),d=c("i",{class:"spot now"});d.style.background=e.ink?we(e.ink):et.Black;let u=this.dialog.scrollTop;this.show(this.t("colour"),c("p",{class:"row-now"},d,e.ink?e.dye:this.t("black_vinyl")),c("div",{class:"acts"},o(!e.own_dye,"as_pressing",()=>r(null)),o(n,"black",()=>r({look:"plain",first:"Black",through:!1})),o(s.through&&e.own_dye,"through",()=>r({through:!s.through}))),c("div",{class:"acts"},...ye.map(f=>o(e.own_dye&&!n&&s.look===f,`l_${f}`,()=>r({look:f,...s.first==="Black"&&f==="plain"?{first:"Red"}:{}})))),c("p",{class:"dim"},this.t("first")),l("first"),c("p",{class:"dim"},this.t("second")),l("second")),this.dialog.scrollTop=u};this.end(),this.link.state?.record&&(t(this.link.state),this.again=t)}pages(t,i,e=""){let s=0,r=c("img",{alt:t}),n=c("span",{class:"dim"}),o=l=>()=>{s=(s+l+i.length)%i.length,r.src=i[s],n.textContent=`${s+1} / ${i.length}`};i.length&&(o(0)(),this.end(),this.show(t,w(c("div",{class:"page"},r),o(1)),i.length>1&&c("div",{class:"acts mid"},w(c("button",{"aria-label":this.t("back")},"\u25C0"),o(-1)),n,w(c("button",{"aria-label":this.t("next")},"\u25B6"),o(1))),!!e&&c("p",{},c("a",{href:`https://www.discogs.com/release/${encodeURIComponent(e)}`,target:"_blank",rel:"noopener"},"Data provided by Discogs"))))}sleeve(t){this.pages(t.name,t.pages,t.discogs)}settings(){let t=i=>{let e=c("input",{type:"file",accept:"image/png,image/webp,image/svg+xml,image/jpeg",hidden:""}),s=c("input",{type:"checkbox"});s.checked=i.print,s.addEventListener("change",()=>this.link.do("print",s.checked));let r=n=>{this.link.logo(n).catch(o=>this.say(o?.message??this.t("off_line")))};e.addEventListener("change",()=>{let n=e.files?.[0];n&&bt(n).then(r,()=>this.say(this.t("no_picture")))}),this.show(this.t("settings"),c("h3",{},this.t("logo")),c("div",{class:"logo-now"},c("img",{src:i.logo??`${new URL(".",import.meta.url).pathname}badge.png`,alt:""})),c("div",{class:"acts"},w(c("button",{class:"main"},this.t("logo_choose")),()=>e.click()),!!i.logo&&w(c("button",{},this.t("logo_reset")),()=>r(null)),e),c("p",{class:"dim"},this.t("logo_help")),c("h3",{},this.t("label")),c("label",{class:"only"},s,this.t("print")),c("h3",{},this.t("pressing")),c("p",{class:"dim"},this.t("key_help")))};if(this.end(),!this.link.state){this.say(this.t("off_line"));return}t(this.link.state),this.again=t}};var yt={choose:"Choose a record",search:"Album or artist",nothing:"Nothing found.",library:"From your library",turn:"Turn over",off:"Take off",other:"Choose another record",record:"Record",side:"Side",player:"Plays on",none:"Choose speakers",figures:"Figures",heard:"I hear it now",heard_help:"Tap when the music really begins. The next start is then right by your ear.",ear:"Correction by ear",reset:"Reset",delay:"Needle to sound",delay_help:"0 means: exactly where the groove begins",lead:"Told ahead by",sound:"Player",pictures:"Pictures",size:"Resolution",close:"Close",s_off:"silent",s_asked:"has been asked",s_on:"sounds",s_failed:"does not answer",no_sound:"The player does not sound.",no_load:"Music Assistant could not load this side.",taken:"Something else plays on these speakers. The arm goes back.",one_side:"There is nothing on the other side.",no_record:"There is no record on the platter.",no_webgl:"This browser cannot draw the turntable: it needs WebGL 2.",off_line:"KAYATO does not answer. Is the integration set up?",no_player:"Choose speakers first.",volume:"Volume",loading:"Searching\u2026",menu:"Record",look:"Look at the sleeve",pressing:"Pressing",colour:"Vinyl colour",versions:"pressings",versions_busy:"Looking for pressings\u2026",versions_short:"Not every catalogue has answered. Open this again in a moment.",versions_none:"No other pressing was found.",coloured_only:"Coloured only",auto:"Chosen automatically",own_cover:"Cover of the music service",front_only:"Front only",pick_comes:"Your pressing is being fetched.",pick_auto:"The pressing is chosen automatically again.",as_pressing:"As the pressing",black:"Black",through:"Translucent",black_vinyl:"Black vinyl",first:"Colour",second:"Second colour",l_plain:"One colour",l_marble:"Marbled",l_splatter:"Splatter",l_halves:"Halves",l_rays:"Starburst",l_rings:"Ring",c_Black:"Black",c_White:"White",c_Clear:"Clear",c_Grey:"Grey",c_Red:"Red",c_Orange:"Orange",c_Yellow:"Yellow",c_Gold:"Gold",c_Green:"Green",c_Turquoise:"Turquoise",c_Blue:"Blue",c_Purple:"Purple",c_Pink:"Pink",c_Brown:"Brown",settings:"Settings",logo:"Logo on the units",logo_choose:"Choose your own logo\u2026",logo_reset:"KAYATO logo",logo_help:"PNG, WebP, SVG or JPEG, best 1040 \xD7 160 pixels with a clear ground. It appears on all cards.",no_picture:"This picture cannot be read.",label:"Label",print:"Print the album's name on it",key_help:"With your own free key for Discogs many more pressings and colours are found. Enter it under Settings, Devices & services, KAYATO, Configure.",start:"Start",stop:"Stop",previous:"Back",next:"Next",back:"Back",lift:"Arm lift",lid:"Cover up",speed_33:"33\u2153",speed_45:"45",tonearm:"Tonearm",choose_short:"Records",stand:"Record stand",stand_empty:"The stand is empty. Put a record on.",leaf_through:"Flip through",view:"Stand or carousel",put_on:"Put on",picture:"Picture"},ri={choose:"Platte ausw\xE4hlen",search:"Album oder Interpret",nothing:"Nichts gefunden.",library:"Aus deiner Bibliothek",turn:"Umdrehen",off:"Abnehmen",other:"Andere Platte ausw\xE4hlen",record:"Platte",side:"Seite",player:"Spielt auf",none:"Lautsprecher w\xE4hlen",figures:"Messwerte",heard:"Jetzt h\xF6re ich es",heard_help:"Tippe, wenn die Musik wirklich beginnt. Der n\xE4chste Start stimmt dann nach deinem Geh\xF6r.",ear:"Korrektur nach Geh\xF6r",reset:"Zur\xFCcksetzen",delay:"Nadel bis Ton",delay_help:"0 hei\xDFt: genau dort, wo die Rille beginnt",lead:"Vorlauf",sound:"Player",pictures:"Bilder",size:"Aufl\xF6sung",close:"Schlie\xDFen",s_off:"still",s_asked:"ist beauftragt",s_on:"spielt",s_failed:"antwortet nicht",no_sound:"Der Player gibt keinen Ton.",no_load:"Music Assistant konnte diese Seite nicht laden.",taken:"Auf diesen Lautsprechern l\xE4uft etwas anderes. Der Arm geht zur\xFCck.",one_side:"Auf der anderen Seite ist nichts.",no_record:"Es liegt keine Platte auf.",no_webgl:"Dieser Browser kann den Plattenspieler nicht zeichnen: Er braucht WebGL 2.",off_line:"KAYATO antwortet nicht. Ist die Integration eingerichtet?",no_player:"W\xE4hle zuerst die Lautsprecher.",volume:"Lautst\xE4rke",loading:"Suche l\xE4uft\u2026",menu:"Platte",look:"H\xFClle ansehen",pressing:"Pressung",colour:"Vinylfarbe",versions:"Pressungen",versions_busy:"Suche Pressungen\u2026",versions_short:"Nicht jeder Katalog hat geantwortet. \xD6ffne das gleich noch einmal.",versions_none:"Es wurde keine andere Pressung gefunden.",coloured_only:"Nur farbige",auto:"Automatisch gew\xE4hlt",own_cover:"Cover des Musikdienstes",front_only:"Nur Vorderseite",pick_comes:"Deine Pressung wird geholt.",pick_auto:"Die Pressung wird wieder automatisch gew\xE4hlt.",as_pressing:"Wie die Pressung",black:"Schwarz",through:"Durchscheinend",black_vinyl:"Schwarzes Vinyl",first:"Farbe",second:"Zweite Farbe",l_plain:"Eine Farbe",l_marble:"Marmoriert",l_splatter:"Splatter",l_halves:"H\xE4lften",l_rays:"Strahlen",l_rings:"Ring",c_Black:"Schwarz",c_White:"Wei\xDF",c_Clear:"Klar",c_Grey:"Grau",c_Red:"Rot",c_Orange:"Orange",c_Yellow:"Gelb",c_Gold:"Gold",c_Green:"Gr\xFCn",c_Turquoise:"T\xFCrkis",c_Blue:"Blau",c_Purple:"Lila",c_Pink:"Rosa",c_Brown:"Braun",settings:"Einstellungen",logo:"Logo auf den Ger\xE4ten",logo_choose:"Eigenes Logo w\xE4hlen\u2026",logo_reset:"KAYATO-Logo",logo_help:"PNG, WebP, SVG oder JPEG, am besten 1040 \xD7 160 Pixel mit durchsichtigem Grund. Es erscheint auf allen Karten.",no_picture:"Dieses Bild l\xE4sst sich nicht lesen.",label:"Etikett",print:"Den Namen des Albums aufdrucken",key_help:"Mit deinem eigenen, kostenlosen Schl\xFCssel f\xFCr Discogs werden viel mehr Pressungen und Farben gefunden. Trage ihn unter Einstellungen, Ger\xE4te & Dienste, KAYATO, Konfigurieren ein.",start:"Start",stop:"Stopp",previous:"Zur\xFCck",next:"Weiter",back:"Zur\xFCck",lift:"Tonarmlift",lid:"Haube auf",speed_33:"33\u2153",speed_45:"45",tonearm:"Tonarm",choose_short:"Platten",stand:"Plattenst\xE4nder",stand_empty:"Der St\xE4nder ist leer. Lege eine Platte auf.",leaf_through:"Bl\xE4ttern",view:"St\xE4nder oder Karussell",put_on:"Auflegen",picture:"Bild"},wt=(a,t)=>(a?.startsWith("de")?ri:yt)[t],kt=a=>a in yt;var _t=`:host { display: block; }
[hidden] { display: none !important; }
ha-card { display: block; background: none; border: none; box-shadow: none; }
.stack { position: relative; container-type: inline-size; }
.deck { position: relative; overflow: hidden; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.deck canvas { position: absolute; left: 0; bottom: 0; display: block; }
.sorry { padding: 24px; color: var(--primary-text-color); }
.bar { display: flex; gap: 4px 14px; align-items: center; width: calc(100% * 1140 / 1300); margin: 6px auto 0; color: var(--primary-text-color); }
button { font: inherit; color: inherit; background: none; border: 0; padding: 8px 4px; cursor: pointer; text-align: start; border-radius: 6px; min-width: 0; }
button:focus-visible, input:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 1px; }
button:disabled { opacity: .45; cursor: default; }
.bar button { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.what { flex: 1; font-weight: 500; }
.dim { color: var(--secondary-text-color); font-weight: 400; }
svg { width: 22px; height: 22px; fill: currentColor; flex: none; }
.gear { display: grid; place-items: center; width: 40px; height: 40px; padding: 0; color: var(--secondary-text-color); flex: none; }
.level { display: flex; align-items: center; gap: 6px; flex: 0 1 190px; min-width: 110px; }
input[type=range] { appearance: none; -webkit-appearance: none; width: 100%; height: 40px; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; touch-action: pan-y; --gold: #ddb866; }
input[type=range]::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(90deg, var(--gold) var(--at, 0%), var(--divider-color, #555) var(--at, 0%)); }
input[type=range]::-moz-range-track { height: 4px; border-radius: 2px; background: linear-gradient(90deg, var(--gold) var(--at, 0%), var(--divider-color, #555) var(--at, 0%)); }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; margin-top: -8px; border-radius: 50%; border: 1px solid #000; background: radial-gradient(circle at 35% 30%, #f6f2e8, #8d8a84 60%, #57554f); }
input[type=range]::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; border: 1px solid #000; background: radial-gradient(circle at 35% 30%, #f6f2e8, #8d8a84 60%, #57554f); }
@container (max-width: 620px) { .bar { flex-wrap: wrap; width: auto; margin: 4px 8px 0; } .what { flex: 1 0 100%; } .where { flex: 1; } .level { order: 5; flex: 1 0 100%; } }
.figures { width: calc(100% * 1140 / 1300); margin: 4px auto 0; padding: 12px 0; border-top: 1px solid var(--divider-color); color: var(--primary-text-color); }
.rows { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px 18px; }
.row { display: flex; flex-direction: column; }
.row b { font-weight: 500; font-variant-numeric: tabular-nums; }
.ear { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; margin-top: 12px; }
.ear span { flex: 1 1 220px; }
.main { background: var(--primary-color); color: var(--text-primary-color, #fff); padding: 8px 14px; }
.note { position: absolute; left: 50%; bottom: 60px; transform: translateX(-50%); max-width: 90%; padding: 10px 16px; border-radius: 8px; background: rgba(20, 20, 20, .92); color: #f2ead8; opacity: 0; pointer-events: none; transition: opacity .2s; }
.note.on { opacity: 1; }
dialog { box-sizing: border-box; width: min(760px, 100vw - 24px); height: fit-content; max-height: min(800px, 100dvh - 24px); overflow: auto; padding: 0 20px 20px; border: 0; border-radius: 14px; background: var(--ha-card-background, var(--card-background-color, #fff)); color: var(--primary-text-color); }
dialog::backdrop { background: rgba(0, 0, 0, .55); }
header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 12px; padding: 14px 0 10px; background: inherit; }
h2 { flex: 1; margin: 0; font-size: 1.25rem; font-weight: 500; overflow-wrap: anywhere; }
.shut { width: 40px; height: 40px; text-align: center; }
input[type=search] { box-sizing: border-box; width: 100%; font: inherit; font-size: 16px; padding: 11px 12px; border-radius: 8px; border: 1px solid var(--divider-color); background: var(--secondary-background-color); color: inherit; }
dialog input { margin-top: 3px; }
p { margin: 8px 0; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(124px, 1fr)); gap: 14px; }
.album { display: flex; flex-direction: column; justify-content: flex-start; gap: 2px; padding: 0; }
.album img, .blank { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 4px; background: var(--secondary-background-color); margin-bottom: 4px; }
.album b, .album span { font-weight: 500; font-size: .9rem; line-height: 1.25; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.album span { font-weight: 400; font-size: .82rem; }
.record { display: flex; gap: 14px; align-items: center; }
.record img { width: 84px; height: 84px; object-fit: cover; border-radius: 4px; }
.acts { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.acts button:not(.main) { padding: 8px 14px; background: var(--secondary-background-color); }
.list { display: flex; flex-direction: column; }
.list button { display: flex; justify-content: space-between; gap: 12px; padding: 11px 8px; border-radius: 0; border-bottom: 1px solid var(--divider-color); }
.list button[aria-current='true'] { color: var(--primary-color); font-weight: 500; }
h3 { margin: 18px 0 6px; font-size: 1rem; font-weight: 500; }
a { color: var(--primary-color); }
.look { padding: 0; flex: none; }
.pic { position: relative; }
.album[aria-current='true'] .pic { outline: 3px solid #ddb866; outline-offset: -3px; border-radius: 4px; }
.versions .album { content-visibility: auto; contain-intrinsic-size: 130px 200px; }
.versions .album span { -webkit-line-clamp: 4; }
.spot { position: absolute; right: 6px; bottom: 10px; width: 30px; height: 30px; border-radius: 50%; border: 1px solid #000; box-shadow: 0 1px 5px rgba(0, 0, 0, .6); }
.spot::after { content: ''; position: absolute; inset: 40%; border-radius: 50%; background: #efe6cf; }
.spot.now { position: relative; right: 0; bottom: 0; width: 44px; height: 44px; flex: none; }
.row-now { display: flex; align-items: center; gap: 12px; }
.only { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; cursor: pointer; }
.only input { width: 20px; height: 20px; margin: 0; accent-color: var(--primary-color); }
.acts button[aria-pressed='true'] { outline: 2px solid #ddb866; outline-offset: -2px; }
.acts.mid { justify-content: center; align-items: center; }
.swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(40px, 1fr)); gap: 8px; }
.swatches button { aspect-ratio: 1; max-width: 48px; padding: 0; border-radius: 50%; border: 1px solid var(--divider-color); }
.swatches button[aria-pressed='true'] { outline: 3px solid #ddb866; outline-offset: 2px; }
.page { display: grid; place-items: center; cursor: pointer; }
.page img { max-width: 100%; max-height: min(620px, 70dvh); border-radius: 3px; }
.logo-now { display: grid; place-items: center; padding: 18px; border-radius: 8px; background: #131315; }
.logo-now img { max-width: 100%; max-height: 44px; }

/* the controls: the unit's own front, whatever the dashboard looks like */
.panel, .stand { container-type: inline-size; --gold: #ddb866; --dim: #a39d90; color: #f2ead8; border-radius: var(--ha-card-border-radius, 12px); border: 1px solid #000; background: linear-gradient(rgba(255, 255, 255, .05), transparent 12%), repeating-linear-gradient(90deg, rgba(255, 255, 255, .012) 0 1px, transparent 1px 3px), linear-gradient(#1d1d20, #0f0f11); box-shadow: inset 0 0 0 1px rgba(221, 184, 102, .28); --divider-color: #3a3a3e; --secondary-text-color: var(--dim); --primary-text-color: #f2ead8; }
.panel { padding: 14px 16px 16px; }
.print { font-family: 'KAYATO Print', var(--ha-font-family-body, sans-serif); font-size: 10px; letter-spacing: .06em; color: var(--gold); text-transform: uppercase; white-space: nowrap; }
.head { display: flex; align-items: center; gap: 12px; margin: -4px -8px 8px 0; }
.logo { height: 20px; max-width: 60%; object-fit: contain; object-position: left; }
.head .print { margin-left: auto; font-size: 12px; }
.now { display: flex; align-items: center; gap: 14px; }
.disc { flex: none; width: 84px; height: 84px; padding: 0; border-radius: 50%; background: radial-gradient(#2a2a2d, #161618); box-shadow: 0 0 0 2px #38383c, 0 3px 10px #000; }
.vinyl { position: relative; width: 100%; height: 100%; border-radius: 50%; background: var(--ink); overflow: hidden; }
.vinyl.single { transform: scale(.6); }
.vinyl::before { content: ''; position: absolute; inset: 0; border-radius: 50%; background: repeating-radial-gradient(circle, rgba(255, 255, 255, .07) 0 1px, transparent 1px 3px); }
.vinyl img { position: absolute; inset: 31%; width: 38%; height: 38%; border-radius: 50%; object-fit: cover; }
.vinyl.picture img { inset: 0; width: 100%; height: 100%; }
.vinyl::after { content: ''; position: absolute; inset: 47.5%; border-radius: 50%; background: #d8d4ca; }
.empty .vinyl { visibility: hidden; }
.turns { animation: turn 1.8s linear infinite; }
.vinyl.single.turns { animation-name: turn-small; }
@keyframes turn { to { transform: rotate(1turn); } }
@keyframes turn-small { from { transform: scale(.6); } to { transform: scale(.6) rotate(1turn); } }
@media (prefers-reduced-motion: reduce) { .turns { animation: none; } }
.words { flex: 1; display: flex; flex-direction: column; gap: 3px; }
.words b { font-size: 1.12rem; font-weight: 600; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.words > span:not(.print) { color: var(--dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.track { display: flex; align-items: center; gap: 8px; margin: 8px 0 6px; font-size: .8rem; font-variant-numeric: tabular-nums; color: var(--dim); }
.groove { position: relative; flex: 1; height: 44px; cursor: pointer; touch-action: pan-y; border-radius: 6px; }
.groove:focus-visible, .scene:focus-visible { outline: 2px solid var(--gold); }
.line { position: absolute; left: 10px; right: 10px; top: 19px; height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--gold) calc(var(--at) * 100%), #34343a calc(var(--at) * 100%)); box-shadow: inset 0 1px 2px #000; }
.line i { position: absolute; top: -4px; width: 2px; height: 14px; background: #6d675a; }
.needle { position: absolute; left: calc(10px + (100% - 20px) * var(--at)); top: 8px; width: 14px; height: 28px; margin-left: -7px; border-radius: 4px 4px 7px 7px; background: linear-gradient(90deg, #77746d, #f4f0e6 45%, #8d8a84); border: 1px solid #000; box-shadow: 0 2px 5px #000; }
.off .needle { opacity: .35; }
.hint { display: none; position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); padding: 5px 10px; border-radius: 6px; background: #000; color: #f2ead8; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.held .hint { display: block; }
.keys { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 8px; }
.keys.first { grid-template-columns: 1fr 1.7fr 1fr 1fr; }
.key { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-height: 58px; padding: 7px 4px 6px; border-radius: 7px; border: 1px solid #000; background: linear-gradient(#3a3a3f, #232327 55%, #1b1b1e); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .13), 0 2px 4px rgba(0, 0, 0, .6); color: #e9e2d2; -webkit-tap-highlight-color: transparent; }
.key span { font-size: .72rem; line-height: 1.1; text-align: center; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.key:active, .key.on { background: linear-gradient(#18181b, #242428); box-shadow: inset 0 2px 5px #000; }
.key.on { color: var(--gold); }
.key.slow span, .key.fast span { font-family: 'KAYATO Print', sans-serif; font-size: 1rem; }
.key.start { background: linear-gradient(#e8c67c, #b98f3c); color: #17130a; font-weight: 600; }
.key.start span { font-size: .85rem; }
.key.start.on, .key.start:active { background: linear-gradient(#a17c33, #c99f4b); color: #17130a; }
.key.choose { min-height: 58px; width: 66px; flex: none; }
.lamp { position: absolute; top: 6px; right: 6px; width: 6px; height: 6px; border-radius: 50%; background: #4a2a22; }
.on > .lamp { background: #ff5b3a; box-shadow: 0 0 6px #ff5b3a; }
.out { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
.out .where { display: flex; align-items: center; gap: 6px; flex: 0 1 auto; max-width: 45%; min-height: 40px; color: var(--dim); }
.out .where span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.out .level { flex: 1; order: 0; }
.out output { min-width: 26px; text-align: right; }
@container (max-width: 400px) { .keys:not(.first) { grid-template-columns: repeat(6, 1fr); } .keys:not(.first) .key { grid-column: span 2; } .keys:not(.first) .lid, .keys:not(.first) .off { grid-column: span 3; } .key.choose span { display: none; } .key.choose { width: 52px; } .disc { width: 68px; height: 68px; } }
@container (min-width: 760px) { .keys { display: inline-grid; width: calc(50% - 4px); vertical-align: top; } .keys.first { margin-right: 8px; } }

/* the record stand */
.stand { padding: 0 0 8px; overflow: hidden; background: radial-gradient(120% 70% at 50% 25%, #3b3a3c, #18181a 75%); }
.scene { position: relative; perspective: calc(var(--s, 300px) * 2.6); perspective-origin: 50% -45%; overflow: hidden; touch-action: pan-y; user-select: none; -webkit-user-select: none; cursor: grab; outline: none; }
.scene:active { cursor: grabbing; }
.scene.carousel { perspective-origin: 50% 35%; }
.sleeve { position: absolute; left: calc(50% - var(--s) / 2); bottom: calc(var(--s) * .13); width: var(--s); height: var(--s); transform-origin: 50% 100%; transform-style: preserve-3d; will-change: transform; }
.carousel .sleeve { bottom: calc(var(--s) * .44); transform-origin: 50% 50%; }
.carousel .card { -webkit-box-reflect: below 3px linear-gradient(transparent 62%, rgba(255, 255, 255, .22)); }
.changes .sleeve { transition: transform .45s ease; }
.card { position: absolute; inset: 0; transform-style: preserve-3d; }
.face, .rear { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; border-radius: 2px; overflow: hidden; background: #26262a; box-shadow: 0 0 0 1px rgba(0, 0, 0, .55), 0 0 18px rgba(0, 0, 0, .45); }
.face img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
.face img.whole { object-fit: contain; }
.face::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, rgba(255, 255, 255, .10), transparent 30% 70%, rgba(0, 0, 0, .16)), rgba(0, 0, 0, var(--dark, 0)); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .10); }
.rear { transform: rotateY(180deg); background: linear-gradient(#cfc6b2, #b3a98f); }
.named { display: flex; flex-direction: column; gap: 6px; height: 100%; box-sizing: border-box; padding: 12%; background: linear-gradient(150deg, #5a2a26, #2b1716); }
.named b { font-size: 1.2rem; }
.wall { position: absolute; z-index: 900; left: calc(50% - var(--s) * .62); right: calc(50% - var(--s) * .62); bottom: 6px; height: calc(var(--s) * .19); display: grid; place-items: center; border-radius: 5px; border: 1px solid #000; background: repeating-linear-gradient(90deg, rgba(255, 255, 255, .015) 0 1px, transparent 1px 4px), linear-gradient(#2c2c30, #121214); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .2), inset 0 0 0 1px rgba(221, 184, 102, .3), 0 -6px 14px rgba(0, 0, 0, .55), 0 6px 14px #000; pointer-events: none; }
.wall .logo { height: 34%; max-width: 70%; object-position: center; }
.carousel .wall { display: none; }
.caption { display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 8px 14px 0; }
.caption > div { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.caption b, .caption span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.caption b { font-weight: 600; }
.caption button { text-align: center; flex: none; min-height: 42px; padding: 8px 12px; border-radius: 7px; background: #2d2d31; }
.stand .main { background: linear-gradient(#e8c67c, #b98f3c); color: #17130a; font-weight: 600; }
.tools { display: flex; align-items: center; gap: 8px; padding: 0 8px; }
.flip::before { content: ''; width: 18px; height: 14px; border: 2px solid currentColor; border-radius: 2px; box-shadow: 0 -4px 0 -1px currentColor; }
@container (max-width: 420px) { .caption { flex-wrap: wrap; } .caption > div { flex: 1 0 100%; } .caption button { flex: 1; } }
`;var Mt="0.2.0",oe=new URL(".",import.meta.url).pathname.replace(/\/$/,""),Et=!1;function ni(){Et||(Et=!0,new FontFace("KAYATO Print",`url(${oe}/Michroma.ttf)`).load().then(a=>document.fonts.add(a),()=>{}))}var J=class extends HTMLElement{constructor(){super(...arguments);h(this,"config",{});h(this,"ha",null);h(this,"link",null);h(this,"windows",null);h(this,"note",c("div",{class:"note",role:"status"}));h(this,"said",0);h(this,"hush",0);h(this,"box",this.attachShadow({mode:"open"}))}shut(){}setConfig(i){let e=JSON.stringify(i)!==JSON.stringify(this.config);this.config=i,e&&this.link&&(this.stop(),this.start())}getGridOptions(){return{columns:"full",min_columns:6}}set hass(i){let e=this.ha?.connection!==i.connection;this.ha=i,this.isConnected&&e&&(this.stop(),this.start())}connectedCallback(){this.ha&&!this.link&&this.start()}disconnectedCallback(){this.stop()}t(i){return wt(this.ha?.locale?.language??this.ha?.language,i)}get tongue(){return this.ha?.locale?.language}start(){if(!this.ha)return;ni();let i=this.link=new Pe(this.ha,e=>this.news(e),e=>this.say(e||this.t("off_line")));this.windows=new Ce(i,e=>this.t(e),e=>this.say(e),()=>{this.link?.state&&this.show(this.link.state)}),this.box.replaceChildren(c("style",{},_t),c("ha-card",{},this.open(i,this.windows),this.note),this.windows.dialog)}stop(){clearTimeout(this.hush),this.shut(),this.windows?.close(),this.link?.close(),this.link=this.windows=null}news(i){this.show(i),this.windows?.follow(i),i.note&&i.note_at>this.said&&(this.said=i.note_at,this.link.now()-i.note_at<8&&kt(i.note)&&this.say(this.t(i.note)))}say(i){this.note.textContent=i,this.note.classList.add("on"),clearTimeout(this.hush),this.hush=window.setTimeout(()=>this.note.classList.remove("on"),5e3)}};var Fe=class extends J{constructor(){super(...arguments);h(this,"parts",{});h(this,"level",fe("",()=>{},()=>{}));h(this,"tick",0);h(this,"held",null)}static getStubConfig(){return{}}static getConfigForm(){return{schema:["logo","keys","volume"].map(i=>({name:i,default:!0,selector:{boolean:{}}}))}}getCardSize(){return 5}getGridOptions(){return{columns:12,min_columns:6}}open(i,e){let s=this.parts={},r=this.config,n=(d,u,f,p,g=!1)=>s[d]=w(c("button",{class:`key ${d}`,"aria-label":this.t(f),title:this.t(f)},g&&c("i",{class:"lamp"}),u&&B(u),c("span",{},this.t(f))),p),o=()=>i.state,l=Re(150,d=>i.do("volume",d/100));return this.level=fe(this.t("volume"),l,l),s.logo=c("img",{class:"logo",alt:"KAYATO"}),s.disc=w(c("button",{class:"disc","aria-label":this.t("menu"),title:this.t("menu")},c("div",{class:"vinyl"},c("img",{alt:""}))),()=>e.menu()),s.title=c("b",{}),s.who=c("span",{}),s.side=c("span",{class:"print"}),s.where=w(c("button",{class:"where",title:this.t("player")},B("speaker"),c("span",{})),()=>void e.speakers()),s.groove=this.groove(i),s.now=c("span",{}),s.end=c("span",{}),this.tick=window.setInterval(()=>this.needle(),500),c("div",{class:"panel"},r.logo!==!1&&c("div",{class:"head"},s.logo,c("span",{class:"print"},"PL-333"),w(c("button",{class:"gear","aria-label":this.t("settings"),title:this.t("settings")},B("gear")),()=>e.settings())),c("div",{class:"now"},s.disc,w(c("button",{class:"words"},s.title,s.who,s.side),()=>e.menu()),n("choose","search","choose_short",()=>e.choose())),c("div",{class:"track"},s.now,s.groove,s.end),c("div",{class:"keys first"},n("back","back","previous",()=>i.do("step",-1)),n("start","play","start",()=>i.do("start"),!0),n("next","next","next",()=>i.do("step",1)),n("cue","lift","lift",()=>i.do("cue",!o()?.cue_up),!0)),r.keys!==!1&&c("div",{class:"keys"},n("slow",null,"speed_33",()=>i.do("fast",!1),!0),n("fast",null,"speed_45",()=>i.do("fast",!0),!0),n("turn","turn","turn",()=>i.do("turn")),n("lid","lid","lid",()=>i.do("lid",!o()?.lid),!0),n("off","off","off",()=>i.do("off"))),r.volume!==!1&&c("div",{class:"out"},s.where,c("label",{class:"level"},this.level.root),s.level=c("output",{class:"print"})))}shut(){clearInterval(this.tick),this.held=null}groove(i){let e=c("div",{class:"groove",role:"slider",tabindex:"0","aria-label":this.t("tonearm"),"aria-valuemin":"0"},c("div",{class:"line"}),c("i",{class:"needle"}),c("span",{class:"hint"})),s=n=>{let o=e.getBoundingClientRect(),l=i.state?.groove?.secs??0;return Math.min(1,Math.max(0,(n.clientX-o.left-10)/Math.max(1,o.width-20)))*l},r=n=>{let o=i.state?.groove;return o?.cuts.find((l,d)=>d>0&&Math.abs(l.at-n)<o.secs*.015)?.at??n};return e.addEventListener("pointerdown",n=>{!i.state?.groove||n.button||(e.setPointerCapture(n.pointerId),this.held=r(s(n)),this.needle())}),e.addEventListener("pointermove",n=>{this.held!==null&&(this.held=r(s(n)),this.needle())}),e.addEventListener("pointerup",()=>{this.held!==null&&i.do("title",this.held<2?0:this.held),this.held=null}),e.addEventListener("pointercancel",()=>{this.held=null,this.needle()}),e.addEventListener("keydown",n=>{(n.key==="ArrowRight"||n.key==="ArrowLeft")&&(n.preventDefault(),i.do("step",n.key==="ArrowRight"?1:-1))}),e}needle(){let i=this.link?.state,e=this.parts.groove;if(!e||!i)return;let s=i.groove,r=!s||i.phase!=="play"&&i.phase!=="lead"&&i.phase!=="hand"&&this.held===null,n=this.held??(r?0:this.link.place());if(e.classList.toggle("off",r),e.classList.toggle("held",this.held!==null),e.style.setProperty("--at",String(s?Math.min(1,n/s.secs):0)),this.parts.now.textContent=s?pe(n):"\u2013:\u2013\u2013",this.parts.end.textContent=s?pe(s.secs):"\u2013:\u2013\u2013",e.setAttribute("aria-valuemax",String(Math.round(s?.secs??0))),e.setAttribute("aria-valuenow",String(Math.round(n))),this.held!==null&&s){let o=s.cuts.reduce((l,d,u)=>d.at<=this.held+.01?u:l,0);e.querySelector(".hint").textContent=`${o+1}  ${s.cuts[o].title}`}}show(i){let e=this.parts,s=i.record,r=i.phase==="play"||i.phase==="lead"?i.groove?.cuts[i.cut]:null,n=(b,m)=>{e[b]?.classList.toggle("on",m),b!=="back"&&e[b]?.setAttribute("aria-pressed",String(m))},o=i.phase==="lead"||i.phase==="play"||i.phase==="hand"||i.motor&&i.phase==="rest",l=i.logo??`${oe}/badge.png`;e.logo.getAttribute("src")!==l&&e.logo.setAttribute("src",l),e.title.textContent=r?.title??s?.name??this.t("no_record"),e.who.textContent=s?r?`${s.artist} \xB7 ${s.name}`:s.artist:this.t("choose"),e.side.textContent=s?`${this.t("side")} ${Ae[i.side%26]} \xB7 ${s.rpm>40?"45":"33\u2153"}`:"";let d=e.disc.querySelector("img"),u=e.disc.querySelector(".vinyl"),f=s?.ink?.look==="picture"?s.ink.faces?.[i.side%2]:null,p=f??s?.labels[i.side%2]??s?.pages[0]??s?.image??"";e.disc.classList.toggle("empty",!s),u.classList.toggle("picture",!!f),u.classList.toggle("single",s?.size===17),u.classList.toggle("turns",i.motor),u.style.animationDuration=i.fast?"1.333s":"1.8s",u.style.setProperty("--ink",s?.ink&&!f?we(s.ink):"#0c0c0d"),d.getAttribute("src")!==p&&(p?d.setAttribute("src",p):d.removeAttribute("src"));let g=e.groove.querySelector(".line"),x=JSON.stringify(i.groove?.cuts.map(b=>b.at));g.dataset.marks!==x&&(g.dataset.marks=x??"",g.replaceChildren(...i.groove?.cuts.slice(1).map(b=>{let m=c("i");return m.style.left=`${100*b.at/i.groove.secs}%`,m})??[])),n("start",o),e.start.querySelector("svg").replaceWith(B(o?"stop":"play")),e.start.querySelector("span").textContent=this.t(o?"stop":"start"),n("cue",i.cue_up),n("slow",!i.fast),n("fast",i.fast),n("lid",i.lid);for(let b of["back","next","turn","off","start"])e[b]&&(e[b].disabled=!s&&!(b==="start"&&o));s&&e.turn&&(e.turn.disabled=(i.side^1)>=s.sides),e.where.querySelector("span").textContent=this.windows.player(i),this.level.follow(Math.round(i.volume*100),Math.round(i.limit*100)),e.level&&(e.level.textContent=String(Math.round(i.volume*100))),this.needle()}};var oi={stand:[1,13],carousel:[4,4]},Tt="kayato-covers-view",St=300,W=(a,t,i)=>Math.min(i,Math.max(t,a));function li(a,t){if(a==="carousel"){let s=t*Math.PI/6;return{x:1.95*Math.sin(s),z:1.95*(Math.cos(s)-1),tilt:0,turn:s*180/Math.PI,light:W(1.1-Math.abs(t)*.25,.25,1),there:1}}let i=W(-t,0,1),e=i*i*(3-2*i);return{x:0,z:t>=0?-t*.085:-t*.05,tilt:9-e*74,turn:0,light:t>0?W(1-t*.045,.3,1):1-e*.35,there:W((1-i)*4,0,1)}}var De=class extends J{constructor(){super(...arguments);h(this,"all",[]);h(this,"view","stand");h(this,"at",0);h(this,"to",0);h(this,"there",new Map);h(this,"scene",c("div",{class:"scene"}));h(this,"words",c("div"));h(this,"sizer",null);h(this,"frame",0);h(this,"last",0);h(this,"size",300);h(this,"count",-1);h(this,"wait",0);h(this,"tap",0);h(this,"tapped",0);h(this,"grip",null);h(this,"page",0);h(this,"rolled",0)}static getStubConfig(){return{}}static getConfigForm(){return{schema:[{name:"view",selector:{select:{mode:"dropdown",options:["stand","carousel"]}}},{name:"library",default:!0,selector:{boolean:{}}}]}}setConfig(i){if(i.view&&!["stand","carousel"].includes(i.view))throw new Error("view: stand, carousel");super.setConfig(i)}getCardSize(){return 8}getGridOptions(){return{columns:12,min_columns:6}}open(i,e){let s=null;try{s=localStorage.getItem(Tt)}catch{}this.view=this.config.view??(s==="carousel"?"carousel":"stand"),this.count=-1,this.there.clear();let r=this.scene=c("div",{class:"scene",tabindex:"0",role:"listbox","aria-label":this.t("stand")});return r.append(c("div",{class:"wall"},c("img",{class:"logo",alt:""}))),r.addEventListener("pointerdown",n=>this.down(n)),r.addEventListener("pointermove",n=>this.move(n)),r.addEventListener("pointerup",n=>this.up(n)),r.addEventListener("pointercancel",()=>{this.grip=null,this.go(Math.round(this.at))}),r.addEventListener("wheel",n=>this.wheel(n),{passive:!1}),r.addEventListener("keydown",n=>{let o={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10}[n.key];if(o)this.go(Math.round(this.to)+o);else if(n.key==="Enter")this.put();else if(n.key===" ")this.leaf();else return;n.preventDefault()}),this.sizer=new ResizeObserver(()=>this.fit()),this.sizer.observe(r),this.words=c("div",{class:"caption"}),c("div",{class:"stand"},r,this.words,c("div",{class:"tools"},w(c("button",{class:"gear flip",title:this.t("view"),"aria-label":this.t("view")}),()=>this.other()),c("input",{type:"range",min:"0",max:"0",step:"1","aria-label":this.t("leaf_through")}),w(c("button",{class:"gear",title:this.t("choose"),"aria-label":this.t("choose")},B("search")),()=>e.choose())))}shut(){this.sizer?.disconnect(),cancelAnimationFrame(this.frame),clearTimeout(this.wait),clearTimeout(this.tap),this.frame=0}show(i){let e=this.scene.querySelector(".logo"),s=i.logo??`${oe}/badge.png`;if(e.getAttribute("src")!==s&&e.setAttribute("src",s),i.shelf===this.count)return;let r=this.count<0;this.count=i.shelf,clearTimeout(this.wait),this.wait=window.setTimeout(()=>void this.fetch(),r?0:250)}async fetch(){let i=await this.link?.stand(this.config.library!==!1).catch(()=>null);if(!i||!this.link){this.wait=window.setTimeout(()=>void this.fetch(),5e3);return}let e=this.all[Math.round(this.to)],s=this.all[0]?.uri,r=JSON.stringify(e);this.all=i;let n=i[0]?.uri!==s&&s?0:i.findIndex(l=>l.uri===e?.uri);n=Math.max(0,n),JSON.stringify(i[n])!==r&&(this.page=0);for(let l of this.there.values())l.remove();this.there.clear(),i[n]?.uri===e?.uri&&(this.at=this.to=n),this.scene.classList.toggle("empty",!i.length);let o=this.range();o.max=String(Math.max(0,i.length-1)),o.oninput=()=>this.go(Number(o.value)),this.go(n),this.tell()}range(){return this.words.parentElement.querySelector("input[type=range]")}fit(){let i=this.scene.clientWidth;i&&(this.size=Math.min(i*.66,420)*(this.view==="stand"?1:.86),this.scene.style.setProperty("--s",`${this.size}px`),this.scene.style.height=`${Math.min(i*.66,420)*1.5}px`,this.scene.classList.toggle("carousel",this.view==="carousel"),this.wake())}other(){this.view=this.view==="stand"?"carousel":"stand";try{localStorage.setItem(Tt,this.view)}catch{}this.scene.classList.add("changes"),window.setTimeout(()=>this.scene.classList.remove("changes"),500),this.fit()}go(i){let e=W(i,0,Math.max(0,this.all.length-1));Math.round(e)!==Math.round(this.to)&&(this.page&&this.dress(Math.round(this.to),0),this.page=0),Math.abs(e-this.at)>14&&(this.at=e-Math.sign(e-this.at)*14),this.to=e,this.tell(),this.wake()}wake(){this.frame||(this.last=0,this.frame=requestAnimationFrame(i=>this.draw(i)))}draw(i){this.frame=0;let e=this.last?Math.min(.05,(i-this.last)/1e3):.016;this.last=i,this.grip?.far||(this.at+=(this.to-this.at)*(1-Math.exp(-e*11))),Math.abs(this.to-this.at)<.002&&(this.at=this.to);let[s,r]=oi[this.view],n=this.all.length,o=Math.max(0,Math.floor(this.at)-s),l=Math.min(n-1,Math.ceil(this.at)+r);for(let[d,u]of this.there)(d<o||d>l)&&(u.remove(),this.there.delete(d));for(let d=o;d<=l;d++){let u=this.there.get(d)??this.make(d),f=li(this.view,d-this.at),p=this.all[d].size===17&&this.view==="stand"?.571:1;u.style.transform=`translate3d(${f.x*this.size}px, 0, ${f.z*this.size}px) rotateY(${f.turn}deg) rotateX(${f.tilt}deg) scale(${p})`,u.style.opacity=String(f.there),u.style.setProperty("--dark",String(1-f.light)),u.style.zIndex=String(this.view==="stand"?500-d:500-Math.round(Math.abs(d-this.at)*10)),u.setAttribute("aria-selected",String(d===Math.round(this.to)))}(this.at!==this.to||this.grip?.far)&&(this.frame=requestAnimationFrame(d=>this.draw(d)))}make(i){let e=this.all[i],s=c("div",{class:"sleeve",role:"option","aria-label":`${e.name}, ${e.artist}`},c("div",{class:"card"},c("div",{class:"face"}),c("div",{class:"rear"})));return s.dataset.i=String(i),this.there.set(i,s),this.dress(i,i===Math.round(this.to)?this.page:0),this.scene.append(s),s}dress(i,e){let s=this.all[i],r=this.there.get(i)?.querySelector(".face");if(!s||!r)return;let n=c("div",{class:"named"},c("b",{},s.name),c("span",{},s.artist)),o=s.pages[e];if(!o){r.replaceChildren(n);return}let l=c("img",{src:o,alt:"",draggable:"false",class:e?"whole":""});l.addEventListener("error",()=>l.replaceWith(n),{once:!0}),r.replaceChildren(l)}leaf(){let i=Math.round(this.to),e=this.all[i],s=this.there.get(i)?.querySelector(".card");if(!e||!s||e.pages.length<2)return;this.page=(this.page+1)%e.pages.length;let r=this.page;if(matchMedia("(prefers-reduced-motion: reduce)").matches){this.dress(i,r),this.tell();return}s.animate([{transform:"rotateY(0deg)"},{transform:"rotateY(90deg)"}],{duration:170,easing:"ease-in"}).finished.then(()=>{this.dress(i,r),s.animate([{transform:"rotateY(-90deg)"},{transform:"rotateY(0deg)"}],{duration:190,easing:"ease-out"})},()=>{}),this.tell()}put(){let i=this.all[Math.round(this.to)];i&&(this.link?.do("put",i.uri),this.say(`${this.t("put_on")}: ${i.name}`))}tell(){let i=this.all[Math.round(this.to)],e=this.range();if(e.value=String(Math.round(this.to)),e.style.setProperty("--at",`${100*Math.round(this.to)/Math.max(1,this.all.length-1)}%`),!i){this.words.replaceChildren(c("div",{},c("b",{},this.t(this.count<0?"loading":"stand_empty"))));return}this.words.replaceChildren(c("div",{},c("b",{},i.name),c("span",{class:"dim"},[i.artist,i.year,i.pages.length>1&&`${this.t("picture")} ${this.page+1}/${i.pages.length}`,i.busy&&this.t("versions_busy")].filter(Boolean).join(" \xB7 "))),w(c("button",{},this.t("pressing")),()=>this.windows?.versions(i.uri,i.name)),w(c("button",{class:"main"},this.t("put_on")),()=>this.put()))}under(i){let e=this.shadowRoot.elementsFromPoint(i.clientX,i.clientY).map(s=>s.closest(".sleeve")).find(Boolean);return e?Number(e.dataset.i):-1}down(i){i.button||!this.all.length||(this.grip={x:i.clientX,y:i.clientY,at:this.at,far:!1,t:i.timeStamp,v:0,on:this.under(i)})}move(i){let e=this.grip;if(!e)return;let s=i.clientX-e.x,r=i.clientY-e.y;if(!e.far){if(Math.hypot(s,r)<8)return;e.far=!0,this.scene.setPointerCapture(i.pointerId),this.wake()}let n=(i.pointerType==="mouse"&&this.view==="stand"&&Math.abs(r)>Math.abs(s)?r:-s)/(this.size*(this.view==="stand"?.28:.55)),o=this.at;this.at=W(e.at+n,-.3,this.all.length-.7);let l=Math.max(1,i.timeStamp-e.t);if(e.v=e.v*.6+(this.at-o)/l*400,e.t=i.timeStamp,Math.round(this.at)!==Math.round(this.to)){let d=W(Math.round(this.at),0,this.all.length-1);this.page&&(this.dress(Math.round(this.to),0),this.page=0),this.to=d,this.tell()}}up(i){let e=this.grip;if(this.grip=null,!!e){if(e.far){let s=i.timeStamp-e.t<80?e.v*.5:0;this.go(Math.round(this.at+W(s,-8,8)));return}if(i.timeStamp-this.tapped<St){clearTimeout(this.tap),this.tapped=0,this.other();return}this.tapped=i.timeStamp,this.tap=window.setTimeout(()=>{e.on===Math.round(this.to)?this.leaf():e.on>=0&&this.go(e.on)},St)}}wheel(i){let e=Math.abs(i.deltaX)>Math.abs(i.deltaY)?i.deltaX:i.deltaY,s=this.to+W(e/100,-1,1),r=this.all.length-1;!e||s<0&&this.to<=0||s>r&&this.to>=r||(i.preventDefault(),!(i.timeStamp-this.rolled<70)&&(this.rolled=i.timeStamp,this.go(Math.round(this.to)+Math.sign(e))))}};var v=(a,t,i)=>[a,t,i],E=(a,t)=>[a[0]+t[0],a[1]+t[1],a[2]+t[2]],U=(a,t)=>[a[0]-t[0],a[1]-t[1],a[2]-t[2]],_=(a,t)=>[a[0]*t,a[1]*t,a[2]*t],q=(a,t)=>a[0]*t[0]+a[1]*t[1]+a[2]*t[2],ke=(a,t)=>[a[1]*t[2]-a[2]*t[1],a[2]*t[0]-a[0]*t[2],a[0]*t[1]-a[1]*t[0]],ge=a=>{let t=q(a,a);return t<1e-12?a:_(a,1/Math.sqrt(t))},Ie=Math.PI/180;var k=class a{constructor(t,i,e,s){this.at=t;this.ex=i;this.ey=e;this.ez=s}static flat(t){return new a(t,[1,0,0],[0,1,0],[0,0,1])}static turned(t,i,e){let s=Math.sin(i*Ie),r=Math.cos(i*Ie),n=Math.sin(e*Ie),o=Math.cos(e*Ie);return new a(t,[r*o,n,s*o],[-r*n,o,-s*n],[-s,0,r])}spin(t){return E(E(_(this.ex,t[0]),_(this.ey,t[1])),_(this.ez,t[2]))}put(t){return E(this.at,this.spin(t))}inner(t,i){let e=a.turned(t,i,0);return new a(this.put(t),this.spin(e.ex),this.spin(e.ey),this.spin(e.ez))}},Be=(a,t)=>{let i=Math.hypot(a,t);return i<1e-5?[0,0]:[a/i,t/i]},Q=class{constructor(){h(this,"out",[])}tri(t,i,e,s,r,n,o){this.out.push(t[0],t[1],t[2],o,s[0],s[1],s[2],0,i[0],i[1],i[2],o,r[0],r[1],r[2],0,e[0],e[1],e[2],o,n[0],n[1],n[2],0)}packed(){return new Float32Array(this.out)}quad(t,i,e,s,r,n,o){let l=t.spin(n),d=t.put(i),u=t.put(e),f=t.put(s),p=t.put(r);this.tri(d,u,f,l,l,l,o),this.tri(d,f,p,l,l,l,o)}lathe(t,i,e,s,r){let n=(o,l,d,u)=>e?[l*d,o,l*u]:[o,l*d,l*u];for(let o=1;o<i.length;o++){let[l,d]=i[o-1],[u,f]=i[o],p=u-l,g=f-d,x=Math.hypot(p,g);if(x<1e-4)continue;let b=p/x,m=-g/x;for(let y=0;y<s;y++){let T=y*2*Math.PI/s,P=(y+1)*2*Math.PI/s,ae=Math.sin(T),$=Math.cos(T),D=Math.sin(P),I=Math.cos(P),pt=t.put(n(l,d,$,ae)),Jt=t.put(n(u,f,$,ae)),ft=t.put(n(u,f,I,D)),Qt=t.put(n(l,d,I,D)),Je=t.spin(n(m,b,$,ae)),Qe=t.spin(n(m,b,I,D));this.tri(pt,Jt,ft,Je,Je,Qe,r),this.tri(pt,ft,Qt,Je,Qe,Qe,r)}}}plate(t,i,e,s,r,n){let o=i.length,l=[0,0],d=0;for(let g=0;g<o;g++){l[0]+=i[g][0]/o,l[1]+=i[g][1]/o;let x=(g+1)%o;d+=i[g][0]*i[x][1]-i[x][0]*i[g][1]}let u=d>0?1:-1,f=[0,1,0],p=[];for(let g=0;g<o;g++){let x=i[(g+o-1)%o],b=i[g],m=i[(g+1)%o],[y,T]=Be(b[0]-x[0],b[1]-x[1]),[P,ae]=Be(m[0]-b[0],m[1]-b[1]),[$,D]=Be(-(T+ae)*u,(y+P)*u),I=Math.max(.3,-($*T-D*y)*u);p.push([b[0]+$*r/I,b[1]+D*r/I])}for(let g=0;g<o;g++){let x=(g+1)%o,b=i[g],m=i[x],y=p[g],T=p[x],[P,ae]=Be(m[0]-b[0],m[1]-b[1]),$=[ae*u,0,-P*u];this.quad(t,[b[0],e,b[1]],[m[0],e,m[1]],[m[0],s-r,m[1]],[b[0],s-r,b[1]],$,n),r>0&&this.quad(t,[b[0],s-r,b[1]],[m[0],s-r,m[1]],[T[0],s,T[1]],[y[0],s,y[1]],ge(E($,f)),n);let D=t.spin(f),I=t.spin([0,-1,0]);this.tri(t.put([l[0],s,l[1]]),t.put([y[0],s,y[1]]),t.put([T[0],s,T[1]]),D,D,D,n),this.tri(t.put([l[0],e,l[1]]),t.put([b[0],e,b[1]]),t.put([m[0],e,m[1]]),I,I,I,n)}}block(t,i,e,s,r,n,o,l,d){this.plate(t,[[i,s],[r,s],[r,o],[i,o]],e,n,l,d)}rod(t,i,e,s,r){for(let n=1;n<i.length;n++){let o=t.put(i[n-1]),l=t.put(i[n]),d=ge(U(l,o)),u=ge(ke(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),f=ke(u,d);for(let p=0;p<s;p++){let g=p*2*Math.PI/s,x=(p+1)*2*Math.PI/s,b=E(_(u,Math.cos(g)),_(f,Math.sin(g))),m=E(_(u,Math.cos(x)),_(f,Math.sin(x)));this.tri(E(o,_(b,e)),E(l,_(b,e)),E(l,_(m,e)),b,b,m,r),this.tri(E(o,_(b,e)),E(l,_(m,e)),E(o,_(m,e)),b,m,m,r)}}}};var A=340,R=420,S=28,F=4.6,Ge=1140/R,ve=52,_e=62,be=26.5,M=-1.2,O=169,G=154,L=360,z=63,xe=36-F,Ee=18.5-F,V=146,Ne=226,N=4,st=10.5,ci=97,At=3.1,hi=68;function ce(a){return a/Ge}function he(a){return A-be+a/Ge}function rt(a,t){return v(ce(a),M,he(t))}function Rt(a){let t=k.flat(v(0,0,0)),i=A-be-.8;a.block(t,0,-S*.75,0,R,0,i,.9,0),a.block(t,0,-S*.75,i,R,M-1.4,A-be,0,1),a.block(t,0,-S*.75,A-be,R,M,A,.8,13);let e=new k(v(0,0,0),v(0,0,1),v(1,0,0),v(0,1,0));a.plate(e,[[0,-S*.75],[A,-S*.75],[A-9,-S],[9,-S]],0,R,0,0),Ue(a,132,14,94,17),Ue(a,601,14,126,17),Ue(a,826,14,95,17),Ue(a,954,12,152,21),a.block(t,le,0,Oe-1,le+Ve,.15,Oe+1,0,15);for(let o of it)a.block(t,le-.6,0,o-.6,le+Ve+.6,.08,o+10.6,0,1);a.block(t,382,0,167.5,416,.05,175,0,13),a.lathe(k.flat(v(O,0,G)),[[.15,154],[.15,40]],!0,120,1),a.lathe(k.flat(v(38,0,27)),[[0,23],[.5,22.5],[.5,20.4],[.1,19.6]],!0,56,2),a.block(k.flat(v(L,0,z+hi)),-20.5,0,-12,20.5,.25,12,.1,10);let s=k.flat(v(L,0,z));a.lathe(s,[[.15,44.6],[.2,43],[.2,43],[1,42.4],[3,38],[4.2,30],[4.4,26.6],[4.4,26.6],[3.2,26],[3.2,26],[3.2,0]],!0,88,2);for(let o of[-1,1])a.lathe(k.flat(v(L+o*36,2.6,z+1)),[[0,4.4],[1.4,4.2],[1.4,4.2],[1.5,3.2],[.8,3],[.8,0]],!0,28,1);let r=k.flat(v(L+26,2.6,z+20));a.lathe(r,[[0,9.6],[2,9.4],[2,8.4],[2,8.4],[8.6,8.2],[9.6,7.2],[9.6,7.2],[9.6,0]],!0,44,2),a.block(r,-.35,9.6,-7,.35,9.75,-3.4,0,11),a.lathe(s,[[3.2,15],[18-F,14],[22-F,14]],!0,40,1);let n=k.flat(v(L,0,z));a.plate(n,[[-17,34],[9,34],[9,46],[-10,48],[-21,40]],3,13-F,1,2),a.lathe(k.flat(v(L-6,13-F,z+40)),[[0,5],[1.6,5],[2,4.4],[2,0]],!0,28,1),di(a);for(let o of[34,R-34])for(let l of[30,A-st-13.5])a.lathe(k.flat(v(o,-S-N,l)),[[0,0],[0,13],[.5,13.5],[N,13.5]],!0,36,1);a.quad(t,v(4,-S-N,4),v(R-4,-S-N,4),v(R-4,-S-N,A-6),v(4,-S-N,A-6),v(0,1,0),23),a.quad(t,v(3,-S-N-.4,A-12),v(R-3,-S-N-.4,A-12),v(R-3,-S,A-12),v(3,-S,A-12),v(0,0,1),23);for(let o of[57,357]){let l=k.flat(v(o,0,0));a.block(l,-12,-5,-8.5,12,-.6,0,.3,6);for(let d of[-11,10])a.lathe(l.inner(v(d,-.6,-4.4),0),[[0,0],[0,4.4],[1,4.4],[1,0]],!1,22,6);a.lathe(l.inner(v(-10,-.6,-4.4),0),[[0,1.5],[20,1.5]],!1,14,6);for(let d=0;d<11;d++)a.lathe(l.inner(v(-7+d*1.25,-.6,-4.4),0),[[0,2.3],[.35,2.9],[.7,2.9],[1,2.3]],!1,16,16)}}var le=385,Ve=28,it=[115,128,141,154],Oe=180;function Ue(a,t,i,e,s){a.block(k.flat(v(0,0,0)),ce(t),M,he(i),ce(t+e),M+.08,he(i+s),0,1)}function Pt(a,t){let i=k.flat(v(0,0,0));tt(a,132+94*(.03+.48*t.speed),43.2,!1),tt(a,601+126*(.03+.36*t.cue),73,!1),tt(a,826+95*(.03+.48*t.size),43.7,!0);let e=1.1*t.start;a.block(i,ce(958),M,he(15),ce(1102),M+3.4-e,he(30),.7,2);let s=[t.lyrics,t.search,t.title,t.covers];for(let n=0;n<4;n++)a.block(i,le,0,it[n],le+Ve,1.5-1.1*s[n],it[n]+10,.4,13);let r=le+2.6+(Ve-5.2)*t.noise;a.block(i,r-2.6,0,Oe-3.4,r+2.6,3,Oe+3.4,.6,4)}function tt(a,t,i,e){let s=k.flat(v(0,0,0)),[r,n,o,l]=[ce(t),ce(t+i),he(16),he(29)],d=(r+n)*.5;if(a.block(s,r,M,o,n,M+.9,l,.2,1),e){let u=new k(v(0,0,0),v(1,0,0),v(0,0,1),v(0,1,0));a.plate(u,[[r+.6,M+.8],[d-1,M+4.6],[d+1,M+4.6],[n-.6,M+.8]],o,l,0,2)}else{let u=5;for(let f=0;f<u;f++){let p=f*1.1;a.block(s,r+.5+p,M+.8,o+.3,r+1.1+p,M+2,l-.3,.2,2),a.block(s,n-1.1-p,M+.8,o+.3,n-.5-p,M+2,l-.3,.2,2)}a.block(s,d-1.2,M+.8,o,d+1.2,M+2.8,l,.4,2),a.block(s,d-.4,M+2.7,o+.3,d+.4,M+2.95,l-.1,0,15)}}function Lt(a){let t=k.flat(v(O,-F,G));a.lathe(t,[[1.6,146],[1.6,151],[2.4,152]],!0,180,4),a.lathe(t,[[2.4,152],[12.4,152],[13,151.7]],!0,180,6),a.lathe(t,[[13,151.7],[13.4,151.2],[13.4,151.2],[13.6,143.6]],!0,180,4),a.lathe(t,[[13.4,143.6],[15.6,143.4],[16,142.8],[16,142.8],[16.2,20],[16.2,20],[16.2,0]],!0,160,7),a.lathe(t,[[16,3.6],[25,3.6],[27,3],[28.2,1.8],[28.6,0]],!0,28,6)}var zt=17.35-F,ee=1.05;function Ct(a,t,i){let e=new k(t.at,t.ex,_(t.ey,-1),_(t.ez,-1)),s=i==17,[r,n,o,l]=s?[87.2,84,45,19]:[V,V-4,50,3.4];for(let d of[!1,!0]){let u=d?e:t;a.lathe(u,[[0,r],[ee-.25,r-.6],[ee,r-1.2],[ee,r-1.2],[ee-.4,n],[ee-.4,o-2]],!0,160,d?21:8),a.lathe(u,[[ee-.4,o],[ee+.1,o-1],[ee+.1,l]],!0,96,d?22:9)}}function Ft(a){a.lathe(k.flat(v(38,0,27)),[[.1,18.8],[3.6,18.8],[4.2,18.4],[4.2,18.4],[10.2,10.2],[10.2,10.2],[10.4,9.8],[10.4,3.8],[10.4,3.8],[3,3.6],[3,0]],!0,64,4)}function Dt(a){let t=k.flat(v(O,-F,G));a.lathe(t,[[16.2,18.6],[19.4,18.6],[25,10.2],[25,10.2],[25.2,3.8],[22,3.6]],!0,60,4)}function di(a){let t=v(L,0,z+ci);a.lathe(k.flat(E(t,v(-3,0,0))),[[0,6.6],[1.5,6.4],[9,4.6],[10,4.6],[10,3],[10,3],[29.6-F,2.8],[29.6-F,0]],!0,28,2);let i=k.flat(U(t,v(0,F,0)));a.block(i,-6.6,29,-3.2,7.2,32.6,3.2,.4,2),a.block(i,-6.6,32,-3,-4.2,34.8,3,.4,2),a.block(i,4.2,32,-2.6,7.2,47,2.6,.5,2),a.block(i,4,46.4,-3.6,8.4,48.2,3.6,.5,2)}function It(a){return k.turned(v(L,xe,z),a,0)}function Bt(a,t){return k.turned(v(L,xe,z),a,t)}function Ut(a,t){let i=new k(t.at,t.ez,t.ex,t.ey);a.plate(i,[[-9,7.6],[9,7.6],[26,-10.4],[26,-14],[-26,-14],[-26,-10.4]],-13,17,.4,2),a.plate(t,[[17,-21],[38,-9],[38,9],[17,21]],-13,-6.5,.8,2),a.block(t,34,-13,-11,47,-5,11,.8,2);for(let e of[-1,1]){let[s,r]=[.6866,.727],n=new k(t.put(v(0,8.4,e*9)),t.ex,t.spin(v(0,s,e*r)),t.spin(v(0,-r,e*s)));a.plate(n,[[-13.4,0],[18,0],[18,17.6],[7,17.6],[7,10],[-4.3,10],[-4.3,25.4],[-13.4,25.4]],0,1.3,.3,5);let o=new k(t.put(v(1.4,-1.4,e*13)),_(t.ez,e),t.ey,t.ex);a.lathe(o,[[0,4.6],[6.4,4.6],[7,4],[7,1.8],[6.6,1.6],[6.6,0]],!1,28,6)}}function Nt(a,t){a.lathe(t,[[-54,0],[-54,3.8],[-53,4.6],[-40,4.6]],!1,28,14),a.lathe(t,[[-45,0],[-45,13.6],[-44,14.6],[-37,14.8],[-37,13.8]],!1,100,12),a.lathe(t,[[-37.2,13.8],[-36.8,15],[-18.6,15],[-17.4,14],[-17.4,14],[-17.4,0]],!1,64,2),a.lathe(t,[[-18,4.3],[-13,4.3]],!1,24,14),a.block(t,-13,-6,-9.2,13.4,9.4,9.2,.6,2),a.lathe(t.inner(v(0,9.4,0),0),[[0,4.4],[.35,4.4],[.35,3.5],[.6,3.3],[.6,0]],!0,28,4);let i=new k(t.at,t.ez,t.ex,t.ey);a.plate(i,[[-4.6,9],[4.6,9],[9,5],[9,-9],[-9,-9],[-9,5]],39,52.6,.5,14),a.lathe(t,[[52,6.2],[56,6.2],[57.4,4.6],[57.4,3]],!1,28,2),a.lathe(t,[[13,At],[150,At],[150,5],[151,5.4],[167,6.3],[167,6.3],[167.3,6],[167.6,6.4],[189,6.8],[189,6.8],[189,0]],!1,36,14),a.lathe(t.inner(v(182,5.5,-1),0),[[0,2.4],[2.6,2.4],[2.6,4.9],[6,5],[6.4,4.6],[6.4,4.6],[6.4,0]],!0,48,12),a.plate(t,[[188.6,11],[Ne-6,12],[Ne-6,-4],[188.6,-6.4]],-2.2,4.4,.4,2);let e=t.inner(v(Ne-22.7,0,0),27);a.plate(e,[[5.6,1.4],[25.4,1.4],[25.4,-21.6],[5.6,-21.6]],4,6.2,.5,2),a.plate(e,[[5.2,1.4],[9.4,1.4],[9.4,-21.6],[8.4,-50],[5.6,-50]],5.6,7.2,.5,2);for(let r of[-3.4,-16.6]){a.block(e,11.8,6.15,r-1.5,23.2,6.3,r+1.5,0,1);let n=e.inner(v(15.6,6.2,r),35);a.lathe(n,[[0,2.9],[2.2,2.9],[2.6,2.5],[2.6,2.5],[2.6,0]],!0,26,4),a.block(n,-2.5,2.5,-.35,2.5,2.66,.35,0,1)}a.block(e,8,-4.5,-18,23,4,-2,.6,1),a.block(e,7,-12.6,-15.6,22,-4,-4.4,.6,16),a.plate(e,[[21.6,-16.6],[30,-16],[30,-4],[21.6,-3.4]],-14.6,-3,.8,11),a.block(e,24,-15.4,-13.6,29.6,-14.4,-6.4,.2,11),a.rod(e,[v(22,-12,-10),v(25.7,-17.4,-10)],.35,6,6);let s=[17,18,19,20];for(let r=0;r<4;r++){let n=r,[o,l]=[v(188,-1-n*.8,-4),v(200.5+n*.6,-5-Math.floor(r/2)*4,-4.6-r%2*3)];a.rod(t,[o,v(191,.5-n,-10.5-n*.8),v(196.5,-n,-14-n*.6),v(200,-2.5-n,-11-n*.5),l],.6,6,s[r])}}function Me(a){return k.turned(v(L,Ee,z),a,0).inner(v(Ne-22.7,0,0),27).put(v(25.7,0,-10))}function te(a){let t=U(Me(a),v(O,Ee,G));return Math.sqrt(q(t,t))}function de(a){let[t,i]=[90,146];for(let e=0;e<24;e++){let s=(t+i)*.5;te(s)>a?t=s:i=s}return(t+i)*.5}var C=90,Ot=3,ui=52,He={none:0,put:2.4,turn:1.7,off:1.8},X=(a,t,i)=>Math.min(i,Math.max(t,a)),ie=a=>a*a*(3-2*a),Vt=a=>{let t=1-X(a,0,1);return 1-t*t*t},ue=(a,t,i)=>a+X(t-a,-i,i),$e=class{constructor(){h(this,"open",!1);h(this,"lid",0);h(this,"motor",!1);h(this,"fast",!1);h(this,"cue_up",!1);h(this,"record",0);h(this,"cut_for",33.333);h(this,"long",1200);h(this,"back",!1);h(this,"starts",[]);h(this,"at",0);h(this,"rpm",0);h(this,"spin",0);h(this,"yaw",C);h(this,"lift",0);h(this,"lift_to",0);h(this,"way","none");h(this,"way_to",C);h(this,"down",!1);h(this,"hand",!1);h(this,"hand_to",C);h(this,"caught",-1);h(this,"act","none");h(this,"act_at",0);h(this,"start_down",0);h(this,"keys",[0,0,0,0]);h(this,"finger",[!1,!1,!1,!1]);h(this,"knobs",{speed:0,cue:0,size:1,noise:.5,start:0,lyrics:0,search:0,title:0,covers:0})}grooves(){return this.record===17?[84,47]:[V-4,57]}radius_at(t){let[i,e]=this.grooves();return i-(i-e)*X(t/Math.max(this.long,1),0,1.03)}sec_at(t){let[i,e]=this.grooves();return X((i-te(t))/(i-e),0,1)*this.long}target(){return this.motor?this.fast?45:33.333:0}at_rest(){return!this.motor&&!this.hand&&this.act==="none"&&this.yaw<C+1&&this.lift<.01}still(){return this.at_rest()&&this.way==="none"&&this.lift_to===0&&this.rpm<.01&&this.lid===(this.open?1:0)&&this.start_down===0&&this.keys.every((t,i)=>t===(this.finger[i]?1:0))&&this.knobs.speed===(this.fast?1:0)&&this.knobs.cue===(this.cue_up?1:0)&&this.knobs.size===(this.record===17?0:1)}raise(){this.lift_to=1,this.down=!1}go_home(){this.motor=!1,this.caught=-1,this.yaw>C+.4?(this.way="home",this.raise(),this.way_to=C):(this.way="none",this.lift_to=0)}lead(t){this.motor=!0,this.way="lead",this.raise(),this.caught=t>0?t:-1,this.way_to=de(t>0?this.radius_at(t):this.record===17?85.6:V-1.6)}take(){this.hand=!0,this.way="none",this.raise(),this.hand_to=this.yaw,this.caught=-1}pull(t){if(!this.hand||(this.hand_to=X(t,C,de(ui)),this.caught=-1,!this.record))return;let i=te(this.hand_to);this.starts.forEach((e,s)=>{let r=this.radius_at(e),n=this.starts[s+1]??this.long;Math.abs(r-i)<Math.min(1.6,(r-this.radius_at(n))/6)&&(this.caught=e,this.hand_to=de(r))})}let_go(){this.hand=!1;let t=te(this.hand_to),[i]=this.grooves();return!this.record||this.hand_to<C+4||t>i+6?(this.way="home",this.way_to=C,null):(this.way="lead",this.way_to=this.hand_to,this.caught>=0?this.caught:this.sec_at(this.hand_to))}step(t){for(let i=t;i>0;i-=1/120)this.bit(Math.min(i,1/120))}bit(t){this.lid=ue(this.lid,this.open?1:0,t/1.2);let i=this.target();if(this.rpm+=(i-this.rpm)*Math.min(1,t*(i>this.rpm?1.6:1.1)),Math.abs(this.rpm-i)<.02&&(this.rpm=i),this.spin=(this.spin+this.rpm/60*2*Math.PI*t)%(2*Math.PI),this.lift=ue(this.lift,this.lift_to,t*(this.lift_to>this.lift?3:1.1)),this.hand)(this.lift>.97||this.yaw>C+8)&&(this.yaw+=(this.hand_to-this.yaw)*Math.min(1,t*22));else if(this.way!=="none"&&this.lift>.97){let l=this.way_to-this.yaw,d=Math.min(22,2.5+Math.abs(l)*6)*t;Math.abs(l)<=Math.max(d,.01)?(this.yaw=this.way_to,this.lift_to=this.way==="lead"&&this.cue_up?1:0,this.way="none"):this.yaw+=Math.sign(l)*d}let e=te(this.yaw),[s,r]=this.grooves();this.down=this.record!==0&&this.act==="none"&&this.lift<.04&&this.lift_to<=0&&e<s+4&&e>r-6,this.down&&this.rpm>.5&&(this.yaw+=(de(this.radius_at(this.at))-this.yaw)*Math.min(1,t*6)),this.act!=="none"&&(this.act_at+=t,this.act_at>=He[this.act]&&(this.act==="off"&&(this.record=0,this.starts=[],this.back=!1),this.act==="turn"&&(this.back=!this.back),this.act="none",this.act_at=0)),this.start_down=ue(this.start_down,0,t*5);for(let l=0;l<4;l++)this.keys[l]=ue(this.keys[l],this.finger[l]?1:0,t/(this.finger[l]?.04:.11));let n=t/.15,o=this.knobs;this.knobs={speed:ue(o.speed,this.fast?1:0,n),cue:ue(o.cue,this.cue_up?1:0,n),size:ue(o.size,this.record===17?0:1,n),noise:o.noise,start:Math.min(1,this.start_down*1.6),lyrics:this.keys[0],search:this.keys[1],title:this.keys[2],covers:this.keys[3]}}disc(){let t=X(this.act_at/Math.max(.1,He[this.act]),0,1),i=this.act==="turn",e=0,s=0,r=1;this.act==="put"&&(e=1-Vt((t-.1)/.9),r=X((t-.1)*5,0,1)),this.act==="off"&&(e=1-Vt(1-t),r=1-X((t-.75)*4,0,1)),i&&(e=Math.sin(Math.PI*ie(t)),s=Math.PI*ie(X((t-.12)/.76,0,1)));let n=e*(i?172:150),o=Math.max(0,n-10)*.8,l=this.spin+e*(i?0:.44),d=Math.sin(l),u=Math.cos(l),f=Math.sin(s),p=Math.cos(s),g=i?0:e*.22,x=Math.sin(g),b=Math.cos(g),m=y=>{let T=y[0]*p-y[1]*f,P=y[0]*f+y[1]*p;return[T,P*b-y[2]*x,P*x+y[2]*b]};return[new k([O,zt+n,G+o],m([u,0,d]),m([0,1,0]),m([-d,0,u])),r]}};var Te=1500,Y=1300;function We(a,t){let i=Math.sin(a*Math.PI/180),e=Math.cos(a*Math.PI/180),s=[0,-i,-e];return{eye:U([R/2,0,A],_(s,Te)),right:[1,0,0],up:[0,e,-i],ahead:s,cx:t.w/2*t.res,cy:t.edge*t.res,k:Ge*t.res}}function K(a,t,i){let e=We(a,t),s=U(i,e.eye),r=Te/q(s,e.ahead)*e.k;return[(e.cx+q(s,e.right)*r)/t.res,(e.cy-q(s,e.up)*r)/t.res]}function nt(a,t,i,e,s){let r=We(a,t),n=E(E(_(r.ahead,Te),_(r.right,(i*t.res-r.cx)/r.k)),_(r.up,(r.cy-e*t.res)/r.k));return E(r.eye,_(n,(s-r.eye[1])/n[1]))}function qe(a){let t=Math.sin(a*Math.PI/180),i=Math.cos(a*Math.PI/180),e=[1,0,0],s=[0,t,i],r=[0,i,-t],n=[.6,.3,.6],o=R-1.2,l=A-be-1.6;return[{at:E(n,_(r,ve)),u:e,w:s,long:o,wide:l,n:r},{at:E(n,_(s,l)),u:e,w:r,long:o,wide:ve,n:s},{at:n,u:e,w:r,long:o,wide:ve,n:s},{at:n,u:s,w:r,long:l,wide:ve,n:e},{at:E(n,_(e,o)),u:s,w:r,long:l,wide:ve,n:e}]}function pi(a,t){let i={w:Y,h:0,edge:0,res:1},e=0;for(let s of qe(t)){let r=_(s.u,s.long),n=_(s.w,s.wide);for(let o of[s.at,E(s.at,r),E(s.at,n),E(E(s.at,r),n)])e=Math.max(e,-K(a,i,o)[1])}return e}var se=a=>46*ie(a);function j(a){let t=se(a),i={w:Y,h:0,edge:pi(t,_e*ie(a))+6,res:1};return i.h=Math.floor(K(t,i,[R/2,-S-N,A-st])[1]-.5),i}var ot=Math.max(...Array.from({length:21},(a,t)=>j(t/20).h));function Gt(a,t,i){let e=j(a);return{w:e.w,h:t,edge:t-e.h+e.edge,res:i}}var Xe=ge([-.42,.82,.39]),lt=ge(ke([0,0,1],Xe)),Ht=ke(Xe,lt);var $t=`#define EYE 0
#define RIGHT 1
#define UP 2
#define AHEAD 3
#define SIZE 4
#define SUN 5
#define PAINT 6
#define AIM 7
#define DISC 8
#define SIDE 9
#define OVER 10
#define PARTS 11
#define PANES 31
#define CUTS 51
#define MISC 59
#define ROWS 60`,ct=`uniform vec4 u[ROWS];
uniform highp sampler2D raw_map;
uniform highp sampler2DShadow map;
vec4 look_up(sampler2D t, vec2 uv) { return texture(t, uv); }
float behind(vec2 uv, float z) { return textureLod(map, vec3(uv, z), 0.0); }
float depth_at(vec2 uv) { return textureLod(raw_map, uv, 0.0).x; }
const float WIDE = 420.0, DEEP = 340.0, HUB_X = 169.0, HUB_Z = 154.0, STRIP = 26.5, STRIP_Y = -1.2, ARM_X = 360.0, ARM_Z = 63.0, STICK_Z = 68.0;
const float PT = 1140.0 / 420.0, REC = 13.8;
const float MAP_MM = 640.0; 
const int Plinth = 0;
const int Black = 1;
const int Satin = 2;
const int Gloss = 3;
const int Alu = 4;
const int Brushed = 5;
const int Chrome = 6;
const int Mat = 7;
const int Vinyl = 8;
const int Label = 9;
const int Sticker = 10;
const int Cream = 11;
const int Rubber = 12;
const int Strip = 13;
const int Gun = 14;
const int Gold = 15;
const int Bronze = 16;
const int White = 17;
const int Red = 18;
const int Green = 19;
const int Blue = 20;
const int VinylUnder = 21;
const int LabelUnder = 22;
const int Gap = 23;
float hash2(float x, float y) { float v = sin(x * 127.1 + y * 311.7) * 43758.5453; return v - floor(v); }
float edge(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec3 room(vec3 d, float soft) {
    float y = d.y;
    float wall = 0.030 + 0.045 * max(0.0, y) + 0.05 * edge(-0.25 - soft, 0.1 + soft, y) * edge(0.5 + soft, 0.0 - soft * 0.5, y);
    float e = 0.012 + soft * 0.42;
    float big = edge(0.93 - e, 0.93 + e * 0.5, dot(d, vec3(-0.421, 0.822, 0.391)));
    float slim = edge(0.965 - e * 0.8, 0.965 + e * 0.4, dot(d, vec3(0.60, 0.70, -0.387)));
    float bar = edge(0.045 + e, 0.02, abs(dot(d, vec3(0.0, 0.707, 0.707)) - 0.20)) * edge(-0.2, 0.3, y);
    float k = 1.0 / (1.0 + soft * 2.2);
    vec3 q = d - vec3(-0.421, 0.822, 0.391) * dot(d, vec3(-0.421, 0.822, 0.391));
    float cross_bar = 1.0 - 0.75 * edge(0.05, 0.0, soft) * max(edge(0.014, 0.008, abs(q.x)), edge(0.014, 0.008, abs(q.z)));
    return vec3(1.0, 0.985, 0.95) * (wall + big * 2.3 * k * cross_bar + bar * 0.35 * k) + vec3(0.86, 0.93, 1.0) * (slim * 1.3 * k);
}
float windows(vec3 d) {
    float s = d.x;
    return edge(0.5, 0.2, abs(d.y)) * (edge(-0.72, -0.66, s) * edge(-0.46, -0.52, s) + 0.8 * edge(0.30, 0.34, s) * edge(0.52, 0.47, s) + 0.35 * edge(-0.16, -0.10, s) * edge(0.05, 0.0, s));
}
const vec2 SPOT8[8] = vec2[8](vec2(0.250000, 0.000000), vec2(-0.319290, 0.292496), vec2(0.048872, -0.556877), vec2(0.402445, 0.524917), vec2(-0.738535, -0.130636), vec2(0.699604, -0.445032), vec2(-0.234003, 0.870484), vec2(-0.446273, -0.859268));
const vec2 SPOT20[20] = vec2[20](vec2(0.158114, 0.000000), vec2(-0.201937, 0.184991), vec2(0.030909, -0.352200), vec2(0.254528, 0.331987), vec2(-0.467091, -0.082621), vec2(0.442469, -0.281463), vec2(-0.147996, 0.550543), vec2(-0.282248, -0.543449), vec2(0.612363, 0.223633), vec2(-0.637061, 0.262971), vec2(0.307104, -0.656268), vec2(0.226945, 0.723530), vec2(-0.684011, -0.396396), vec2(0.802421, -0.176412), vec2(-0.489703, 0.696557), vec2(-0.113136, -0.873041), vec2(0.694529, 0.585345), vec2(-0.934615, 0.038653), vec2(0.681727, -0.678416), vec2(-0.045606, 0.986367));
float reach(vec3 p, float grain) {
    vec3 q = p - vec3(WIDE * 0.5, 0.0, DEEP * 0.5);
    vec2 at = vec2(dot(q, u[SIDE].xyz), dot(q, u[OVER].xyz)) / MAP_MM + 0.5;
    float z = 0.5 - dot(q, u[SUN].xyz) / 1200.0;
    if (at.x < 0.01 || at.y < 0.01 || at.x > 0.99 || at.y > 0.99) return 1.0;
    float a = grain * 6.2831853, near = 0.0, n = 0.0;
    vec2 ax = vec2(cos(a), sin(a)), ay = vec2(-ax.y, ax.x);
    for (int i = 0; i < 8; i++) {
        vec2 o = SPOT8[i];
        float d = depth_at(at + (ax * o.x + ay * o.y) * (9.0 / MAP_MM));
        if (d < z - 0.0012) { near += d; n += 1.0; }
    }
    if (n < 0.5) return 1.0;
    float wide = clamp((z - near / n) * 1200.0 * 0.075, 0.7, 9.0) / MAP_MM, sum = 0.0;
    for (int i = 0; i < 20; i++) {
        vec2 o = SPOT20[i];
        sum += behind(at + (ax * o.x + ay * o.y) * wide, z - 0.0009);
    }
    return sum / 20.0;
}
struct Face { vec3 base; vec3 extra; float soft; };
vec3 label_print(sampler2D art, vec3 local, float radius, bool under) {
    vec2 uv = vec2(local.x, under ? -local.z : local.z) / (2.0 * radius) + 0.5;
    return look_up(art, uv).xyz * 0.62;
}
float groove_gap(float r) { 
    float g = 1.0;
    if (r > u[DISC].x || r < u[DISC].y) g = 0.16;
    int n = int(u[AIM].w);
    for (int i = 1; i < n; i++) { float at = u[CUTS + i / 4][i % 4]; g = min(g, 0.16 + 0.84 * edge(0.25, 0.55, abs(r - at - 0.25))); }
    return g;
}
vec4 stain(sampler2D ink, vec3 local, bool under) {
    vec4 c = look_up(ink, vec2(local.x, under ? -local.z : local.z) / (2.0 * u[MISC].y) + 0.5);
    float bright = 0.42 - 0.10 * min(c.x, min(c.y, c.z)); 
    return vec4(c.xyz * bright, u[SUN].w > 1.5 && u[SUN].w < 2.5 ? c.w : 1.0);
}
vec3 around(vec3 o, vec3 d, float soft, sampler2D art, sampler2D ink) {
    vec3 far = room(d, soft);
    float best = 1.0e6;
    vec3 c = far;
    vec2 q = vec2(o.x - HUB_X, o.z - HUB_Z), e = vec2(d.x, d.z);
    float a = dot(e, e), b = dot(q, e), k = dot(q, q) - 152.0 * 152.0, det = b * b - a * k;
    if (det > 0.0 && a > 1.0e-5 && k > 0.0) {
        float t = (-b - sqrt(det)) / a, y = o.y + d.y * t;
        if (t > 0.5 && y > 0.0 && y < 8.8) {
            vec2 n = (q + e * t) / 152.0;
            vec3 m = vec3(n.x, 0.0, n.y), r = d - m * (2.0 * dot(d, m));
            best = t; c = room(r, 0.05) * 0.7 + vec3(1.0, 1.0, 1.0) * (0.06 + 0.5 * windows(r));
        }
    }
    if (d.y < -0.01) {
        float t = (REC - o.y) / d.y;
        vec2 h = q + e * t;
        float r = length(h);
        if (t > 0.5 && t < best && r < 152.0) {
            best = t;
            if (u[MISC].x > 0.5 && r < u[DISC].z) {
                float s = sin(u[SIZE].z), w = cos(u[SIZE].z);
                c = label_print(art, vec3(h.x * w + h.y * s, 0.0, h.y * w - h.x * s), u[DISC].z, false) * 0.7;
            } else if (u[MISC].x > 0.5 && r < u[MISC].y && u[SUN].w > 0.5) {
                float s = sin(u[SIZE].z), w = cos(u[SIZE].z);
                vec4 v = stain(ink, vec3(h.x * w + h.y * s, 0.0, h.y * w - h.x * s), false);
                c = v.xyz * (0.75 * v.w);
            } else if (u[MISC].x > 0.5 && r < u[MISC].y) c = vec3(1.0, 1.0, 1.0) * (0.010 + 0.03 * edge(0.96, 1.0, abs(dot(h / r, normalize(vec2(-0.42, 0.39))))));
            else c = vec3(1.0, 1.0, 1.0) * (r > 146.0 ? 0.30 : 0.016);
        }
        t = -o.y / d.y;
        vec3 g = o + d * t;
        if (t > 0.5 && t < best && g.x > 0.0 && g.x < WIDE && g.z > 0.0 && g.z < DEEP) c = u[PAINT].xyz * 0.9 + vec3(1.0, 1.0, 1.0) * 0.012;
    }
    return mix(c, far, clamp(soft * 1.6, 0.0, 1.0));
}
float passages(float turn, float r, float n, float wide) {
    float a = (turn / 6.2831853 + 1.0) * n, b = r / wide;
    float i = floor(a), j = floor(b), s = a - i, t = b - j;
    float i0 = i - n * floor(i / n), i1 = i + 1.0 - n * floor((i + 1.0) / n);
    s = s * s * (3.0 - 2.0 * s); t = t * t * (3.0 - 2.0 * t);
    float low = hash2(i0, j) * (1.0 - s) + hash2(i1, j) * s, high = hash2(i0, j + 1.0) * (1.0 - s) + hash2(i1, j + 1.0) * s;
    return low * (1.0 - t) + high * t;
}
float groove_line(float r, float wide, float px) { return sin(r / wide * 6.2831853) * edge(0.48, 0.30, px / wide); }
float ring_tone(float x, float seed) {
    float i = floor(x), t = x - i;
    t = t * t * (3.0 - 2.0 * t);
    return hash2(i, seed) * (1.0 - t) + hash2(i + 1.0, seed) * t;
}
vec3 colour(int skin, vec3 p, vec3 n, vec3 see, vec3 local, float light, sampler2D art, sampler2D under, sampler2D sticker, sampler2D strip, sampler2D ink, sampler2D ink_under) {
    vec3 base = vec3(0.0085, 0.0085, 0.0085), extra = vec3(0.0, 0.0, 0.0);
    float metal = 0.0, soft = 0.3, dark = 1.0;
    switch (skin) {
        case Plinth: base = u[PAINT].xyz * (1.0 + 0.25 * (hash2(floor(p.x * 5.0), floor(p.z * 5.0)) - 0.5)); soft = 0.22; break;
        case Black: base = vec3(0.006, 0.006, 0.006); soft = 0.55; break;
        case Satin: base = vec3(0.013, 0.013, 0.013); break;
        case Gloss: base = vec3(0.008, 0.008, 0.008); soft = 0.1; break;
        case Alu: base = vec3(0.76, 0.77, 0.78); metal = 1.0; soft = 0.13; break;
        case Brushed: base = vec3(0.60, 0.61, 0.62); metal = 1.0; soft = 0.34; break;
        case Chrome: base = vec3(0.84, 0.85, 0.87); metal = 1.0; soft = 0.02; break;
        case Mat: base = vec3(0.0095, 0.0095, 0.0095); soft = 0.62; break;
        case Vinyl: case VinylUnder: base = vec3(0.0042, 0.0042, 0.0045); soft = 0.03; break;
        case Label: case LabelUnder: soft = 0.45; break;
        case Sticker: base = vec3(0.040, 0.041, 0.043); soft = 0.4; break;
        case Cream: base = vec3(0.46, 0.44, 0.35); soft = 0.35; break;
        case Rubber: base = vec3(0.011, 0.011, 0.011) * (0.5 + hash2(floor(atan(n.y, n.z) * 34.0), 3.0)); soft = 0.45; break;
        case Strip: base = u[PAINT].xyz * 1.05; soft = 0.34; break;
        case Gun: base = vec3(0.070, 0.072, 0.075); metal = 0.7; break;
        case Gold: base = vec3(0.40, 0.27, 0.09); metal = 0.3; soft = 0.4; break;
        case Bronze: base = vec3(0.115, 0.062, 0.036); metal = 0.2; soft = 0.35; break;
        case White: base = vec3(0.36, 0.36, 0.36); soft = 0.4; break;
        case Red: base = vec3(0.26, 0.02, 0.02); soft = 0.4; break;
        case Green: base = vec3(0.03, 0.15, 0.04); soft = 0.4; break;
        case Blue: base = vec3(0.02, 0.05, 0.20); soft = 0.4; break;
        case Gap: return vec3(0.001, 0.001, 0.001);
        default: break;
    }
    if (skin == Mat) {
        vec3 d = vec3(p.x - HUB_X, 0.0, p.z - HUB_Z);
        float r = length(d);
        const float ribs[8] = float[8](140.0, 135.5, 124.0, 111.0, 97.0, 80.0, 66.0, 54.0);
        for (int i = 0; i < 8; i++) { float w = r - ribs[i]; if (abs(w) < 1.6) n = normalize(n + d / r * (-w * 0.75 * (1.0 - abs(w) / 1.6))); }
        base *= 0.85 + 0.3 * hash2(floor(p.x * 4.0), floor(p.z * 4.0));
    }
    if (skin == Vinyl || skin == VinylUnder) {
        float r = length(vec2(local.x, local.z));
        vec3 ex = u[PARTS + 3 * 4 + 1].xyz, ez = u[PARTS + 3 * 4 + 3].xyz;
        vec3 outward = (ex * local.x + ez * local.z) / max(r, 0.01), round = normalize(cross(outward, n));
        if (r < u[DISC].x + 3.6 && r > u[DISC].z) {
            float turn = atan(local.z, local.x);
            n = normalize(n + round * (0.018 * sin(turn * 2.0 + 1.0) + 0.008 * sin(turn * 3.0)) + outward * (0.008 * sin(turn + 2.0)));
            vec3 far = p - u[EYE].xyz;
            float across = dot(outward, see), px = length(far) / (u[EYE].w * u[AHEAD].w * sqrt(max(0.04, 1.0 - across * across)));
            float fine = edge(0.46, 0.30, px / 0.72);
            float lines = groove_line(r, 0.36, px) + groove_line(r, 0.72, px) + (1.5 - 1.2 * fine) * groove_line(r, 1.2, px);
            float quiet = ring_tone(r * 0.21, 5.0), song = ring_tone(r * 1.8, 1.0) - 0.5;
            float loud = 0.62 * (0.80 + 0.40 * quiet) * (1.0 + 0.22 * song) * (1.0 + 0.20 * lines);
            float cut = 0.78 + 0.44 * passages(turn, r, 9.0, 2.6);
            float gap = groove_gap(r + 0.4 * sin(turn));
            vec3 h1 = normalize(u[SUN].xyz - see), h2 = normalize(vec3(0.60, 0.70, -0.387) - see);
            float t1 = dot(h1, round) + 0.022 * song, t2 = dot(h2, round) - 0.018 * song;
            float fan1 = exp(-t1 * t1 * 150.0) * 0.17 + exp(-t1 * t1 * 18.0) * 0.012, fan2 = exp(-t2 * t2 * 240.0) * 0.085 + exp(-t2 * t2 * 30.0) * 0.006;
            vec3 warm = vec3(1.0 + 0.8 * t1, 0.98, 0.95 - 0.8 * t1);
            extra = (warm * (fan1 * light) + vec3(0.9, 0.96, 1.0) * fan2 + vec3(1.0, 1.0, 1.0) * (0.0030 + 0.0015 * light)) * (loud * gap * cut);
            if (u[SUN].w > 0.5) {
                vec4 v = (skin == Vinyl ? stain(ink, local, skin == VinylUnder) : stain(ink_under, local, skin == VinylUnder));
                float deep = max(v.x, max(v.y, v.z)) * v.w;
                base = v.xyz * v.w * (gap > 0.5 ? 0.62 + 0.26 * loud + 0.20 * cut : 1.12);
                extra = extra * (1.0 - 0.35 * clamp(deep * 2.4, 0.0, 1.0)) + v.xyz * (0.10 * v.w * light * edge(0.2, 0.9, dot(normalize(see + n * (2.0 * max(0.0, -dot(n, see)))), vec3(-0.421, 0.822, 0.391))));
            }
            soft = gap > 0.5 ? 0.10 : 0.03;
            vec2 cell = vec2(floor(r * 1.4), floor(turn * r * 0.7));
            vec2 inn = vec2(r * 1.4, turn * r * 0.7) - cell - 0.5;
            if (hash2(cell.x, cell.y) > 0.9965 && u[SUN].w < 0.5) extra += vec3(1.0, 1.0, 1.0) * (0.05 * light * edge(0.22, 0.05, length(inn)));
        } else if (u[SUN].w > 0.5) { vec4 v = (skin == Vinyl ? stain(ink, local, skin == VinylUnder) : stain(ink_under, local, skin == VinylUnder)); base = v.xyz * v.w; }
    }
    if (skin == Label || skin == LabelUnder) {
        float r = length(vec2(local.x, local.z)), size = u[DISC].z;
        base = skin == Label ? label_print(art, local, size, skin == LabelUnder) : label_print(under, local, size, skin == LabelUnder);
        if (u[SUN].w > 2.5) base = (skin == Label ? stain(ink, local, skin == LabelUnder) : stain(ink_under, local, skin == LabelUnder)).xyz;
        else base *= 0.93 + 0.14 * hash2(floor(local.x * 7.0), floor(local.z * 7.0)); 
        float press = abs(r - size * 0.71); 
        if (press < 0.5) n = normalize(n + vec3(local.x, 0.0, local.z) / max(r, 0.1) * (0.35 * (r < size * 0.71 ? 1.0 : -1.0)));
    }
    if (skin == Sticker && n.y > 0.9) base = look_up(sticker, vec2((p.x - ARM_X + 20.5) / 41.0, (p.z - ARM_Z - STICK_Z + 12.0) / 24.0)).xyz * 0.8;
    if (skin == Strip && n.y > 0.9) {
        vec2 uv = p.z > DEEP - STRIP ? vec2(p.x / WIDE, (p.z - DEEP + STRIP) * PT / 432.0) : vec2((p.x - 382.0) / 228.0, (p.z - 92.6) / 86.4);
        vec4 c = look_up(strip, uv);
        base = mix(base, u[PAINT].w > 0.5 ? vec3(0.47, 0.32, 0.12) : vec3(0.007, 0.007, 0.007), c.w);
    }
    if (skin == Brushed) n = normalize(n + vec3(0.0, (hash2(floor(p.y * 9.0), 7.0) - 0.5) * 0.12, 0.0));
    if (skin == Alu || skin == Chrome) { 
        float r = length(vec2(p.x - HUB_X, p.z - HUB_Z));
        if (r > 140.0 && r < 153.0 && skin == Alu) n = normalize(n + vec3(p.x - HUB_X, 0.0, p.z - HUB_Z) / r * (0.05 * (hash2(floor(r * 11.0), 2.0) - 0.5)));
    }
    if (skin == Plinth || skin == Black) {
        float r = length(vec2(p.x - HUB_X, p.z - HUB_Z)), a = length(vec2(p.x - ARM_X, p.z - ARM_Z));
        dark = (1.0 - 0.65 * exp(-max(0.0, r - 152.0) / 9.0)) * (1.0 - 0.45 * exp(-max(0.0, a - 44.0) / 5.0));
    }
    float face = max(0.0, -dot(n, see)), back = 1.0 - face, rise = back * back * back * back * back;
    vec3 to = normalize(see + n * (2.0 * face));
    vec3 mirror = (soft < 0.45 && skin != Vinyl && skin != VinylUnder ? around(p + n * 0.3, to, soft, art, ink) : room(to, soft))
        + vec3(1.0, 1.0, 1.0) * (metal * (windows(to) * 0.55 * (1.0 - soft) + 0.10 + 0.16 * max(0.0, to.z) + 0.10 * max(0.0, to.y)));
    float sky = (0.55 + 0.45 * n.y) * dark, sun = max(0.0, dot(n, u[SUN].xyz)) * light;
    vec3 dull = base * ((1.0 - metal) * (sky * 0.42 + sun * 2.1));
    float strong = (0.045 + 0.955 * rise * (1.0 - soft * 0.75)) * (1.0 - metal);
    vec3 shine = base * metal + vec3(strong, strong, strong);
    vec3 c = dull + mirror * shine * ((0.45 + 0.55 * light) * (0.4 + 0.6 * dark)) + extra;
    if (u[AIM].z > 0.0 && (skin == Vinyl || skin == Label)) { 
        vec3 d = vec3(p.x - HUB_X, 0.0, p.z - HUB_Z);
        float r = length(d), w = atan(d.z, d.x) - u[AIM].y;
        w -= 6.2831853 * floor(w / 6.2831853 + 0.5);
        c += vec3(0.55, 0.55, 0.58) * (u[AIM].z * edge(0.75, 0.35, abs(r - u[AIM].x)) * edge(11.0, 7.0, abs(w) * r));
    }
    return c;
}
vec4 pane(int i, vec3 p, vec3 see, sampler2D badge, sampler2D art, sampler2D ink) {
    vec3 f = p - u[PANES + i * 4].xyz, own = u[PANES + i * 4 + 3].xyz;
    float lon = u[PANES + i * 4].w, wid = u[PANES + i * 4 + 1].w, s = dot(f, u[PANES + i * 4 + 1].xyz), t = dot(f, u[PANES + i * 4 + 2].xyz);
    vec3 n = dot(see, own) > 0.0 ? -own : own;
    float face = max(0.02, -dot(see, n)), x = 1.0 - face, bounce = 0.04 + 0.96 * x * x * x * x * x;
    vec3 glare = around(p + n * 0.2, normalize(see + n * (2.0 * face)), 0.012, art, ink) * (bounce * 0.8);
    float wipe = 0.5 + 0.5 * sin(s * 0.11 + 3.0 * sin(t * 0.021 + s * 0.004)) * sin(t * 0.07 + s * 0.013);
    glare += vec3(1.0, 0.985, 0.95) * (0.006 * wipe * edge(0.55, 0.98, dot(normalize(see + n * (2.0 * face)), vec3(-0.421, 0.822, 0.391))));
    float keep = 1.0 - 0.16 / max(0.35, face) * 0.9;
    float rim = min(min(s, lon - s), min(t, wid - t)), side = edge(1.9, 0.3, rim);
    vec3 col = vec3(0.020, 0.0185, 0.017) * ((1.0 - keep) * 2.0) + glare + vec3(0.62, 0.65, 0.70) * (side * 0.18 + edge(0.6, 0.2, rim) * 0.12);
    float block = clamp(1.0 - keep + side * 0.25, 0.0, 1.0);
    if (i == 0) { 
        float bx = (s - lon * 0.5) / 19.0, bz = (t - 34.0) / 5.4;
        if (abs(bx) < 1.0 && abs(bz) < 1.0) {
            bool hem = abs(bx) > 0.965 || abs(bz) > 0.88, front = dot(see, own) < 0.0;
            vec2 uv = vec2(bx * 0.58 + 0.5, bz * 1.12 * 0.62 + 0.5);
            vec4 g = look_up(badge, uv);
            if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) g.w = 0.0;
            vec3 plate = hem && front ? vec3(0.42, 0.42, 0.42) : front ? vec3(0.004, 0.004, 0.004) * (1.0 - g.w) + g.xyz * (g.w * 0.9) : vec3(0.004, 0.004, 0.004);
            return vec4(plate + glare, 1.0);
        }
    }
    return vec4(col, 1.0 - (1.0 - block) * (1.0 - min(0.9, glare.y * 1.5)));
}
float tone(float x) {
    float v = max(0.0, x * 1.25), c = min(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 1.0);
    return c < 0.0031308 ? c * 12.92 : 1.055 * pow(c, 0.41666) - 0.055;
}
`;var fi=["badge","label","under","sticker","strip","ink","ink_under"],Ye=0,Se=1,Wt=2,Ke=3,qt=4,H=`#version 300 es
precision highp float;
precision highp int;
${$t}
`,dt=`uniform vec4 u[ROWS];
uniform int part;
const float MAP_MM = 640.0;
vec4 on_picture(vec3 p) {
  vec3 r = p - u[EYE].xyz;
  float d = dot(r, u[AHEAD].xyz), k = u[EYE].w * u[AHEAD].w, near = 300.0, far = 3000.0;
  return vec4((u[RIGHT].w * d + dot(r, u[RIGHT].xyz) * k) / u[SIZE].x * 2.0 - d, d - (u[UP].w * d - dot(r, u[UP].xyz) * k) / u[SIZE].y * 2.0, 2.0 * (d - near) * far / (far - near) - d, d);
}
vec3 placed(vec3 v) { int i = PARTS + part * 4; return u[i].xyz + u[i + 1].xyz * v.x + u[i + 2].xyz * v.y + u[i + 3].xyz * v.z; }
`,Xt=`${H}${dt}
layout(location = 0) in vec4 at; layout(location = 1) in vec3 dir;
out vec3 p; out vec3 n; out vec3 local; flat out int skin;
void main() {
  int k = PARTS + part * 4;
  local = at.xyz; p = placed(local);
  n = u[k + 1].xyz * dir.x + u[k + 2].xyz * dir.y + u[k + 3].xyz * dir.z;
  skin = int(at.w + 0.5);
  gl_Position = on_picture(p);
}`,mi=`${H}precision highp sampler2D;
${ct}
uniform int part;
uniform sampler2D art, under, sticker, strip, ink, ink_under;
in vec3 p; in vec3 n; in vec3 local; flat in int skin;
out vec4 result;
void main() {
  vec3 m = normalize(n), see = normalize(p - u[EYE].xyz);
  // clear vinyl: only what faces the eye, or its far side would count twice
  float hides = 1.0;
  if (part == 3 && u[SUN].w > 1.5 && u[SUN].w < 2.5) {
    if (dot(m, see) > 0.05) { result = vec4(0.0); return; }
    if (skin == Vinyl) hides = stain(ink, local, false).w;
    if (skin == VinylUnder) hides = stain(ink_under, local, true).w;
  }
  float light = reach(p + m * 0.7, hash2(gl_FragCoord.x, gl_FragCoord.y));
  vec3 c = vec3(0.0);
  if (part == 3 && u[MISC].w > 0.5) {
    // smoothed edges do not help inside a surface: on coarse pixels the grooves are the mean of four places
    vec3 px = dFdx(p), py = dFdy(p), lx = dFdx(local), ly = dFdy(local);
    vec2 o[4] = vec2[4](vec2(-0.125, -0.375), vec2(0.375, -0.125), vec2(-0.375, 0.125), vec2(0.125, 0.375));
    for (int i = 0; i < 4; i++) {
      vec3 q = p + px * o[i].x + py * o[i].y;
      c += colour(skin, q, m, normalize(q - u[EYE].xyz), local + lx * o[i].x + ly * o[i].y, light, art, under, sticker, strip, ink, ink_under) * 0.25;
    }
  } else c = colour(skin, p, m, see, local, light, art, under, sticker, strip, ink, ink_under);
  result = vec4(c, hides) * (part == 3 ? u[DISC].w : 1.0);
}`,Yt=`${H}void main() {}`,gi=`${H}${dt}
layout(location = 0) in vec4 at;
void main() {
  vec3 q = placed(at.xyz) - vec3(210.0, 0.0, 170.0);
  gl_Position = vec4(dot(q, u[SIDE].xyz) / MAP_MM * 2.0, dot(q, u[OVER].xyz) / MAP_MM * 2.0, -dot(q, u[SUN].xyz) / 600.0, 1.0);
}`,bi=`${H}${dt}
out vec3 p;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  int k = PANES + part * 4;
  p = u[k].xyz + u[k + 1].xyz * (u[k].w * c.x) + u[k + 2].xyz * (u[k + 1].w * c.y);
  gl_Position = on_picture(p);
}`,vi=`${H}precision highp sampler2D;
${ct}
uniform int part;
uniform sampler2D badge, art, ink;
in vec3 p; out vec4 result;
void main() { result = pane(part, p, normalize(p - u[EYE].xyz), badge, art, ink); }`,ht=`${H}void main() { gl_Position = vec4(vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0, 0.0, 1.0); }`,xi=`${H}uniform highp sampler2D lights; out vec4 result; void main() { result = texelFetch(lights, ivec2(gl_FragCoord.xy), 0); }`,yi=`${H}uniform highp sampler2D lights; out vec4 result;
float tone(float x) {
  float v = max(0.0, x * 1.25), c = min(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 1.0);
  return c < 0.0031308 ? c * 12.92 : 1.055 * pow(c, 0.41666) - 0.055;
}
void main() {
  vec4 c = texelFetch(lights, ivec2(gl_FragCoord.xy), 0);
  if (c.w < 0.002) { result = vec4(0.0); return; }
  vec3 v = c.xyz / c.w;
  float s = sin(gl_FragCoord.x * 127.1 + gl_FragCoord.y * 311.7) * 43758.5453, grain = (s - floor(s) - 0.5) / 255.0;
  float a = min(c.w, 1.0);
  result = vec4(clamp(vec3(tone(v.x), tone(v.y), tone(v.z)) + grain, 0.0, 1.0) * a, a);
}`,Z=class{constructor(t,i,e){this.gl=t;h(this,"id");h(this,"places",new Map);this.id=t.createProgram();for(let[s,r]of[[t.VERTEX_SHADER,i],[t.FRAGMENT_SHADER,e]]){let n=t.createShader(s);t.shaderSource(n,r),t.compileShader(n),t.attachShader(this.id,n)}t.linkProgram(this.id)}check(){let t=this.gl;if(!(t.getProgramParameter(this.id,t.LINK_STATUS)||t.isContextLost()))throw new Error([t.getProgramInfoLog(this.id),...(t.getAttachedShaders(this.id)??[]).map(i=>t.getShaderInfoLog(i))].filter(Boolean).join(`
`))}at(t){return this.places.has(t)||this.places.set(t,this.gl.getUniformLocation(this.id,t)),this.places.get(t)}},je=class{constructor(t,i){this.canvas=t;this.options=i;h(this,"gl");h(this,"solid");h(this,"mask");h(this,"shade");h(this,"glass");h(this,"again");h(this,"finish");h(this,"parts",[null,null,null,null,null]);h(this,"art",new Map);h(this,"empty");h(this,"map");h(this,"many",null);h(this,"light",null);h(this,"keep",null);h(this,"size",[0,0]);h(this,"was",null);h(this,"kept",!1);h(this,"changed",!0);h(this,"stained",0);h(this,"painter",null);h(this,"knobs","");h(this,"there",0);h(this,"samples");h(this,"aniso");let e=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance"});if(!e)throw new Error("WebGL 2");if(this.gl=e,!e.getExtension("EXT_color_buffer_float")&&!e.getExtension("EXT_color_buffer_half_float"))throw new Error("EXT_color_buffer_float");this.aniso=e.getExtension("EXT_texture_filter_anisotropic");let s=e.getInternalformatParameter(e.RENDERBUFFER,e.RGBA16F,e.SAMPLES);this.samples=Math.min(i.samples,s?.[0]??0),this.solid=new Z(e,Xt,mi),this.mask=new Z(e,Xt,Yt),this.shade=new Z(e,gi,Yt),this.glass=new Z(e,bi,vi),this.again=new Z(e,ht,xi),this.finish=new Z(e,ht,yi);for(let g of[this.solid,this.mask,this.shade,this.glass,this.again,this.finish])g.check();this.empty=e.createVertexArray();let r=e.createTexture(),n=e.createFramebuffer();e.bindTexture(e.TEXTURE_2D,r),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,i.map,i.map),e.bindFramebuffer(e.FRAMEBUFFER,n),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,r,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE);let o=(g,x)=>{let b=e.createSampler();return e.samplerParameteri(b,e.TEXTURE_MIN_FILTER,g),e.samplerParameteri(b,e.TEXTURE_MAG_FILTER,g),e.samplerParameteri(b,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.samplerParameteri(b,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),x&&(e.samplerParameteri(b,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.samplerParameteri(b,e.TEXTURE_COMPARE_FUNC,e.LEQUAL)),b};this.map={fbo:n,texture:r,soft:o(e.LINEAR,!0),raw:o(e.NEAREST,!1)};let l=new ImageData(new Uint8ClampedArray([70,12,12,255]),1,1);for(let g of fi)this.picture(g,l);let d=new Q,u=new Q,f=new Q,p=k.flat([0,0,0]);Rt(d),Lt(d),Ut(u,p),Nt(f,p),this.give(Ye,d),this.give(Wt,u),this.give(qt,f)}give(t,i){let e=this.gl,s=i.packed(),r=this.parts[t];r||(r=this.parts[t]={buffer:e.createBuffer(),way:e.createVertexArray(),corners:0},e.bindVertexArray(r.way),e.bindBuffer(e.ARRAY_BUFFER,r.buffer),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,32,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,3,e.FLOAT,!1,32,16),e.bindVertexArray(null)),e.bindBuffer(e.ARRAY_BUFFER,r.buffer),e.bufferData(e.ARRAY_BUFFER,s,t===Se?e.DYNAMIC_DRAW:e.STATIC_DRAW),r.corners=s.length/8,this.changed=!0}picture(t,i){let e=this.gl,s=this.art.get(t),r=e.createTexture();s&&![...this.art].some(([n,o])=>n!==t&&o===s)&&e.deleteTexture(s),e.bindTexture(e.TEXTURE_2D,r),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE,i),e.generateMipmap(e.TEXTURE_2D),this.finer(),this.art.set(t,r),this.changed=!0}finer(){let t=this.gl;t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),this.aniso&&t.texParameterf(t.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,8)}dye(t,i){if(this.changed=!0,this.stained=t?t.look==="picture"?3:t.clear?2:1:0,!t||t.look==="picture"||!t.inks.length)return;let e=this.gl,s=e.createTexture(),r=e.createFramebuffer(),n=this.painter??=new Z(e,ht,`${H}${gt}`);n.check(),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,s),e.texStorage2D(e.TEXTURE_2D,Math.log2(ne)+1,e.SRGB8_ALPHA8,ne,ne),e.bindFramebuffer(e.FRAMEBUFFER,r),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,s,0),e.viewport(0,0,ne,ne),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),e.useProgram(n.id),e.uniform4fv(n.at("inks"),new Float32Array(24).map((o,l)=>{let d=t.inks[l>>2]?.[l%4]??0;return l%4===3?d:d/255})),e.uniform1i(n.at("look"),ye.indexOf(t.look)),e.uniform1i(n.at("under"),ye.indexOf(t.under)),e.uniform1i(n.at("count"),t.inks.length),e.uniform1i(n.at("base"),t.base),e.uniform1ui(n.at("seed"),t.seed??1),e.uniform1f(n.at("rim"),i),e.bindVertexArray(this.empty),e.drawArrays(e.TRIANGLES,0,3),e.deleteFramebuffer(r),e.bindTexture(e.TEXTURE_2D,s),e.generateMipmap(e.TEXTURE_2D),this.finer();for(let o of["ink","ink_under"]){let l=this.art.get(o);l&&l!==this.art.get(o==="ink"?"ink_under":"ink")&&e.deleteTexture(l)}this.art.set("ink",s),this.art.set("ink_under",s)}field(t,i){let e=this.gl,s=e.createTexture(),r=e.createFramebuffer();return e.bindTexture(e.TEXTURE_2D,s),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA16F,t,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.bindFramebuffer(e.FRAMEBUFFER,r),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,s,0),{fbo:r,texture:s}}fit(t,i){if(this.size[0]===t&&this.size[1]===i)return;let e=this.gl;this.canvas.width=t,this.canvas.height=i,this.size=[t,i];for(let o of[this.light,this.keep])o&&(e.deleteFramebuffer(o.fbo),e.deleteTexture(o.texture));this.many&&(e.deleteFramebuffer(this.many.fbo),e.deleteRenderbuffer(this.many.colour),e.deleteRenderbuffer(this.many.depth)),this.light=this.field(t,i),this.keep=this.field(t,i);let s=e.createFramebuffer(),r=e.createRenderbuffer(),n=e.createRenderbuffer();e.bindFramebuffer(e.FRAMEBUFFER,s),e.bindRenderbuffer(e.RENDERBUFFER,r),e.renderbufferStorageMultisample(e.RENDERBUFFER,this.samples,e.RGBA16F,t,i),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,r),e.bindRenderbuffer(e.RENDERBUFFER,n),e.renderbufferStorageMultisample(e.RENDERBUFFER,this.samples,e.DEPTH_COMPONENT24,t,i),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,n),this.many={fbo:s,colour:r,depth:n},this.changed=!0}look(t,i,e){let s=[],r=(m,y)=>{s.push(m[0],m[1],m[2],y)},n=We(se(t.lid),i),[o,l]=t.grooves(),d=te(t.yaw);r(n.eye,Te),r(n.right,n.cx),r(n.up,n.cy),r(n.ahead,n.k),s.push(Math.round(i.w*i.res),Math.round(i.h*i.res),t.spin,0),r(Xe,this.stained),s.push(.0085,.0085,.0085,1);let u=t.record!==0&&t.act==="none"&&d<o+2&&d>l-4,f=U(Me(t.yaw),[O,0,G]),p=t.starts.slice(0,32);s.push(d,Math.atan2(f[2],f[0]),u?Math.min(1,Math.max(0,(t.lift-.15)*3)):0,p.length);let[g,x]=t.disc();s.push(o,p.length?t.radius_at(t.long)-.4:l,t.record===17?45:50,t.record?x:0),r(lt,0),r(Ht,0);let b=k.flat([0,0,0]);for(let m of[b,b,It(t.yaw),g,Bt(t.yaw,t.lift*Ot)])for(let y of[m.at,m.ex,m.ey,m.ez])r(y,0);for(let m of qe(_e*ie(t.lid)))r(m.at,m.long),r(m.u,m.wide),r(m.w,0),r(m.n,0);for(let m=0;m<32;m++)s.push(t.radius_at(p[m]??0));return s.push(t.record&&t.act==="none"?1:0,t.record===17?87.2:V,t.back?1:0,e?1:0),new Float32Array(s)}same(t){let i=this.was;if(i){let e=!0;for(let s=0;s<t.length&&e;s++){let r=s>>2,n=11+Ke*4;if(s===18||s===19||r===7||r>=n+1&&r<=n+3&&r!==n+2)continue;let o=r>=11&&r<31,l=o?r%4===3?.05:4e-4:0;Math.abs(t[s]-i[s])>l&&(e=!1)}if(e)return!0}return this.was=t,!1}use(t,i){this.gl.useProgram(t.id),i&&this.gl.uniform4fv(t.at("u"),i)}bind(t,i,e,s,r=null){let n=this.gl;n.activeTexture(n.TEXTURE0+e),n.bindTexture(n.TEXTURE_2D,s),n.bindSampler(e,r),n.uniform1i(t.at(i),e)}part(t,i){let e=this.gl,s=this.parts[i];s&&(e.uniform1i(t.at("part"),i),e.bindVertexArray(s.way),e.drawArrays(e.TRIANGLES,0,s.corners))}surfaces(t,i,e,s,r){this.use(this.solid,t),this.maps(this.solid),this.bind(this.solid,"art",2,i),this.bind(this.solid,"under",3,e),this.bind(this.solid,"sticker",4,this.art.get("sticker")),this.bind(this.solid,"strip",5,this.art.get("strip")),this.bind(this.solid,"ink",6,s),this.bind(this.solid,"ink_under",7,r)}maps(t){this.bind(t,"map",0,this.map.texture,this.map.soft),this.bind(t,"raw_map",1,this.map.texture,this.map.raw)}begin(){let t=this.gl;t.bindFramebuffer(t.FRAMEBUFFER,this.many.fbo),t.viewport(0,0,this.size[0],this.size[1]),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.enable(t.DEPTH_TEST),t.depthFunc(t.LESS),t.depthMask(!0),t.disable(t.BLEND)}end(t){let i=this.gl,[e,s]=this.size;i.bindFramebuffer(i.READ_FRAMEBUFFER,this.many.fbo),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,t.fbo),i.blitFramebuffer(0,0,e,s,0,0,e,s,i.COLOR_BUFFER_BIT,i.NEAREST),i.bindFramebuffer(i.READ_FRAMEBUFFER,this.many.fbo),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,[i.COLOR_ATTACHMENT0,i.DEPTH_ATTACHMENT])}draw(t,i,e){let s=this.gl;if(s.isContextLost())return;let r=Gt(t.lid,i,e);this.fit(Math.round(r.w*e),Math.round(r.h*e));let n=JSON.stringify([t.knobs,t.record===17]);if(n!==this.knobs){this.knobs=n;let y=new Q;Pt(y,t.knobs),t.record===17?Dt(y):Ft(y),this.give(Se,y)}if(t.record&&t.record!==this.there){this.there=t.record;let y=new Q;Ct(y,k.flat([0,0,0]),t.record),this.give(Ke,y)}let o=this.look(t,r,e<1.6&&this.options.samples>2),l=o[35],d=this.same(o)&&!this.changed;this.changed=!1;let u=this.art.get(t.back?"under":"label"),f=this.art.get(t.back?"label":"under"),p=this.art.get(t.back?"ink_under":"ink"),g=this.art.get(t.back?"ink":"ink_under");if(d)this.kept||(this.begin(),this.surfaces(o,u,f,p,g),this.part(this.solid,Ye),this.part(this.solid,Se),this.end(this.keep),this.kept=!0);else{this.kept=!1,s.bindFramebuffer(s.FRAMEBUFFER,this.map.fbo),s.viewport(0,0,this.options.map,this.options.map),s.enable(s.DEPTH_TEST),s.depthFunc(s.LESS),s.depthMask(!0),s.disable(s.BLEND),s.clear(s.DEPTH_BUFFER_BIT),this.use(this.shade,o);for(let y=0;y<5;y++)y===Ke&&l<.5||this.part(this.shade,y)}this.begin(),this.kept&&(s.disable(s.DEPTH_TEST),this.use(this.again,null),this.bind(this.again,"lights",0,this.keep.texture),s.bindVertexArray(this.empty),s.drawArrays(s.TRIANGLES,0,3),s.enable(s.DEPTH_TEST),s.colorMask(!1,!1,!1,!1),this.use(this.mask,o),this.part(this.mask,Ye),this.part(this.mask,Se),s.colorMask(!0,!0,!0,!0)),this.surfaces(o,u,f,p,g),this.kept||(this.part(this.solid,Ye),this.part(this.solid,Se)),this.part(this.solid,Wt),this.part(this.solid,qt),s.blendFunc(s.ONE,s.ONE_MINUS_SRC_ALPHA),l>0&&((l<1||this.stained===2)&&s.enable(s.BLEND),this.part(this.solid,Ke)),s.enable(s.BLEND),s.depthMask(!1),this.use(this.glass,o),this.maps(this.glass),this.bind(this.glass,"badge",2,this.art.get("badge")),this.bind(this.glass,"art",3,u),this.bind(this.glass,"ink",4,p),s.bindVertexArray(this.empty);let x=[o[0],o[1],o[2]],b=[o[12],o[13],o[14]],m=qe(_e*ie(t.lid)).map((y,T)=>({i:T,far:q(U([0,1,2].map(P=>y.at[P]+_(y.u,y.long/2)[P]+_(y.w,y.wide/2)[P]),x),b)}));m.sort((y,T)=>T.far-y.far);for(let{i:y}of m)s.uniform1i(this.glass.at("part"),y),s.drawArrays(s.TRIANGLE_STRIP,0,4);s.depthMask(!0),this.end(this.light),s.bindFramebuffer(s.FRAMEBUFFER,null),s.viewport(0,0,this.size[0],this.size[1]),s.disable(s.DEPTH_TEST),s.disable(s.BLEND),this.use(this.finish,null),this.bind(this.finish,"lights",0,this.light.texture),s.drawArrays(s.TRIANGLES,0,3)}close(){this.gl.getExtension("WEBGL_lose_context")?.loseContext()}};async function re(a){let t=await fetch(a);if(!t.ok)throw new Error(`${t.status}`);return createImageBitmap(await t.blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"})}function Kt(a,t,i,e,s,r){let o=document.createElement("canvas");o.width=o.height=768;let l=o.getContext("2d");if(a){let u=Math.min(a.width,a.height);l.imageSmoothingQuality="high",l.drawImage(a,(a.width-u)/2,(a.height-u)/2,u,u,0,0,768,768)}else{let u=0;for(let f of e)u=(u*31+f.charCodeAt(0))%360;l.fillStyle=`hsl(${u} 45% 28%)`,l.fillRect(0,0,768,768)}let d=(u,f,p)=>{l.font=`600 ${p}px "Helvetica Neue", Helvetica, Arial, sans-serif`;let g=2*Math.sqrt(Math.max(0,(768*.47)**2-(Math.abs(u-768/2)+p)**2))-p*1.6,x=f;for(;x.length>4&&l.measureText(x).width>g;)x=`${x.replace(/…$/,"").slice(0,-1)}\u2026`;let b=l.measureText(x).width+p*1.2;l.fillStyle="rgba(0,0,0,.62)",l.beginPath(),l.roundRect((768-b)/2,u-p*.75,b,p*1.5,p*.3),l.fill(),l.fillStyle="#f2ead8",l.textAlign="center",l.textBaseline="middle",l.fillText(x,768/2,u+p*.04)};return r&&(d(768*.24,e,38),d(768*.33,s,30)),d(768*.79,`SIDE ${t}  \xB7  ${i>40?"45":"33\u2153"} RPM`,30),o}var wi=[["speed",132,14,94,17],["cue",601,14,126,17],["size",826,14,95,17],["start",958,13,144,19]],jt=["lyrics","search","title","covers"],Zt=[115,128,141,154],Ze=class{constructor(t,i,e,s){this.link=t;this.files=i;this.quality=e;this.tell=s;h(this,"root",document.createElement("div"));h(this,"m",new $e);h(this,"figures",{fps:0,ms:0,w:0,h:0});h(this,"canvas",null);h(this,"stage",null);h(this,"seen",!1);h(this,"wide",0);h(this,"frame",0);h(this,"last",0);h(this,"first",!0);h(this,"was",null);h(this,"act_seen",0);h(this,"scale",1);h(this,"coarse",!1);h(this,"times",[]);h(this,"broken",!1);h(this,"mine",!1);h(this,"lean",0);h(this,"reach",null);h(this,"labels","");h(this,"dyed","");h(this,"logo");h(this,"size",new ResizeObserver(()=>this.fit()));h(this,"view",new IntersectionObserver(t=>{this.seen=t[t.length-1].isIntersecting,this.seen&&this.wake()}));h(this,"shown",()=>{this.last=0,this.wake()});this.root.className="deck",this.coarse=e==="low",this.size.observe(this.root),this.view.observe(this.root),document.addEventListener("visibilitychange",this.shown),this.root.addEventListener("pointerdown",r=>this.down(r)),this.root.addEventListener("pointermove",r=>this.move(r)),this.root.addEventListener("pointerup",r=>this.up(r)),this.root.addEventListener("pointercancel",()=>this.cancel()),this.root.addEventListener("touchstart",r=>{r.touches.length===1&&this.near(...this.point(r.touches[0]))&&r.preventDefault()},{passive:!1})}close(){cancelAnimationFrame(this.frame),this.size.disconnect(),this.view.disconnect(),document.removeEventListener("visibilitychange",this.shown),this.stage?.close(),this.stage=null}follow(t){let i=this.m,e=this.was,s=this.link.now(),r=t.record?.size??0;this.was=t,i.open=t.lid,i.fast=t.fast,i.motor=t.motor,i.long=t.groove?.secs??1200,i.starts=t.groove?.cuts.map(l=>l.at)??[];let n=t.side%2===1,o=s-t.act_at;t.act!=="none"&&t.act_at!==this.act_seen&&o<He[t.act]?(i.act=t.act,i.act_at=this.first?o:0,t.act!=="off"&&(i.record=r),i.back=t.act==="turn"?!n:n):i.act==="none"&&(i.record=r,i.back=n),this.act_seen=t.act_at,i.cue_up!==t.cue_up&&(i.cue_up=t.cue_up,i.way==="none"&&!i.hand&&!this.first&&i.yaw>C+1&&(t.cue_up?i.raise():i.lift_to=0)),i.at=this.link.place(),i.hand||this.arm(t,e),this.first&&(i.lid=t.lid?1:0,i.rpm=i.target(),this.first=!1,this.fit()),this.paint(t),this.sign(t.logo),this.wake()}arm(t,i){let e=this.m,s=this.link.now(),r=de(e.radius_at(e.at));t.phase==="lead"?(i?.phase!=="lead"||i.touch!==t.touch)&&e.lead(t.at):t.phase==="play"?i&&!this.first?e.way!=="lead"&&Math.abs(e.yaw-r)>1.5&&(e.way="lead",e.raise(),e.way_to=r):(e.yaw=r,e.lift=e.lift_to=t.cue_up||s<t.touch?1:0,t.cue_up||(e.lift_to=0)):t.phase==="hand"?i?.phase!=="hand"&&(e.way="none",e.raise()):e.yaw>C+.4?e.way!=="home"&&e.go_home():e.way!=="none"&&(e.way="none",e.lift_to=0),e.motor=t.motor}async paint(t){let i=this.stage,e=t.record;if(!e||!i)return;let s=e.labels.filter(Boolean).length>0,r=JSON.stringify([e.uri,s?e.labels:e.pages[0]??e.image,t.side>>1,t.print]),n=JSON.stringify([e.ink,e.size]);if(n!==this.dyed){this.dyed=n;let p=e.ink?.look==="picture"?await Promise.all((e.ink.faces??[]).map(g=>g?re(g).catch(()=>null):null)):[];if(this.dyed!==n||this.stage!==i)return;p.length&&!p[0]?i.dye(null,0):(p[0]&&(i.picture("ink",p[0]),i.picture("ink_under",p[1]??p[0])),i.dye(e.ink,e.size===17?87.2:V)),this.wake()}if(r===this.labels)return;this.labels=r;let o=await Promise.all([0,1].map(p=>e.labels[p]?re(e.labels[p]).catch(()=>null):null)),l=e.pages[0]??e.image,d=o[0]&&o[1]?null:l?await re(l).catch(()=>e.image&&e.image!==l?re(e.image).catch(()=>null):null):null;if(this.labels!==r||this.stage!==i)return;let u=t.side&-2,f="ABCDEFGHIJKLMNOPQRSTUVWXYZ";for(let p of[0,1])i.picture(p?"under":"label",o[p]??Kt(d,f[(u+p)%26],e.rpm,e.name,e.artist,t.print||!d));this.wake()}async sign(t){if(!this.stage||t===this.logo)return;this.logo=t;let[i,e]=await Promise.all([re(`${this.files}/strip.png`),re(t??`${this.files}/badge.png`)].map(s=>s.catch(()=>null)));this.logo!==t||!this.stage||(i&&this.stage.picture("strip",t&&e?xt(i,e):i),e&&this.stage.picture("badge",t?vt(e):e),this.wake())}build(){if(this.stage||this.broken)return!!this.stage;this.canvas?.remove();let t=this.canvas=document.createElement("canvas");t.addEventListener("webglcontextlost",i=>{i.preventDefault(),this.canvas===t&&(this.stage=null,this.labels=this.dyed="",setTimeout(()=>this.wake(),1e3))}),this.root.append(t);try{this.stage=new je(t,this.coarse?{samples:2,map:1024}:{samples:4,map:2048})}catch(i){return this.broken=!0,t.remove(),this.tell.no_webgl(i instanceof Error?i.message:String(i)),!1}return re(`${this.files}/sticker.png`).then(i=>{this.stage?.picture("sticker",i),this.wake()},()=>{}),this.logo=void 0,this.sign(this.was?.logo??null),this.fit(),this.was&&this.paint(this.was),!0}fit(){if(this.wide=this.root.clientWidth,!this.wide)return;let t=this.wide/Y;this.root.style.height=`${j(this.m.lid).h*t}px`,this.canvas&&(this.canvas.style.width=`${this.wide}px`,this.canvas.style.height=`${ot*t}px`),this.wake()}wake(){!this.frame&&this.seen&&!this.first&&document.visibilityState!=="hidden"&&(this.frame=requestAnimationFrame(t=>this.draw(t)))}draw(t){if(this.frame=0,!this.seen||!this.wide||!this.build()||!this.stage)return;let i=this.last?t-this.last:16;if(this.quality==="low"&&this.last&&i<28){this.wake();return}this.last=t;let e=this.m,s=e.lid;e.at=this.link.place(),e.step(Math.min(i/1e3,1)),e.lid!==s&&(this.root.style.height=`${j(e.lid).h*this.wide/Y}px`);let r=this.wide/Y*Math.min(window.devicePixelRatio||1,this.coarse?1.5:2),n=performance.now(),o=e.still();this.stage.draw(e,ot,o?r:r*this.scale),this.pace(i,performance.now()-n),o?(this.last=0,this.times=[]):this.wake()}pace(t,i){if(t>1e3||!this.canvas)return;this.times.push(t);let e=this.times.reduce((s,r)=>s+r,0)/this.times.length;this.figures={fps:1e3/e,ms:this.figures.ms*.9+i*.1,w:this.canvas.width,h:this.canvas.height},!(this.times.length<45&&(this.times.length<5||e*this.times.length<1500))&&(this.times=this.times.slice(-20),!(this.quality!=="auto"||e<24)&&(this.times=[],this.scale>.62?this.scale=Math.max(.6,this.scale*(e>60?.6:.84)):this.coarse||(this.coarse=!0,this.scale=.8,this.stage?.close(),this.stage=null,this.labels=this.dyed="")))}point(t){let i=this.root.getBoundingClientRect(),e=i.width/Y;return[(t.clientX-i.left)/e,(t.clientY-i.top)/e]}angle(t,i){let e=nt(se(this.m.lid),j(this.m.lid),t,i,xe);return Math.atan2(e[2]-z,e[0]-L)*180/Math.PI}near(t,i){let e=this.m;if(e.lid<1||!e.open||e.act!=="none")return!1;let s=se(1),r=j(1),[n,o]=K(s,r,[L,xe,z]),l=Me(e.yaw),[d,u]=K(s,r,[l[0],l[1]+xe-Ee,l[2]]),f=d-n,p=u-o,g=Math.min(1.12,Math.max(.3,((t-n)*f+(i-o)*p)/Math.max(1,f*f+p*p)));return Math.hypot(t-n-f*g,i-o-p*g)<Math.max(g>.85?34:20,14*Y/Math.max(1,this.wide))}key(t,i){if(this.m.lid<1)return null;let e=se(1),s=j(1),r=Math.max(3,8*Y/Math.max(1,this.wide)),n=(o,l)=>t>Math.min(o[0],l[0])-r&&t<Math.max(o[0],l[0])+r&&i>Math.min(o[1],l[1])-r&&i<Math.max(o[1],l[1])+r;for(let[o,l,d,u,f]of wi)if(n(K(e,s,rt(l,d)),K(e,s,rt(l+u,d+f))))return o;for(let o=0;o<4;o++){let l=K(e,s,[385,.4,Zt[o]]),d=K(e,s,[413,.4,Zt[o]+10]);if(t>l[0]-4&&t<d[0]+4&&i>l[1]-1&&i<d[1]+1)return jt[o]}return null}down(t){if(t.button||!this.was)return;let[i,e]=this.point(t);if(this.root.setPointerCapture(t.pointerId),this.reach={x:i,y:e,far:!1,key:this.key(i,e)},this.reach.key){let s=jt.indexOf(this.reach.key);s>=0&&(this.m.finger[s]=!0)}else this.near(i,e)&&(this.m.take(),this.mine=!0,this.lean=this.angle(i,e)-this.m.yaw,this.link.do("take"));this.wake()}move(t){let[i,e]=this.point(t);if(!this.reach){t.pointerType==="mouse"&&(this.root.style.cursor=this.near(i,e)?"grab":"pointer");return}Math.abs(i-this.reach.x)+Math.abs(e-this.reach.y)>6&&(this.reach.far=!0),this.mine&&(this.root.style.cursor="grabbing",this.m.pull(this.angle(i,e)-this.lean),this.wake())}up(t){let i=this.reach,e=this.m,s=this.was;if(this.reach=null,e.finger=[!1,!1,!1,!1],this.wake(),!i||!s)return;if(this.mine){this.mine=!1;let l=e.let_go();this.link.do("drop",l);return}if(i.far)return;let[r,n]=this.point(t);if(e.lid<1||!e.open){this.link.do("lid",!e.open);return}if(i.key){this.press(i.key,s);return}let o=nt(se(1),j(1),r,n,Ee);Math.hypot(o[0]-O,o[2]-G)<V?this.tell.menu():this.link.do("lid",!1)}cancel(){this.reach=null,this.m.finger=[!1,!1,!1,!1],this.mine&&(this.mine=!1,this.m.hand=!1,this.m.go_home(),this.link.do("drop",null)),this.wake()}press(t,i){t==="start"&&(this.m.start_down=1,this.link.do("start")),t==="cue"&&this.link.do("cue",!i.cue_up),t==="speed"&&this.link.do("fast",!i.fast),(t==="lyrics"||t==="search")&&this.tell.look(t),t==="title"&&this.link.do("print",!i.print),t==="covers"&&this.tell.choose()}};var ut=class extends J{constructor(){super(...arguments);h(this,"deck",null);h(this,"bar",c("div",{class:"bar"}));h(this,"figures",c("div",{class:"figures"}));h(this,"level",fe("",()=>{},()=>{}));h(this,"tick",0)}static getStubConfig(){return{}}static getConfigForm(){return{schema:[{name:"quality",selector:{select:{mode:"dropdown",options:["auto","high","low"]}}},{name:"bar",selector:{boolean:{}},default:!0},{name:"figures",selector:{boolean:{}}}]}}setConfig(i){if(i.quality&&!["auto","high","low"].includes(i.quality))throw new Error("quality: auto, high, low");super.setConfig(i)}getCardSize(){return 11}open(i,e){this.deck=new Ze(i,oe,this.config.quality??"auto",{menu:()=>e.menu(),choose:()=>e.choose(),look:r=>this.look(r),no_webgl:r=>{this.deck.root.replaceChildren(c("p",{class:"sorry"},`${this.t("no_webgl")} (${r})`))}}),this.deck.root.setAttribute("aria-label","KAYATO PL-333");let s=Re(150,r=>i.do("volume",r/100));return this.level=fe(this.t("volume"),s,s),this.bar=c("div",{class:"bar"}),this.bar.hidden=this.config.bar===!1,this.figures=c("div",{class:"figures"}),this.figures.hidden=!this.config.figures,this.tick=window.setInterval(()=>this.numbers(),500),c("div",{class:"stack"},this.deck.root,this.bar,this.figures)}shut(){clearInterval(this.tick),this.deck?.close(),this.deck=null}show(i){this.deck?.follow(i),this.line(i),this.numbers()}line(i){let e=i.groove?.cuts[i.cut],s=i.phase==="play"&&e,r=i.record?s?`${e.title} \xB7 ${i.record.artist}`:`${i.record.name} \xB7 ${i.record.artist}`:this.t("choose"),n=i.phase==="play"&&!i.cue_up&&!i.player?this.t("no_player"):r;this.level.follow(Math.round(i.volume*100),Math.round(i.limit*100));let o=this.windows;this.bar.firstChild||this.bar.append(w(c("button",{class:"what"}),()=>o.menu()),w(c("button",{class:"where"}),()=>void o.speakers()),c("label",{class:"level"},B("speaker"),this.level.root),w(c("button",{class:"dim"},this.t("figures")),()=>{this.figures.hidden=!this.figures.hidden,this.numbers()}),w(c("button",{class:"gear","aria-label":this.t("settings"),title:this.t("settings")},B("gear")),()=>o.settings())),this.bar.querySelector(".what").textContent=n,this.bar.querySelector(".where").textContent=o.player(i)}numbers(){let i=this.link?.state,e=this.deck;if(this.figures.hidden||!i||!e)return;let s=e.figures,r=l=>l===null?"\u2013":`${l.toLocaleString(this.tongue,{minimumFractionDigits:1,maximumFractionDigits:1})} s`,n=(l,d,u)=>c("div",{class:"row",title:u&&this.t(u)},c("span",{class:"dim"},this.t(l)),c("b",{},d)),o=c("div",{class:"rows"},n("delay",r(i.delay),"delay_help"),n("lead",r(i.lead)),n("sound",this.t(`s_${i.sound}`)),n("pictures",s.fps?`${Math.round(s.fps)}/s`:"\u2013"),n("size",s.w?`${s.w} \xD7 ${s.h}`:"\u2013"));this.figures.firstChild||this.figures.append(c("div"),c("div",{class:"ear"},w(c("button",{class:"main"},this.t("heard")),()=>this.link?.do("heard")),c("span",{class:"dim"},this.t("heard_help")),w(c("button",{class:"dim"},this.t("reset")),()=>this.link?.do("ear",0)))),this.figures.firstChild.replaceWith(o),this.figures.querySelector(".main").disabled=i.sound!=="on"&&i.sound!=="asked"}look(i){let e=this.link?.state;if(!e?.record){this.say(this.t("no_record"));return}let s=`${e.record.artist} ${e.phase==="play"?e.groove?.cuts[e.cut]?.title??"":e.record.name}`;window.open(i==="lyrics"?`https://www.google.com/search?q=${encodeURIComponent(`${s} lyrics`)}`:`https://www.youtube.com/results?search_query=${encodeURIComponent(s)}`,"_blank","noopener")}},ki=window;for(let[a,t,i,e]of[["kayato-card",ut,"KAYATO","PL-333"],["kayato-control-card",Fe,"KAYATO Control","Controls of the turntable \xB7 Bedienung des Plattenspielers"],["kayato-covers-card",De,"KAYATO Covers","Record stand to flip through \xB7 Plattenst\xE4nder zum Durchbl\xE4ttern"]])customElements.get(a)||(customElements.define(a,t),(ki.customCards??=[]).push({type:a,name:i,description:e,documentationURL:"https://github.com/Nachklang-io/kayato-homeassistant"}));console.info(`KAYATO ${Mt}`);
