// The war map's own elements and styles. They live in a shadow root, so names here never clash with the game's.
export const CSS=`:host{--bone:#efe9dc;--red:#ff5226;--ice:#8fe9ff;--hot:#ffb02e;--ink:#101315;--dim:#b3b1a8;--pan:#0c1316f7;color-scheme:dark}
*{box-sizing:border-box;margin:0;min-width:0}[hidden]{display:none!important}
:host{position:fixed;inset:0;z-index:4;pointer-events:none;color:var(--bone);font:600 18px/1.35 Rajdhani,system-ui,sans-serif}:host([hidden]){display:none}button,a,input,#pan{pointer-events:auto}
h1,h2,h3,button,.num{font-family:Rajdhani,sans-serif;line-height:1.05}
button{font-size:21px;font-weight:700;min-height:44px;padding:9px 18px;border:0;cursor:pointer;color:var(--bone);background:#22282be6}
button:hover{background:#343c40}button:focus-visible,a:focus-visible{outline:3px solid var(--ice);outline-offset:2px}
.hot{background:var(--red);color:#160500}.hot:hover{background:#ff6c45}.bone{background:var(--bone);color:var(--ink)}.bone:hover{background:#fff}
button[aria-pressed=true]{background:var(--bone);color:var(--ink)}button:disabled{opacity:.45;cursor:default}
a{color:var(--ice)}
#top{position:fixed;left:0;right:0;top:0;padding:16px 22px 34px;display:flex;gap:12px 26px;align-items:flex-start;background:linear-gradient(#05080ae0,#05080a00);pointer-events:none;z-index:3}#top>*{pointer-events:auto}
h1{font-size:46px;font-weight:700;letter-spacing:-.01em}
#secs{display:flex;gap:6px;flex-wrap:wrap}#secs button{font-size:18px}
#stats{margin-left:auto;display:flex;gap:22px;text-align:right}#stats div{font:500 12px/1.3 "IBM Plex Mono",monospace;color:var(--dim)}#stats b{display:block;font:700 31px/1 Rajdhani,sans-serif;color:var(--bone)}
#labels button{position:fixed;left:0;top:0;transform:translate(-50%,0);display:flex;align-items:center;gap:7px;background:#0a1013d9;padding:5px 12px 5px 8px;font-size:20px;white-space:nowrap;z-index:2;will-change:transform;border:0}
#labels button svg{width:22px;height:22px;flex:none}#labels small{display:block;font:500 12px/1.1 "IBM Plex Mono",monospace;color:var(--dim);text-align:left}
#labels .open{background:var(--red);color:#160500}#labels .open small{color:#3a1005}#labels .raid{background:var(--hot);color:#1d1000}#labels .raid small{color:#452a00}#labels .mine{background:#0d3a47f0;color:#dff8ff}#labels .mine small{color:#a7d9e6}#labels .locked,#labels .wrecked{color:#b9b7ae}
#marks span{position:fixed;left:0;top:0;display:flex;align-items:center;gap:7px;font:700 18px/1 Rajdhani,sans-serif;text-shadow:0 1px 3px #000,0 0 8px #000;pointer-events:none;z-index:2;white-space:nowrap}#marks b{display:grid;place-items:center;width:26px;height:26px;background:var(--red);color:#160500;border-radius:50%;text-shadow:none;font-weight:700}#marks .deck{color:var(--dim);font-size:18px}#marks .here b{background:var(--ice)}
#foot{position:fixed;left:22px;bottom:18px;z-index:3;max-width:min(600px,calc(100vw - 44px))}#foot h2{font-size:23px;margin-bottom:7px}
#def{display:flex;flex-wrap:wrap;gap:6px}#def span{background:#0c1316e0;padding:6px 12px;font-size:17px;line-height:1.3}#def span b{color:var(--hot)}#def .cut{color:#8f918c;text-decoration:line-through}#def .cut b{color:inherit}
#acts{position:fixed;right:22px;bottom:18px;display:flex;gap:6px;z-index:3}#acts button{font-size:18px}
#pan{position:fixed;right:0;top:0;bottom:0;width:410px;max-width:100vw;background:var(--pan);padding:20px 22px 24px;overflow-y:auto;z-index:5;display:flex;flex-direction:column;gap:14px}
#pan h2{font-size:42px;font-weight:700;padding-right:50px}#pan h3{font-size:22px}#pan p{color:#dcd7ca}#x{position:absolute;right:12px;top:14px;width:46px;padding:0;font-size:26px;background:none}
#plan{width:100%;aspect-ratio:360/190;display:block;background:#0a1215}
ol{list-style:none;padding:0;display:grid;gap:3px}#beats li{padding:5px 10px;color:#a9aaa3;line-height:1.3;transition:background .2s}#pan #awe{font:700 25px/1.2 Rajdhani,sans-serif;color:var(--hot)}#beats li.on{background:#1c2b30;color:var(--bone)}
.seg{display:flex;gap:6px;flex-wrap:wrap}.seg button{flex:1;padding:8px 10px;font-size:18px;white-space:nowrap}
dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 16px}dt{color:var(--dim);font:500 13px/1.85 "IBM Plex Mono",monospace}
#go{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:auto}#go .w{grid-column:1/-1}
#stops li{display:grid;grid-template-columns:30px minmax(0,1fr);gap:2px 10px;padding:7px 0;line-height:1.35}#stops b.n{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--red);color:#160500;font:700 18px/1 Rajdhani,sans-serif}#stops strong{font:700 21px/1.2 Rajdhani,sans-serif}#stops em{font-style:normal;font-size:13px;color:var(--ice);margin-left:8px;font-weight:500;font-family:"IBM Plex Mono",monospace}#stops span{grid-column:2;color:#cfcabd;font-size:17px}
#parts{display:grid;gap:6px}#parts button{display:block;width:100%;text-align:left;font-size:20px;line-height:1.15}#parts small{display:block;font:600 16px/1.25 Rajdhani,sans-serif;margin-top:2px;opacity:.85}#room{background:#1c2b30;padding:10px 14px}
#pan{transition:opacity .35s}#go{position:sticky;bottom:-24px;margin:auto -22px 0;padding:10px 22px;background:var(--pan);z-index:2}#pan.wait{opacity:0;pointer-events:none}#veil{position:fixed;inset:0;opacity:0;pointer-events:none;z-index:4}#skip{position:fixed;right:22px;bottom:18px;z-index:7}#parts button small{opacity:.7}#brand{position:fixed;left:22px;top:18px;z-index:3}#aim{border:0}#aim h3{color:var(--hot);font-size:21px}#aim strong{display:block;font:700 29px/1.1 Rajdhani,sans-serif;margin-top:3px}#pan .wh{color:var(--dim)}#kl{font:700 25px/1.2 Rajdhani,sans-serif;color:var(--hot)}#kills{width:100%;accent-color:var(--red);height:32px}#labels .fallen{color:#e0a294}#labels .done{color:#bfeeff}
#toast{position:fixed;left:50%;top:104px;transform:translateX(-50%);z-index:6;background:var(--bone);color:var(--ink);padding:12px 20px;max-width:min(560px,92vw);font:700 22px/1.25 Rajdhani,sans-serif;text-align:center}
@media(max-width:1000px){#foot{bottom:74px}#toast{top:150px}#top{flex-wrap:wrap;padding:12px 16px 26px}h1{font-size:35px}#secs{order:3;width:100%}#secs button{font-size:17px;padding:8px 12px;flex:1}#pan{width:370px}}
@media(max-width:700px){#top{gap:8px 14px}#stats{gap:14px}#stats b{font-size:22px}#labels button{font-size:17px;padding:4px 9px 4px 6px;min-height:40px}#labels small{display:none}#pan{width:100%;top:38%;padding:16px 16px 20px}#pan h2{font-size:34px}#marks .t{display:none}#foot{left:16px;right:16px;bottom:70px}#foot h2{font-size:20px}#def span{padding:4px 9px;font-size:13px}#def i{display:none}#acts{left:16px;right:16px;bottom:14px}#acts button{flex:1 1 auto;padding:8px 6px;font-size:17px;white-space:nowrap}#secs button{padding:8px 6px}#secs span{display:none}#toast{top:130px;width:92vw}}
#def i{font-style:normal}
#labels .gal{flex-direction:column;background:#0a1013c4;padding:9px 18px 10px;font-size:29px;line-height:1;min-height:84px}#labels .gal i,#act i{display:block;font:600 14px/1.5 "IBM Plex Mono",monospace;color:var(--hot);text-align:left}#labels .gal small{font-size:13px;margin-top:6px}#labels .gal.shut{color:#9a988f}#labels .gal.shut i{color:#9a988f}
#act::before{content:"";position:absolute;inset:-60px -140px -160px -12vw;z-index:-1;background:radial-gradient(closest-side,#05080ae0,#05080a90 55%,#05080a00)}
#act{position:fixed;left:6vw;bottom:11vh;z-index:6;max-width:min(860px,86vw);text-shadow:0 2px 22px #000,0 0 6px #000a}#act i{font-size:19px}#act b{display:block;font:700 clamp(56px,8vw,118px)/.95 Rajdhani,sans-serif;letter-spacing:-.02em}#act p{font-size:25px;max-width:34em;margin-top:12px}#pan #why{margin-top:8px;color:#dcd7ca;font-weight:600}#act button{display:block;margin-top:18px;text-shadow:none}
#labels .soon{color:#a5a299;background:#0a1013a8}#labels .soon svg{opacity:.6}#soon{background:#1c2b30;padding:10px 14px}#veil.out{transition:opacity .35s}
`;
export const HTML=`<header id="top"><h1>Galactic war</h1><div id="secs"></div><div id="stats"></div></header>
<div id="labels"></div><div id="marks"></div>
<section id="foot"><h2 id="footT"></h2><div id="def"></div></section>
<div id="acts"><button id="bYard">Repair yard</button><button id="bFleet">Fleet and guns</button><button id="bStory">Story</button><button id="bNew">Start over</button><button id="bTitle">Title screen</button></div>
<div id="brand" hidden><button id="bOut">Back to the map</button></div><aside id="pan" hidden></aside><div id="veil"></div><button id="skip" hidden>Skip</button><div id="act" role="status" hidden></div><div id="toast" role="status" hidden></div>
`;
