/* Silent, locally drawn stories. The published text is the only caption source. */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const {sin, PI} = Math;
  function ease(a, b, t) {
    const x = Math.max(0, Math.min(1, (t-a)/(b-a)));
    return x*x*(3-2*x);
  }
  const move = (el, s) => el.setAttribute("transform", s);
  const rotate = (el, d, x, y) => move(el, "rotate("+d+" "+x+" "+y+")");
  const alpha = (el, value) => { el.style.opacity = value; };
  const place = (x, y) => "translate("+x+" "+y+")";
  const scale = k => " scale("+k+")";
  function air(scene) {
    const flock = scene.querySelector(".swallows");
    const wings = flock.querySelectorAll(".wings");
    const petals = scene.querySelectorAll(".petal");
    return (t, bloom) => {
      const flight = (t*52+360)%1250;
      move(flock, place(flight, 72+22*sin(t*.59))+scale(.66));
      wings.forEach((wing,i) => move(wing,"scale(1 "+(.22+.78*sin(t*8+i*1.7))+")"));
      alpha(petals[0].parentNode,bloom);
      petals.forEach((leaf,i) => {
        const x = ((i*239+34*t)%1010)-25+14*sin(2*t+i);
        const y = ((i*131+t*(28+i))%510)-25;
        move(leaf,place(x,y)+" rotate("+(t*59+i*64)+")"+scale(.45+.42*(i%3)));
      });
    };
  }
  function crowd(scene) {
    const group = scene.querySelector(".gathering");
    const people = [...group.querySelectorAll(".critic")].map(el => ({
      el, head:el.querySelector(".critic-head"), hand:el.querySelector(".pointing")
    }));
    return (t,x,k,visible,laughter) => {
      alpha(group,visible);
      if (!visible) return;
      move(group,place(x,410)+scale(k));
      people.forEach(({el,head,hand},i) => {
        const phase = 8*t+2*i;
        const lift = Math.abs(sin(phase))*laughter;
        move(el,place(0,-2*lift));
        rotate(head,4+7*laughter*sin(phase),0,-160);
        rotate(hand,-48+(52-7*i+5*sin(phase*.59))*laughter,0,-135);
      });
    };
  }
  // Stage each turn and step on the film clock so reversing the seek bar is deterministic.
  function listener(el, i) {
    const q=s=>el.querySelector(s), side=Number(el.dataset.side), start=Number(el.dataset.start);
    const size=el.transform.baseVal.getItem(1).matrix.a;
    const [dx,dy]=el.dataset.step.split(" ").map(v=>Number(v)/size);
    const feet=el.querySelectorAll(".foot"), shade=q(".foot-shadow"), stance=q(".stance");
    const face=q(".listener-profile"), front=q(".turning-face"), arm=q(".listener-arm");
    const cup=arm.querySelector("use:nth-child(2)");
    return t=>{
      const time=t-start, turn=front?ease(0,.65,time):1;
      const direction=turn<.5?-side:side;
      const walking=time-(front ? .44 : .14);
      const weight=ease(.04,1.2,walking);
      const x=dx*weight, y=dy*weight;
      let bounce=0;
      feet.forEach((foot,j)=>{
        const offset=.53*j;
        const step=ease(offset,offset+.71,walking);
        const lift=sin(PI*step);
        bounce+=lift;
        move(foot, place(dx*step+(j?-13:13)*side,dy*step-7*lift)+
          " scale("+direction+" 1) rotate("+(-5*lift)+")");
      });
      move(shade,place(x,y));
      move(stance,place(x,y-36-2.8*bounce)+" scale("+direction+" 1)");
      const facingFront=turn>.23&&turn<.77;
      if(front) {
        alpha(front,Number(facingFront));
        alpha(face,Number(!facingFront));
      }
      const look=ease(-.18,.86,time);
      const tilt=(1-look)*(4+4*sin(t*3+i))-look*(5+2*(i%3));
      rotate(face,tilt+1.5*sin(t*2.3+i),-2,-119);
      const rest=cup?8:29+i%3*8;
      const lower=rest*look+(1-look)*((cup?-9:8)+8*sin(t*3.1+i));
      const pivot=sin(PI*turn);
      const angle=lower*(1-pivot)+65*pivot+2*sin(3*t+i);
      rotate(arm,angle,-16,-102);
      if(cup) rotate(cup,-angle,50,-79);
    };
  }
  // These three rooms are painted behind the same stationary figure.
  function gatherings(stage) {
    const q=selector=>stage.querySelector(selector);
    const rooms=["school","friends","celebration"].map((name,index)=>{
      const scene=q("."+name);
      const people=[...scene.querySelectorAll(".guest")].map(el=>({
        head:el.querySelector(".guest-face"),arm:el.querySelector(".guest-arm")
      }));
      return (t,opacity,active) => {
        alpha(scene,opacity);
        if(!active) return;
        people.forEach(({head,arm},i)=>{
          const beat=t*(2.3+.18*i)+i*2.2;
          const gesture=.5+.5*sin(beat);
          rotate(head,(index===0?11:0)+5*sin(beat+.59)+3*sin(t+i),-2,-119);
          const raise=index===0?9+4*gesture:-3-22*gesture;
          rotate(arm,raise,-16,-102);
        });
      };
    });
    const sparks=stage.querySelectorAll(".festive-lights path");
    const candles=stage.querySelectorAll(".flame");
    const petals=stage.querySelectorAll(".petal");
    const head=q(".poet-at-rest .profile"), book=q(".poet-at-rest .gesture");
    const body=q(".poet-at-rest .torso"), cloth=q(".poet-at-rest .scarf");
    const guests=Array.from(stage.querySelectorAll(".listener"),listener);
    return t=>{
      const friends=ease(15.85,16.5,t), party=ease(18.45,19.2,t);
      rooms[0](t,1,friends<1);
      rooms[1](t,friends,friends>0&&party<1);
      rooms[2](t,party,party>0);
      if(party>0) {
        for(const guest of guests) guest(t);
        sparks.forEach((light,i)=>alpha(light,.5+.49*sin(t*3.2+i*5)));
        candles.forEach((flame,i)=>rotate(flame,8*sin(t*11+i),0,-20));
        petals.forEach((leaf,i)=>{
          const x=(i*233+29*t)%1000-20+12*sin(2*t+i);
          const y=((i*83+t*(40+i))%510)-25;
          move(leaf,place(x,y)+" rotate("+(t*65+i*64)+")");
        });
      }
      // The writer meets the guests' gaze and keeps his footing.
      const lift=ease(20.1,21.75,t);
      rotate(body,3.5-4*lift+.55*sin(2.45*t),0,-88);
      rotate(head,9-10*lift+1.4*sin(t*1.9),0,-165);
      rotate(book,2-4.5*lift+1.2*sin(t*2.45),-14,-147);
      rotate(cloth,3*sin(t*1.95),-10,-167);
    };
  }
  function manuscript(terrace, memories) {
    const airInside=air(terrace), inside=crowd(terrace);
    const remember=gatherings(memories);
    const seated=terrace.querySelector(".seated");
    const lamp=terrace.querySelector(".lantern");
    const sprig=terrace.querySelector(".sprig");
    const flowers=sprig.querySelectorAll(".bud");
    // Drive the reader's original hand, pen and ink with the film clock.
    seated.classList.add("writing");
    const strokes=seated.getAnimations({subtree:true});
    for(const animation of strokes) animation.pause();
    return t => {
      const leaving=ease(12.25,13.08,t), returning=ease(23.83,24.72,t);
      alpha(memories,leaving-returning);
      if (leaving<1 || returning>0) {
        const presence=ease(4.8,7.2,t)*(1-leaving);
        airInside(t,ease(30,34,t));
        move(lamp,place(165,150)+" rotate("+(3*sin(t*1.32))+" 0 -150)");
        inside(t,715-presence*119,1.08,presence,ease(6.5,9.7,t));
        const writing=t<7.2?t:t<25?0:t-25;
        for(const anim of strokes) anim.currentTime=(writing%2.4)*1000;
        const bloom=ease(27.7,32,t);
        alpha(sprig,bloom);
        move(sprig,place(482,333)+scale(bloom)+place(-482,-333));
        flowers.forEach((bud,i)=>move(bud,scale(ease(29.1+i*.92,30.9+i*.92,t))));
        terrace.style.transform="scale("+(1+.1*ease(0,5,t)-.1*presence+.09*ease(25,35,t))+")";
      }
      if (leaving>0 && returning<1) remember(t);
    };
  }

  function player(film) {
    const panel=film.closest(".poem-note");
    const q=sel=>panel.querySelector(sel);
    const play=q(".film-play"), seek=q(".film-position"), clock=q(".film-time");
    const replay=q(".replay-film"), caption=q(".subtitle");
    const urdu=film.dataset.film==="shour";
    const end=Number(seek.max);
    // The Urdu film follows the summary. The English film follows the
    // poem, with a silent opening and closing, and two shots for stanza four.
    const timing=urdu?[0,5.6,9.6,12.6,15.6,20.1,24,27.9,30]:[0,6,10.5,15,22,26,30,35,39.5,45];
    const offsets=[0,12,20,26,32,41,49,57,61];
    const words=q(".abstract").textContent.trim().split(/\s+/);
    const verse=urdu?[]:Array.from(document.querySelectorAll("#stranger-danger .lines p"),p=>p.textContent);
    const lines=urdu?offsets.map((start,i)=>words.slice(start,offsets[i+1]).join(" ")):
      ["", ...verse.slice(0,3), ...verse[3].split("\n"), ...verse.slice(4), ""];
    let frame=0, cursor=0, origin=0, cue=-1, draw;
    const stamp=t=>"0:"+String(Math.floor(t)).padStart(2,"0");
    function render(t) {
      cursor=t;
      const i=timing.findLastIndex(start=>t>=start);
      if(i!==cue) {
        caption.textContent=lines[i];
        cue=i;
      }
      seek.value=String(t);
      clock.textContent=stamp(t)+" / "+stamp(end);
      draw(t,i);
    }
    function pause() {
      cancelAnimationFrame(frame);
      frame=0;
      play.classList.add("paused");
      play.firstElementChild.textContent="Resume";
    }
    function close() {
      pause();
      film.hidden=true;
      draw=null;
      panel.classList.remove("playing-summary");
      replay.hidden=false;
    }
    function finish() {
      const focus=film.contains(document.activeElement);
      close();
      if(focus) q("h3").focus({preventScroll:true});
    }
    function tick(now) {
      const t=(now-origin)/1000;
      if(t>=end) return finish();
      if(t-cursor>=1/30) render(t);
      frame=requestAnimationFrame(tick);
    }
    function resume() {
      if (frame || document.hidden) return;
      play.classList.remove("paused");
      play.firstElementChild.textContent="Pause";
      origin=performance.now()-cursor*1000;
      frame=requestAnimationFrame(tick);
    }
    function start() {
      pause();
      panel.classList.add("playing-summary");
      film.hidden=false;
      draw=urdu?manuscript(q(".terrace"),q(".memories")):window.createKyotoStory(q(".kyoto"),lines,timing);
      render(0);
      resume();
    }
    q("h3").tabIndex=-1;
    play.onclick=()=>frame?pause():resume();
    q(".film-read").onclick=finish;
    replay.onclick=()=>{ start(); q(".reader-bar a").focus(); play.focus({preventScroll:true}); };
    seek.oninput=()=>{
      render(Number(seek.value));
      origin=performance.now()-cursor*1000;
    };
    seek.onchange=()=>{ if(cursor>=end) finish(); };
    document.addEventListener("visibilitychange",()=>{ if(document.hidden) pause(); });
    reduced.addEventListener("change",()=>{ if(reduced.matches&&!film.hidden) finish(); });
    function route() {
      if(panel.hidden || reduced.matches || !document.body.classList.contains("enhanced")) close();
      else start();
    }
    window.addEventListener("hashchange",route);
    route();
  }
  document.querySelectorAll(".summary-film").forEach(player);
})();
