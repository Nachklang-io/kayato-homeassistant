/* KAYATO cards, MIT License. Source: card/src */
var Qt=Object.defineProperty;var ei=(a,t,i)=>t in a?Qt(a,t,{enumerable:!0,configurable:!0,writable:!0,value:i}):a[t]=i;var c=(a,t,i)=>ei(a,typeof t!="symbol"?t+"":t,i);function h(a,t={},...i){let e=document.createElement(a);for(let[r,s]of Object.entries(t))s!==void 0&&e.setAttribute(r,s);return e.append(...i.filter(r=>!!r)),e}var w=(a,t)=>(a.addEventListener("click",t),a),ue=a=>`${Math.floor(a/60)}:${String(Math.floor(a%60)).padStart(2,"0")}`,Se="ABCDEFGHIJKLMNOPQRSTUVWXYZ",ti={play:"M7 4.5v15l12-7.5z",stop:"M6 6h12v12H6z",next:"M5 5v14l10-7zM16.5 5h2.5v14h-2.5z",back:"M19 5v14L9 12zM5 5h2.5v14H5z",lift:"M12 4l6 7h-4v5h-4v-5H6zM5 18h14v2H5z",turn:"M12 5a7 7 0 0 1 6.7 5H21l-3.6 4.4L13.8 10h2.7A5 5 0 0 0 8 8.9L6.6 7.4A7 7 0 0 1 12 5zM6.6 9.6L10.2 14H7.5a5 5 0 0 0 8.5 1.1l1.4 1.5A7 7 0 0 1 5.3 14H3z",lid:"M4 17h16v2.5H4zM5 14.5L17.6 4.6l1.3 1.6-10.5 8.3z",off:"M12 4l5.5 7H6.5zM5 13.5h14V16H5zM5 18h14v2H5z",gear:"M10.4 3h3.2l.5 2.4 1.7.7 2-1.3 2.3 2.3-1.3 2 .7 1.7 2.4.5v3.2l-2.4.5-.7 1.7 1.3 2-2.3 2.3-2-1.3-1.7.7-.5 2.4h-3.2l-.5-2.4-1.7-.7-2 1.3-2.3-2.3 1.3-2-.7-1.7L2.1 14.5v-3.2l2.4-.5.7-1.7-1.3-2 2.3-2.3 2 1.3 1.7-.7zM12 9.3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",wide:"M4 4h6.5v2.2H6.2v4.3H4zM20 20h-6.5v-2.2h4.3v-4.3H20zM13.5 4H20v6.5h-2.2V6.2h-4.3zM10.5 20H4v-6.5h2.2v4.3h4.3z",close:"M5.6 4.2L12 10.6l6.4-6.4 1.4 1.4L13.4 12l6.4 6.4-1.4 1.4L12 13.4l-6.4 6.4-1.4-1.4L10.6 12 4.2 5.6z",heart:"M12 20.6l-1.4-1.3C5.4 14.6 2.5 11.9 2.5 8.5A5 5 0 0 1 7.5 3.5c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1a5 5 0 0 1 5 5c0 3.4-2.9 6.1-8.1 10.8z",hollow:"M12 20.6l-1.4-1.3C5.4 14.6 2.5 11.9 2.5 8.5A5 5 0 0 1 7.5 3.5c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1a5 5 0 0 1 5 5c0 3.4-2.9 6.1-8.1 10.8zM12 17.9c4.7-4.3 7.5-6.8 7.5-9.4a3 3 0 0 0-3-3c-1.5 0-3 1-3.5 2.4h-2C10.5 6.5 9 5.5 7.5 5.5a3 3 0 0 0-3 3c0 2.6 2.8 5.1 7.5 9.4z",speaker:"M4 9.5h3.5L12 5.5v13l-4.5-4H4zM14.5 8.5a5 5 0 0 1 0 7l-1-1a3.5 3.5 0 0 0 0-5zM17 6a8.5 8.5 0 0 1 0 12l-1-1a7 7 0 0 0 0-10z",search:"M10.5 4a6.5 6.5 0 0 1 5.2 10.4l4.3 4.3-1.3 1.3-4.3-4.3A6.5 6.5 0 1 1 10.5 4zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z"};function z(a){let t=document.createElementNS("http://www.w3.org/2000/svg","svg"),i=document.createElementNS("http://www.w3.org/2000/svg","path");return t.setAttribute("viewBox","0 0 24 24"),t.setAttribute("aria-hidden","true"),i.setAttribute("d",ti[a]),i.setAttribute("fill-rule","evenodd"),t.append(i),t}function ft(a,t){let i=h("button",{class:"heart"}),e=!1,r=s=>{i.firstChild&&s===e||(e=s,i.replaceChildren(z(s?"heart":"hollow")),i.setAttribute("aria-pressed",String(s)),i.setAttribute("aria-label",a[s?1:0]),i.title=a[s?1:0])};return i.addEventListener("click",s=>{s.stopPropagation(),r(!e),t(e)}),r(!1),{root:i,set:r}}function pe(a,t,i){let e=h("input",{type:"range",min:"0",max:"100",step:"1","aria-label":a}),r=0,s=()=>e.style.setProperty("--at",`${100*Number(e.value)/Number(e.max||100)}%`);return e.addEventListener("input",()=>{r=Date.now(),s(),t(Number(e.value))}),e.addEventListener("change",()=>{r=Date.now(),i(Number(e.value))}),{root:e,follow(n,o){Date.now()-r<1200||(e.max=String(o),e.value=String(n),s())}}}function Ae(a,t){let i=0,e=null,r=()=>{if(i=0,e){let{v:s}=e;e=null,t(s),i=window.setTimeout(r,a)}};return s=>{e={v:s},i||r()}}var Re=a=>/^[^:/]+:\/\/(playlist|track)\//.exec(a)?.[1]??"album",Pe=class{constructor(t,i,e){this.hass=t;this.news=i;this.failed=e;c(this,"state",null);c(this,"stop",null);c(this,"ahead",[]);c(this,"closed",!1);t.connection.subscribeMessage(r=>{this.ahead=[...this.ahead.slice(-19),r.now-Date.now()/1e3],this.state=r,i(r)},{type:"kayato/subscribe"}).then(r=>{this.closed?r():this.stop=r},()=>e(""))}now(){return Date.now()/1e3+(this.ahead.length?Math.max(...this.ahead):0)}place(){let t=this.state;if(!t)return 0;let i=t.runs?t.at+Math.max(0,this.now()-t.stamp):t.at;return t.hold===null?i:Math.min(i,t.hold)}do(t,i){this.hass.connection.sendMessagePromise({type:"kayato/do",what:t,...i===void 0?{}:{value:i}}).catch(e=>this.failed(e?.message??""))}search(t,i){return this.hass.connection.sendMessagePromise({type:"kayato/search",words:t,kind:i})}favorites(){return this.hass.connection.sendMessagePromise({type:"kayato/favorites"})}favor(t,i){this.do("favorite",{uri:t,on:i})}players(){return this.hass.connection.sendMessagePromise({type:"kayato/players"})}stand(t,i){return this.hass.connection.sendMessagePromise({type:"kayato/stand",library:t,favorites:i})}versions(t,i){let e=!1,r=null;return this.hass.connection.subscribeMessage(s=>{e||i(s)},{type:"kayato/versions",uri:t}).then(s=>{e?s():r=s},s=>this.failed(s?.message??"")),()=>{e=!0,r?.().catch(()=>{})}}logo(t){return this.hass.connection.sendMessagePromise({type:"kayato/logo",png:t})}close(){this.closed=!0,this.stop?.().catch(()=>{})}};var xe=["plain","marble","splatter","halves","rays","rings"],mt=["Black","White","Clear","Grey","Red","Orange","Yellow","Gold","Green","Turquoise","Blue","Purple","Pink","Brown"],Qe={Black:"#0c0c0d",White:"#eeeeea",Clear:"#9ba0a2",Grey:"#84868a",Red:"#c6161c",Orange:"#f07014",Yellow:"#f6d420",Gold:"#c49634",Green:"#1a8a42",Turquoise:"#1ca8b0",Blue:"#1c54be",Purple:"#64268e",Pink:"#f484b0",Brown:"#603822"};function ye(a){let t=a.inks.map(([e,r,s,n])=>`rgb(${[e,r,s].map(o=>Math.round(o*(.45+.55*n))).join(" ")})`),i=t.length;if(a.look==="picture"||!i)return"conic-gradient(#c8452e, #e8b23a, #2b7a4b, #2f62a8, #c8452e)";if(a.look==="halves"||a.look==="rays"){let e=a.look==="halves"?i:i*3;return`conic-gradient(${Array.from({length:e},(r,s)=>`${t[s%i]} ${s*360/e}deg ${(s+1)*360/e}deg`).join(",")})`}return a.look==="rings"?`radial-gradient(${[...t].reverse().map((e,r)=>`${e} ${r*70/i}% ${(r+1)*70/i}%`).join(",")})`:a.look==="splatter"?`${Array.from({length:26},(e,r)=>{let s=24+21*Math.sqrt(r*7%26/26),n=r*2.39996;return`radial-gradient(circle at ${(50+s*Math.cos(n)).toFixed(1)}% ${(50+s*Math.sin(n)).toFixed(1)}%, ${t[a.base+r%Math.max(1,i-a.base)]??t[0]} 0 ${1.2+r%3*.5}%, transparent ${2+r%3*.5}%)`}).join(",")}, ${t[0]}`:i>1?`radial-gradient(circle at 30% 35%, ${t[1]} 0, transparent 45%), radial-gradient(circle at 70% 72%, ${t[i-1]} 0, transparent 40%), ${t[0]}`:t[0]}var ne=1024,gt=`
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
}`;var Le=[1040,160],fe=[432,66],ii=[564,22,224,37];function ze(a,t){let i=document.createElement("canvas");i.width=a,i.height=t;let e=i.getContext("2d");return e.imageSmoothingQuality="high",[i,e]}async function bt(a){let t=URL.createObjectURL(a);try{let i=new Image;i.src=t,await i.decode();let e=i.naturalWidth||Le[0],r=i.naturalHeight||Le[1],s=Math.min(Le[0]/e,Le[1]/r,a.type.includes("svg")?1/0:1),[n,o]=ze(Math.max(1,Math.round(e*s)),Math.max(1,Math.round(r*s)));return o.drawImage(i,0,0,n.width,n.height),n.toDataURL("image/png").split(",")[1]}finally{URL.revokeObjectURL(t)}}function vt(a){let[t,i]=ze(fe[0],fe[1]),e=Math.min(fe[0]/a.width,fe[1]/a.height),r=a.width*e,s=a.height*e;return i.drawImage(a,(fe[0]-r)/2,(fe[1]-s)/2,r,s),t}function xt(a,t){let[i,e]=ze(a.width,a.height),[r,s,n,o]=ii,l=Math.min(n/t.width,o/t.height),d=Math.max(1,Math.round(t.width*l)),u=Math.max(1,Math.round(t.height*l)),[m,p]=ze(d,u);p.drawImage(t,0,0,d,u);let v=p.getImageData(0,0,d,u),f=v.data,b=[f[0],f[1],f[2]];if(f.every((g,y)=>y%4!==3||g>250))for(let g=0;g<f.length;g+=4)f[g+3]=Math.min(255,(Math.abs(f[g]-b[0])+Math.abs(f[g+1]-b[1])+Math.abs(f[g+2]-b[2]))*1.2);return p.putImageData(v,0,0),e.drawImage(a,0,0),e.clearRect(r,s,n,o),e.drawImage(m,r,Math.round(s+(o-u)/2)),i}var Ce=class{constructor(t,i,e,r){this.link=t;this.t=i;this.say=e;this.known=r;c(this,"dialog",h("dialog"));c(this,"names",new Map);c(this,"asked",0);c(this,"hearts",!1);c(this,"kind","album");c(this,"leave",null);c(this,"again",null);c(this,"mix",{look:"plain",first:"Red",second:"White",through:!1});this.dialog.addEventListener("close",()=>this.end()),this.dialog.addEventListener("click",s=>{s.target===this.dialog&&this.dialog.close()}),this.players()}close(){this.end(),this.dialog.open&&this.dialog.close()}follow(t){this.dialog.open&&this.again?.(t)}player(t){return t.player?this.names.get(t.player)??t.player.replace("media_player.",""):this.t("none")}end(){this.leave?.(),this.leave=this.again=null,this.asked++}show(t,...i){let e=w(h("button",{class:"shut","aria-label":this.t("close")},"\u2715"),()=>this.dialog.close());this.dialog.replaceChildren(h("header",{},h("h2",{},t),e),...i.filter(r=>!!r)),this.dialog.open||this.dialog.showModal()}async players(){let t=await this.link.players().catch(()=>null);return t&&(this.names=new Map(t.map(i=>[i.id,i.name])),this.known()),t}async speakers(){let t=await this.players();if(!t){this.say(this.t("off_line"));return}this.end(),this.show(this.t("none"),h("div",{class:"list"},...t.map(i=>{let e=w(h("button",{"aria-current":String(i.id===this.link.state?.player)},i.name),()=>{this.link.do("player",i.id),this.dialog.close()});return e.disabled=!i.there,e})))}menu(){let t=this.link.state;if(!t){this.say(this.t("off_line"));return}if(!t.record||!t.groove){this.choose();return}let i=t.record,e=(l,d)=>()=>{this.link.do(l,d),this.dialog.close()},r=t.side>>1,s=i.sides>2?Array.from({length:Math.ceil(i.sides/2)},(l,d)=>d).filter(l=>l!==r):[],n=i.pages[0]??i.image,o=this.heart(l=>this.link.favor(i.uri,l));o.set(i.favorite),this.end(),this.show(i.name,h("div",{class:"record"},n&&w(h("button",{class:"look","aria-label":this.t("look")},h("img",{src:n,alt:""})),()=>this.pages(i.name,i.pages,i.discogs)),h("div",{},h("p",{},i.artist),h("p",{class:"dim"},`${this.t("side")} ${Se[t.side%26]} \xB7 ${i.rpm>40?45:"33\u2153"} \xB7 ${ue(t.groove.secs)}`),i.dye&&h("p",{class:"dim"},i.dye)),o.root),h("div",{class:"acts"},(t.side^1)<i.sides&&w(h("button",{},this.t("turn")),e("turn")),...s.map(l=>w(h("button",{},`${this.t("record")} ${l+1}`),e("side",l*2))),w(h("button",{},this.t("off")),e("off")),Re(i.uri)==="album"&&w(h("button",{},this.t("pressing")),()=>this.versions(i.uri,i.name)),w(h("button",{},this.t("colour")),()=>this.dye()),w(h("button",{class:"main"},this.t("other")),()=>this.choose())),h("div",{class:"list"},...t.groove.cuts.map((l,d)=>{let u=this.heart(m=>this.link.favor(l.uri,m));return u.set(l.favorite),h("div",{class:"title"},w(h("button",{"aria-current":String(t.phase==="play"&&t.cut===d)},h("span",{},`${d+1}  ${l.title}`),h("span",{class:"dim"},ue(l.secs))),e("title",d?l.at:0)),u.root)})))}choose(t=this.hearts){let i=h("input",{type:"search",autocomplete:"off"}),e=h("p",{class:"dim"}),r=h("div",{class:"grid"}),s=h("div",{class:"acts"}),n=h("div",{class:"acts"}),o=0,l=null,d=this.link.state?.favorites,u=(f,b,g)=>w(h("button",{"aria-pressed":String(f)},b),g),m=(f,b)=>{let g=this.heart(E=>this.link.favor(f.uri,E));g.set(b);let y=f.image?h("img",{src:f.image,alt:"",loading:"lazy"}):h("div",{class:"blank"});return h("div",{class:"tile"},w(h("button",{class:"album",title:[f.name,f.artist].filter(Boolean).join(" \xB7 ")},y,h("b",{},f.name),h("span",{class:"dim"},[f.artist,f.year].filter(Boolean).join(" \xB7 "))),()=>{this.link.do("put",f.uri),this.dialog.close()}),g.root,this.hearts&&l?.by==="hand"&&!i.value.trim()&&h("div",{class:"moves"},...[["\u25C0","forward",-1],["\u25B6","backward",1]].map(([E,S,T])=>w(h("button",{"aria-label":this.t(S),title:this.t(S)},E),()=>this.link.do("favorite_move",{uri:f.uri,by:T})))))},p=async()=>{let f=i.value.trim(),b=++this.asked,g=this.kind;r.firstChild||(e.textContent=this.t("loading"));let y=await this.link.favorites().catch(()=>null),E=new Set(y?.list.map(T=>T.uri));l=y;let S;if(this.hearts?S=y&&y.list.filter(T=>T.kind===g&&`${T.name} ${T.artist}`.toLowerCase().includes(f.toLowerCase())):S=await this.link.search(f,g).catch(T=>(b===this.asked&&(e.textContent=T?.message??this.t("off_line")),null)),b===this.asked){if(!S){this.hearts&&(e.textContent=this.t("off_line"));return}e.textContent=S.length?f||this.hearts?"":this.t("library"):this.t(this.hearts&&!f?"no_favorites":"nothing"),n.hidden=!this.hearts||S.length<2,n.replaceChildren(...["hand","up","down"].map(T=>u(l?.by===T,this.t(`by_${T}`),()=>this.link.do("favorites_by",T)))),r.replaceChildren(...S.map(T=>m(T,E.has(T.uri))))}},v=()=>{let f=(g,y)=>()=>{this.hearts=g,this.kind=y,r.replaceChildren(),n.hidden=!0,v(),p()};s.replaceChildren(u(this.hearts,`\u2665 ${this.t("favorites")}`,f(!this.hearts,this.kind)),...["album","playlist","track"].map(g=>u(this.kind===g,this.t(`k_${g}`),f(this.hearts,g))));let b=this.t(this.hearts?"search_favorites":`find_${this.kind}`);i.placeholder=b,i.setAttribute("aria-label",b)};i.addEventListener("input",()=>{clearTimeout(o),o=window.setTimeout(p,this.hearts?120:450)}),i.addEventListener("keydown",f=>{f.stopPropagation(),f.key==="Enter"&&(clearTimeout(o),p())}),this.end(),this.hearts=t,n.hidden=!0,v(),this.show(this.t("choose"),s,i,n,e,r),matchMedia("(hover: hover)").matches&&i.focus(),p(),this.again=f=>{this.hearts&&f.favorites!==d&&p(),d=f.favorites}}heart(t){return ft([this.t("favor"),this.t("unfavor")],t)}versions(t,i){let e=h("p",{class:"dim",role:"status"},this.t("versions_busy")),r=h("div",{class:"grid versions"}),s=h("input",{type:"checkbox"}),n=h("label",{class:"only"},s,this.t("coloured_only")),o=h("p",{class:"dim"}),l=null;n.hidden=!0;let d=()=>{if(!l)return;let u=l,m=u.list.some(f=>f.dye),p=u.list.filter(f=>!s.checked||f.dye);e.textContent=u.end?u.short?this.t("versions_short"):u.list.length?`${u.list.length} ${this.t("versions")}`:this.t("versions_none"):this.t("versions_busy"),n.hidden=!m,o.replaceChildren(...u.list.some(f=>/^\d+$/.test(f.id))?[h("a",{href:"https://www.discogs.com",target:"_blank",rel:"noopener"},"Data provided by Discogs")]:[]);let v=(f,b,g,y=null)=>{let E=y&&h("i",{class:"spot"});return E&&(E.style.background=ye(y)),w(h("button",{class:"album","aria-current":String(f===u.pick)},h("div",{class:"pic"},g?h("img",{src:g,alt:"",loading:"lazy"}):h("div",{class:"blank"}),E),h("span",{},b)),()=>{this.link.do("version",{uri:t,id:f}),this.dialog.close(),this.say(this.t(f?"pick_comes":"pick_auto"))})};r.replaceChildren(...s.checked?[]:[v("",this.t("auto"),u.auto??u.own),v("own",this.t("own_cover"),u.own)],...p.map(f=>v(f.id,f.fits?f.note:`${this.t("front_only")} \xB7 ${f.note}`,f.image,f.dye)))};s.addEventListener("change",d),this.end(),this.show(`${this.t("pressing")} \xB7 ${i}`,e,n,r,o),this.leave=this.link.versions(t,u=>{l=u,d()})}dye(){let t=i=>{let e=i.record;if(!e){this.dialog.close();return}let r=this.mix,s=m=>{m&&(this.mix={...r,...m}),this.link.do("dye",{uri:e.uri,mix:m?this.mix:null})},n=e.own_dye&&e.dye==="Black",o=(m,p,v)=>w(h("button",{"aria-pressed":String(m)},this.t(p)),v),l=m=>h("div",{class:"swatches",role:"group","aria-label":this.t(m)},...mt.map(p=>{let v=w(h("button",{"aria-pressed":String(e.own_dye&&r[m]===p),title:this.t(`c_${p}`),"aria-label":this.t(`c_${p}`)}),()=>s(m==="second"&&r.look==="plain"?{second:p,look:"splatter"}:{[m]:p}));return v.style.background=Qe[p],v})),d=h("i",{class:"spot now"});d.style.background=e.ink?ye(e.ink):Qe.Black;let u=this.dialog.scrollTop;this.show(this.t("colour"),h("p",{class:"row-now"},d,e.ink?e.dye:this.t("black_vinyl")),h("div",{class:"acts"},o(!e.own_dye,"as_pressing",()=>s(null)),o(n,"black",()=>s({look:"plain",first:"Black",through:!1})),o(r.through&&e.own_dye,"through",()=>s({through:!r.through}))),h("div",{class:"acts"},...xe.map(m=>o(e.own_dye&&!n&&r.look===m,`l_${m}`,()=>s({look:m,...r.first==="Black"&&m==="plain"?{first:"Red"}:{}})))),h("p",{class:"dim"},this.t("first")),l("first"),h("p",{class:"dim"},this.t("second")),l("second")),this.dialog.scrollTop=u};this.end(),this.link.state?.record&&(t(this.link.state),this.again=t)}pages(t,i,e=""){let r=0,s=h("img",{alt:t}),n=h("span",{class:"dim"}),o=l=>()=>{r=(r+l+i.length)%i.length,s.src=i[r],n.textContent=`${r+1} / ${i.length}`};i.length&&(o(0)(),this.end(),this.show(t,w(h("div",{class:"page"},s),o(1)),i.length>1&&h("div",{class:"acts mid"},w(h("button",{"aria-label":this.t("back")},"\u25C0"),o(-1)),n,w(h("button",{"aria-label":this.t("next")},"\u25B6"),o(1))),!!e&&h("p",{},h("a",{href:`https://www.discogs.com/release/${encodeURIComponent(e)}`,target:"_blank",rel:"noopener"},"Data provided by Discogs"))))}sleeve(t){this.pages(t.name,t.pages,t.discogs)}settings(){let t=i=>{let e=h("input",{type:"file",accept:"image/png,image/webp,image/svg+xml,image/jpeg",hidden:""}),r=h("input",{type:"checkbox"});r.checked=i.print,r.addEventListener("change",()=>this.link.do("print",r.checked));let s=n=>{this.link.logo(n).catch(o=>this.say(o?.message??this.t("off_line")))};e.addEventListener("change",()=>{let n=e.files?.[0];n&&bt(n).then(s,()=>this.say(this.t("no_picture")))}),this.show(this.t("settings"),h("h3",{},this.t("logo")),h("div",{class:"logo-now"},h("img",{src:i.logo??`${new URL(".",import.meta.url).pathname}badge.png`,alt:""})),h("div",{class:"acts"},w(h("button",{class:"main"},this.t("logo_choose")),()=>e.click()),!!i.logo&&w(h("button",{},this.t("logo_reset")),()=>s(null)),e),h("p",{class:"dim"},this.t("logo_help")),h("h3",{},this.t("label")),h("label",{class:"only"},r,this.t("print")),h("h3",{},this.t("pressing")),h("p",{class:"dim"},this.t("key_help")))};if(this.end(),!this.link.state){this.say(this.t("off_line"));return}t(this.link.state),this.again=t}};var yt={choose:"Choose a record",search:"Album or artist",nothing:"Nothing found.",library:"From your library",turn:"Turn over",off:"Take off",other:"Choose another record",record:"Record",side:"Side",player:"Plays on",none:"Choose speakers",figures:"Figures",heard:"I hear it now",heard_help:"Tap when the music really begins. The next start is then right by your ear.",ear:"Correction by ear",reset:"Reset",delay:"Needle to sound",delay_help:"0 means: exactly where the groove begins",lead:"Told ahead by",sound:"Player",pictures:"Pictures",size:"Resolution",close:"Close",s_off:"silent",s_asked:"has been asked",s_on:"sounds",s_failed:"does not answer",no_sound:"The player does not sound.",no_load:"Music Assistant could not load this side.",taken:"Something else plays on these speakers. The arm goes back.",one_side:"There is nothing on the other side.",no_record:"There is no record on the platter.",no_webgl:"This browser cannot draw the turntable: it needs WebGL 2.",off_line:"KAYATO does not answer. Is the integration set up?",no_player:"Choose speakers first.",volume:"Volume",loading:"Searching\u2026",menu:"Record",look:"Look at the sleeve",pressing:"Pressing",colour:"Vinyl colour",versions:"pressings",versions_busy:"Looking for pressings\u2026",versions_short:"Not every catalogue has answered. Open this again in a moment.",versions_none:"No other pressing was found.",coloured_only:"Coloured only",auto:"Chosen automatically",own_cover:"Cover of the music service",front_only:"Front only",pick_comes:"Your pressing is being fetched.",pick_auto:"The pressing is chosen automatically again.",as_pressing:"As the pressing",black:"Black",through:"Translucent",black_vinyl:"Black vinyl",first:"Colour",second:"Second colour",l_plain:"One colour",l_marble:"Marbled",l_splatter:"Splatter",l_halves:"Halves",l_rays:"Starburst",l_rings:"Ring",c_Black:"Black",c_White:"White",c_Clear:"Clear",c_Grey:"Grey",c_Red:"Red",c_Orange:"Orange",c_Yellow:"Yellow",c_Gold:"Gold",c_Green:"Green",c_Turquoise:"Turquoise",c_Blue:"Blue",c_Purple:"Purple",c_Pink:"Pink",c_Brown:"Brown",settings:"Settings",logo:"Logo on the units",logo_choose:"Choose your own logo\u2026",logo_reset:"KAYATO logo",logo_help:"PNG, WebP, SVG or JPEG, best 1040 \xD7 160 pixels with a clear ground. It appears on all cards.",no_picture:"This picture cannot be read.",label:"Label",print:"Print the album's name on it",key_help:"With your own free key for Discogs many more pressings and colours are found. Enter it under Settings, Devices & services, KAYATO, Configure.",start:"Start",stop:"Stop",previous:"Back",next:"Next",back:"Back",lift:"Arm lift",lid:"Cover up",speed_33:"33\u2153",speed_45:"45",tonearm:"Tonearm",choose_short:"Records",stand:"Record stand",stand_empty:"The stand is empty. Put a record on.",leaf_through:"Flip through",view:"Stand or carousel",put_on:"Put on",picture:"Picture",full:"Full screen",small:"Leave full screen",favorites:"Favorites",favor:"Add to the favorites",unfavor:"Remove from the favorites",only_favorites:"Only favorites",no_favorites:"No favorites here yet: the heart beside a record adds it.",search_favorites:"Search in the favorites",by_hand:"My order",by_up:"A \u2013 Z",by_down:"Z \u2013 A",forward:"Further to the front",backward:"Further to the back",k_album:"Albums",k_playlist:"Playlists",k_track:"Songs",find_album:"Search for an album or an artist",find_playlist:"Search for a playlist",find_track:"Search for a song"},ri={choose:"Platte ausw\xE4hlen",search:"Album oder Interpret",nothing:"Nichts gefunden.",library:"Aus deiner Bibliothek",turn:"Umdrehen",off:"Abnehmen",other:"Andere Platte ausw\xE4hlen",record:"Platte",side:"Seite",player:"Spielt auf",none:"Lautsprecher w\xE4hlen",figures:"Messwerte",heard:"Jetzt h\xF6re ich es",heard_help:"Tippe, wenn die Musik wirklich beginnt. Der n\xE4chste Start stimmt dann nach deinem Geh\xF6r.",ear:"Korrektur nach Geh\xF6r",reset:"Zur\xFCcksetzen",delay:"Nadel bis Ton",delay_help:"0 hei\xDFt: genau dort, wo die Rille beginnt",lead:"Vorlauf",sound:"Player",pictures:"Bilder",size:"Aufl\xF6sung",close:"Schlie\xDFen",s_off:"still",s_asked:"ist beauftragt",s_on:"spielt",s_failed:"antwortet nicht",no_sound:"Der Player gibt keinen Ton.",no_load:"Music Assistant konnte diese Seite nicht laden.",taken:"Auf diesen Lautsprechern l\xE4uft etwas anderes. Der Arm geht zur\xFCck.",one_side:"Auf der anderen Seite ist nichts.",no_record:"Es liegt keine Platte auf.",no_webgl:"Dieser Browser kann den Plattenspieler nicht zeichnen: Er braucht WebGL 2.",off_line:"KAYATO antwortet nicht. Ist die Integration eingerichtet?",no_player:"W\xE4hle zuerst die Lautsprecher.",volume:"Lautst\xE4rke",loading:"Suche l\xE4uft\u2026",menu:"Platte",look:"H\xFClle ansehen",pressing:"Pressung",colour:"Vinylfarbe",versions:"Pressungen",versions_busy:"Suche Pressungen\u2026",versions_short:"Nicht jeder Katalog hat geantwortet. \xD6ffne das gleich noch einmal.",versions_none:"Es wurde keine andere Pressung gefunden.",coloured_only:"Nur farbige",auto:"Automatisch gew\xE4hlt",own_cover:"Cover des Musikdienstes",front_only:"Nur Vorderseite",pick_comes:"Deine Pressung wird geholt.",pick_auto:"Die Pressung wird wieder automatisch gew\xE4hlt.",as_pressing:"Wie die Pressung",black:"Schwarz",through:"Durchscheinend",black_vinyl:"Schwarzes Vinyl",first:"Farbe",second:"Zweite Farbe",l_plain:"Eine Farbe",l_marble:"Marmoriert",l_splatter:"Splatter",l_halves:"H\xE4lften",l_rays:"Strahlen",l_rings:"Ring",c_Black:"Schwarz",c_White:"Wei\xDF",c_Clear:"Klar",c_Grey:"Grau",c_Red:"Rot",c_Orange:"Orange",c_Yellow:"Gelb",c_Gold:"Gold",c_Green:"Gr\xFCn",c_Turquoise:"T\xFCrkis",c_Blue:"Blau",c_Purple:"Lila",c_Pink:"Rosa",c_Brown:"Braun",settings:"Einstellungen",logo:"Logo auf den Ger\xE4ten",logo_choose:"Eigenes Logo w\xE4hlen\u2026",logo_reset:"KAYATO-Logo",logo_help:"PNG, WebP, SVG oder JPEG, am besten 1040 \xD7 160 Pixel mit durchsichtigem Grund. Es erscheint auf allen Karten.",no_picture:"Dieses Bild l\xE4sst sich nicht lesen.",label:"Etikett",print:"Den Namen des Albums aufdrucken",key_help:"Mit deinem eigenen, kostenlosen Schl\xFCssel f\xFCr Discogs werden viel mehr Pressungen und Farben gefunden. Trage ihn unter Einstellungen, Ger\xE4te & Dienste, KAYATO, Konfigurieren ein.",start:"Start",stop:"Stopp",previous:"Zur\xFCck",next:"Weiter",back:"Zur\xFCck",lift:"Tonarmlift",lid:"Haube auf",speed_33:"33\u2153",speed_45:"45",tonearm:"Tonarm",choose_short:"Platten",stand:"Plattenst\xE4nder",stand_empty:"Der St\xE4nder ist leer. Lege eine Platte auf.",leaf_through:"Bl\xE4ttern",view:"St\xE4nder oder Karussell",put_on:"Auflegen",picture:"Bild",full:"Vollbild",small:"Vollbild verlassen",favorites:"Favoriten",favor:"Zu den Favoriten",unfavor:"Aus den Favoriten entfernen",only_favorites:"Nur Favoriten",no_favorites:"Hier sind noch keine Favoriten: Das Herz neben einer Platte f\xFCgt sie hinzu.",search_favorites:"In den Favoriten suchen",by_hand:"Meine Reihenfolge",by_up:"A \u2013 Z",by_down:"Z \u2013 A",forward:"Weiter nach vorn",backward:"Weiter nach hinten",k_album:"Alben",k_playlist:"Playlists",k_track:"Lieder",find_album:"Album oder K\xFCnstler suchen",find_playlist:"Playlist suchen",find_track:"Lied suchen"},wt=(a,t)=>(a?.startsWith("de")?ri:yt)[t],kt=a=>a in yt;var _t=`:host { display: block; }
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
.note { position: absolute; z-index: 960; left: 50%; bottom: 60px; transform: translateX(-50%); max-width: 90%; padding: 10px 16px; border-radius: 8px; background: rgba(20, 20, 20, .92); color: #f2ead8; opacity: 0; pointer-events: none; transition: opacity .2s; }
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

[hidden] { display: none !important; }
.heart { display: grid; place-items: center; flex: none; width: 42px; height: 42px; padding: 0; background: none; color: var(--secondary-text-color); }
.heart[aria-pressed='true'], .only-hearts[aria-pressed='true'] { color: #e2574c; }
.record { position: relative; }
.record .heart { margin-left: auto; }
.tile { position: relative; min-width: 0; }
.tile .album { width: 100%; }
.tile .heart { position: absolute; top: 4px; right: 4px; width: 38px; height: 38px; border-radius: 50%; background: rgba(0, 0, 0, .55); color: #fff; }
.tile .heart[aria-pressed='true'] { color: #ff6a5e; }
.moves { display: flex; gap: 6px; margin-top: 4px; }
.moves button { flex: 1; min-height: 34px; padding: 4px; text-align: center; }
.title { display: flex; align-items: center; gap: 4px; }
.title > button:first-child { flex: 1; min-width: 0; }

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
.now .heart { margin: 0 -8px; }
.keys { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-top: 8px; }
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
@container (max-width: 400px) { .keys:not(.first) { grid-template-columns: repeat(3, 1fr); } .key.choose span { display: none; } .key.choose { width: 52px; } .disc { width: 68px; height: 68px; } }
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
@container (max-width: 420px) { .caption { flex-wrap: wrap; } .caption > div { flex: 1 0 100%; } .caption button:not(.heart) { flex: 1; } }
.caption .heart, .list .heart { display: grid; padding: 0; border: 0; background: none; }
.stand { position: relative; }
.fill { position: absolute; z-index: 950; top: 6px; right: 6px; width: 44px; height: 44px; border-radius: 50%; background: rgba(0, 0, 0, .35); }
.stand.full { display: flex; flex-direction: column; position: fixed; inset: 0; width: 100%; height: 100dvh; max-width: none; max-height: none; margin: 0; border: 0; border-radius: 0; box-sizing: border-box; padding: env(safe-area-inset-top) env(safe-area-inset-right) max(12px, env(safe-area-inset-bottom)) env(safe-area-inset-left); overscroll-behavior: contain; }
.full .scene { flex: 1; min-height: 0; touch-action: none; }
.full .caption, .full .tools { width: 100%; max-width: 760px; margin: 0 auto; box-sizing: border-box; }
.full .caption b { font-size: 1.3rem; }
.full .fill { top: calc(10px + env(safe-area-inset-top)); right: calc(10px + env(safe-area-inset-right)); width: 48px; height: 48px; }
.full .scene:focus-visible { outline: none; }
`;var Mt="0.4.0",oe=new URL(".",import.meta.url).pathname.replace(/\/$/,""),Et=!1;function ai(){Et||(Et=!0,new FontFace("KAYATO Print",`url(${oe}/Michroma.ttf)`).load().then(a=>document.fonts.add(a),()=>{}))}var Q=class extends HTMLElement{constructor(){super(...arguments);c(this,"config",{});c(this,"ha",null);c(this,"link",null);c(this,"windows",null);c(this,"note",h("div",{class:"note",role:"status"}));c(this,"said",0);c(this,"hush",0);c(this,"box",this.attachShadow({mode:"open"}))}shut(){}setConfig(i){let e=JSON.stringify(i)!==JSON.stringify(this.config);this.config=i,e&&this.link&&(this.stop(),this.start())}getGridOptions(){return{columns:"full",min_columns:6}}set hass(i){let e=this.ha?.connection!==i.connection;this.ha=i,this.isConnected&&e&&(this.stop(),this.start())}connectedCallback(){this.ha&&!this.link&&this.start()}disconnectedCallback(){this.stop()}t(i){return wt(this.ha?.locale?.language??this.ha?.language,i)}get tongue(){return this.ha?.locale?.language}start(){if(!this.ha)return;ai();let i=this.link=new Pe(this.ha,e=>this.news(e),e=>this.say(e||this.t("off_line")));this.windows=new Ce(i,e=>this.t(e),e=>this.say(e),()=>{this.link?.state&&this.show(this.link.state)}),this.box.replaceChildren(h("style",{},_t),h("ha-card",{},this.open(i,this.windows),this.note),this.windows.dialog)}stop(){clearTimeout(this.hush),this.shut(),this.windows?.close(),this.link?.close(),this.link=this.windows=null}news(i){this.show(i),this.windows?.follow(i),i.note&&i.note_at>this.said&&(this.said=i.note_at,this.link.now()-i.note_at<8&&kt(i.note)&&this.say(this.t(i.note)))}say(i){this.note.textContent=i,this.note.classList.add("on"),clearTimeout(this.hush),this.hush=window.setTimeout(()=>this.note.classList.remove("on"),5e3)}};var Fe=class extends Q{constructor(){super(...arguments);c(this,"parts",{});c(this,"level",pe("",()=>{},()=>{}));c(this,"tick",0);c(this,"mark");c(this,"held",null)}static getStubConfig(){return{}}static getConfigForm(){return{schema:["logo","keys","volume"].map(i=>({name:i,default:!0,selector:{boolean:{}}}))}}getCardSize(){return 5}getGridOptions(){return{columns:12,min_columns:6}}open(i,e){let r=this.parts={},s=this.config,n=(d,u,m,p,v=!1)=>r[d]=w(h("button",{class:`key ${d}`,"aria-label":this.t(m),title:this.t(m)},v&&h("i",{class:"lamp"}),u&&z(u),h("span",{},this.t(m))),p),o=()=>i.state;this.mark=e.heart(d=>{let u=o()?.record;u&&i.favor(u.uri,d)});let l=Ae(150,d=>i.do("volume",d/100));return this.level=pe(this.t("volume"),l,l),r.logo=h("img",{class:"logo",alt:"KAYATO"}),r.disc=w(h("button",{class:"disc","aria-label":this.t("menu"),title:this.t("menu")},h("div",{class:"vinyl"},h("img",{alt:""}))),()=>e.menu()),r.title=h("b",{}),r.who=h("span",{}),r.side=h("span",{class:"print"}),r.where=w(h("button",{class:"where",title:this.t("player")},z("speaker"),h("span",{})),()=>void e.speakers()),r.groove=this.groove(i),r.now=h("span",{}),r.end=h("span",{}),this.tick=window.setInterval(()=>this.needle(),500),h("div",{class:"panel"},s.logo!==!1&&h("div",{class:"head"},r.logo,h("span",{class:"print"},"PL-333"),w(h("button",{class:"gear","aria-label":this.t("settings"),title:this.t("settings")},z("gear")),()=>e.settings())),h("div",{class:"now"},r.disc,w(h("button",{class:"words"},r.title,r.who,r.side),()=>e.menu()),this.mark.root,n("choose","search","choose_short",()=>e.choose(!1))),h("div",{class:"track"},r.now,r.groove,r.end),h("div",{class:"keys first"},n("back","back","previous",()=>i.do("step",-1)),n("start","play","start",()=>i.do("start"),!0),n("next","next","next",()=>i.do("step",1)),n("cue","lift","lift",()=>i.do("cue",!o()?.cue_up),!0)),s.keys!==!1&&h("div",{class:"keys"},n("slow",null,"speed_33",()=>i.do("fast",!1),!0),n("fast",null,"speed_45",()=>i.do("fast",!0),!0),n("turn","turn","turn",()=>i.do("turn")),n("lid","lid","lid",()=>i.do("lid",!o()?.lid),!0),n("off","off","off",()=>i.do("off")),n("favorites","heart","favorites",()=>e.choose(!0))),s.volume!==!1&&h("div",{class:"out"},r.where,h("label",{class:"level"},this.level.root),r.level=h("output",{class:"print"})))}shut(){clearInterval(this.tick),this.held=null}groove(i){let e=h("div",{class:"groove",role:"slider",tabindex:"0","aria-label":this.t("tonearm"),"aria-valuemin":"0"},h("div",{class:"line"}),h("i",{class:"needle"}),h("span",{class:"hint"})),r=n=>{let o=e.getBoundingClientRect(),l=i.state?.groove?.secs??0;return Math.min(1,Math.max(0,(n.clientX-o.left-10)/Math.max(1,o.width-20)))*l},s=n=>{let o=i.state?.groove;return o?.cuts.find((l,d)=>d>0&&Math.abs(l.at-n)<o.secs*.015)?.at??n};return e.addEventListener("pointerdown",n=>{!i.state?.groove||n.button||(e.setPointerCapture(n.pointerId),this.held=s(r(n)),this.needle())}),e.addEventListener("pointermove",n=>{this.held!==null&&(this.held=s(r(n)),this.needle())}),e.addEventListener("pointerup",()=>{this.held!==null&&i.do("title",this.held<2?0:this.held),this.held=null}),e.addEventListener("pointercancel",()=>{this.held=null,this.needle()}),e.addEventListener("keydown",n=>{(n.key==="ArrowRight"||n.key==="ArrowLeft")&&(n.preventDefault(),i.do("step",n.key==="ArrowRight"?1:-1))}),e}needle(){let i=this.link?.state,e=this.parts.groove;if(!e||!i)return;let r=i.groove,s=!r||i.phase!=="play"&&i.phase!=="lead"&&i.phase!=="hand"&&this.held===null,n=this.held??(s?0:this.link.place());if(e.classList.toggle("off",s),e.classList.toggle("held",this.held!==null),e.style.setProperty("--at",String(r?Math.min(1,n/r.secs):0)),this.parts.now.textContent=r?ue(n):"\u2013:\u2013\u2013",this.parts.end.textContent=r?ue(r.secs):"\u2013:\u2013\u2013",e.setAttribute("aria-valuemax",String(Math.round(r?.secs??0))),e.setAttribute("aria-valuenow",String(Math.round(n))),this.held!==null&&r){let o=r.cuts.reduce((l,d,u)=>d.at<=this.held+.01?u:l,0);e.querySelector(".hint").textContent=`${o+1}  ${r.cuts[o].title}`}}show(i){let e=this.parts,r=i.record,s=i.phase==="play"||i.phase==="lead"?i.groove?.cuts[i.cut]:null,n=(b,g)=>{e[b]?.classList.toggle("on",g),b!=="back"&&e[b]?.setAttribute("aria-pressed",String(g))},o=i.phase==="lead"||i.phase==="play"||i.phase==="hand"||i.motor&&i.phase==="rest",l=i.logo??`${oe}/badge.png`;e.logo.getAttribute("src")!==l&&e.logo.setAttribute("src",l),e.title.textContent=s?.title??r?.name??this.t("no_record"),e.who.textContent=r?s?`${r.artist} \xB7 ${r.name}`:r.artist:this.t("choose"),e.side.textContent=r?`${this.t("side")} ${Se[i.side%26]} \xB7 ${r.rpm>40?"45":"33\u2153"}`:"",this.mark.root.hidden=!r,this.mark.set(!!r?.favorite);let d=e.disc.querySelector("img"),u=e.disc.querySelector(".vinyl"),m=r?.ink?.look==="picture"?r.ink.faces?.[i.side%2]:null,p=m??r?.labels[i.side%2]??r?.pages[0]??r?.image??"";e.disc.classList.toggle("empty",!r),u.classList.toggle("picture",!!m),u.classList.toggle("single",r?.size===17),u.classList.toggle("turns",i.motor),u.style.animationDuration=i.fast?"1.333s":"1.8s",u.style.setProperty("--ink",r?.ink&&!m?ye(r.ink):"#0c0c0d"),d.getAttribute("src")!==p&&(p?d.setAttribute("src",p):d.removeAttribute("src"));let v=e.groove.querySelector(".line"),f=JSON.stringify(i.groove?.cuts.map(b=>b.at));v.dataset.marks!==f&&(v.dataset.marks=f??"",v.replaceChildren(...i.groove?.cuts.slice(1).map(b=>{let g=h("i");return g.style.left=`${100*b.at/i.groove.secs}%`,g})??[])),n("start",o),e.start.querySelector("svg").replaceWith(z(o?"stop":"play")),e.start.querySelector("span").textContent=this.t(o?"stop":"start"),n("cue",i.cue_up),n("slow",!i.fast),n("fast",i.fast),n("lid",i.lid);for(let b of["back","next","turn","off","start"])e[b]&&(e[b].disabled=!r&&!(b==="start"&&o));r&&e.turn&&(e.turn.disabled=(i.side^1)>=r.sides),e.where.querySelector("span").textContent=this.windows.player(i),this.level.follow(Math.round(i.volume*100),Math.round(i.limit*100)),e.level&&(e.level.textContent=String(Math.round(i.volume*100))),this.needle()}};var ni={stand:[1,13],carousel:[4,4]},Tt="kayato-covers-view",St=300,q=(a,t,i)=>Math.min(i,Math.max(t,a));function oi(a,t){if(a==="carousel"){let r=t*Math.PI/6;return{x:1.95*Math.sin(r),z:1.95*(Math.cos(r)-1),tilt:0,turn:r*180/Math.PI,light:q(1.1-Math.abs(t)*.25,.25,1),there:1}}let i=q(-t,0,1),e=i*i*(3-2*i);return{x:0,z:t>=0?-t*.085:-t*.05,tilt:9-e*74,turn:0,light:t>0?q(1-t*.045,.3,1):1-e*.35,there:q((1-i)*4,0,1)}}var De=class extends Q{constructor(){super(...arguments);c(this,"all",[]);c(this,"view","stand");c(this,"at",0);c(this,"to",0);c(this,"there",new Map);c(this,"scene",h("div",{class:"scene"}));c(this,"words",h("div"));c(this,"root",h("div"));c(this,"full","");c(this,"switches",h("button"));c(this,"left",()=>{this.full==="screen"&&this.shadowRoot.fullscreenElement!==this.root&&this.filled("")});c(this,"key",i=>{i.key==="Escape"&&this.full==="page"&&!this.windows?.dialog.open&&this.filled("")});c(this,"sizer",null);c(this,"frame",0);c(this,"last",0);c(this,"size",300);c(this,"count","");c(this,"only",!1);c(this,"mark");c(this,"wait",0);c(this,"tap",0);c(this,"tapped",0);c(this,"grip",null);c(this,"page",0);c(this,"rolled",0)}static getStubConfig(){return{}}static getConfigForm(){return{schema:[{name:"view",selector:{select:{mode:"dropdown",options:["stand","carousel"]}}},{name:"library",default:!0,selector:{boolean:{}}},{name:"favorites",selector:{boolean:{}}}]}}setConfig(i){if(i.view&&!["stand","carousel"].includes(i.view))throw new Error("view: stand, carousel");super.setConfig(i)}getCardSize(){return 8}getGridOptions(){return{columns:12,min_columns:6}}open(i,e){let r=null;try{r=localStorage.getItem(Tt)}catch{}this.view=this.config.view??(r==="carousel"?"carousel":"stand"),this.count="",this.only=this.config.favorites??!1,this.mark=e.heart(o=>{let l=this.all[Math.round(this.to)];l&&(l.favorite=o,this.link?.favor(l.uri,o))});let s=w(h("button",{class:"gear only-hearts",title:this.t("only_favorites"),"aria-label":this.t("only_favorites"),"aria-pressed":String(this.only)},z("heart")),()=>{this.only=!this.only,s.setAttribute("aria-pressed",String(this.only)),this.fetch(!0)});this.there.clear();let n=this.scene=h("div",{class:"scene",tabindex:"0",role:"listbox","aria-label":this.t("stand")});return n.append(h("div",{class:"wall"},h("img",{class:"logo",alt:""}))),n.addEventListener("pointerdown",o=>this.down(o)),n.addEventListener("pointermove",o=>this.move(o)),n.addEventListener("pointerup",o=>this.up(o)),n.addEventListener("pointercancel",()=>{this.grip=null,this.go(Math.round(this.at))}),n.addEventListener("wheel",o=>this.wheel(o),{passive:!1}),n.addEventListener("keydown",o=>{let l={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10}[o.key];if(l)this.go(Math.round(this.to)+l);else if(o.key==="Enter")this.put();else if(o.key===" ")this.leaf();else return;o.preventDefault()}),this.sizer=new ResizeObserver(()=>this.fit()),this.sizer.observe(n),this.words=h("div",{class:"caption"}),this.full="",this.switches=w(h("button",{class:"gear fill"}),()=>void this.fill()),this.name_switch(),document.addEventListener("fullscreenchange",this.left),document.addEventListener("keydown",this.key),this.root=h("div",{class:"stand"},n,this.switches,this.words,h("div",{class:"tools"},w(h("button",{class:"gear flip",title:this.t("view"),"aria-label":this.t("view")}),()=>this.other()),h("input",{type:"range",min:"0",max:"0",step:"1","aria-label":this.t("leaf_through")}),s,w(h("button",{class:"gear",title:this.t("choose"),"aria-label":this.t("choose")},z("search")),()=>e.choose(!1)))),this.root}async fill(){if(this.full==="screen"){await document.exitFullscreen().catch(()=>{}),this.filled("");return}if(this.full){this.filled("");return}let i=this.root.parentElement;if(i.style.minHeight=`${i.offsetHeight}px`,document.fullscreenEnabled&&!document.fullscreenElement)try{await this.root.requestFullscreen({navigationUI:"hide"}),this.filled("screen");return}catch{}this.filled("page")}filled(i){if(i===this.full)return;let e=this.root.parentElement,r=this.full;this.full=i,i==="page"?(this.root.setAttribute("popover","manual"),this.root.showPopover()):r==="page"&&(this.root.hidePopover(),this.root.removeAttribute("popover")),this.root.classList.toggle("full",!!i),(i?this.root:e).append(this.note),this.name_switch(),this.fit(),i||(e.style.minHeight=""),this.scene.focus({preventScroll:!0})}name_switch(){let i=this.t(this.full?"small":"full");this.switches.replaceChildren(z(this.full?"close":"wide")),this.switches.title=i,this.switches.setAttribute("aria-label",i)}shut(){document.removeEventListener("fullscreenchange",this.left),document.removeEventListener("keydown",this.key),this.full==="screen"&&document.exitFullscreen().catch(()=>{}),this.full="",this.sizer?.disconnect(),cancelAnimationFrame(this.frame),clearTimeout(this.wait),clearTimeout(this.tap),this.frame=0}show(i){let e=this.scene.querySelector(".logo"),r=i.logo??`${oe}/badge.png`;e.getAttribute("src")!==r&&e.setAttribute("src",r);let s=`${i.shelf} ${i.favorites}`,n=!this.count;s!==this.count&&(this.count=s,clearTimeout(this.wait),this.wait=window.setTimeout(()=>void this.fetch(),n?0:250))}async fetch(i=!1){let e=this.only,r=await this.link?.stand(this.config.library!==!1,e).catch(()=>null);if(e!==this.only)return;if(!r||!this.link){clearTimeout(this.wait),this.wait=window.setTimeout(()=>void this.fetch(),5e3);return}let s=this.all[Math.round(this.to)],n=this.all[0]?.uri,o=JSON.stringify(s);this.all=r;let l=!i&&!e&&r[0]?.uri!==n&&n?0:r.findIndex(u=>u.uri===s?.uri);l=Math.max(0,l),JSON.stringify(r[l])!==o&&(this.page=0);for(let u of this.there.values())u.remove();this.there.clear(),r[l]?.uri===s?.uri&&(this.at=this.to=l),this.scene.classList.toggle("empty",!r.length);let d=this.range();d.max=String(Math.max(0,r.length-1)),d.oninput=()=>this.go(Number(d.value)),this.go(l),this.tell()}range(){return this.words.parentElement.querySelector("input[type=range]")}fit(){let i=this.scene.clientWidth;i&&(this.scene.style.height=this.full?"":`${Math.min(i*.66,420)*1.5}px`,this.size=(this.full?Math.min(i*.66,this.scene.clientHeight/1.5):Math.min(i*.66,420))*(this.view==="stand"?1:.86),this.scene.style.setProperty("--s",`${this.size}px`),this.scene.classList.toggle("carousel",this.view==="carousel"),this.wake())}other(){this.view=this.view==="stand"?"carousel":"stand";try{localStorage.setItem(Tt,this.view)}catch{}this.scene.classList.add("changes"),window.setTimeout(()=>this.scene.classList.remove("changes"),500),this.fit()}go(i){let e=q(i,0,Math.max(0,this.all.length-1));Math.round(e)!==Math.round(this.to)&&(this.page&&this.dress(Math.round(this.to),0),this.page=0),Math.abs(e-this.at)>14&&(this.at=e-Math.sign(e-this.at)*14),this.to=e,this.tell(),this.wake()}wake(){this.frame||(this.last=0,this.frame=requestAnimationFrame(i=>this.draw(i)))}draw(i){this.frame=0;let e=this.last?Math.min(.05,(i-this.last)/1e3):.016;this.last=i,this.grip?.far||(this.at+=(this.to-this.at)*(1-Math.exp(-e*11))),Math.abs(this.to-this.at)<.002&&(this.at=this.to);let[r,s]=ni[this.view],n=this.all.length,o=Math.max(0,Math.floor(this.at)-r),l=Math.min(n-1,Math.ceil(this.at)+s);for(let[d,u]of this.there)(d<o||d>l)&&(u.remove(),this.there.delete(d));for(let d=o;d<=l;d++){let u=this.there.get(d)??this.make(d),m=oi(this.view,d-this.at),p=this.all[d].size===17&&this.view==="stand"?.571:1;u.style.transform=`translate3d(${m.x*this.size}px, 0, ${m.z*this.size}px) rotateY(${m.turn}deg) rotateX(${m.tilt}deg) scale(${p})`,u.style.opacity=String(m.there),u.style.setProperty("--dark",String(1-m.light)),u.style.zIndex=String(this.view==="stand"?500-d:500-Math.round(Math.abs(d-this.at)*10)),u.setAttribute("aria-selected",String(d===Math.round(this.to)))}(this.at!==this.to||this.grip?.far)&&(this.frame=requestAnimationFrame(d=>this.draw(d)))}make(i){let e=this.all[i],r=h("div",{class:"sleeve",role:"option","aria-label":`${e.name}, ${e.artist}`},h("div",{class:"card"},h("div",{class:"face"}),h("div",{class:"rear"})));return r.dataset.i=String(i),this.there.set(i,r),this.dress(i,i===Math.round(this.to)?this.page:0),this.scene.append(r),r}dress(i,e){let r=this.all[i],s=this.there.get(i)?.querySelector(".face");if(!r||!s)return;let n=h("div",{class:"named"},h("b",{},r.name),h("span",{},r.artist)),o=r.pages[e];if(!o){s.replaceChildren(n);return}let l=h("img",{src:o,alt:"",draggable:"false",class:e?"whole":""});l.addEventListener("error",()=>l.replaceWith(n),{once:!0}),s.replaceChildren(l)}leaf(){let i=Math.round(this.to),e=this.all[i],r=this.there.get(i)?.querySelector(".card");if(!e||!r||e.pages.length<2)return;this.page=(this.page+1)%e.pages.length;let s=this.page;if(matchMedia("(prefers-reduced-motion: reduce)").matches){this.dress(i,s),this.tell();return}r.animate([{transform:"rotateY(0deg)"},{transform:"rotateY(90deg)"}],{duration:170,easing:"ease-in"}).finished.then(()=>{this.dress(i,s),r.animate([{transform:"rotateY(-90deg)"},{transform:"rotateY(0deg)"}],{duration:190,easing:"ease-out"})},()=>{}),this.tell()}put(){let i=this.all[Math.round(this.to)];i&&(this.link?.do("put",i.uri),this.say(`${this.t("put_on")}: ${i.name}`))}tell(){let i=this.all[Math.round(this.to)],e=this.range();if(e.value=String(Math.round(this.to)),e.style.setProperty("--at",`${100*Math.round(this.to)/Math.max(1,this.all.length-1)}%`),!i){this.words.replaceChildren(h("div",{},h("b",{},this.t(this.count?this.only?"no_favorites":"stand_empty":"loading"))));return}this.mark.set(i.favorite),this.words.replaceChildren(h("div",{},h("b",{},i.name),h("span",{class:"dim"},[i.artist,i.year,i.pages.length>1&&`${this.t("picture")} ${this.page+1}/${i.pages.length}`,i.busy&&this.t("versions_busy")].filter(Boolean).join(" \xB7 "))),this.mark.root,...Re(i.uri)==="album"?[w(h("button",{},this.t("pressing")),()=>this.windows?.versions(i.uri,i.name))]:[],w(h("button",{class:"main"},this.t("put_on")),()=>this.put()))}under(i){let e=this.shadowRoot.elementsFromPoint(i.clientX,i.clientY).map(r=>r.closest(".sleeve")).find(Boolean);return e?Number(e.dataset.i):-1}down(i){i.button||!this.all.length||(this.grip={x:i.clientX,y:i.clientY,at:this.at,far:!1,t:i.timeStamp,v:0,on:this.under(i)})}move(i){let e=this.grip;if(!e)return;let r=i.clientX-e.x,s=i.clientY-e.y;if(!e.far){if(Math.hypot(r,s)<8)return;e.far=!0,this.scene.setPointerCapture(i.pointerId),this.wake()}let n=(i.pointerType==="mouse"&&this.view==="stand"&&Math.abs(s)>Math.abs(r)?s:-r)/(this.size*(this.view==="stand"?.28:.55)),o=this.at;this.at=q(e.at+n,-.3,this.all.length-.7);let l=Math.max(1,i.timeStamp-e.t);if(e.v=e.v*.6+(this.at-o)/l*400,e.t=i.timeStamp,Math.round(this.at)!==Math.round(this.to)){let d=q(Math.round(this.at),0,this.all.length-1);this.page&&(this.dress(Math.round(this.to),0),this.page=0),this.to=d,this.tell()}}up(i){let e=this.grip;if(this.grip=null,!!e){if(e.far){let r=i.timeStamp-e.t<80?e.v*.5:0;this.go(Math.round(this.at+q(r,-8,8)));return}if(i.timeStamp-this.tapped<St){clearTimeout(this.tap),this.tapped=0,this.other();return}this.tapped=i.timeStamp,this.tap=window.setTimeout(()=>{e.on===Math.round(this.to)?this.leaf():e.on>=0&&this.go(e.on)},St)}}wheel(i){let e=Math.abs(i.deltaX)>Math.abs(i.deltaY)?i.deltaX:i.deltaY,r=this.to+q(e/100,-1,1),s=this.all.length-1;!e||r<0&&this.to<=0||r>s&&this.to>=s||(i.preventDefault(),!(i.timeStamp-this.rolled<70)&&(this.rolled=i.timeStamp,this.go(Math.round(this.to)+Math.sign(e))))}};var x=(a,t,i)=>[a,t,i],M=(a,t)=>[a[0]+t[0],a[1]+t[1],a[2]+t[2]],N=(a,t)=>[a[0]-t[0],a[1]-t[1],a[2]-t[2]],_=(a,t)=>[a[0]*t,a[1]*t,a[2]*t],X=(a,t)=>a[0]*t[0]+a[1]*t[1]+a[2]*t[2],we=(a,t)=>[a[1]*t[2]-a[2]*t[1],a[2]*t[0]-a[0]*t[2],a[0]*t[1]-a[1]*t[0]],me=a=>{let t=X(a,a);return t<1e-12?a:_(a,1/Math.sqrt(t))},Ie=Math.PI/180;var k=class a{constructor(t,i,e,r){this.at=t;this.ex=i;this.ey=e;this.ez=r}static flat(t){return new a(t,[1,0,0],[0,1,0],[0,0,1])}static turned(t,i,e){let r=Math.sin(i*Ie),s=Math.cos(i*Ie),n=Math.sin(e*Ie),o=Math.cos(e*Ie);return new a(t,[s*o,n,r*o],[-s*n,o,-r*n],[-r,0,s])}spin(t){return M(M(_(this.ex,t[0]),_(this.ey,t[1])),_(this.ez,t[2]))}put(t){return M(this.at,this.spin(t))}inner(t,i){let e=a.turned(t,i,0);return new a(this.put(t),this.spin(e.ex),this.spin(e.ey),this.spin(e.ez))}},Be=(a,t)=>{let i=Math.hypot(a,t);return i<1e-5?[0,0]:[a/i,t/i]},ee=class{constructor(){c(this,"out",[])}tri(t,i,e,r,s,n,o){this.out.push(t[0],t[1],t[2],o,r[0],r[1],r[2],0,i[0],i[1],i[2],o,s[0],s[1],s[2],0,e[0],e[1],e[2],o,n[0],n[1],n[2],0)}packed(){return new Float32Array(this.out)}quad(t,i,e,r,s,n,o){let l=t.spin(n),d=t.put(i),u=t.put(e),m=t.put(r),p=t.put(s);this.tri(d,u,m,l,l,l,o),this.tri(d,m,p,l,l,l,o)}lathe(t,i,e,r,s){let n=(o,l,d,u)=>e?[l*d,o,l*u]:[o,l*d,l*u];for(let o=1;o<i.length;o++){let[l,d]=i[o-1],[u,m]=i[o],p=u-l,v=m-d,f=Math.hypot(p,v);if(f<1e-4)continue;let b=p/f,g=-v/f;for(let y=0;y<r;y++){let E=y*2*Math.PI/r,S=(y+1)*2*Math.PI/r,T=Math.sin(E),W=Math.cos(E),B=Math.sin(S),U=Math.cos(S),ut=t.put(n(l,d,W,T)),Zt=t.put(n(u,m,W,T)),pt=t.put(n(u,m,U,B)),Jt=t.put(n(l,d,U,B)),Ze=t.spin(n(g,b,W,T)),Je=t.spin(n(g,b,U,B));this.tri(ut,Zt,pt,Ze,Ze,Je,s),this.tri(ut,pt,Jt,Ze,Je,Je,s)}}}plate(t,i,e,r,s,n){let o=i.length,l=[0,0],d=0;for(let v=0;v<o;v++){l[0]+=i[v][0]/o,l[1]+=i[v][1]/o;let f=(v+1)%o;d+=i[v][0]*i[f][1]-i[f][0]*i[v][1]}let u=d>0?1:-1,m=[0,1,0],p=[];for(let v=0;v<o;v++){let f=i[(v+o-1)%o],b=i[v],g=i[(v+1)%o],[y,E]=Be(b[0]-f[0],b[1]-f[1]),[S,T]=Be(g[0]-b[0],g[1]-b[1]),[W,B]=Be(-(E+T)*u,(y+S)*u),U=Math.max(.3,-(W*E-B*y)*u);p.push([b[0]+W*s/U,b[1]+B*s/U])}for(let v=0;v<o;v++){let f=(v+1)%o,b=i[v],g=i[f],y=p[v],E=p[f],[S,T]=Be(g[0]-b[0],g[1]-b[1]),W=[T*u,0,-S*u];this.quad(t,[b[0],e,b[1]],[g[0],e,g[1]],[g[0],r-s,g[1]],[b[0],r-s,b[1]],W,n),s>0&&this.quad(t,[b[0],r-s,b[1]],[g[0],r-s,g[1]],[E[0],r,E[1]],[y[0],r,y[1]],me(M(W,m)),n);let B=t.spin(m),U=t.spin([0,-1,0]);this.tri(t.put([l[0],r,l[1]]),t.put([y[0],r,y[1]]),t.put([E[0],r,E[1]]),B,B,B,n),this.tri(t.put([l[0],e,l[1]]),t.put([b[0],e,b[1]]),t.put([g[0],e,g[1]]),U,U,U,n)}}block(t,i,e,r,s,n,o,l,d){this.plate(t,[[i,r],[s,r],[s,o],[i,o]],e,n,l,d)}rod(t,i,e,r,s){for(let n=1;n<i.length;n++){let o=t.put(i[n-1]),l=t.put(i[n]),d=me(N(l,o)),u=me(we(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),m=we(u,d);for(let p=0;p<r;p++){let v=p*2*Math.PI/r,f=(p+1)*2*Math.PI/r,b=M(_(u,Math.cos(v)),_(m,Math.sin(v))),g=M(_(u,Math.cos(f)),_(m,Math.sin(f)));this.tri(M(o,_(b,e)),M(l,_(b,e)),M(l,_(g,e)),b,b,g,s),this.tri(M(o,_(b,e)),M(l,_(g,e)),M(o,_(g,e)),b,g,g,s)}}}};var R=340,L=420,P=28,I=4.6,He=1140/L,be=52,ke=62,ge=26.5,A=-1.2,O=169,$=154,C=360,F=63,ve=36-I,_e=18.5-I,H=146,Ne=226,V=4,it=10.5,li=97,At=3.1,hi=68;function le(a){return a/He}function he(a){return R-ge+a/He}function rt(a,t){return x(le(a),A,he(t))}function Pt(a){let t=k.flat(x(0,0,0)),i=R-ge-.8;a.block(t,0,-P*.75,0,L,0,i,.9,0),a.block(t,0,-P*.75,i,L,A-1.4,R-ge,0,1),a.block(t,0,-P*.75,R-ge,L,A,R,.8,13);let e=new k(x(0,0,0),x(0,0,1),x(1,0,0),x(0,1,0));a.plate(e,[[0,-P*.75],[R,-P*.75],[R-9,-P],[9,-P]],0,L,0,0),Ue(a,132,14,94,17),Ue(a,601,14,126,17),Ue(a,826,14,95,17),Ue(a,954,12,152,21);for(let o of tt)a.block(t,Ve-.6,0,o-.6,Ve+Rt+.6,.08,o+10.6,0,1);a.lathe(k.flat(x(O,0,$)),[[.15,154],[.15,40]],!0,120,1),a.lathe(k.flat(x(38,0,27)),[[0,23],[.5,22.5],[.5,20.4],[.1,19.6]],!0,56,2),a.block(k.flat(x(C,0,F+hi)),-20.5,0,-12,20.5,.25,12,.1,10);let r=k.flat(x(C,0,F));a.lathe(r,[[.15,44.6],[.2,43],[.2,43],[1,42.4],[3,38],[4.2,30],[4.4,26.6],[4.4,26.6],[3.2,26],[3.2,26],[3.2,0]],!0,88,2);for(let o of[-1,1])a.lathe(k.flat(x(C+o*36,2.6,F+1)),[[0,4.4],[1.4,4.2],[1.4,4.2],[1.5,3.2],[.8,3],[.8,0]],!0,28,1);let s=k.flat(x(C+26,2.6,F+20));a.lathe(s,[[0,9.6],[2,9.4],[2,8.4],[2,8.4],[8.6,8.2],[9.6,7.2],[9.6,7.2],[9.6,0]],!0,44,2),a.block(s,-.35,9.6,-7,.35,9.75,-3.4,0,11),a.lathe(r,[[3.2,15],[18-I,14],[22-I,14]],!0,40,1);let n=k.flat(x(C,0,F));a.plate(n,[[-17,34],[9,34],[9,46],[-10,48],[-21,40]],3,13-I,1,2),a.lathe(k.flat(x(C-6,13-I,F+40)),[[0,5],[1.6,5],[2,4.4],[2,0]],!0,28,1),ci(a);for(let o of[34,L-34])for(let l of[30,R-it-13.5])a.lathe(k.flat(x(o,-P-V,l)),[[0,0],[0,13],[.5,13.5],[V,13.5]],!0,36,1);a.quad(t,x(4,-P-V,4),x(L-4,-P-V,4),x(L-4,-P-V,R-6),x(4,-P-V,R-6),x(0,1,0),23),a.quad(t,x(3,-P-V-.4,R-12),x(L-3,-P-V-.4,R-12),x(L-3,-P,R-12),x(3,-P,R-12),x(0,0,1),23);for(let o of[57,357]){let l=k.flat(x(o,0,0));a.block(l,-12,-5,-8.5,12,-.6,0,.3,6);for(let d of[-11,10])a.lathe(l.inner(x(d,-.6,-4.4),0),[[0,0],[0,4.4],[1,4.4],[1,0]],!1,22,6);a.lathe(l.inner(x(-10,-.6,-4.4),0),[[0,1.5],[20,1.5]],!1,14,6);for(let d=0;d<11;d++)a.lathe(l.inner(x(-7+d*1.25,-.6,-4.4),0),[[0,2.3],[.35,2.9],[.7,2.9],[1,2.3]],!1,16,16)}}var Ve=385,Rt=28,tt=[128];function Ue(a,t,i,e,r){a.block(k.flat(x(0,0,0)),le(t),A,he(i),le(t+e),A+.08,he(i+r),0,1)}function Lt(a,t){let i=k.flat(x(0,0,0));et(a,132+94*(.03+.48*t.speed),43.2,!1),et(a,601+126*(.03+.36*t.cue),73,!1),et(a,826+95*(.03+.48*t.size),43.7,!0);let e=1.1*t.start;a.block(i,le(958),A,he(15),le(1102),A+3.4-e,he(30),.7,2),a.block(i,Ve,0,tt[0],Ve+Rt,1.5-1.1*t.favorites,tt[0]+10,.4,13)}function et(a,t,i,e){let r=k.flat(x(0,0,0)),[s,n,o,l]=[le(t),le(t+i),he(16),he(29)],d=(s+n)*.5;if(a.block(r,s,A,o,n,A+.9,l,.2,1),e){let u=new k(x(0,0,0),x(1,0,0),x(0,0,1),x(0,1,0));a.plate(u,[[s+.6,A+.8],[d-1,A+4.6],[d+1,A+4.6],[n-.6,A+.8]],o,l,0,2)}else{let u=5;for(let m=0;m<u;m++){let p=m*1.1;a.block(r,s+.5+p,A+.8,o+.3,s+1.1+p,A+2,l-.3,.2,2),a.block(r,n-1.1-p,A+.8,o+.3,n-.5-p,A+2,l-.3,.2,2)}a.block(r,d-1.2,A+.8,o,d+1.2,A+2.8,l,.4,2),a.block(r,d-.4,A+2.7,o+.3,d+.4,A+2.95,l-.1,0,15)}}function zt(a){let t=k.flat(x(O,-I,$));a.lathe(t,[[1.6,146],[1.6,151],[2.4,152]],!0,180,4),a.lathe(t,[[2.4,152],[12.4,152],[13,151.7]],!0,180,6),a.lathe(t,[[13,151.7],[13.4,151.2],[13.4,151.2],[13.6,143.6]],!0,180,4),a.lathe(t,[[13.4,143.6],[15.6,143.4],[16,142.8],[16,142.8],[16.2,20],[16.2,20],[16.2,0]],!0,160,7),a.lathe(t,[[16,3.6],[25,3.6],[27,3],[28.2,1.8],[28.6,0]],!0,28,6)}var Ct=17.35-I,te=1.05;function Ft(a,t,i){let e=new k(t.at,t.ex,_(t.ey,-1),_(t.ez,-1)),r=i==17,[s,n,o,l]=r?[87.2,84,45,19]:[H,H-4,50,3.4];for(let d of[!1,!0]){let u=d?e:t;a.lathe(u,[[0,s],[te-.25,s-.6],[te,s-1.2],[te,s-1.2],[te-.4,n],[te-.4,o-2]],!0,160,d?21:8),a.lathe(u,[[te-.4,o],[te+.1,o-1],[te+.1,l]],!0,96,d?22:9)}}function Dt(a){a.lathe(k.flat(x(38,0,27)),[[.1,18.8],[3.6,18.8],[4.2,18.4],[4.2,18.4],[10.2,10.2],[10.2,10.2],[10.4,9.8],[10.4,3.8],[10.4,3.8],[3,3.6],[3,0]],!0,64,4)}function It(a){let t=k.flat(x(O,-I,$));a.lathe(t,[[16.2,18.6],[19.4,18.6],[25,10.2],[25,10.2],[25.2,3.8],[22,3.6]],!0,60,4)}function ci(a){let t=x(C,0,F+li);a.lathe(k.flat(M(t,x(-3,0,0))),[[0,6.6],[1.5,6.4],[9,4.6],[10,4.6],[10,3],[10,3],[29.6-I,2.8],[29.6-I,0]],!0,28,2);let i=k.flat(N(t,x(0,I,0)));a.block(i,-6.6,29,-3.2,7.2,32.6,3.2,.4,2),a.block(i,-6.6,32,-3,-4.2,34.8,3,.4,2),a.block(i,4.2,32,-2.6,7.2,47,2.6,.5,2),a.block(i,4,46.4,-3.6,8.4,48.2,3.6,.5,2)}function Bt(a){return k.turned(x(C,ve,F),a,0)}function Ut(a,t){return k.turned(x(C,ve,F),a,t)}function Nt(a,t){let i=new k(t.at,t.ez,t.ex,t.ey);a.plate(i,[[-9,7.6],[9,7.6],[26,-10.4],[26,-14],[-26,-14],[-26,-10.4]],-13,17,.4,2),a.plate(t,[[17,-21],[38,-9],[38,9],[17,21]],-13,-6.5,.8,2),a.block(t,34,-13,-11,47,-5,11,.8,2);for(let e of[-1,1]){let[r,s]=[.6866,.727],n=new k(t.put(x(0,8.4,e*9)),t.ex,t.spin(x(0,r,e*s)),t.spin(x(0,-s,e*r)));a.plate(n,[[-13.4,0],[18,0],[18,17.6],[7,17.6],[7,10],[-4.3,10],[-4.3,25.4],[-13.4,25.4]],0,1.3,.3,5);let o=new k(t.put(x(1.4,-1.4,e*13)),_(t.ez,e),t.ey,t.ex);a.lathe(o,[[0,4.6],[6.4,4.6],[7,4],[7,1.8],[6.6,1.6],[6.6,0]],!1,28,6)}}function Vt(a,t){a.lathe(t,[[-54,0],[-54,3.8],[-53,4.6],[-40,4.6]],!1,28,14),a.lathe(t,[[-45,0],[-45,13.6],[-44,14.6],[-37,14.8],[-37,13.8]],!1,100,12),a.lathe(t,[[-37.2,13.8],[-36.8,15],[-18.6,15],[-17.4,14],[-17.4,14],[-17.4,0]],!1,64,2),a.lathe(t,[[-18,4.3],[-13,4.3]],!1,24,14),a.block(t,-13,-6,-9.2,13.4,9.4,9.2,.6,2),a.lathe(t.inner(x(0,9.4,0),0),[[0,4.4],[.35,4.4],[.35,3.5],[.6,3.3],[.6,0]],!0,28,4);let i=new k(t.at,t.ez,t.ex,t.ey);a.plate(i,[[-4.6,9],[4.6,9],[9,5],[9,-9],[-9,-9],[-9,5]],39,52.6,.5,14),a.lathe(t,[[52,6.2],[56,6.2],[57.4,4.6],[57.4,3]],!1,28,2),a.lathe(t,[[13,At],[150,At],[150,5],[151,5.4],[167,6.3],[167,6.3],[167.3,6],[167.6,6.4],[189,6.8],[189,6.8],[189,0]],!1,36,14),a.lathe(t.inner(x(182,5.5,-1),0),[[0,2.4],[2.6,2.4],[2.6,4.9],[6,5],[6.4,4.6],[6.4,4.6],[6.4,0]],!0,48,12),a.plate(t,[[188.6,11],[Ne-6,12],[Ne-6,-4],[188.6,-6.4]],-2.2,4.4,.4,2);let e=t.inner(x(Ne-22.7,0,0),27);a.plate(e,[[5.6,1.4],[25.4,1.4],[25.4,-21.6],[5.6,-21.6]],4,6.2,.5,2),a.plate(e,[[5.2,1.4],[9.4,1.4],[9.4,-21.6],[8.4,-50],[5.6,-50]],5.6,7.2,.5,2);for(let s of[-3.4,-16.6]){a.block(e,11.8,6.15,s-1.5,23.2,6.3,s+1.5,0,1);let n=e.inner(x(15.6,6.2,s),35);a.lathe(n,[[0,2.9],[2.2,2.9],[2.6,2.5],[2.6,2.5],[2.6,0]],!0,26,4),a.block(n,-2.5,2.5,-.35,2.5,2.66,.35,0,1)}a.block(e,8,-4.5,-18,23,4,-2,.6,1),a.block(e,7,-12.6,-15.6,22,-4,-4.4,.6,16),a.plate(e,[[21.6,-16.6],[30,-16],[30,-4],[21.6,-3.4]],-14.6,-3,.8,11),a.block(e,24,-15.4,-13.6,29.6,-14.4,-6.4,.2,11),a.rod(e,[x(22,-12,-10),x(25.7,-17.4,-10)],.35,6,6);let r=[17,18,19,20];for(let s=0;s<4;s++){let n=s,[o,l]=[x(188,-1-n*.8,-4),x(200.5+n*.6,-5-Math.floor(s/2)*4,-4.6-s%2*3)];a.rod(t,[o,x(191,.5-n,-10.5-n*.8),x(196.5,-n,-14-n*.6),x(200,-2.5-n,-11-n*.5),l],.6,6,r[s])}}function Ee(a){return k.turned(x(C,_e,F),a,0).inner(x(Ne-22.7,0,0),27).put(x(25.7,0,-10))}function ie(a){let t=N(Ee(a),x(O,_e,$));return Math.sqrt(X(t,t))}function ce(a){let[t,i]=[90,146];for(let e=0;e<24;e++){let r=(t+i)*.5;ie(r)>a?t=r:i=r}return(t+i)*.5}var D=90,Ot=3,di=52,Oe={none:0,put:2.4,turn:1.7,off:1.8},K=(a,t,i)=>Math.min(i,Math.max(t,a)),re=a=>a*a*(3-2*a),Ht=a=>{let t=1-K(a,0,1);return 1-t*t*t},de=(a,t,i)=>a+K(t-a,-i,i),$e=class{constructor(){c(this,"open",!1);c(this,"lid",0);c(this,"motor",!1);c(this,"fast",!1);c(this,"cue_up",!1);c(this,"record",0);c(this,"cut_for",33.333);c(this,"long",1200);c(this,"back",!1);c(this,"starts",[]);c(this,"at",0);c(this,"rpm",0);c(this,"spin",0);c(this,"yaw",D);c(this,"lift",0);c(this,"lift_to",0);c(this,"way","none");c(this,"way_to",D);c(this,"down",!1);c(this,"hand",!1);c(this,"hand_to",D);c(this,"caught",-1);c(this,"act","none");c(this,"act_at",0);c(this,"start_down",0);c(this,"key",0);c(this,"finger",!1);c(this,"knobs",{speed:0,cue:0,size:1,start:0,favorites:0})}grooves(){return this.record===17?[84,47]:[H-4,57]}radius_at(t){let[i,e]=this.grooves();return i-(i-e)*K(t/Math.max(this.long,1),0,1.03)}sec_at(t){let[i,e]=this.grooves();return K((i-ie(t))/(i-e),0,1)*this.long}target(){return this.motor?this.fast?45:33.333:0}at_rest(){return!this.motor&&!this.hand&&this.act==="none"&&this.yaw<D+1&&this.lift<.01}still(){return this.at_rest()&&this.way==="none"&&this.lift_to===0&&this.rpm<.01&&this.lid===(this.open?1:0)&&this.start_down===0&&this.key===(this.finger?1:0)&&this.knobs.speed===(this.fast?1:0)&&this.knobs.cue===(this.cue_up?1:0)&&this.knobs.size===(this.record===17?0:1)}raise(){this.lift_to=1,this.down=!1}go_home(){this.motor=!1,this.caught=-1,this.yaw>D+.4?(this.way="home",this.raise(),this.way_to=D):(this.way="none",this.lift_to=0)}lead(t){this.motor=!0,this.way="lead",this.raise(),this.caught=t>0?t:-1,this.way_to=ce(t>0?this.radius_at(t):this.record===17?85.6:H-1.6)}take(){this.hand=!0,this.way="none",this.raise(),this.hand_to=this.yaw,this.caught=-1}pull(t){if(!this.hand||(this.hand_to=K(t,D,ce(di)),this.caught=-1,!this.record))return;let i=ie(this.hand_to);this.starts.forEach((e,r)=>{let s=this.radius_at(e),n=this.starts[r+1]??this.long;Math.abs(s-i)<Math.min(1.6,(s-this.radius_at(n))/6)&&(this.caught=e,this.hand_to=ce(s))})}let_go(){this.hand=!1;let t=ie(this.hand_to),[i]=this.grooves();return!this.record||this.hand_to<D+4||t>i+6?(this.way="home",this.way_to=D,null):(this.way="lead",this.way_to=this.hand_to,this.caught>=0?this.caught:this.sec_at(this.hand_to))}step(t){for(let i=t;i>0;i-=1/120)this.bit(Math.min(i,1/120))}bit(t){this.lid=de(this.lid,this.open?1:0,t/1.2);let i=this.target();if(this.rpm+=(i-this.rpm)*Math.min(1,t*(i>this.rpm?1.6:1.1)),Math.abs(this.rpm-i)<.02&&(this.rpm=i),this.spin=(this.spin+this.rpm/60*2*Math.PI*t)%(2*Math.PI),this.lift=de(this.lift,this.lift_to,t*(this.lift_to>this.lift?3:1.1)),this.hand)(this.lift>.97||this.yaw>D+8)&&(this.yaw+=(this.hand_to-this.yaw)*Math.min(1,t*22));else if(this.way!=="none"&&this.lift>.97){let l=this.way_to-this.yaw,d=Math.min(22,2.5+Math.abs(l)*6)*t;Math.abs(l)<=Math.max(d,.01)?(this.yaw=this.way_to,this.lift_to=this.way==="lead"&&this.cue_up?1:0,this.way="none"):this.yaw+=Math.sign(l)*d}let e=ie(this.yaw),[r,s]=this.grooves();this.down=this.record!==0&&this.act==="none"&&this.lift<.04&&this.lift_to<=0&&e<r+4&&e>s-6,this.down&&this.rpm>.5&&(this.yaw+=(ce(this.radius_at(this.at))-this.yaw)*Math.min(1,t*6)),this.act!=="none"&&(this.act_at+=t,this.act_at>=Oe[this.act]&&(this.act==="off"&&(this.record=0,this.starts=[],this.back=!1),this.act==="turn"&&(this.back=!this.back),this.act="none",this.act_at=0)),this.start_down=de(this.start_down,0,t*5),this.key=de(this.key,this.finger?1:0,t/(this.finger?.04:.11));let n=t/.15,o=this.knobs;this.knobs={speed:de(o.speed,this.fast?1:0,n),cue:de(o.cue,this.cue_up?1:0,n),size:de(o.size,this.record===17?0:1,n),start:Math.min(1,this.start_down*1.6),favorites:this.key}}disc(){let t=K(this.act_at/Math.max(.1,Oe[this.act]),0,1),i=this.act==="turn",e=0,r=0,s=1;this.act==="put"&&(e=1-Ht((t-.1)/.9),s=K((t-.1)*5,0,1)),this.act==="off"&&(e=1-Ht(1-t),s=1-K((t-.75)*4,0,1)),i&&(e=Math.sin(Math.PI*re(t)),r=Math.PI*re(K((t-.12)/.76,0,1)));let n=e*(i?172:150),o=Math.max(0,n-10)*.8,l=this.spin+e*(i?0:.44),d=Math.sin(l),u=Math.cos(l),m=Math.sin(r),p=Math.cos(r),v=i?0:e*.22,f=Math.sin(v),b=Math.cos(v),g=y=>{let E=y[0]*p-y[1]*m,S=y[0]*m+y[1]*p;return[E,S*b-y[2]*f,S*f+y[2]*b]};return[new k([O,Ct+n,$+o],g([u,0,d]),g([0,1,0]),g([-d,0,u])),s]}};var Me=1500,Y=1300;function Ge(a,t){let i=Math.sin(a*Math.PI/180),e=Math.cos(a*Math.PI/180),r=[0,-i,-e];return{eye:N([L/2,0,R],_(r,Me)),right:[1,0,0],up:[0,e,-i],ahead:r,cx:t.w/2*t.res,cy:t.edge*t.res,k:He*t.res}}function j(a,t,i){let e=Ge(a,t),r=N(i,e.eye),s=Me/X(r,e.ahead)*e.k;return[(e.cx+X(r,e.right)*s)/t.res,(e.cy-X(r,e.up)*s)/t.res]}function at(a,t,i,e,r){let s=Ge(a,t),n=M(M(_(s.ahead,Me),_(s.right,(i*t.res-s.cx)/s.k)),_(s.up,(s.cy-e*t.res)/s.k));return M(s.eye,_(n,(r-s.eye[1])/n[1]))}function We(a){let t=Math.sin(a*Math.PI/180),i=Math.cos(a*Math.PI/180),e=[1,0,0],r=[0,t,i],s=[0,i,-t],n=[.6,.3,.6],o=L-1.2,l=R-ge-1.6;return[{at:M(n,_(s,be)),u:e,w:r,long:o,wide:l,n:s},{at:M(n,_(r,l)),u:e,w:s,long:o,wide:be,n:r},{at:n,u:e,w:s,long:o,wide:be,n:r},{at:n,u:r,w:s,long:l,wide:be,n:e},{at:M(n,_(e,o)),u:r,w:s,long:l,wide:be,n:e}]}function ui(a,t){let i={w:Y,h:0,edge:0,res:1},e=0;for(let r of We(t)){let s=_(r.u,r.long),n=_(r.w,r.wide);for(let o of[r.at,M(r.at,s),M(r.at,n),M(M(r.at,s),n)])e=Math.max(e,-j(a,i,o)[1])}return e}var se=a=>46*re(a);function Z(a){let t=se(a),i={w:Y,h:0,edge:ui(t,ke*re(a))+6,res:1};return i.h=Math.floor(j(t,i,[L/2,-P-V,R-it])[1]-.5),i}var nt=Math.max(...Array.from({length:21},(a,t)=>Z(t/20).h));function $t(a,t,i){let e=Z(a);return{w:e.w,h:t,edge:t-e.h+e.edge,res:i}}var qe=me([-.42,.82,.39]),ot=me(we([0,0,1],qe)),Gt=we(qe,ot);var Wt=`#define EYE 0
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
#define ROWS 60`,lt=`uniform vec4 u[ROWS];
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
`;var pi=["badge","label","under","sticker","strip","ink","ink_under"],Xe=0,Te=1,qt=2,Ke=3,Xt=4,G=`#version 300 es
precision highp float;
precision highp int;
${Wt}
`,ct=`uniform vec4 u[ROWS];
uniform int part;
const float MAP_MM = 640.0;
vec4 on_picture(vec3 p) {
  vec3 r = p - u[EYE].xyz;
  float d = dot(r, u[AHEAD].xyz), k = u[EYE].w * u[AHEAD].w, near = 300.0, far = 3000.0;
  return vec4((u[RIGHT].w * d + dot(r, u[RIGHT].xyz) * k) / u[SIZE].x * 2.0 - d, d - (u[UP].w * d - dot(r, u[UP].xyz) * k) / u[SIZE].y * 2.0, 2.0 * (d - near) * far / (far - near) - d, d);
}
vec3 placed(vec3 v) { int i = PARTS + part * 4; return u[i].xyz + u[i + 1].xyz * v.x + u[i + 2].xyz * v.y + u[i + 3].xyz * v.z; }
`,Kt=`${G}${ct}
layout(location = 0) in vec4 at; layout(location = 1) in vec3 dir;
out vec3 p; out vec3 n; out vec3 local; flat out int skin;
void main() {
  int k = PARTS + part * 4;
  local = at.xyz; p = placed(local);
  n = u[k + 1].xyz * dir.x + u[k + 2].xyz * dir.y + u[k + 3].xyz * dir.z;
  skin = int(at.w + 0.5);
  gl_Position = on_picture(p);
}`,fi=`${G}precision highp sampler2D;
${lt}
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
}`,Yt=`${G}void main() {}`,mi=`${G}${ct}
layout(location = 0) in vec4 at;
void main() {
  vec3 q = placed(at.xyz) - vec3(210.0, 0.0, 170.0);
  gl_Position = vec4(dot(q, u[SIDE].xyz) / MAP_MM * 2.0, dot(q, u[OVER].xyz) / MAP_MM * 2.0, -dot(q, u[SUN].xyz) / 600.0, 1.0);
}`,gi=`${G}${ct}
out vec3 p;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  int k = PANES + part * 4;
  p = u[k].xyz + u[k + 1].xyz * (u[k].w * c.x) + u[k + 2].xyz * (u[k + 1].w * c.y);
  gl_Position = on_picture(p);
}`,bi=`${G}precision highp sampler2D;
${lt}
uniform int part;
uniform sampler2D badge, art, ink;
in vec3 p; out vec4 result;
void main() { result = pane(part, p, normalize(p - u[EYE].xyz), badge, art, ink); }`,ht=`${G}void main() { gl_Position = vec4(vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0, 0.0, 1.0); }`,vi=`${G}uniform highp sampler2D lights; out vec4 result; void main() { result = texelFetch(lights, ivec2(gl_FragCoord.xy), 0); }`,xi=`${G}uniform highp sampler2D lights; out vec4 result;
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
}`,J=class{constructor(t,i,e){this.gl=t;c(this,"id");c(this,"places",new Map);this.id=t.createProgram();for(let[r,s]of[[t.VERTEX_SHADER,i],[t.FRAGMENT_SHADER,e]]){let n=t.createShader(r);t.shaderSource(n,s),t.compileShader(n),t.attachShader(this.id,n)}t.linkProgram(this.id)}check(){let t=this.gl;if(!(t.getProgramParameter(this.id,t.LINK_STATUS)||t.isContextLost()))throw new Error([t.getProgramInfoLog(this.id),...(t.getAttachedShaders(this.id)??[]).map(i=>t.getShaderInfoLog(i))].filter(Boolean).join(`
`))}at(t){return this.places.has(t)||this.places.set(t,this.gl.getUniformLocation(this.id,t)),this.places.get(t)}},Ye=class{constructor(t,i){this.canvas=t;this.options=i;c(this,"gl");c(this,"solid");c(this,"mask");c(this,"shade");c(this,"glass");c(this,"again");c(this,"finish");c(this,"parts",[null,null,null,null,null]);c(this,"art",new Map);c(this,"empty");c(this,"map");c(this,"many",null);c(this,"light",null);c(this,"keep",null);c(this,"size",[0,0]);c(this,"was",null);c(this,"kept",!1);c(this,"changed",!0);c(this,"stained",0);c(this,"painter",null);c(this,"knobs","");c(this,"there",0);c(this,"samples");c(this,"aniso");let e=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance"});if(!e)throw new Error("WebGL 2");if(this.gl=e,!e.getExtension("EXT_color_buffer_float")&&!e.getExtension("EXT_color_buffer_half_float"))throw new Error("EXT_color_buffer_float");this.aniso=e.getExtension("EXT_texture_filter_anisotropic");let r=e.getInternalformatParameter(e.RENDERBUFFER,e.RGBA16F,e.SAMPLES);this.samples=Math.min(i.samples,r?.[0]??0),this.solid=new J(e,Kt,fi),this.mask=new J(e,Kt,Yt),this.shade=new J(e,mi,Yt),this.glass=new J(e,gi,bi),this.again=new J(e,ht,vi),this.finish=new J(e,ht,xi);for(let v of[this.solid,this.mask,this.shade,this.glass,this.again,this.finish])v.check();this.empty=e.createVertexArray();let s=e.createTexture(),n=e.createFramebuffer();e.bindTexture(e.TEXTURE_2D,s),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,i.map,i.map),e.bindFramebuffer(e.FRAMEBUFFER,n),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,s,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE);let o=(v,f)=>{let b=e.createSampler();return e.samplerParameteri(b,e.TEXTURE_MIN_FILTER,v),e.samplerParameteri(b,e.TEXTURE_MAG_FILTER,v),e.samplerParameteri(b,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.samplerParameteri(b,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),f&&(e.samplerParameteri(b,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.samplerParameteri(b,e.TEXTURE_COMPARE_FUNC,e.LEQUAL)),b};this.map={fbo:n,texture:s,soft:o(e.LINEAR,!0),raw:o(e.NEAREST,!1)};let l=new ImageData(new Uint8ClampedArray([70,12,12,255]),1,1);for(let v of pi)this.picture(v,l);let d=new ee,u=new ee,m=new ee,p=k.flat([0,0,0]);Pt(d),zt(d),Nt(u,p),Vt(m,p),this.give(Xe,d),this.give(qt,u),this.give(Xt,m)}give(t,i){let e=this.gl,r=i.packed(),s=this.parts[t];s||(s=this.parts[t]={buffer:e.createBuffer(),way:e.createVertexArray(),corners:0},e.bindVertexArray(s.way),e.bindBuffer(e.ARRAY_BUFFER,s.buffer),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,32,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,3,e.FLOAT,!1,32,16),e.bindVertexArray(null)),e.bindBuffer(e.ARRAY_BUFFER,s.buffer),e.bufferData(e.ARRAY_BUFFER,r,t===Te?e.DYNAMIC_DRAW:e.STATIC_DRAW),s.corners=r.length/8,this.changed=!0}picture(t,i){let e=this.gl,r=this.art.get(t),s=e.createTexture();r&&![...this.art].some(([n,o])=>n!==t&&o===r)&&e.deleteTexture(r),e.bindTexture(e.TEXTURE_2D,s),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.SRGB8_ALPHA8,e.RGBA,e.UNSIGNED_BYTE,i),e.generateMipmap(e.TEXTURE_2D),this.finer(),this.art.set(t,s),this.changed=!0}finer(){let t=this.gl;t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),this.aniso&&t.texParameterf(t.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,8)}dye(t,i){if(this.changed=!0,this.stained=t?t.look==="picture"?3:t.clear?2:1:0,!t||t.look==="picture"||!t.inks.length)return;let e=this.gl,r=e.createTexture(),s=e.createFramebuffer(),n=this.painter??=new J(e,ht,`${G}${gt}`);n.check(),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,r),e.texStorage2D(e.TEXTURE_2D,Math.log2(ne)+1,e.SRGB8_ALPHA8,ne,ne),e.bindFramebuffer(e.FRAMEBUFFER,s),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0),e.viewport(0,0,ne,ne),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),e.useProgram(n.id),e.uniform4fv(n.at("inks"),new Float32Array(24).map((o,l)=>{let d=t.inks[l>>2]?.[l%4]??0;return l%4===3?d:d/255})),e.uniform1i(n.at("look"),xe.indexOf(t.look)),e.uniform1i(n.at("under"),xe.indexOf(t.under)),e.uniform1i(n.at("count"),t.inks.length),e.uniform1i(n.at("base"),t.base),e.uniform1ui(n.at("seed"),t.seed??1),e.uniform1f(n.at("rim"),i),e.bindVertexArray(this.empty),e.drawArrays(e.TRIANGLES,0,3),e.deleteFramebuffer(s),e.bindTexture(e.TEXTURE_2D,r),e.generateMipmap(e.TEXTURE_2D),this.finer();for(let o of["ink","ink_under"]){let l=this.art.get(o);l&&l!==this.art.get(o==="ink"?"ink_under":"ink")&&e.deleteTexture(l)}this.art.set("ink",r),this.art.set("ink_under",r)}field(t,i){let e=this.gl,r=e.createTexture(),s=e.createFramebuffer();return e.bindTexture(e.TEXTURE_2D,r),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA16F,t,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.bindFramebuffer(e.FRAMEBUFFER,s),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0),{fbo:s,texture:r}}fit(t,i){if(this.size[0]===t&&this.size[1]===i)return;let e=this.gl;this.canvas.width=t,this.canvas.height=i,this.size=[t,i];for(let o of[this.light,this.keep])o&&(e.deleteFramebuffer(o.fbo),e.deleteTexture(o.texture));this.many&&(e.deleteFramebuffer(this.many.fbo),e.deleteRenderbuffer(this.many.colour),e.deleteRenderbuffer(this.many.depth)),this.light=this.field(t,i),this.keep=this.field(t,i);let r=e.createFramebuffer(),s=e.createRenderbuffer(),n=e.createRenderbuffer();e.bindFramebuffer(e.FRAMEBUFFER,r),e.bindRenderbuffer(e.RENDERBUFFER,s),e.renderbufferStorageMultisample(e.RENDERBUFFER,this.samples,e.RGBA16F,t,i),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,s),e.bindRenderbuffer(e.RENDERBUFFER,n),e.renderbufferStorageMultisample(e.RENDERBUFFER,this.samples,e.DEPTH_COMPONENT24,t,i),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,n),this.many={fbo:r,colour:s,depth:n},this.changed=!0}look(t,i,e){let r=[],s=(g,y)=>{r.push(g[0],g[1],g[2],y)},n=Ge(se(t.lid),i),[o,l]=t.grooves(),d=ie(t.yaw);s(n.eye,Me),s(n.right,n.cx),s(n.up,n.cy),s(n.ahead,n.k),r.push(Math.round(i.w*i.res),Math.round(i.h*i.res),t.spin,0),s(qe,this.stained),r.push(.0085,.0085,.0085,1);let u=t.record!==0&&t.act==="none"&&d<o+2&&d>l-4,m=N(Ee(t.yaw),[O,0,$]),p=t.starts.slice(0,32);r.push(d,Math.atan2(m[2],m[0]),u?Math.min(1,Math.max(0,(t.lift-.15)*3)):0,p.length);let[v,f]=t.disc();r.push(o,p.length?t.radius_at(t.long)-.4:l,t.record===17?45:50,t.record?f:0),s(ot,0),s(Gt,0);let b=k.flat([0,0,0]);for(let g of[b,b,Bt(t.yaw),v,Ut(t.yaw,t.lift*Ot)])for(let y of[g.at,g.ex,g.ey,g.ez])s(y,0);for(let g of We(ke*re(t.lid)))s(g.at,g.long),s(g.u,g.wide),s(g.w,0),s(g.n,0);for(let g=0;g<32;g++)r.push(t.radius_at(p[g]??0));return r.push(t.record&&t.act==="none"?1:0,t.record===17?87.2:H,t.back?1:0,e?1:0),new Float32Array(r)}same(t){let i=this.was;if(i){let e=!0;for(let r=0;r<t.length&&e;r++){let s=r>>2,n=11+Ke*4;if(r===18||r===19||s===7||s>=n+1&&s<=n+3&&s!==n+2)continue;let o=s>=11&&s<31,l=o?s%4===3?.05:4e-4:0;Math.abs(t[r]-i[r])>l&&(e=!1)}if(e)return!0}return this.was=t,!1}use(t,i){this.gl.useProgram(t.id),i&&this.gl.uniform4fv(t.at("u"),i)}bind(t,i,e,r,s=null){let n=this.gl;n.activeTexture(n.TEXTURE0+e),n.bindTexture(n.TEXTURE_2D,r),n.bindSampler(e,s),n.uniform1i(t.at(i),e)}part(t,i){let e=this.gl,r=this.parts[i];r&&(e.uniform1i(t.at("part"),i),e.bindVertexArray(r.way),e.drawArrays(e.TRIANGLES,0,r.corners))}surfaces(t,i,e,r,s){this.use(this.solid,t),this.maps(this.solid),this.bind(this.solid,"art",2,i),this.bind(this.solid,"under",3,e),this.bind(this.solid,"sticker",4,this.art.get("sticker")),this.bind(this.solid,"strip",5,this.art.get("strip")),this.bind(this.solid,"ink",6,r),this.bind(this.solid,"ink_under",7,s)}maps(t){this.bind(t,"map",0,this.map.texture,this.map.soft),this.bind(t,"raw_map",1,this.map.texture,this.map.raw)}begin(){let t=this.gl;t.bindFramebuffer(t.FRAMEBUFFER,this.many.fbo),t.viewport(0,0,this.size[0],this.size[1]),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.enable(t.DEPTH_TEST),t.depthFunc(t.LESS),t.depthMask(!0),t.disable(t.BLEND)}end(t){let i=this.gl,[e,r]=this.size;i.bindFramebuffer(i.READ_FRAMEBUFFER,this.many.fbo),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,t.fbo),i.blitFramebuffer(0,0,e,r,0,0,e,r,i.COLOR_BUFFER_BIT,i.NEAREST),i.bindFramebuffer(i.READ_FRAMEBUFFER,this.many.fbo),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,[i.COLOR_ATTACHMENT0,i.DEPTH_ATTACHMENT])}draw(t,i,e){let r=this.gl;if(r.isContextLost())return;let s=$t(t.lid,i,e);this.fit(Math.round(s.w*e),Math.round(s.h*e));let n=JSON.stringify([t.knobs,t.record===17]);if(n!==this.knobs){this.knobs=n;let y=new ee;Lt(y,t.knobs),t.record===17?It(y):Dt(y),this.give(Te,y)}if(t.record&&t.record!==this.there){this.there=t.record;let y=new ee;Ft(y,k.flat([0,0,0]),t.record),this.give(Ke,y)}let o=this.look(t,s,e<1.6&&this.options.samples>2),l=o[35],d=this.same(o)&&!this.changed;this.changed=!1;let u=this.art.get(t.back?"under":"label"),m=this.art.get(t.back?"label":"under"),p=this.art.get(t.back?"ink_under":"ink"),v=this.art.get(t.back?"ink":"ink_under");if(d)this.kept||(this.begin(),this.surfaces(o,u,m,p,v),this.part(this.solid,Xe),this.part(this.solid,Te),this.end(this.keep),this.kept=!0);else{this.kept=!1,r.bindFramebuffer(r.FRAMEBUFFER,this.map.fbo),r.viewport(0,0,this.options.map,this.options.map),r.enable(r.DEPTH_TEST),r.depthFunc(r.LESS),r.depthMask(!0),r.disable(r.BLEND),r.clear(r.DEPTH_BUFFER_BIT),this.use(this.shade,o);for(let y=0;y<5;y++)y===Ke&&l<.5||this.part(this.shade,y)}this.begin(),this.kept&&(r.disable(r.DEPTH_TEST),this.use(this.again,null),this.bind(this.again,"lights",0,this.keep.texture),r.bindVertexArray(this.empty),r.drawArrays(r.TRIANGLES,0,3),r.enable(r.DEPTH_TEST),r.colorMask(!1,!1,!1,!1),this.use(this.mask,o),this.part(this.mask,Xe),this.part(this.mask,Te),r.colorMask(!0,!0,!0,!0)),this.surfaces(o,u,m,p,v),this.kept||(this.part(this.solid,Xe),this.part(this.solid,Te)),this.part(this.solid,qt),this.part(this.solid,Xt),r.blendFunc(r.ONE,r.ONE_MINUS_SRC_ALPHA),l>0&&((l<1||this.stained===2)&&r.enable(r.BLEND),this.part(this.solid,Ke)),r.enable(r.BLEND),r.depthMask(!1),this.use(this.glass,o),this.maps(this.glass),this.bind(this.glass,"badge",2,this.art.get("badge")),this.bind(this.glass,"art",3,u),this.bind(this.glass,"ink",4,p),r.bindVertexArray(this.empty);let f=[o[0],o[1],o[2]],b=[o[12],o[13],o[14]],g=We(ke*re(t.lid)).map((y,E)=>({i:E,far:X(N([0,1,2].map(S=>y.at[S]+_(y.u,y.long/2)[S]+_(y.w,y.wide/2)[S]),f),b)}));g.sort((y,E)=>E.far-y.far);for(let{i:y}of g)r.uniform1i(this.glass.at("part"),y),r.drawArrays(r.TRIANGLE_STRIP,0,4);r.depthMask(!0),this.end(this.light),r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,this.size[0],this.size[1]),r.disable(r.DEPTH_TEST),r.disable(r.BLEND),this.use(this.finish,null),this.bind(this.finish,"lights",0,this.light.texture),r.drawArrays(r.TRIANGLES,0,3)}close(){this.gl.getExtension("WEBGL_lose_context")?.loseContext()}};async function ae(a){let t=await fetch(a);if(!t.ok)throw new Error(`${t.status}`);return createImageBitmap(await t.blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"})}function jt(a,t,i,e,r,s){let o=document.createElement("canvas");o.width=o.height=768;let l=o.getContext("2d");if(a){let u=Math.min(a.width,a.height);l.imageSmoothingQuality="high",l.drawImage(a,(a.width-u)/2,(a.height-u)/2,u,u,0,0,768,768)}else{let u=0;for(let m of e)u=(u*31+m.charCodeAt(0))%360;l.fillStyle=`hsl(${u} 45% 28%)`,l.fillRect(0,0,768,768)}let d=(u,m,p)=>{l.font=`600 ${p}px "Helvetica Neue", Helvetica, Arial, sans-serif`;let v=2*Math.sqrt(Math.max(0,(768*.47)**2-(Math.abs(u-768/2)+p)**2))-p*1.6,f=m;for(;f.length>4&&l.measureText(f).width>v;)f=`${f.replace(/…$/,"").slice(0,-1)}\u2026`;let b=l.measureText(f).width+p*1.2;l.fillStyle="rgba(0,0,0,.62)",l.beginPath(),l.roundRect((768-b)/2,u-p*.75,b,p*1.5,p*.3),l.fill(),l.fillStyle="#f2ead8",l.textAlign="center",l.textBaseline="middle",l.fillText(f,768/2,u+p*.04)};return s&&(d(768*.24,e,38),d(768*.33,r,30)),d(768*.79,`SIDE ${t}  \xB7  ${i>40?"45":"33\u2153"} RPM`,30),o}var yi=[["speed",132,14,94,17],["cue",601,14,126,17],["size",826,14,95,17],["start",958,13,144,19]],wi=[385,128,28,10],je=class{constructor(t,i,e,r){this.link=t;this.files=i;this.quality=e;this.tell=r;c(this,"root",document.createElement("div"));c(this,"m",new $e);c(this,"figures",{fps:0,ms:0,w:0,h:0});c(this,"canvas",null);c(this,"stage",null);c(this,"seen",!1);c(this,"wide",0);c(this,"frame",0);c(this,"last",0);c(this,"first",!0);c(this,"was",null);c(this,"act_seen",0);c(this,"scale",1);c(this,"coarse",!1);c(this,"times",[]);c(this,"broken",!1);c(this,"mine",!1);c(this,"lean",0);c(this,"reach",null);c(this,"labels","");c(this,"dyed","");c(this,"logo");c(this,"size",new ResizeObserver(()=>this.fit()));c(this,"view",new IntersectionObserver(t=>{this.seen=t[t.length-1].isIntersecting,this.seen&&this.wake()}));c(this,"shown",()=>{this.last=0,this.wake()});this.root.className="deck",this.coarse=e==="low",this.size.observe(this.root),this.view.observe(this.root),document.addEventListener("visibilitychange",this.shown),this.root.addEventListener("pointerdown",s=>this.down(s)),this.root.addEventListener("pointermove",s=>this.move(s)),this.root.addEventListener("pointerup",s=>this.up(s)),this.root.addEventListener("pointercancel",()=>this.cancel()),this.root.addEventListener("touchstart",s=>{s.touches.length===1&&this.near(...this.point(s.touches[0]))&&s.preventDefault()},{passive:!1})}close(){cancelAnimationFrame(this.frame),this.size.disconnect(),this.view.disconnect(),document.removeEventListener("visibilitychange",this.shown),this.stage?.close(),this.stage=null}follow(t){let i=this.m,e=this.was,r=this.link.now(),s=t.record?.size??0;this.was=t,i.open=t.lid,i.fast=t.fast,i.motor=t.motor,i.long=t.groove?.secs??1200,i.starts=t.groove?.cuts.map(l=>l.at)??[];let n=t.side%2===1,o=r-t.act_at;t.act!=="none"&&t.act_at!==this.act_seen&&o<Oe[t.act]?(i.act=t.act,i.act_at=this.first?o:0,t.act!=="off"&&(i.record=s),i.back=t.act==="turn"?!n:n):i.act==="none"&&(i.record=s,i.back=n),this.act_seen=t.act_at,i.cue_up!==t.cue_up&&(i.cue_up=t.cue_up,i.way==="none"&&!i.hand&&!this.first&&i.yaw>D+1&&(t.cue_up?i.raise():i.lift_to=0)),i.at=this.link.place(),i.hand||this.arm(t,e),this.first&&(i.lid=t.lid?1:0,i.rpm=i.target(),this.first=!1,this.fit()),this.paint(t),this.sign(t.logo),this.wake()}arm(t,i){let e=this.m,r=this.link.now(),s=ce(e.radius_at(e.at));t.phase==="lead"?(i?.phase!=="lead"||i.touch!==t.touch)&&e.lead(t.at):t.phase==="play"?i&&!this.first?e.way!=="lead"&&Math.abs(e.yaw-s)>1.5&&(e.way="lead",e.raise(),e.way_to=s):(e.yaw=s,e.lift=e.lift_to=t.cue_up||r<t.touch?1:0,t.cue_up||(e.lift_to=0)):t.phase==="hand"?i?.phase!=="hand"&&(e.way="none",e.raise()):e.yaw>D+.4?e.way!=="home"&&e.go_home():e.way!=="none"&&(e.way="none",e.lift_to=0),e.motor=t.motor}async paint(t){let i=this.stage,e=t.record;if(!e||!i)return;let r=e.labels.filter(Boolean).length>0,s=JSON.stringify([e.uri,r?e.labels:e.pages[0]??e.image,t.side>>1,t.print]),n=JSON.stringify([e.ink,e.size]);if(n!==this.dyed){this.dyed=n;let p=e.ink?.look==="picture"?await Promise.all((e.ink.faces??[]).map(v=>v?ae(v).catch(()=>null):null)):[];if(this.dyed!==n||this.stage!==i)return;p.length&&!p[0]?i.dye(null,0):(p[0]&&(i.picture("ink",p[0]),i.picture("ink_under",p[1]??p[0])),i.dye(e.ink,e.size===17?87.2:H)),this.wake()}if(s===this.labels)return;this.labels=s;let o=await Promise.all([0,1].map(p=>e.labels[p]?ae(e.labels[p]).catch(()=>null):null)),l=e.pages[0]??e.image,d=o[0]&&o[1]?null:l?await ae(l).catch(()=>e.image&&e.image!==l?ae(e.image).catch(()=>null):null):null;if(this.labels!==s||this.stage!==i)return;let u=t.side&-2,m="ABCDEFGHIJKLMNOPQRSTUVWXYZ";for(let p of[0,1])i.picture(p?"under":"label",o[p]??jt(d,m[(u+p)%26],e.rpm,e.name,e.artist,t.print||!d));this.wake()}async sign(t){if(!this.stage||t===this.logo)return;this.logo=t;let[i,e]=await Promise.all([ae(`${this.files}/strip.png`),ae(t??`${this.files}/badge.png`)].map(r=>r.catch(()=>null)));this.logo!==t||!this.stage||(i&&this.stage.picture("strip",t&&e?xt(i,e):i),e&&this.stage.picture("badge",t?vt(e):e),this.wake())}build(){if(this.stage||this.broken)return!!this.stage;this.canvas?.remove();let t=this.canvas=document.createElement("canvas");t.addEventListener("webglcontextlost",i=>{i.preventDefault(),this.canvas===t&&(this.stage=null,this.labels=this.dyed="",setTimeout(()=>this.wake(),1e3))}),this.root.append(t);try{this.stage=new Ye(t,this.coarse?{samples:2,map:1024}:{samples:4,map:2048})}catch(i){return this.broken=!0,t.remove(),this.tell.no_webgl(i instanceof Error?i.message:String(i)),!1}return ae(`${this.files}/sticker.png`).then(i=>{this.stage?.picture("sticker",i),this.wake()},()=>{}),this.logo=void 0,this.sign(this.was?.logo??null),this.fit(),this.was&&this.paint(this.was),!0}fit(){if(this.wide=this.root.clientWidth,!this.wide)return;let t=this.wide/Y;this.root.style.height=`${Z(this.m.lid).h*t}px`,this.canvas&&(this.canvas.style.width=`${this.wide}px`,this.canvas.style.height=`${nt*t}px`),this.wake()}wake(){!this.frame&&this.seen&&!this.first&&document.visibilityState!=="hidden"&&(this.frame=requestAnimationFrame(t=>this.draw(t)))}draw(t){if(this.frame=0,!this.seen||!this.wide||!this.build()||!this.stage)return;let i=this.last?t-this.last:16;if(this.quality==="low"&&this.last&&i<28){this.wake();return}this.last=t;let e=this.m,r=e.lid;e.at=this.link.place(),e.step(Math.min(i/1e3,1)),e.lid!==r&&(this.root.style.height=`${Z(e.lid).h*this.wide/Y}px`);let s=this.wide/Y*Math.min(window.devicePixelRatio||1,this.coarse?1.5:2),n=performance.now(),o=e.still();this.stage.draw(e,nt,o?s:s*this.scale),this.pace(i,performance.now()-n),o?(this.last=0,this.times=[]):this.wake()}pace(t,i){if(t>1e3||!this.canvas)return;this.times.push(t);let e=this.times.reduce((r,s)=>r+s,0)/this.times.length;this.figures={fps:1e3/e,ms:this.figures.ms*.9+i*.1,w:this.canvas.width,h:this.canvas.height},!(this.times.length<45&&(this.times.length<5||e*this.times.length<1500))&&(this.times=this.times.slice(-20),!(this.quality!=="auto"||e<24)&&(this.times=[],this.scale>.62?this.scale=Math.max(.6,this.scale*(e>60?.6:.84)):this.coarse||(this.coarse=!0,this.scale=.8,this.stage?.close(),this.stage=null,this.labels=this.dyed="")))}point(t){let i=this.root.getBoundingClientRect(),e=i.width/Y;return[(t.clientX-i.left)/e,(t.clientY-i.top)/e]}angle(t,i){let e=at(se(this.m.lid),Z(this.m.lid),t,i,ve);return Math.atan2(e[2]-F,e[0]-C)*180/Math.PI}near(t,i){let e=this.m;if(e.lid<1||!e.open||e.act!=="none")return!1;let r=se(1),s=Z(1),[n,o]=j(r,s,[C,ve,F]),l=Ee(e.yaw),[d,u]=j(r,s,[l[0],l[1]+ve-_e,l[2]]),m=d-n,p=u-o,v=Math.min(1.12,Math.max(.3,((t-n)*m+(i-o)*p)/Math.max(1,m*m+p*p)));return Math.hypot(t-n-m*v,i-o-p*v)<Math.max(v>.85?34:20,14*Y/Math.max(1,this.wide))}key(t,i){if(this.m.lid<1)return null;let e=se(1),r=Z(1),s=Math.max(3,8*Y/Math.max(1,this.wide)),n=(m,p)=>t>Math.min(m[0],p[0])-s&&t<Math.max(m[0],p[0])+s&&i>Math.min(m[1],p[1])-s&&i<Math.max(m[1],p[1])+s;for(let[m,p,v,f,b]of yi)if(n(j(e,r,rt(p,v)),j(e,r,rt(p+f,v+b))))return m;let[o,l,d,u]=wi;return n(j(e,r,[o,.4,l]),j(e,r,[o+d,.4,l+u]))?"favorites":null}down(t){if(t.button||!this.was)return;let[i,e]=this.point(t);this.root.setPointerCapture(t.pointerId),this.reach={x:i,y:e,far:!1,key:this.key(i,e)},this.reach.key?this.m.finger=this.reach.key==="favorites":this.near(i,e)&&(this.m.take(),this.mine=!0,this.lean=this.angle(i,e)-this.m.yaw,this.link.do("take")),this.wake()}move(t){let[i,e]=this.point(t);if(!this.reach){t.pointerType==="mouse"&&(this.root.style.cursor=this.near(i,e)?"grab":"pointer");return}Math.abs(i-this.reach.x)+Math.abs(e-this.reach.y)>6&&(this.reach.far=!0),this.mine&&(this.root.style.cursor="grabbing",this.m.pull(this.angle(i,e)-this.lean),this.wake())}up(t){let i=this.reach,e=this.m,r=this.was;if(this.reach=null,e.finger=!1,this.wake(),!i||!r)return;if(this.mine){this.mine=!1;let l=e.let_go();this.link.do("drop",l);return}if(i.far)return;let[s,n]=this.point(t);if(e.lid<1||!e.open){this.link.do("lid",!e.open);return}if(i.key){this.press(i.key,r);return}let o=at(se(1),Z(1),s,n,_e);Math.hypot(o[0]-O,o[2]-$)<H?this.tell.menu():this.link.do("lid",!1)}cancel(){this.reach=null,this.m.finger=!1,this.mine&&(this.mine=!1,this.m.hand=!1,this.m.go_home(),this.link.do("drop",null)),this.wake()}press(t,i){t==="start"&&(this.m.start_down=1,this.link.do("start")),t==="cue"&&this.link.do("cue",!i.cue_up),t==="speed"&&this.link.do("fast",!i.fast),t==="favorites"&&this.tell.favorites()}};var dt=class extends Q{constructor(){super(...arguments);c(this,"deck",null);c(this,"bar",h("div",{class:"bar"}));c(this,"figures",h("div",{class:"figures"}));c(this,"level",pe("",()=>{},()=>{}));c(this,"tick",0);c(this,"mark",null)}static getStubConfig(){return{}}static getConfigForm(){return{schema:[{name:"quality",selector:{select:{mode:"dropdown",options:["auto","high","low"]}}},{name:"bar",selector:{boolean:{}},default:!0},{name:"figures",selector:{boolean:{}}}]}}setConfig(i){if(i.quality&&!["auto","high","low"].includes(i.quality))throw new Error("quality: auto, high, low");super.setConfig(i)}getCardSize(){return 11}open(i,e){this.deck=new je(i,oe,this.config.quality??"auto",{menu:()=>e.menu(),favorites:()=>e.choose(!0),no_webgl:s=>{this.deck.root.replaceChildren(h("p",{class:"sorry"},`${this.t("no_webgl")} (${s})`))}}),this.deck.root.setAttribute("aria-label","KAYATO PL-333");let r=Ae(150,s=>i.do("volume",s/100));return this.level=pe(this.t("volume"),r,r),this.bar=h("div",{class:"bar"}),this.bar.hidden=this.config.bar===!1,this.figures=h("div",{class:"figures"}),this.figures.hidden=!this.config.figures,this.tick=window.setInterval(()=>this.numbers(),500),h("div",{class:"stack"},this.deck.root,this.bar,this.figures)}shut(){clearInterval(this.tick),this.deck?.close(),this.deck=null}show(i){this.deck?.follow(i),this.line(i),this.numbers()}line(i){let e=i.groove?.cuts[i.cut],r=i.phase==="play"&&e,s=i.record?r?`${e.title} \xB7 ${i.record.artist}`:`${i.record.name} \xB7 ${i.record.artist}`:this.t("choose"),n=i.phase==="play"&&!i.cue_up&&!i.player?this.t("no_player"):s;this.level.follow(Math.round(i.volume*100),Math.round(i.limit*100));let o=this.windows;this.bar.firstChild||(this.mark=o.heart(l=>{let d=this.link?.state?.record;d&&this.link.favor(d.uri,l)}),this.bar.append(w(h("button",{class:"what"}),()=>o.menu()),this.mark.root,w(h("button",{class:"where"}),()=>void o.speakers()),h("label",{class:"level"},z("speaker"),this.level.root),w(h("button",{class:"dim"},this.t("figures")),()=>{this.figures.hidden=!this.figures.hidden,this.numbers()}),w(h("button",{class:"gear","aria-label":this.t("settings"),title:this.t("settings")},z("gear")),()=>o.settings()))),this.mark.root.hidden=!i.record,this.mark.set(!!i.record?.favorite),this.bar.querySelector(".what").textContent=n,this.bar.querySelector(".where").textContent=o.player(i)}numbers(){let i=this.link?.state,e=this.deck;if(this.figures.hidden||!i||!e)return;let r=e.figures,s=l=>l===null?"\u2013":`${l.toLocaleString(this.tongue,{minimumFractionDigits:1,maximumFractionDigits:1})} s`,n=(l,d,u)=>h("div",{class:"row",title:u&&this.t(u)},h("span",{class:"dim"},this.t(l)),h("b",{},d)),o=h("div",{class:"rows"},n("delay",s(i.delay),"delay_help"),n("lead",s(i.lead)),n("sound",this.t(`s_${i.sound}`)),n("pictures",r.fps?`${Math.round(r.fps)}/s`:"\u2013"),n("size",r.w?`${r.w} \xD7 ${r.h}`:"\u2013"));this.figures.firstChild||this.figures.append(h("div"),h("div",{class:"ear"},w(h("button",{class:"main"},this.t("heard")),()=>this.link?.do("heard")),h("span",{class:"dim"},this.t("heard_help")),w(h("button",{class:"dim"},this.t("reset")),()=>this.link?.do("ear",0)))),this.figures.firstChild.replaceWith(o),this.figures.querySelector(".main").disabled=i.sound!=="on"&&i.sound!=="asked"}},ki=window;for(let[a,t,i,e]of[["kayato-card",dt,"KAYATO","PL-333"],["kayato-control-card",Fe,"KAYATO Control","Controls of the turntable \xB7 Bedienung des Plattenspielers"],["kayato-covers-card",De,"KAYATO Covers","Record stand to flip through \xB7 Plattenst\xE4nder zum Durchbl\xE4ttern"]])customElements.get(a)||(customElements.define(a,t),(ki.customCards??=[]).push({type:a,name:i,description:e,documentationURL:"https://github.com/Nachklang-io/kayato-homeassistant"}));console.info(`KAYATO ${Mt}`);
