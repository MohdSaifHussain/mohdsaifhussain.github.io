/* Stranger Danger. Paths are in a 960 x 460 stage, with each actor drawn
   in local coordinates around the feet. All motion follows the player clock. */
window.createKyotoStory = function (scene, lines, cues) {
  "use strict";
  const canvas=scene.querySelector("canvas"), c=canvas.getContext("2d");
  const canal=scene.querySelector(".canal");
  const {sin,cos,abs,PI,max,min}=Math;
  const lerp=(a,b,u)=>a+(b-a)*u;
  const smooth=(a,b,t)=>{
    const u=min(1,max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const ink="#2b2036", rose="#af4354", rim="#ffdc9a", snow="#fff7e4";
  const paths=new Map();
  function paint(p,color,edge,width) {
    if(color){c.fillStyle=color;c.fill(p);}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p);}
  }
  function shape(d,color,edge=ink,width=1.15) {
    if(!paths.has(d))paths.set(d,new Path2D(d));
    paint(paths.get(d),color,edge,width);
  }
  function dot(x,y,w,h,color,angle=0) {
    c.beginPath();c.ellipse(x,y,w,h,angle,0,2*PI);c.fillStyle=color;c.fill();
  }
  function line(color,width,...xy) {
    c.beginPath();
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function gradient(y1,y2,...stops){
    const g=c.createLinearGradient(0,y1,0,y2);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    return g;
  }
  function part(x,y,angle,fn){
    c.save();c.translate(x,y);c.rotate(angle);fn();c.restore();
  }
  function sparkle(x,y,k) {
    part(x,y,0,()=>{
      c.scale(k,k);
      shape("M0 -11 Q1 -1 8 0Q1 1 0 11Q-1 1 -8 0Q-1 -1 0 -11Z","#ffe8a8","#ffbc6a",.6);
    });
  }
  function petal(x,y,d,k){
    part(x,y,d,()=>{
      c.scale(k,k*(.48+.5*abs(cos(d*2))));
      shape("M-9 0Q-2 -8 6 -5L5 -2L9 -2Q7 6 -3 3Z","#ffdfdf","#d86884",.7);
      shape("M-8 0L4 -1L-3 2Z","#ffadbc",null);
    });
  }
  function blush(amount) {
    const g=c.createRadialGradient(9,12,0,9,12,12);
    g.addColorStop(0,"#fa616c");g.addColorStop(1,"#fa6a6700");
    c.save();c.globalAlpha*=amount;dot(9,12,12,8,g);
    for(let i=0;i<4;i++)line("#ce4855",.55,5+3*i,13,6.7+3*i,10);
    c.restore();
  }
  function profile(w,skin,hair,t,pose){
    const {smile=0,laugh=0,fluster=0,speak=0,look=0,flush=0}=pose;
    const eyeOpen=(1-laugh)*min(1,abs(sin(1.27*t+(w?.34:1.1)))*10);
    // Cheek, nose, chin. The chin drops slightly with each syllable.
    shape(w?"M-20 -10Q-13 -29 9 -26Q26 -23 23 -1L28 8L24.5 10Q24 15 22 22Q20 27 15 26L-4 20L-17 10Z":
      "M-21 -12Q-8 -31 14 -24Q25 -19 23 1L29 10L25 11Q25 16 22 25L18 27L1 22L-12 13Z",skin);
    shape("M-16 2Q2 16 1 22L-10 15Z","#d67c6e",null);
    shape("M23 5L26 9L22 10","#cf7967",null);
    line("#fff2cc",.9,24,2,27,7);
    blush(min(1,.11+flush*.75+fluster*.5+(.17*w)));
    dot(-6,7,5.8,7.2,skin,-.4);
    shape("M-2 7Q-6 -2 -10 5Q-9 11 -4 12M-7 6Q-4 5 -5 9",null,"#b96962",.85);
    const brow=fluster*3+smile*.8;
    part(0,-brow,-fluster*.06,()=>{
      shape(w?"M6 -6Q10 -10 21 -6Q12 -8 6 -6Z":"M3 -8Q8 -9 21 -6L20 -4L7 -7Z",hair,hair,.5);
    });
    if(eyeOpen<.19){
      shape("M8 5Q15 -2 21 4M9 4L6 3",null,ink,w?1.75:1.35);
    } else {
      part(0,3,0,()=>{
        c.scale(1,eyeOpen*(w?1:.81)+fluster*.25);
        shape("M7 -1Q15 -6 21 -2L20 3Q13 6 7 -1Z","#fffbec",null);
        const x=16.7+look*1.1;
        dot(x,.1,3.65,4.6,ink);
        dot(x,.4,2.9,3.8,w?"#a05732":"#356270");
        dot(x,-1,2.4,3,ink);
        dot(x+.9,-1.25,1.04,1.25,"#fffef6");dot(x-.86,2.59,.75,.49,"#ffdc8e");
        shape(w?"M4 -4L8 -3Q15 -7 22 -2Q16 -4 10 -1L7 .5Z":"M6 -2Q12 -6 21 -3L22 -1Q16 -3 7 -.3Z",ink,ink,.35);
        if(w)line(ink,.8,7,-1,4,-2);
        line("#945049",.57,14,4,18,4,20,3);
      });
    }
    const opening=max(.15,speak*(.52+.48*sin(t*19)),laugh*.94);
    part(22.8,15.5,0,()=>{
      if(opening>.19){
        c.scale(.58+.42*max(smile,laugh),opening);
        shape("M-9 -2Q-6 1 1 -1L0 4Q-3 6 -9 -2Z","#743749",ink,.6);
        shape("M-5 2Q-2 1 0 3Q-3 6 -5 2Z","#f38582",null);
        line("#ffefde",.8,-6,-.5,-.2,-.68);
      }else line("#813c48",1.03,-1,.5,-4,.55,-8.5+fluster*4,-2.7*smile+.3);
    });
    if(w){
      shape("M-20 10C-32 5 -38 -34 -9 -36Q18 -42 27 -13L26 -5Q14 -14 10 -18Q8 -4 2 3Q3 -5 2 -7C-6 5 -4 17 -1 22Q-11 15 -12 1Z",hair);
      shape("M-21 -7Q-15 -26 1 -26Q-7 -11 -10 0Q-14 0 -19 10Z","#713339",null);
      shape("M-22 -20Q-9 -33 7 -30M-12 -16Q-4 -26 6 -26M9 -26Q19 -19 23 -10",null,"#bd6c51",1);
      shape("M-13 3Q-6 14 -8 24Q-13 43 -6 51Q-17 44 -13 26Z",hair,hair,.5);
      line("#ffc391",.85,3,-35,14,-30,22,-21);
      // Pin shaped like a five-petal cherry blossom.
      for(let i=0;i<5;i++)dot(-17+3.7*cos(i*1.257),-8+3.7*sin(i*1.257),3.3,2.2,"#ffc9c5",i*1.257);
      dot(-17,-8,2,2,"#ffbd50");
      line(rim,.9,-5,12,-5,18);dot(-5,19,1.7,2.5,snow);
    } else {
      // Tapered sideburn, ink-blue fringe and the fine edge of stubble.
      for(let i=0;i<7;i++)line("#994e4a",.49,3+i*2.5,20+i*.68,2.5+i*2.5,21+i*.68);
      shape("M-17 23L-23 17L-23 21L-30 4L-33 8L-31 -9L-36 -6Q-35 -22 -24 -26L-30 -28L-14 -33L-17 -38Q-6 -39 4 -35L11 -39L9 -35Q27 -34 31 -17L27 -18L31 -9L23 -13L18 -17L20 -9L12 -14L9 -5L5 -11L1 9L-4 0Q-15 -4 -11 9L-16 13Z",hair);
      shape("M-31 -14L-21 -21L-22 -16L-3 -28L-6 -21L9 -26Q14 -28 22 -23L12 -30L-4 -32L-13 -30L-10 -29Z","#4a4962",null);
      shape("M-24 9L-27 -8L-19 -14L-19 -7L-10 -12L-14 -3L-20 -1Z","#36354c",null);
      line("#7c6c78",.8,-25,-19,-13,-25,-17,-20,0,-30);
      line("#ffcd9b",.85,8,-33,20,-29,27,-22);
    }
  }
  function leg(w,back,step,pace,skin){
    const phase=step+(back?PI:0);
    const ankle=35*sin(phase)*pace, lift=max(0,cos(phase))*pace;
    const knee=ankle*.46+lift*13;
    const shade=back?"#151731":"#303452";
    const pant=w?(back?"#db967f":skin):shade;
    const hem=-11-lift*15;
    const d=new Path2D();
    d.moveTo(-14,-141);d.lineTo(knee-12,-79);
    d.quadraticCurveTo(ankle-14,-44,ankle-9,hem);
    d.lineTo(ankle+9,hem);d.lineTo(knee+11,-67);d.lineTo(12,-141);d.closePath();
    paint(d,pant,ink,1.45);
    if(!w)line("#515270",1.3,ankle+6,hem-4,knee+7,-70,knee+2,-75,knee+9,-77,6,-125);
    part(ankle,hem,.32*lift,()=>{
      shape("M-10 -5L8 -6L10 1L23 5Q29 12 18 12H-11Z",w?"#743a3d":"#382333");
      line("#bb8263",1.5,-10,10,22,10);line("#c38363",.7,10,2,5,4);
    });
  }
  function jacket(w,coat,lining,skin,wind){
    if(w){
      const skirt=new Path2D();
      skirt.moveTo(-16,-167);skirt.bezierCurveTo(-29,-110,-53-wind,-97,-64-wind,-60);
      skirt.quadraticCurveTo(-15,-39,48,-55);skirt.lineTo(19,-167);skirt.closePath();
      paint(skirt,gradient(-172,-45,"#a93d55","#ee746d","#ba465e"),ink,1.25);
      shape("M-10 -147Q-19 -99 -40 -59L-21 -56L-3 -110L-9 -56Q8 -52 15 -55L7 -149Z","#ff9a7c",null);
      shape("M-16 -139Q3 -121 35 -66L25 -61L-5 -114L-20 -125Z","#be4853",null);
      shape("M-19 -226L6 -229L21 -214Q32 -191 18 -173L22 -153L-23 -154L-19 -186L-28 -210Z",coat);
      shape("M-9 -229L10 -225L19 -191L-5 -207L-3 -218L-16 -216Z",snow);
      shape("M-23 -164Q0 -157 20 -163L22 -154Q4 -149 -25 -154Z",lining);
      shape("M-4 -159Q-24 -171 -26 -153L-6 -156Q-22 -135 -26 -111L-17 -116L-4 -151L2 -135L9 -133L1 -160Z",lining);
      dot(2,-157,3,4,rim);
      dot(13,-185,1.8,1.8,rim);dot(14,-172,1.8,1.8,rim);
      line("#ffcb97",1.5,20,-214,25,-198,22,-188);
    }else{
      shape("M-26 -208L-16 -225L7 -231L22 -214L24 -171L30 -123L-29 -120Z",snow);
      shape("M4 -225L17 -202L9 -210L-7 -199Z","#d9b3a4",null);
      shape("M-12 -235L-32 -216L-29 -174L-40 -108Q-18 -101 19 -111L11 -206Z",coat);
      shape("M-15 -234L-4 -227L14 -186L17 -165L-9 -201L-4 -206L-19 -211Z",lining);
      shape("M9 -229Q31 -209 27 -176L36 -116L28 -115L21 -189Z",coat);
      shape("M16 -221L27 -205L24 -201L30 -196L24 -174Z",lining);
      line("#99b2b1",1.3,-30,-121,-10,-124,-12,-131,-30,-128);
      line("#24243f",1,10,-207,16,-159,18,-116);
      line(rim,.7,11,-226,24,-209,25,-203);
      for(const y of [-159,-141])dot(12,y,1.8,1.8,"#d7a971");
    }
  }
  // Two-link arm: solve for a bent elbow from the requested wrist position.
  function arm(w,coat,lining,skin,dx,dy,reach){
    const ax=-11, ay=-207, x=dx-ax,y=dy-ay;
    const d=Math.min(100,Math.hypot(x,y)), theta=Math.atan2(y,x);
    const a=theta+Math.acos((d*d+52*52-48*48)/(104*d));
    const ex=ax+52*cos(a),ey=ay+52*sin(a);
    const b=Math.atan2(dy-ey,dx-ex);
    const wx=ex+48*cos(b),wy=ey+48*sin(b);
    const hand=w?-.99:-.24;
    part(wx,wy,lerp(b,hand,reach),()=>{
      shape("M-5 -5L4 -5Q13 -9 16 -6L10 -3L24 -3Q28 -2 24 1L20 4L12 6L-5 6Z",skin);
      line("#b36a57",.6,18,.7,24,.2);line("#b36a57",.6,15,3,21,2.3);
    });
    part(ax,ay,a,()=>{
      shape("M0 -12Q-18 -9 -11 9L-3 13L43 11L51 13Q65 4 56 -11L47 -12Z",coat);
      shape("M-9 7Q6 10 26 6L48 7L41 11L2 12Z",lining,null);
      line(w?"#ffb188":"#799c9f",1.4,-7,-8,0,-11,36,-9);
    });
    part(ex,ey,b,()=>{
      shape("M-2 -10L10 -13L44 -8L44 9L5 12L-4 10",coat);
      shape("M-9 4L13 7L41 6L41 8L3 11L-5 9Z",lining,null);
      shape("M40 -9L48 -9L48 9L40 9Z",w?snow:lining);
      line(w?"#ffb78d":"#8ca8ac",1,6,-10,37,-7);
      dot(44,5,1.7,1.7,w?rose:rim);
    });
  }
  function actor(w,x,y,k,facing,t,p={}){
    const skin=w?"#ffdbc0":"#f5bc91", hair=w?"#4d2635":"#232237";
    const coat=w?"#ed766e":"#28495d", lapel=w?"#aa364e":"#476a79";
    const {pace=0,step=0,tilt=0,reach=0,laugh=0,fluster=0,turn=0}=p;
    const lift=pace*(2*cos(2*step)-1)+laugh*1.7*sin(18*t)+fluster*sin(29*t)*.7;
    const breeze=sin(2*t+.6*w)*5+sin(3*t+2)*1.5+pace*7+(p.wind||0);
    const breath=sin(2.8*t+1.3*w)*1.03;
    c.save();c.translate(x,y);c.scale(facing*k,k);
    dot(0,1,50,5,"#35183152");dot(0,2,28,4,"#28162e59");
    // Turn in place without flattening the body.
    c.scale(1-.18*turn,1);
    leg(w,true,step,pace,skin);leg(w,false,step,pace,skin);
    c.translate(0,lift+breath);
    const swing=sin(step)*pace;
    const foreX=2-31*swing;
    const foreY=-110-9*abs(swing);
    arm(w,w?"#ae4554":"#202f44",lapel,skin,
      lerp(8+31*swing,73,reach),lerp(foreY,w?-175:-147,reach),reach);
    if(w){
      part(-6,-275,.012*breeze,()=>{
        shape("M-17 -7C-45 23 -16 61 -64 89Q-43 87 -39 83L-55 94Q-10 102 -9 70Q3 63 5 7Z",hair);
        shape("M-23 5Q-22 59 -52 83Q-23 70 -19 31Q-18 61 -30 75Q-12 63 -11 22Z","#813b3f",null);
        shape("M-26 13Q-27 69 -64 80M-14 39Q-15 86 -39 90",null,hair,.9);
        shape("M-29 44Q-35 76 -49 80",null,"#d47653",1);
      });
    }
    jacket(w,coat,lapel,skin,breeze);
    shape("M-11 -249L-9 -228L10 -213L11 -221L9 -246Z",skin);
    shape("M-10 -244L10 -238L10 -228L-10 -235Z","#c67562",null);
    part(0,-235,tilt+sin(t*1.9+w)*.017+pace*.023*sin(step)+laugh*.037*sin(t*11),()=>{
      c.translate(0,-24);
      profile(w,skin,hair,t,p);
    });
    if(w)shape("M-11 -231L-21 -222L7 -212L11 -215Z",snow);
    else shape("M-13 -234L-3 -230L10 -215L2 -210Z",snow);
    const targetX=w?49:70,targetY=w?-213:-150;
    arm(w,coat,lapel,skin,lerp(foreX,targetX,reach),lerp(foreY,targetY,reach),reach);
    c.restore();
  }

  // Draw reactions here so even machines without a colour emoji font get
  // the same faces, tails and scale as the rest of the illustration.
  function emoji(kind,x,y,r) {
    part(x,y,0,()=>{
      c.scale(r/22,r/22);
      if(kind==="pig"){
        shape("M-19 -8Q-30 -27 -5 -17L6 -17Q29 -28 19 -6Z","#f98396","#a23858",1.6);
        dot(0,1,21,19,"#ffb4bd");
        for(const sign of [-1,1])dot(10*sign,-3,2.25,3.6,ink);
        dot(0,7,12,8,"#ed7289");
        for(const sign of [-1,1])dot(5*sign,7,2,3.4,"#a13852");
        return;
      }
      dot(0,0,22,22,gradient(-20,22,"#fff393","#ffc52f","#f69223"));
      for(const sign of [-1,1]){
        part(9*sign,-4,0,()=>{
          if(kind==="smirk"){
            line(ink,2.1,-4,1,5,-.8);dot(1,1,2.5,2,ink);line(ink,2,-4,-4,2,-7,6,-6);
          }else shape("M-5 2Q0 -6 5 2",null,ink,2.5);
        });
        if(kind==="giggle"||kind==="laugh")dot(sign*14,4,6,3.2,"#f98052");
      }
      if(kind==="smirk"){
        shape("M-7 7Q3 13 12 3",null,ink,2.3);
        sparkle(21,-13,.91);sparkle(-19,12,.65);
      }else if(kind==="giggle"){
        dot(0,9,7,4.7,ink);
        shape("M4 21L-7 11Q-10 8 -7 7L-4 9Q-10 2 -5 3L1 8Q-6 -1 0 1L8 9Q5 2 10 5Q16 13 10 21Z","#ffdf53","#e29124",1.45);
      }else{
        shape("M-12 4Q0 7 12 4Q10 17 0 17Q-10 17 -12 4Z",ink,null);
        shape("M-10 5Q0 6 10 5L8 9H-8Z",snow,null);
        dot(0,14,6,2.6,"#fa7962");
        if(kind==="sweat")shape("M15 -24Q29 -8 18 -5Q6 -4 15 -24Z","#71d5ff","#33799e",1);
        else for(const s of [-1,1])dot(18*s,4,3,6,"#68cffe",-.75*s);
      }
    });
  }
  function balloon(x,y,tail,words,faces,now,start,stop,size=39){
    const u=smooth(start,start+.32,now)*(1-smooth(stop-.25,stop,now));
    if(!u)return;
    c.save();c.globalAlpha=u;
    c.font="italic 600 "+size+"px Georgia, serif";
    const icons=faces.length*57,lh=size*1.12;
    const height=max(76,words.length*lh+27,icons?84:0);
    const width=max(95,icons+44+max(0,...words.map(s=>c.measureText(s).width)));
    const z=(.93+.07*u)*min(1,2*(min(x,960-x)-16)/width);
    c.translate(x,y+(1-u)*11);
    c.scale(z,z);
    const shell=new Path2D(),tx=tail*width*.26,ty=height/2;
    shell.roundRect(-width/2,-ty,width,height,min(34,ty));
    shell.moveTo(tx+14,ty-5);shell.quadraticCurveTo(tx+13,ty+6,tx+35*tail,ty+21);
    shell.quadraticCurveTo(tx+3,ty+13,tx-15,ty-4);shell.closePath();
    c.shadowColor="#2e113760";c.shadowBlur=13;c.shadowOffsetY=7;
    c.fillStyle="#fff9ed";c.fill(shell);
    c.shadowColor="transparent";
    c.fillStyle=ink;c.textAlign="center";c.textBaseline="middle";
    words.forEach((s,i)=>c.fillText(s,-icons/2,(i-(words.length-1)/2)*lh+2));
    faces.forEach((name,i)=>emoji(name,width/2-icons+6+i*57,1,24));
    c.restore();
  }
  function heart(t) {
    const u=smooth(0,2.53,t);
    const k=.12+1.05*smooth(0,.65,t)+.15*sin(10*t)*sin(PI*u)+9.1*smooth(1.29,2.9,t);
    part(480,238,0,()=>{
      c.scale(k,k);
      shape("M0 57C-23 37 -78 1 -60 -40C-46 -67 -16 -60 0 -39C16 -60 46 -67 60 -40C78 1 23 37 0 57Z",gradient(-54,57,"#fd7280","#eb3255","#ba1644"),"#ba304e",2);
      shape("M-51 -24Q-48 -44 -29 -44Q-46 -36 -51 -24Z","#ffebd7",null);
      dot(-51,-15,2,3,"#ffebd7");
    });
    if(t<1.96)for(let j=0;j<6;j++){
      const a=j*PI/3+.42;
      sparkle(480+cos(a)*(42+99*u),230+sin(a)*(30+93*u),1.6*sin(PI*u));
    }
  }
  const day=matchMedia("(prefers-color-scheme: light)");
  function clear(){
    c.setTransform(canvas.width/960,0,0,canvas.height/460,0,0);
    c.clearRect(0,0,960,460);c.lineJoin="round";c.lineCap="round";
  }
  function lighting(){
    const theme=document.documentElement.dataset.theme || (day.matches?"light":"dark");
    if(theme==="light")return;
    c.globalCompositeOperation="source-atop";
    c.fillStyle=gradient(0,460,"#6429610d","#57195112","#130d4840");
    c.fillRect(0,0,960,460);
    c.globalCompositeOperation="source-over";
  }

  // The reader and film share the same painted path, actors and petal shape.
  // The reader's clock stops when a note opens. Only new petals enter on
  // each advance, so a quick sequence of clicks never restarts the breeze.
  function garden(){
    const toggle=scene.querySelector(".breeze-toggle");
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const counts=[0,4,8,14,23,36,60];
    const seeds=Array.from({length:counts.at(-1)},(_,j)=>({
      x:(j*211+78)%550,y:(j*163+47)%510,
      size:.68+.76*((j*7)%13)/12,phase:2.41*j,
      speed:.67+(j%7)*.085
    }));
    let frame=0,previous=0,clock=0,travel=0,sweep=0,wind=0,level=0;
    let active=false,paused=false;
    function draw(){
      clear();
      const t=clock+3.1;
      const gust=wind*(.74+.23*sin(t*2)+.14*cos(t*3.2));
      const total=counts[level];
      function scatter(front){
        for(let j=0;j<total;j++){
          const s=seeds[j];
          if((s.size>1)!==front)continue;
          const spin=clock*(1.8+s.speed)+s.phase;
          const y=(s.y+travel*s.speed)%510-24+gust*23*sin(spin*.67);
          const x=480+((s.x-sweep*s.speed)%550+550)%550-275+
            19*sin(spin*.54)+gust*27*sin(spin*.34);
          // The narrow crop leaves the pair's eyes in the middle of the arch.
          const nearFaces=y>87&&y<212&&x>340&&x<624;
          c.globalAlpha=front ? (nearFaces ? .16 : 1) : .74;
          petal(x,y,spin,s.size*(1+.2*wind));
        }
        c.globalAlpha=1;
      }
      scatter(false);
      actor(false,397,396,1.04,1,t,{tilt:.135,look:.8,smile:.92,step:.3,pace:.16});
      actor(true,563,418,1.01,-1,t,{tilt:-.14,look:.85,smile:.95,flush:.66,wind:gust*12});
      lighting();
      scatter(true);
    }
    function cancel(){
      cancelAnimationFrame(frame);
      frame=previous=0;
    }
    function tick(now){
      if(!previous)previous=now;
      const dt=min(.1,(now-previous)/1000);
      if(dt>=1/30){
        previous=now;
        clock+=dt;
        wind+=((level/6)**2-wind)*min(1,2.8*dt);
        travel+=dt*(60+40*wind);
        sweep+=dt*(13+wind*(218+85*sin(clock*1.87)+44*sin(clock*3.5)));
        draw();
      }
      frame=requestAnimationFrame(tick);
    }
    function refresh(){
      cancel();
      if(!active||document.hidden)return;
      toggle.hidden=!level||reduce.matches;
      toggle.classList.toggle("still",paused);
      toggle.setAttribute("aria-label",paused?"Resume petals":"Pause petals");
      draw();
      if(level&&!paused&&!reduce.matches)frame=requestAnimationFrame(tick);
    }
    toggle.onclick=()=>{paused=!paused;refresh();};
    document.addEventListener("visibilitychange",refresh);
    document.addEventListener("palette",refresh);
    reduce.addEventListener("change",refresh);
    day.addEventListener("change",refresh);
    return {
      show(count){
        active=true;
        level=min(count-1,counts.length-1);
        if(!level){clock=travel=sweep=wind=0;paused=false;}
        refresh();
      },
      stop(){active=false;cancel();}
    };
  }
  if(!lines)return garden();
  const quotes=s=>s.split('"').filter((_,i)=>i%2);
  const [hi]=quotes(lines[1]), [why,cosmic]=quotes(lines[3]);
  const [answer]=quotes(lines[6]),[question]=quotes(lines[7]),[closing]=quotes(lines[8]);
  const tease=lines[4].split(" ").slice(-2).join(" ").replace(/,$/,"");
  // A matching camera scale on the two figures keeps both feet on the path.
  // Medium shots are anchored at eye height, wide shots at the soles.
  function camera(scale,pan=0,vertical=0){
    canal.style.transform="translate("+pan+"%,"+vertical+"%) scale("+scale+")";
  }
  let dialogue;
  function shot(t,i){
    const a=t-cues[i], duration=(cues[i+1]||48)-cues[i];
    const f=a/duration, pulse=(lo,hi)=>smooth(lo,lo+.2,a)*(1-smooth(hi-.22,hi,a));
    const speak=(lo,hi)=>pulse(lo,hi)*.84;
    const say=(x,y,side,text,faces,start,stop=duration,size=39)=>{
      dialogue=()=>balloon(x,y,side,text,faces,a,start,stop,size);
    };
    const close=(w,x,y,k,d,p)=>actor(w,x,y+259*k,k,d,t,p);
    const gentle={smile:.86,tilt:.09,look:.6};
    const shy={smile:.92,tilt:-.095,flush:.7,look:.7};
    if(i===0){
      const walk=min(1,a/4.94), u=walk*(1.128-.128*walk);
      const pace=1-smooth(4.33,4.94,a);
      const turn=smooth(4.78,5.48,a);
      const wish=smooth(1,2.2,a),meet=smooth(2.46,3.55,a);
      const face=1-2*Number(turn>.5),pivot=sin(turn*PI);
      camera(1+.085*f);
      actor(false,107+469*u,394,1.03,face,t,{
        step:u*14.1,pace,turn:pivot,tilt:.24-.13*wish+.025*sin(t*4),look:-1+1.8*wish,smile:.57*meet
      });
      actor(true,866-475*u,425,1.01,-face,t,{
        step:u*14.4+1,pace,turn:pivot,tilt:.19-.33*meet,look:-1+2*meet,smile:.81*meet,flush:.42*meet
      });
      if(a>3.15&&a<4.02)sparkle(480,135,1.4*sin(PI*(a-3.15)/.87));
    }else if(i===1){
      camera(1.33+.05*f,-2*f,6);
      const k=2.29+.13*f;
      close(false,675-f*11,183,k,-1,{...gentle,smile:smooth(.22,1.31,a),tilt:.13+.06*sin(1.6*a)});
      close(true,283+f*13,223,k*.94,1,{...shy,speak:speak(2.05,3.02),tilt:-.13+.045*sin(a*2.6)});
      say(794,58,-1,["*smile*"],[],.39,3.35);
      say(166,101,1,[hi],[],1.9);
    }else if(i===2){
      camera(1.74+.06*f,-15,10);
      const jitter=pulse(.25,2.6);
      close(false,681+sin(t*33)*2*jitter,215,4.15+.36*f,-1,{
        fluster:jitter,tilt:.105+.14*sin(3*a),speak:speak(2.45,3.22),
        smile:smooth(2.6,4,a),flush:1,look:-jitter
      });
      say(341,132,1,[],["sweat","pig"],.2,2.45);
      say(319,145,1,[quotes(lines[2])[0]+" (squeak)"],[],2.43,4.5,42);
    }else if(i===3){
      if(a<2.28){
        camera(1.72,17,10);
        close(true,299,205,4.17,1,{...shy,laugh:pulse(0,1.45),speak:speak(1.43,2),tilt:-.09-.14*sin(1.6*a)});
        say(640,144,-1,[why],["laugh","giggle"],.11,2.27,46);
      }else{
        const swagger=smooth(2.4,3.68,a);
        camera(1.86-.13*f,-13,8);
        close(false,713-17*f,203,4.05,-1,{...gentle,tilt:.18-.29*swagger,speak:speak(2.69,6),flush:.39});
        say(301,151,1,cosmic.split("\n"),[],2.48,7,39);
        if(a>5.12){
          const u=smooth(5.12,5.52,a);
          emoji("smirk",458,262,35*u);
          sparkle(557,295,1.74*u);
        }
      }
    }else if(i===4){
      camera(1.75-.08*f,14,9);
      close(true,286+6*f,207,4.04,1,{...shy,laugh:pulse(.06,1.43),speak:speak(1.53,3.16),tilt:-.15+.13*sin(a*2.12)});
      say(657,144,-1,[tease],["laugh"],.55,4,44);
    }else if(i===5){
      camera(1.29,13-26*f,-8);
      actor(true,226+180*f,414,1.12,1,t,{...shy,pace:1,step:10*f+1,tilt:-.08*smooth(0,1,a),speak:speak(1.8,2.71)});
      actor(false,415+180*f,421,1.25,1,t,{...gentle,pace:1,step:10*f,tilt:.08+.06*f});
      say(137,61,1,["Sign?"],[],1.38,4,43);
    }else{
      const stop=1-smooth(.06,.7,a);
      const turn=smooth(.38,1.08,a);
      const stepIn=smooth(1.16,2.68,a);
      const reach=i===6?smooth(1.06,2.6,a):1;
      const reaction=i===7?pulse(.05,1.55):0;
      const man={...gentle,tilt:.135+.043*sin(t*2),reach,
        speak:i===6?speak(2.65,4.64):i===8?speak(.7,4.4):0};
      const woman={...shy,tilt:-.18+.04*sin(t*2.4),reach:reach*.985,flush:1,laugh:reaction,
        speak:i===7?speak(1.56,3.92):0};
      if(i===6){
        camera(1.3+.07*f,-9+f*3,2);
        const k=1.71+.065*f;
        const mx=589+18*(1-stop)-68*stepIn;
        const wx=330+52*(1-stop)+29*stepIn;
        Object.assign(man,{step:a*3,pace:stop,turn:sin(PI*turn)});
        Object.assign(woman,{step:a*3+1,pace:1-smooth(.2,1.36,a)});
        close(true,wx,182,k*.935,1,woman);
        close(false,mx,150,k,turn<.5?1:-1,man);
        say(773,108,-1,[answer.slice(0,answer.indexOf(" we")),answer.slice(answer.indexOf(" we")+1)],[],2.42,5,36);
      }else{
        const ending=i===9?smooth(0,.91,a):0;
        const k=i===9?3.31:3.15+f*.16;
        const mid=i===7?331:lerp(503,480,ending);
        const shift=i===7?0:96*(1-ending);
        camera(1.65,i===7?9:0,7);
        close(true,mid-k*36,232+shift,k*.93,1,woman);
        close(false,mid+k*36,174+shift,k,-1,man);
        if(i===7)say(737,123,-1,[question.slice(0,question.indexOf(" have")),question.slice(question.indexOf(" have")+1)],["giggle"],.34,4.5,38);
        if(i===8)say(486,66,1,closing.split("\n"),[],.36,5.5,38);
      }
    }
  }
  return (t,i)=>{
    clear();
    dialogue=null;
    shot(t,i);
    lighting();
    for(let j=0;j<2;j++){
      const drift=(t+3.93*j)/7.4;
      const x=80+((Math.floor(drift)*367+112+j*431)%718)+65*sin(t*1.27+j*2);
      petal(x,500*(drift%1)-20,2.32*t+j,1.17+.2*j);
    }
    // Keep the moving petals below every letter of the dialogue.
    if(dialogue) dialogue();
    if(i===9)heart(t-cues[9]);
  };
};
