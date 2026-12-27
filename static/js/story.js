/* Poetry is a standalone page. Keep the original bookmarks usable. */
(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const body = document.body;
  const library = $(".library");
  body.classList.add("enhanced");
  if (!library) {
    function redirect() {
      const link = document.getElementById(location.hash.slice(1));
      if (link?.closest(".old-bookmarks")) location.replace(link.href);
      else if (["#poems","#poem"].includes(location.hash))
        location.replace($('[data-nav="poetry"]').href);
    }
    window.addEventListener("hashchange",redirect);
    redirect();
  } else {
    startReader();
  }

  // The illustration is already in its final layout slot. Only its transform
  // changes, so there is no second scene or layout shift when the reader opens.
  function writerMotion(slot) {
    const plate=slot.querySelector(".pavilion");
    const skip=slot.querySelector(".skip-writing");
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const root=document.documentElement;
    const lighting=slot.querySelector(".opening-tools");
    const options=lighting.querySelectorAll("[data-lighting]");
    const day=matchMedia("(prefers-color-scheme:light)");
    function reflectLight() {
      const current=root.dataset.theme || (day.matches?"light":"dark");
      for(const choice of options) choice.setAttribute("aria-pressed",String(choice.dataset.lighting===current));
    }
    document.addEventListener("palette",reflectLight);
    for (const choice of options) choice.onclick=()=>{
      if(choice.getAttribute("aria-pressed")!=="true") $("#light").click();
    };
    function stop() {
      const refocus=skip===document.activeElement||lighting.contains(document.activeElement);
      slot.classList.remove("opening","writing");
      skip.hidden=lighting.hidden=true;
      if (refocus) slot.closest(".poetry").focus({preventScroll:true});
    }
    // Extend the running strokes without losing the current hand position.
    // Land on a whole pen stroke about two strokes after the latest click.
    function keepWriting() {
      const parts=plate.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith("scribe-"));
      const clock=parts.find(a=>a.animationName==="scribe-nod");
      if (!clock || clock.playState!=="running") return false;
      const time=clock.currentTime;
      const period=clock.effect.getComputedTiming().duration;
      if (!period || time==null) return false;
      const cycles=Math.round(time/period)+2;
      const speed=(cycles*period-time)/(2*period);
      for (const part of parts) {
        part.effect.updateTiming({iterations:cycles});
        part.updatePlaybackRate(speed);
      }
      return true;
    }
    function play(opening=false) {
      if (reduce.matches || document.hidden) return;
      if (!opening && skip.hidden && slot.classList.contains("writing") &&
          plate.getAnimations && keepWriting()) return;
      stop();
      const r=plate.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (opening) {
        const w=root.clientWidth,h=window.innerHeight;
        const scale=Math.min(w*.965/r.width,(h-158)/r.height,980/r.width);
        if (scale>1) {
          plate.style.setProperty("--opening-x",(w/2-r.x-r.width/2)+"px");
          plate.style.setProperty("--opening-y",(h/2-r.y-r.height/2)+"px");
          plate.style.setProperty("--opening-scale",String(scale));
          reflectLight();
          skip.hidden=lighting.hidden=false;
          slot.classList.add("opening");
        }
      }
      slot.classList.add("writing");
    }
    slot.addEventListener("animationend",event=>{
      if(event.animationName==="scribe-return" ||
          (event.animationName==="scribe-nod"&&!slot.classList.contains("opening"))) stop();
    });
    skip.onclick=stop;
    window.addEventListener("resize",()=>{if(!skip.hidden) stop()});
    window.addEventListener("pagehide",stop);
    document.addEventListener("visibilitychange",()=>{if(document.hidden) stop()});
    reduce.addEventListener?.("change",stop);
    document.addEventListener("keydown",e=>{
      if (skip.hidden) return;
      if(e.key==="Tab") {
        const order=[...options,skip];
        const i=order.indexOf(document.activeElement);
        order[(i<0?(e.shiftKey?2:0):(i+(e.shiftKey?2:1))%3)].focus({preventScroll:true});
        e.preventDefault();
        return;
      }
      if (e.key==="Escape") {
        stop();
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },true);
    return {play,stop};
  }

// Only the verse column changes its typesetting. The desk and its controls
  // have the same geometry on every stanza, including the full reveal.
  function fitSpread(element) {
    const verses=element.querySelector(".verses");
    const viewport=document.documentElement.clientHeight;
    element.classList.toggle("leaf",matchMedia("(max-height:560px), (max-width:900px) and (max-height:710px)").matches);
    const fits=()=>verses.getBoundingClientRect().bottom+window.scrollY<=viewport-8;
    const roman=verses.classList.contains("latin");
    const min=roman?16:14;
    verses.classList.remove("narrow-lines","two-columns","short-lines");
    verses.style.removeProperty("font-size");
    if(fits()) return;
    verses.classList.add("narrow-lines");
    if(fits()) return;
    const width=verses.clientWidth;
    if(width>=460 || (width>=300 && innerWidth>innerHeight)) {
      verses.classList.add("two-columns");
      if(fits()) return;
    }
    const start=parseFloat(getComputedStyle(verses).fontSize);
    for(let size=Math.ceil(start)-1;size>=min;size--) {
      verses.style.fontSize=size+"px";
      if(fits()) return;
    }
    verses.classList.add("short-lines");
  }

  function fit(element) {
    if (element && !element.hidden && element.querySelector(".verses")) fitSpread(element);
  }

  function chooseScript(element) {
    const bar=element.querySelector(".script-options");
    if (!bar) return;
    const text=element.querySelector(".verses");
    const buttons=bar.querySelectorAll("button");
    bar.hidden=false;
    for(const button of buttons) {
      button.onclick=()=>{
        const roman=button.dataset.script==="roman";
        text.lang=roman?"ur-Latn":"ur";
        text.dir=roman?"ltr":"rtl";
        text.classList.toggle("latin",roman);
        for(const part of text.querySelectorAll(".lines p")) part.hidden=roman;
        for(const part of text.querySelectorAll(".roman-line")) part.hidden=!roman;
        fit(element);
        for(const item of buttons) item.setAttribute("aria-pressed",String(item===button));
      };
    }
  }

  function startReader() {
    const title = document.title;
    const canonical = new URL($("link[rel=canonical]").href);
    const published = location.protocol==="https:" && location.origin===canonical.origin &&
                      location.pathname===canonical.pathname;
    const pages = new Map(Array.from(document.querySelectorAll(".reader-view"),el=>["#"+el.id,el]));
    const works = new Map();
    let current=null;
    function show(work,focus=false) {
      const {element,lines,count}=work;
      const end=count===lines.length;
      lines.forEach((stanza,i)=>{stanza.hidden=i>=count;});
      element.querySelector(".progress").textContent="Stanza "+count+" / "+lines.length;
      element.querySelector(".advance").hidden=end;
      element.querySelector(".restart").hidden=!end;
      element.querySelector(".advance span").textContent=count===lines.length-1 ? "Final stanza" : "Next stanza";
      body.classList.toggle("complete",end);
      work.garden?.show(count);
      fit(element);
      if (focus) lines[count-1].focus({preventScroll:true});
    }
    function setShare(el,open) {
      el.querySelector(".share-open").setAttribute("aria-expanded",String(open));
      el.querySelector(".reader-panel").hidden=!open;
    }
    function initWork(element) {
      const q = selector => element.querySelector(selector);
      const work={element,count:1,lines:[...element.querySelectorAll(".lines")]};
      const slot=q(".writer-slot");
      if (slot) work.writer=writerMotion(slot);
      const path=q(".cherry-walk");
      if (path && window.createKyotoStory) work.garden=window.createKyotoStory(path);
      chooseScript(element);
      works.set(element,work);
      q(".reader-paging").hidden=false;
      q(".advance").onclick=()=>{
        if(work.count>=work.lines.length) return;
        work.count++;
        show(work,true);
        work.writer?.play();
      };
      q(".restart").onclick=()=>{
        work.count=1;
        show(work);
        element.focus({preventScroll:true});
        work.writer?.play();
      };
      q(".share-open").onclick=()=>setShare(element,q(".reader-panel").hidden);
      if(!published) return;
      const url=canonical.href+"#"+element.id;
      const message=q(".reader-message");
      q(".offline").hidden=true;
      q(".share-link").hidden=false;
      q(".share-app").hidden=!navigator.share;
      q(".share-link").onclick=async()=>{
        try {
          await navigator.clipboard.writeText(url);
          message.textContent="Public link copied.";
        } catch {
          message.textContent=url;
        }
      };
      q(".share-app").onclick=async()=>{
        try {
          await navigator.share({url});
        } catch(error) {
          if(error.name!=="AbortError") message.textContent=url;
        }
      };
    }
    for(const el of document.querySelectorAll(".poetry")) initWork(el);
    for(const region of document.querySelectorAll(".protected")) {
      for(const name of ["copy","cut","dragstart","contextmenu"])
        region.addEventListener(name,event=>{
          event.preventDefault();
          const message=current?.querySelector(".reader-message");
          if(message) message.textContent="Please respect the author’s rights. Copying is disabled here.";
        });
    }
    function mode() {
      const before=current;
      current=pages.get(location.hash)||library;
      if (before===current) return;
      if (works.has(before)) {
        works.get(before).writer?.stop();
        works.get(before).garden?.stop();
        setShare(before,false);
        before.querySelector(".reader-message").textContent="";
      }
      for (const el of pages.values()) {
        el.hidden=el!==current;
        if (el!==library) {
          el.querySelector("h2").setAttribute("aria-level","1");
          el.querySelector("h3")?.setAttribute("aria-level","2");
        }
      }
      body.classList.toggle("browsing",current===library);
      body.classList.remove("complete");
      document.title=current===library ? title :
        [current.querySelector("h2").textContent.trim(),
         current.dataset.book && (current.id.endsWith("-summary")?"Summary":"Meaning"),
         title].filter(Boolean).join(" · ");
      if (works.has(current)) {
        const work=works.get(current);
        const resume=before?.dataset.book===current.id;
        if(before===library) work.count=1;
        show(work);
        if (resume) {
          const stanza=work.lines[work.count-1];
          // Enter at the top of the spread after returning from a long note.
          current.querySelector(".reader-bar a").focus();
          stanza.focus({preventScroll:true});
          return;
        }
      }
      if (before || current!==library) {
        const id=before?.dataset.book || before?.id;
        const focus=current===library && id ? library.querySelector('a[href="#'+id+'"]') : current;
        (focus||current).focus();
        if (before===library || !before) works.get(current)?.writer?.play(true);
      }
    }
    document.addEventListener("keydown",event=>{
      if (event.key!=="Escape" || current===library) return;
      if (works.has(current) && !current.querySelector(".reader-panel").hidden) {
        setShare(current,false);
        current.querySelector(".share-open").focus();
      } else location.hash=current.dataset.book||"poems";
    });
    window.addEventListener("resize",()=>fit(current));
    document.fonts.ready.then(()=>fit(current));
    document.fonts.addEventListener("loadingdone",()=>fit(current));
    window.addEventListener("hashchange",mode);
    mode();
  }

  for (const table of document.querySelectorAll(".audit-table")) {
    const head = table.querySelector(".audit-head");
    const labels = Array.from(head.children, (cell) => cell.textContent.trim());
    table.setAttribute("role", "table");
    table.setAttribute("aria-label", labels.join(" "));
    for (const row of table.children) {
      row.setAttribute("role", "row");
      Array.from(row.children).forEach((cell, i) => {
        cell.setAttribute("role", row === head ? "columnheader" : "cell");
        if (row !== head) cell.dataset.column = labels[i];
      });
    }
  }
})();
