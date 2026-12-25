import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const [port,q]=process.argv.slice(2); const b=await chromium.launch(), p=await b.newPage({viewport:{width:480,height:270}});
await p.goto(`http://127.0.0.1:${port}/index.html?dev&q=${q}`); await p.waitForFunction(()=>window.lab?.ready,null,{timeout:60000}); await p.evaluate(()=>window.lab.ready);
console.log(port,q,await p.evaluate(()=>{const g=window.game,o=[];g.frame=()=>{};g.freeCam=true;const gl=g.view.gl,I=gl.info;I.autoReset=false;const V={camp:[-290,30,-340,10],gate:[250,10,304,0],plaza:[402,10,378,-6],field:[60,30,200,6]};g.setHour('morning');
for(const n in V){const [x,z,tx,tz]=V[n],y=g.world.sol.floor(x,z,40)+1.9,c=g.view.cam;c.position.set(x,y,z);c.lookAt(tx,y-1,tz);c.updateMatrixWorld();for(let i=0;i<2;i++){I.reset();g.world.update(1/60,g.view.focus);g.draw();c.position.set(x,y,z);c.lookAt(tx,y-1,tz);c.updateMatrixWorld();g.view.render(1/60,1/60);}o.push(n+' '+(I.render.triangles/1e6).toFixed(2)+'M tris '+I.render.calls+' calls');}
return o.join(' | ');})); await b.close();
