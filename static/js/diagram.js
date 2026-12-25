/* The full SVG remains the source. Connections are independent edges,
   including forks and failures, never a synthetic end-to-end run. */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function partArt(part) {
    const ns = "http://www.w3.org/2000/svg";
    const glyph = document.createElementNS(ns, "svg");
    glyph.setAttribute("viewBox", "0 0 200 150");
    glyph.setAttribute("aria-hidden", "true");
    const add = (type, attrs) => {
      const node = document.createElementNS(ns, type);
      for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
      glyph.append(node);
      return node;
    };
    const path = (d, opacity = 1, fill = "none") => add("path", {d, opacity, fill});
    const kind = part.classList;
    add("ellipse", {cx:100,cy:112,rx:85,ry:32,opacity:.32,"stroke-dasharray":"2 4"});
    add("ellipse", {cx:100,cy:112,rx:73,ry:26,opacity:.45});
    path("M4 112h22m148 0h22M100 141v8M100 0v14", .7);
    if (kind.contains("d-node--store")) {
      for (const y of [95,71,47]) {
        path("M47 "+y+"v14a53 18 0 0 0 106 0v-14",1,"var(--panel)");
        add("ellipse",{cx:100,cy:y,rx:53,ry:18,fill:"var(--panel)"});
        for(let x=55;x<=88;x+=4) {
          const h=y+18*Math.sqrt(1-((x-100)/53)**2);
          path("M"+x+" "+h+"v13",.55);
        }
      }
      add("ellipse",{cx:100,cy:47,rx:35,ry:11,opacity:.55});
    } else if (kind.contains("d-node--diamond") || kind.contains("d-node--gate")) {
      for (let x=124;x>=76;x-=12) {
        path("M"+x+" 17l42 36v34l-42 38-42-36V53Z",1,"var(--panel)");
        path("M"+x+" 32l29 26v24l-29 27-29-27V58Z",.56);
      }
      path("M63 70l10 10 19-24",1).setAttribute("stroke-width",3);
    } else {
      const layers=kind.contains("d-region") ? 5 : 3;
      for(let i=0;i<layers;i++) {
        const y=103-i*(layers===5 ? 14 : 24);
        path("M40 "+y+"v7l60 23 60-23v-7L100 "+(y+23)+"Z",1,"var(--panel)");
        const lid=path("M40 "+y+"l60-23 60 23-60 23Z",1,"var(--panel)");
        if(kind.contains("d-node--dashed")) lid.setAttribute("stroke-dasharray","4 3");
        for(let k=-4;k<=4;k++) {
          const h=14-Math.abs(k)*2.7;
          path("M"+(100+k*11-h)+" "+(y-h*.39)+"l"+(2*h)+" "+(h*.78),.4);
        }
        path("M100 "+(y+23)+"v7");
      }
    }
    return glyph;
  }
  function connections(figure,svg,zoom) {
    const find=selector=>figure.querySelector(selector);
    const panel=find(".flow"), tabs=find(".flow-tabs"), nav=find(".flow-nav");
    const map=svg.parentElement, menu=nav.querySelector("select");
    const back=nav.querySelector('[data-flow="back"]');
    const core=find(".flow-core"), caption=find(".flow-caption");
    const parts=new Map([...svg.querySelectorAll("[data-part]")].map(el=>[el.dataset.part,el]));
    const edges=[...svg.querySelectorAll(".d-edge")];
    const initial=svg.dataset.focus;
    if(!parts.has(initial) || edges.some(e=>!parts.has(e.dataset.from)||!parts.has(e.dataset.to))) return;
    let selected=initial;
    const trail=[];
    function tag(name,text,cls) {
      const el=document.createElement(name);
      el.textContent=text;
      if(cls) el.className=cls;
      return el;
    }
    function side(direction,list) {
      const incoming=direction==="incoming";
      const other=incoming ? "from" : "to";
      const side=find("."+direction);
      const grouped=new Map();
      for(const {dataset:edge} of list) {
        if(!grouped.has(edge[other])) grouped.set(edge[other],[]);
        grouped.get(edge[other]).push(edge.action);
      }
      side.replaceChildren(tag("div",(incoming ? "Incoming" : "Outgoing")+" · "+list.length+(list.length===1 ? " arrow" : " arrows"),"mono"));
      if(!list.length) side.append(tag("p",incoming ? "No incoming arrow on this map." : "No outgoing arrow on this map.","no-path"));
      for(const [id,actions] of grouped) {
        const button=tag("button","","flow-link");
        button.type="button";
        button.dataset.target=id;
        const name=parts.get(id).dataset.name;
        const head=tag("span",name,"flow-name");
        const arrow=tag("span","→","wire");
        arrow.setAttribute("aria-hidden","true");
        button.append(head,arrow);
        for(const text of actions) button.append(tag("span",text,"flow-action"));
        button.setAttribute("aria-label",(incoming ? "From " : "To ")+name+". "+actions.join(". ")+". Inspect "+name);
        button.onclick=()=>select(id,true,true);
        side.append(button);
      }
    }
    function select(id,save=true,moveFocus=false) {
      if(!parts.has(id)) return;
      if(save && selected!==id) trail.push(selected);
      selected=id;
      menu.value=id;
      back.disabled=!trail.length;
      const part=parts.get(id);
      const incoming=edges.filter(e=>e.dataset.to===id);
      const outgoing=edges.filter(e=>e.dataset.from===id);
      const related=new Set([...incoming.map(e=>e.dataset.from),...outgoing.map(e=>e.dataset.to)]);
      for(const [key,node] of parts) {
        node.classList.toggle("selected",key===id);
        node.classList.toggle("neighbour",related.has(key));
      }
      for(const e of edges) e.classList.toggle("selected",e.dataset.from===id||e.dataset.to===id);
      for(const el of svg.querySelectorAll("[data-member]")) el.classList.toggle("member",el.dataset.member===id);
      const name=tag("strong",part.dataset.name);
      const art=partArt(part);
      const status=tag("span",incoming.length+" incoming, "+outgoing.length+" outgoing.","sr");
      core.replaceChildren(art,name,status);
      side("incoming",incoming);
      side("outgoing",outgoing);
      caption.replaceChildren(tag("p",part.dataset.note));
      const inside=Array.from(svg.querySelectorAll("[data-member]")).filter(e=>e.dataset.member===id);
      if(inside.length) {
        const list=tag("ul","");
        for(const member of inside) list.append(tag("li",Array.from(member.querySelectorAll("text"),t=>t.textContent).join(" ")));
        caption.append(list);
      }
      if(moveFocus) core.focus();
      if(panel.hidden||reduced.matches||!art.animate) return;
      art.animate([{opacity:.55,transform:"translateY(6px)"},{opacity:1,transform:"none"}],
                  {duration:260,easing:"ease-out"});
      // Animate direction markers only. A fork can describe alternatives.
      for(const arrow of panel.querySelectorAll(".wire"))
        arrow.animate([{transform:"translateX(-6px)",opacity:.4},{transform:"none",opacity:1}],
                      {duration:340,easing:"ease-out"});
    }
    function view(full) {
      panel.hidden=full;
      find(".flow-key").hidden=!full;
      map.hidden=zoom.hidden=!full;
      for(const button of tabs.children)
        button.setAttribute("aria-pressed",String((button.dataset.viewer==="map")===full));
    }
    for(const [id,node] of parts) menu.add(new Option(node.dataset.name,id));
    menu.onchange=()=>select(menu.value);
    back.onclick=()=>{
      if(trail.length) select(trail.pop(),false,!panel.hidden);
      if(panel.hidden) menu.focus();
    };
    nav.querySelector('[data-flow="reset"]').onclick=()=>{
      trail.length=0;
      select(initial,false);
    };
    svg.addEventListener("click",event=>{
      const target=event.target.closest("[data-part],[data-member]");
      if(target) select(target.dataset.part||target.dataset.member);
    });
    for(const tab of tabs.children) tab.onclick=()=>view(tab.dataset.viewer==="map");
    tabs.hidden=nav.hidden=false;
    select(initial,false);
    view(false);
  }
  const trace =
    "IntersectionObserver" in window && !reduced.matches
      ? new IntersectionObserver((changes) => {
          for (const { isIntersecting, target } of changes) {
            if (!isIntersecting) continue;
            trace.unobserve(target);
            if (reduced.matches) continue;
            target.classList.add("post-pending");
            requestAnimationFrame(() => {
              target.classList.add("is-posted");
              setTimeout(() => target.classList.remove("post-pending", "is-posted"), 2500);
            });
          }
        })
      : null;
  // Project records are already searchable without constructing all six
  // selectors, SVG illustrations and keyboard controls on the first paint.
  const prepared = new WeakSet();
  function prepare(figure) {
    if (prepared.has(figure)) return;
    const svg = figure.querySelector(".diagram");
    const controls = figure.querySelector(".diagram-zoom");
    if (!svg || !controls) return;
    prepared.add(figure);
    trace?.observe(svg);
    let factor = 1;
    function zoom(action) {
      factor = action === "reset" ? 1 : Math.min(3, Math.max(1, factor + (action === "in" ? 0.25 : -0.25)));
      svg.style.minWidth = 1040 * factor + "px";
      svg.style.width = 100 * factor + "%";
      controls.querySelector('[data-zoom="in"]').disabled = factor === 3;
      controls.querySelector('[data-zoom="out"]').disabled = factor === 1;
    }
    for (const button of controls.querySelectorAll("[data-zoom]")) {
      button.onclick = () => zoom(button.dataset.zoom);
    }
    zoom("reset");
    controls.classList.add("is-live");
    connections(figure,svg,controls);
  }
  document.addEventListener("show-sheet", ({target}) => {
    for (const figure of target.querySelectorAll(".diagram-wrap")) prepare(figure);
  });
  // Direct links can have opened the dialog before this script ran.
  for (const figure of document.querySelectorAll(".diagram-wrap"))
    if (!figure.closest("[data-sheet][hidden]")) prepare(figure);
})();
