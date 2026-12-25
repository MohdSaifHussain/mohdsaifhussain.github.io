/* Parametric kinetic sculptures. A single renderer serves worker and window. */
(() => {
  "use strict";
  const L = [4.3, 4.7, 5.2, 4.7, 3.05];
  function renderer(surface, chapter, cssWidth) {
    const gl = surface.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) throw Error("WebGL 2 unavailable");
    const { sin, cos, PI, pow, hypot, abs, min, max, sqrt } = Math,
      tau = 2 * PI;
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const mul = (a, t) => [a[0] * t, a[1] * t, a[2] * t];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const unit = (a) => mul(a, 1 / max(1e-6, sqrt(dot(a, a))));
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const forms = [
      {
        name: "Trefoil",
        count: 190,
        size: 4.26,
        angles: [-0.18, 0.11, 3.44],
        path: (t) => [
          1.22 * sin(t) + 2.04 * sin(t * 2),
          1.22 * cos(t) - 2.04 * cos(t * 2),
          -1.08 * sin(3 * t),
        ],
        shape: (t) => [0.83, 0.53, 1.5 * t + 0.3 * sin(3 * t), 4.5],
      },
      {
        name: "Möbius",
        count: 84,
        size: 4.13,
        angles: [-0.52, 0.31, -0.46],
        path: (t) => [2.46 * cos(t), 2.46 * sin(t), 0.37 * sin(2 * t)],
        shape: (t) => [1.26, 0.42, 1.5 * t, 7.4],
      },
      {
        name: "Infinity",
        count: 150,
        size: 4.2,
        angles: [0.32, 0.2, 0.57],
        path: (t) => [3.06 * cos(t), 1.54 * sin(2 * t), 1.08 * sin(t)],
        shape: (t) => [0.7 + 0.16 * cos(2 * t), 0.69, t * 2, 2.38],
      },
      {
        name: "Rosette",
        count: 172,
        size: 4.12,
        angles: [-0.21, 0.13, 0.19],
        path: (t) => [
          (2.41 + 0.59 * cos(6 * t)) * cos(t),
          (2.41 + 0.59 * cos(6 * t)) * sin(t),
          0.6 * sin(6 * t),
        ],
        shape: (t) => [0.9, 0.48, 3 * t, 4.3],
      },
      {
        name: "Orbit",
        count: 174,
        size: 4.13,
        angles: [-0.52, 0.25, 0.16],
        path: (t) => [
          (2.05 + 0.91 * cos(4 * t)) * cos(t),
          (2.05 + 0.91 * cos(4 * t)) * sin(t),
          0.96 * sin(4 * t),
        ],
        shape: (t) => [0.77, 0.69, 2 * t, 3.5],
      },
    ];
    function program(vs, fs) {
      const p = gl.createProgram();
      for (const [type, body] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + body);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      return p;
    }
    const metal = program(
      `
    layout(location=0) in vec3 center;
    layout(location=1) in vec3 offset;
    layout(location=2) in vec3 normal;
    layout(location=3) in vec3 detail;
    layout(location=4) in vec2 plate;
    out vec2 engraving;
    uniform vec3 angles;
    uniform vec2 vp;
    uniform float unfold;
    uniform vec3 cue;
    uniform float signoff;
    uniform float chapter;
    uniform float spread;
    out float part;
    out float guide;
    out float glint;
    uniform float scale;
    uniform float clock;
    out vec3 world;
    out vec3 n;
    out vec3 info;
    mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    vec3 rotate(vec3 p){
      p.xy=turn(angles.z)*p.xy;
      p.yz=turn(angles.x)*p.yz;
      p.xz=turn(angles.y)*p.xz;
      return p;
    }
    void main(){

      float u=detail.z;
      engraving=plate;
      part=0.;
      glint=0.;
      guide=1.;
      float progress=cue.x;
      float gap=cue.y;
      float m=6.2831853*u;
      float d=abs(u-43./190.);
      d=min(d,1.-d)*2.;
      vec3 arc=center;
      vec3 piece=offset;
      vec3 nm=normal;
      float twist=0.,tilt=0.;
      float bright=1.;
      if(chapter<.5){
        // Individual flecks settle into a single line, led by the same plate as the finale.
        float rand=fract(139.82*sin((floor(190.*u+.5)+.79)*123.75));
        float delay=.48*rand+.13*d;
        float loose=1.-smoothstep(delay,delay+.39,progress);
        vec3 seed=vec3(cos(m*21.),sin(m*21.),sin(m*17.))*(.48+rand)*1.9;
        vec3 launched=seed+.50*arc;
        launched*=min(1.,3.68/max(length(launched),.001));
        arc=mix(arc,launched,loose);
        arc.xy=turn(loose*(1.25+rand))*arc.xy;
        piece*=1.-loose*.67;
        twist=loose*(.9+3.*rand);
        tilt=loose*(rand*3.14);
        guide=.08+.92*(1.-loose);
        glint=1.3*loose*(.3+.7*rand);
        part=(1.-step(.004,d))*(1.-loose);
      }else if(chapter<1.5){
        // Seven packets wait on alternating sides, locking together one packet at a time.
        float group=min(6.,floor(u*7.+.0001));
        float local=fract(u*7.+.0001);
        float s=clamp((progress*8.4-group-.29*local)/1.1,0.,1.);
        float loose=1.-smoothstep(0.,.90,s)-.07*sin(s*3.14159)*smoothstep(.55,.8,s);
        float side=mod(group,2.)*2.-1.;
        arc.xy*=1.+loose*.28;
        arc.z+=side*loose*2.35;
        arc.xy=turn(side*loose*.18)*arc.xy;
        twist=side*.58*loose;
        piece*=1.-.24*loose;
        guide=1.-.86*loose;
        glint=1.9*exp(-105.*(s-.78)*(s-.78));
      }else if(chapter<2.5){
        // The line passes through six stations, one per role.
        float path=fract(u+.005);
        float head=1.16*progress-.06;
        float seen=1.-smoothstep(head-.04,head+.01,path);
        float tick=abs(fract(u*6.+.5)-.5);
        float node=1.-step(.022,tick);
        float trail=exp(-470.*(path-head)*(path-head));
        guide=.055+.945*seen;
        part=node*(.44+.56*seen);
        piece*=(.44+.56*seen+.19*trail+.15*node);
        twist=(1.-seen)*.65;
        glint=1.75*trail;
      }else if(chapter<3.5){
        // Six folds open outward. One section is deliberately absent.
        float leaf=floor(fract(u+.083333)*6.);
        float opening=smoothstep(.086*leaf,.54+.086*leaf,progress);
        float curled=1.-opening;
        arc.xy*=1.-.55*curled;
        arc.z+=curled*(1.+sin(6.*m));
        arc.xy=turn(.66*curled)*arc.xy;
        piece*=.32+.68*opening;
        tilt=curled*1.3;
        guide=.1+.9*opening;
        glint=1.22*sin(opening*3.14159);
        if(abs(u-12./172.)<.002||abs(u-27./172.)<.002)part=1.;
      }else{
        // Open up the original knot for inspection. Bring the MSH plate towards the reader.
        part=1.-step(.004,d);
        float inspect=progress;
        guide=mix(1.,.03,inspect);
        float light=clamp(1.-smoothstep(cue.z-.11,cue.z+.04,d),0.,1.);
        guide=max(guide,light);
        glint=exp(-800.*(d-cue.z)*(d-cue.z));
        bright=1.+.48*inspect;
      }
      float sep=spread*(.74+.26*cos(3.*m+clock*.52));
      arc*=1.+sep*.49;
      arc.z+=sep*sin(6.*m)*.76;
      piece*=1.-sep*.42;
      twist+=sep*.8;
      piece.yz=turn(tilt)*piece.yz;
      nm.yz=turn(tilt)*nm.yz;
      piece.xy=turn(twist)*piece.xy;
      nm.xy=turn(twist)*nm.xy;
      vec3 p=rotate(arc),q=rotate(piece),no=rotate(nm);
      if(chapter>3.5){
        float error=gap*part;
        float turnOut=error*.56;
        q.xz=turn(turnOut)*q.xz;
        no.xz=turn(turnOut)*no.xz;
        q.xy=turn(-.42*error)*q.xy;
        no.xy=turn(-.42*error)*no.xy;
        float radius=gap*exp(-d*8.75)*sign(u-43./190.);
        if(part<.5)p+=radius*vec3(.39,.199,.09);
        else p+=error*vec3(-1.16,1.06,1.55);
      }
      world=(p+q)*scale+vec3(-.015*gap,.045*gap,0.);
      n=no;
      info=vec3(detail.x,detail.y*bright,detail.z);
      float depth = 1.0-world.z/6.7;
      gl_Position=vec4(world.xy*vp,-world.z*.47,depth);
    }`,
      `
    in vec2 engraving;
    in float part;
    in float guide;
    in float glint;
    uniform vec3 cue;
    uniform float signoff;
    uniform float chapter;
    uniform float spread;
    in vec3 n;
    in vec3 world;
    in vec3 info;
    uniform float clock;
    uniform float lightBg;
    out vec4 color;
    float stroke(vec2 p,vec2 start,vec2 end){
      vec2 line=end-start;
      float u=clamp(dot(p-start,line)/dot(line,line),0.,1.);
      return length(p-start-u*line);
    }
    float mark(vec2 p){
      float k=stroke(p,vec2(2.,29.),vec2(2.,4.));
      k=min(k,stroke(p,vec2(2.,4.),vec2(15.,23.)));
      k=min(k,stroke(p,vec2(15.,23.),vec2(28.,4.)));
      k=min(k,stroke(p,vec2(28.,4.),vec2(28.,29.)));
      k=min(k,stroke(p,vec2(59.,4.),vec2(44.,4.)));
      if(p.x<=44.)k=min(k,abs(length(p-vec2(44.,10.))-6.));
      k=min(k,stroke(p,vec2(44.,16.),vec2(51.,16.)));
      if(p.x>=51.)k=min(k,abs(length(p-vec2(51.,22.))-6.));
      k=min(k,stroke(p,vec2(51.,28.),vec2(35.,28.)));
      k=min(k,stroke(p,vec2(67.,3.),vec2(67.,29.)));
      k=min(k,stroke(p,vec2(67.,16.),vec2(89.,16.)));
      k=min(k,stroke(p,vec2(89.,3.),vec2(89.,29.)));
      return k;
    }
    float spot(vec3 r,vec3 pos,float size){
      return pow(max(dot(r,normalize(pos)),0.),size);
    }
    float band(float v, float w){return exp(-abs(v)/w);}
    void main(){
      vec3 N=normalize(n);
      vec3 V=normalize(vec3(0.,0.,6.7)-world);
      if(dot(N,V)<0.)N=-N;
      vec3 R=reflect(-V,N);
      float fr=pow(1.-max(0.,dot(N,V)),3.);
      float metalness=info.x;
      float occlusion=info.y;
      float height=clamp(.52+world.z*.8+world.y*.21,.1,1.);
      float ndl=max(0.,dot(N,normalize(vec3(-.4,.85,.54))));
      float broad=spot(R,vec3(-.52,.79,.31),5.);
      float bounce=spot(R,vec3(.85,-.40,.08),10.);
      float strip=band(R.x*.83+R.y*.42-.14+.09*sin(clock*.41),.085)*smoothstep(-.6,.55,R.y);
      float tall=band(R.x*.90+R.y*.28+.57,.045)*smoothstep(-.75,.55,R.z);
      float rim=spot(R,vec3(.48,.36,-.83),5.);
      float hot=spot(R,vec3(-.55,.45,.73),38.)+spot(R,vec3(.84,.31,-.15),30.);
      float floorLight=band(R.y+.72,.038)*smoothstep(-.35,.7,R.x);
      float sweep=band(world.x*.65+world.y*.85+.06*world.z-1.5*sin(clock*.61-.4),.064);
      float field=.023+lightBg*.08+.56*broad+.49*bounce+.12*ndl+.24*rim+.43*fr;
      field+=1.22*strip+1.04*tall+1.8*hot+.53*floorLight;
      float energy=field*(.14+1.05*height)*occlusion*(1.+sweep*.78);
      vec3 bronze=vec3(1.,.53,.16);
      vec3 brass=vec3(1.,.75,.39);
      vec3 base=mix(bronze,brass,clamp(energy*.81+fr*.33,0.,1.));
      vec3 black=vec3(.046,.041,.035);
      vec3 tint=mix(black,base,metalness);
      vec3 lit=tint*energy*(.94+metalness*.48);
      lit+=vec3(.012,.009,.006)+(.08+.54*metalness)*vec3(.98,.89,.69)*pow(max(0.,energy-.48),1.35);
      lit+=fr*vec3(.18,.12,.07)*occlusion*metalness;
      lit=1.-exp(-lit*1.27);
      vec3 alloy=pow(lit,vec3(.80));
      float value=dot(alloy,vec3(.28,.57,.15));
      vec3 silver=vec3(.91,.94,1.)*value*1.08;
      silver+=vec3(.78,.84,.99)*(.13+.24*fr)*(1.-guide);
      float trace=glint;
      vec3 finished=mix(silver,alloy,guide);
      finished+=vec3(1.,.73,.36)*trace*.47;
      vec3 keystone=vec3(1.,.58,.17)*(.65+.9*value)+vec3(.54,.43,.34)*pow(value,2.);
      keystone+=vec3(.53,.44,.33)*cue.y*band(.7*world.y-.43*world.x-.35,.16);
      keystone+=vec3(.46,.29,.14)*(1.-cue.y);
      if(part>.5 && cue.y>.1){
        vec2 pt=engraving*vec2(63.,-40.)+vec2(45.,16.);
        float edge=mark(pt);
        float cut=1.-smoothstep(1.25,2.55,edge);
        keystone=mix(keystone,vec3(.22,.095,.028),cut*smoothstep(.5,.85,cue.y));
      }
      finished=mix(finished,keystone,part);
      color=vec4(finished,1.);
    }`,
    );
    const parameters = {};
    for (const key of [
      "angles",
      "vp",
      "unfold",
      "scale",
      "clock",
      "lightBg",
      "cue",
      "signoff",
      "chapter",
      "spread",
    ])
      parameters[key] = gl.getUniformLocation(metal, key);
    function build(index) {
      const form = forms[index],
        { path, shape, count } = form,
        K = cssWidth < 420 ? 24 : 40;
      // Arc-length parameterisation keeps the machined gaps even through bends.
      const dist = [0],
        samples = 1800;
      for (let j = 1; j <= samples; j++)
        dist.push(dist[j - 1] + hypot(...sub(path((tau * j) / samples), path((tau * (j - 1)) / samples))));
      let i = 1;
      const length = dist[samples],
        step = length / count,
        frames = [];
      for (let j = 0; j < count; j++) {
        const d = step * j;
        while (dist[i] < d) i++;
        const t = (tau * (i - 1 + (d - dist[i - 1]) / (dist[i] - dist[i - 1]))) / samples;
        const c = path(t),
          T = unit(sub(path(t + 0.0005), path(t - 0.0005)));
        const r = unit(cross(T, [0, 0, 1])),
          b = cross(T, r);
        const [w, h, theta, power] = shape(t);
        const X = add(mul(r, cos(theta)), mul(b, sin(theta)));
        const Y = add(mul(r, -sin(theta)), mul(b, cos(theta)));
        frames.push({ c, T, X, Y, w, h, power });
      }
      // A separate bevel and two dark inset faces on every gold lamella.
      const sections = [
        [0.001, -0.31, -1, 0, 0.05],
        [0.94, -0.31, -1, 0.05, 0.1],
        [0.985, -0.29, -0.78, 0.52, 0.91],
        [1, -0.19, 0, 1, 1],
        [1, 0.19, 0, 1, 1],
        [0.985, 0.29, 0.78, 0.52, 0.91],
        [0.94, 0.31, 1, 0.05, 0.1],
        [0.001, 0.31, 1, 0, 0.05],
      ];
      // All plates on a form use the same exponent. Sample the rim once.
      const power = frames[0].power;
      const rim = Array.from({ length: K }, (_, k) => {
        const q = (tau * k) / K;
        const x = cos(q), y = sin(q);
        const s = pow(pow(abs(x), power) + pow(abs(y), power), -1 / power);
        return [x, y, s, x * pow(abs(x), power - 2), y * pow(abs(y), power - 2)];
      });
      // Write directly into the upload buffers. The rosette has 14 absent plates.
      const plates = count - (index === 3 ? 14 : 0);
      const vertices = new Float32Array(plates * K * sections.length * 14);
      // Largest mesh is 190 × 40 × 8 = 60,800 vertices.
      if (vertices.length / 14 > 65535) throw Error("Mesh exceeds 16-bit index range");
      const triangles = new Uint16Array(plates * K * (sections.length - 1) * 6);
      let vertex = 0, element = 0;
      frames.forEach(({ c, T, X, Y, w, h }, j) => {
        if (index === 3 && j >= 13 && j < 27) return;
        const first = vertex / 14;
        for (let k = 0; k < K; k++) {
          const [x, y, s, nx, ny] = rim[k];
          const delta = add(mul(X, w * x * s), mul(Y, h * y * s));
          const N = unit(add(mul(X, nx / w), mul(Y, ny / h)));
          const point = add(c, delta);
          let occ = 0;
          for (let l = 0; l < count; l += 4) {
            if (abs(j - l) * step < 1.45 || (count - abs(j - l)) * step < 1.45) continue;
            const other = frames[l].c;
            const a = other[0] - point[0], b = other[1] - point[1], z = other[2] - point[2];
            const ds = a * a + b * b + z * z;
            if (ds < 6) {
              const facing = (a * N[0] + b * N[1] + z * N[2]) / sqrt(max(0.001, ds));
              occ = max(occ, max(0, facing) * min(0.86, 0.68 / (ds + 0.22)));
            }
          }
          for (const [radius, depth, along, outward, tint] of sections) {
            const offset = step * depth * (index === 0 && j === 43 ? 1.5 : 1);
            for (let axis = 0; axis < 3; axis++) {
              vertices[vertex + axis] = c[axis];
              vertices[vertex + 3 + axis] = delta[axis] * radius + T[axis] * offset;
              vertices[vertex + 6 + axis] = N[axis] * outward + T[axis] * along;
            }
            vertices[vertex + 9] = tint;
            vertices[vertex + 10] = (1 - occ) * (0.32 + 0.68 * radius);
            vertices[vertex + 11] = j / count;
            vertices[vertex + 12] = x * s * radius;
            vertices[vertex + 13] = y * s * radius;
            vertex += 14;
          }
          const A = first + k * sections.length,
            B = first + ((k + 1) % K) * sections.length;
          for (let h = 0; h < sections.length - 1; h++) {
            triangles[element++] = A + h;
            triangles[element++] = B + h;
            triangles[element++] = A + h + 1;
            triangles[element++] = B + h;
            triangles[element++] = B + h + 1;
            triangles[element++] = A + h + 1;
          }
        }
      });
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      for (let v = 0; v < 4; v++) {
        gl.enableVertexAttribArray(v);
        gl.vertexAttribPointer(v, 3, gl.FLOAT, false, 56, v * 12);
      }
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 56, 48);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { vao, elements: triangles.length };
    }

    const ease = (t, a, b) => {
      const f = min(1, max(0, (t - a) / (b - a)));
      return f * f * (3 - 2 * f);
    };
    const uni = (name, v) => gl.uniform1f(parameters[name], v);
    const model = chapter === 4 ? 0 : chapter;
    const mesh = build(model);
    const shape = forms[model], angles = shape.angles;
    let pending = null;
    return function render({ sizePx, clock, closing, returning, amount, spinX, spinY, light }) {
      if (pending) {
        if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
        gl.deleteSync(pending);
      }
      if (surface.width !== sizePx) surface.width = surface.height = sizePx;
      const t = clock,
        progress = min(1, t / L[chapter]);
      const value = chapter === 1 ? progress : ease(progress, 0, 1);
      const review = chapter === 4;
      const gap = review ? ease(t, 0.68, L[4]) * (1 - ease(closing, 0, 1.35)) : 0;
      const complete = review && returning ? ease(closing, 1.1, 4.2) : 0;
      const frameTime = review ? min(t, L[4]) + closing : t;
      const idle = review ? max(0, closing - 1.4) : max(0, t - L[chapter]);
      const initial = [-0.51, -0.78, -0.38, -0.63, -0.19][chapter] * (1 - value);
      const azimuth = angles[2] + initial + 0.22 * sin(idle * 0.24);
      const size =
        1 / (shape.size * (1 + 0.41 * amount + (chapter === 1 ? 0.33 * (1 - ease(t, 3.6, 4.8)) : 0)));
      gl.viewport(0, 0, surface.width, surface.height);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(metal);
      gl.uniform3f(
        parameters.angles,
        angles[0] + spinX + initial * 0.48 + 0.14 * sin(idle * 0.32),
        angles[1] + spinY + 0.26 * sin(idle * 0.21),
        azimuth,
      );
      gl.uniform3f(parameters.cue, value, gap, -0.24 + 1.46 * complete);
      gl.uniform2f(parameters.vp, 1, 1);
      uni("clock", frameTime);
      uni("chapter", chapter);
      uni("spread", amount);
      uni("scale", size);
      uni("lightBg", light ? 1 : 0);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.elements, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
      pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      return true;
    };
  }

  // A busy GPU must never block the event loop or drop the last paused frame.
  function submit(draw, state, done) {
    function attempt() {
      if (draw(state)) done();
      else if (self.requestAnimationFrame) self.requestAnimationFrame(attempt);
      else setTimeout(attempt, 16);
    }
    attempt();
  }

  if (typeof document === "undefined") {
    let draw;
    self.onmessage = ({ data }) => {
      if (data.canvas) {
        try {
          data.canvas.addEventListener("webglcontextlost", () => self.postMessage("lost"));
          draw = renderer(data.canvas, data.chapter, data.width);
          self.postMessage("ready");
        } catch {
          self.postMessage("fallback");
        }
      } else {
        submit(draw, data, () => self.postMessage("drawn"));
      }
    };
    return;
  }

  const $ = (s) => document.querySelector(s);
  const stage = $(".studio"), original = $("#sculpture");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const { abs, min, max } = Math;
  if (!stage || !original || !window.IntersectionObserver || !window.ResizeObserver) return;
  const chapterIndex = ["home", "projects", "experience", "certifications", "audit"].indexOf(document.body.dataset.page);
  let width;
  const source = document.currentScript.src;

  // Leave the poster and original canvas untouched until worker WebGL succeeds.
  // Browsers without worker WebGL use the same mesh and shaders on the page.
  function local() {
    let draw;
    try {
      draw = renderer(original, chapterIndex, width);
    } catch {
      return;
    }
    const ui = controls(original, (state) => submit(draw, state, ui.presented));
    original.addEventListener("webglcontextlost", ui.lost);
  }
  function start() {
    width = stage.querySelector(".orbit").clientWidth;
    if (!window.Worker || !original.transferControlToOffscreen) return local();
    let worker, ui;
    function fallback() {
      worker?.terminate();
      if (ui) ui.lost();
      else local();
    }
    try {
      const canvas = original.cloneNode(false);
      const offscreen = canvas.transferControlToOffscreen();
      worker = new Worker(source, { name: "sculpture" });
      worker.onerror = fallback;
      worker.onmessage = ({ data }) => {
        if (data === "ready") {
          original.replaceWith(canvas);
          ui = controls(canvas, (state) => worker.postMessage(state));
        } else if (data === "drawn") ui.presented();
        else fallback();
      };
      worker.postMessage({ canvas: offscreen, chapter: chapterIndex, width }, [offscreen]);
    } catch {
      fallback();
    }
  }
  // Give the browser a chance to lay out the introduction and the poster
  // before sizing a WebGL buffer. Avoid a synchronous layout during parsing.
  requestAnimationFrame(() => setTimeout(start, 0));

  function controls(surface, send) {
    const labels = [
      "Scattered silver plates find their places in a continuous gold knot.",
      "Seven groups of plates slot together to make a twisted loop.",
      "Light travels along a folded ribbon, illuminating six points for six roles.",
      "A gold rosette unfolds, leaving an open space for a future credential.",
      "The knot opens for review. A gold plate with the initials MSH hangs free.",
    ];
    const body = document.body,
      play = $("#play"),
      split = $("#split"),
      reset = $("#reset");
    const key = $("#engraving"),
      hint = $(".guidance");
    const originalHint = Array.from(hint.childNodes);
    let light = getComputedStyle(document.documentElement).colorScheme === "light";
    let chapter = 0,
      frame = 0,
      clock = 0,
      visible = true,
      last = 0,
      userPaused = false,
      playing = !motion.matches;
    let returning = false,
      closing = 0,
      waiting = false,
      expanded = false,
      amount = 0;
    let dx = 0,
      dy = 0,
      drag = null,
      spinX = 0,
      spinY = 0;
    function refresh() {
      const info = returning
        ? "The gold MSH plate is back in place."
        : labels[chapter];
      body.classList.toggle("waiting", waiting);
      body.classList.toggle("returned", returning);
      stage.querySelector(".formname").textContent = info;
      surface.setAttribute("aria-label", info + " Drag or use the arrow keys to turn the sculpture.");
      if (key) key.hidden = !waiting || abs(spinX) + abs(spinY) > 0.02;
      if (waiting) hint.textContent = "Select MSH";
      else hint.replaceChildren(...originalHint);
      play.setAttribute("aria-label", playing ? "Pause animation" : "Play animation");
      play.title = play.getAttribute("aria-label");
      play.classList.toggle("paused", !playing || waiting);
      split.title = expanded ? "Reassemble sculpture" : "Separate layers";
      split.setAttribute("aria-label", split.title);
      split.setAttribute("aria-pressed", String(expanded));
    }
    const orbit = stage.querySelector(".orbit");
    let sizePx, busy = false, dirty = false, stopped = false;
    function schedule() {
      dirty = true;
      if (!busy && !frame && visible && !document.hidden && !stopped)
        frame = requestAnimationFrame(tick);
    }
    // An acknowledgement frees exactly one frame. Input and resizes during a
    // draw coalesce into the latest state instead of building up a queue.
    function presented() {
      busy = false;
      if (stopped) return;
      if (!stage.classList.contains("ready")) stage.classList.add("ready");
      if (dirty) schedule();
    }
    function lost() {
      stopped = true;
      cancelAnimationFrame(frame);
      stage.classList.remove("ready");
      if (key) key.hidden = true;
      document.dispatchEvent(new Event("still-art"));
    }
    function tick(now) {
      frame = 0;
      if (!visible || document.hidden || !sizePx || stopped) {
        last = 0;
        return;
      }
      dirty = false;
      const dt = last ? min(0.25, (now - last) / 1000) : 0.016;
      last = now;
      if (playing && !drag && !waiting) {
        if (returning) closing += dt;
        else clock += dt;
        if (chapter === 4 && !returning && clock >= L[4]) {
          waiting = true;
          dx = dy = spinX = spinY = 0;
          refresh();
        }
      }
      if (!drag) {
        spinX += dx * dt;
        spinY += dy * dt;
        dx *= Math.exp(-5 * dt);
        dy *= Math.exp(-5 * dt);
      }
      amount += (Number(expanded) - amount) * (motion.matches ? 1 : 1 - Math.exp(-7 * dt));
      if (abs(Number(expanded) - amount) < 0.001) amount = Number(expanded);
      busy = true;
      send({ sizePx, clock, closing, returning, amount, spinX, spinY, light });
      if ((playing && !waiting && !drag) || abs(dx) + abs(dy) > 0.004 || amount !== Number(expanded))
        schedule();
      else last = 0;
    }
    function resize() {
      const ratio = max(1.25, min(1.75, window.devicePixelRatio || 1));
      sizePx = Math.round(min(1280, orbit.clientWidth * ratio));
      schedule();
    }
    function begin(i, replay = false) {
      chapter = i;
      playing = replay || (!userPaused && !motion.matches);
      clock = playing ? 0 : L[chapter];
      waiting = !playing && chapter === 4;
      last = spinX = spinY = dx = dy = amount = closing = 0;
      returning = expanded = false;
      drag = null;
      refresh();
      resize();
    }
    function returnPiece() {
      if (chapter !== 4 || returning) return;
      const wasPlaying = playing;
      waiting = false;
      returning = true;
      dx = dy = spinX = spinY = 0;
      clock = L[4];
      closing = wasPlaying ? 0 : 4.25;
      last = 0;
      refresh();
      schedule();
    }
    document.addEventListener("return-plate", returnPiece);
    document.addEventListener("reset-art", () => begin(chapter));
    split.onclick = () => {
      expanded = !expanded;
      refresh();
      schedule();
    };
    play.onclick = () => {
      if (!playing && motion.matches && !returning) {
        userPaused = false;
        begin(chapter, true);
        return;
      }
      playing = !playing;
      userPaused = !playing;
      last = dx = dy = 0;
      refresh();
      schedule();
    };
    reset.onclick = () => {
      userPaused = false;
      begin(chapter, true);
    };
    motion.addEventListener("change", () => {
      userPaused = motion.matches;
      begin(chapter);
    });
    surface.onpointerdown = (e) => {
      if (e.button !== 0 || drag) return;
      drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId };
      surface.setPointerCapture(e.pointerId);
      dx = dy = 0;
    };
    surface.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const speed = 4.5 / surface.clientWidth;
      const a = (e.clientY - drag.y) * speed,
        b = (drag.x - e.clientX) * speed;
      spinX += a;
      spinY += b;
      if (playing && !motion.matches && !waiting) {
        const dt = max(0.014, (e.timeStamp - drag.t) / 1000);
        dx = max(-3, min(3, a / dt));
        dy = max(-3, min(3, b / dt));
      }
      if (waiting) {
        if (key) key.hidden = true;
        hint.textContent = "Drag to inspect";
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.t = e.timeStamp;
      schedule();
    };
    surface.onlostpointercapture = (e) => {
      if (drag && drag.id === e.pointerId) {
        if (e.timeStamp - drag.t > 85) dx = dy = 0;
        drag = null;
        schedule();
      }
    };
    surface.onkeydown = (e) => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      if (e.key === "ArrowLeft") spinY += 0.18;
      if (e.key === "ArrowRight") spinY -= 0.18;
      if (e.key === "ArrowUp") spinX -= 0.18;
      if (e.key === "ArrowDown") spinX += 0.18;
      if (waiting) {
        if (key) key.hidden = true;
        hint.textContent = "Drag to inspect";
      }
      schedule();
    };
    new ResizeObserver(resize).observe(orbit);
    // Give mobile readers a chance to see the assembly after the introduction.
    new IntersectionObserver(
      ([entry]) => {
        const room = Math.min(entry.boundingClientRect.height, innerHeight);
        visible = entry.isIntersecting && entry.intersectionRect.height >= room * 0.36;
        last = 0;
        schedule();
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.36, 0.5, 1] },
    ).observe(stage);
    document.addEventListener("visibilitychange", () => {
      last = 0;
      schedule();
    });
    document.addEventListener("palette", () => {
      light = getComputedStyle(document.documentElement).colorScheme === "light";
      schedule();
    });

    const completed = body.classList.contains("returned");
    begin(chapterIndex);
    if (completed) returnPiece();
    return { presented, lost };
  }
})();
