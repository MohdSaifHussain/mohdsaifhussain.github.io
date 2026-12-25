/* Audit hosts the complete, readable collection. Fragment links also work
   when progressive stanza reveals and the sculpture are unavailable. */
(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const body = document.body;
  const library = $("#poems");
  body.classList.add("enhanced");
  if (!library) {
    function redirect() {
      if (["#poems","#poem"].includes(location.hash))
        location.replace($('[data-nav="audit"]').href + "#poems");
    }
    window.addEventListener("hashchange",redirect);
    redirect();
    return;
  }
  const title = document.title;
  const plate = $("#engraving");
  const canonical = new URL($("link[rel=canonical]").href);
  const published = location.protocol==="https:" && location.origin===canonical.origin &&
                    location.pathname===canonical.pathname;
  const pages = new Map(Array.from(document.querySelectorAll(".reader-view"),el=>["#"+el.id,el]));
  const works = new Map();
  let current=null;
  const setPlate = label => {
    plate.title=label;
    plate.setAttribute("aria-label",label);
  };
  function stillArt() {
    const done=body.classList.contains("returned");
    $('[data-art="audit"]').hidden=done;
    $('[data-art="ending"]').hidden=!done;
  }
  function art(finish=false) {
    body.classList.toggle("returned",finish);
    if($(".studio").classList.contains("ready"))
      document.dispatchEvent(new Event(finish ? "return-plate" : "reset-art"));
    else stillArt();
  }
  function show(work,focus=false) {
    const {element,lines,count}=work;
    const end=count===lines.length;
    lines.forEach((stanza,i)=>{stanza.hidden=i>=count;});
    element.querySelector(".progress").textContent="Stanza "+count+" / "+lines.length;
    element.querySelector(".advance").hidden=end;
    element.querySelector(".restart").hidden=!end;
    element.querySelector(".advance span").textContent=count===lines.length-1 ? "Final stanza" : "Next stanza";
    body.classList.toggle("complete",end);
    setPlate(end ? "Complete the sculpture" : "Next stanza");
    if(end) art(true);
    if(focus) lines[count-1].focus();
  }
  function advance() {
    const work=works.get(current);
    if(work) {
      if(work.count<work.lines.length) {
        work.count++;
        show(work,true);
      } else art(true);
    } else if(current?.dataset.book) location.hash=current.dataset.book;
    else if(current===library) location.hash=library.querySelector(".shelf-links a").hash;
    else location.hash="poems";
  }
  function setShare(el,open) {
    el.querySelector(".share-open").setAttribute("aria-expanded",String(open));
    el.querySelector(".reader-panel").hidden=!open;
  }
  function initWork(element) {
    const q = selector => element.querySelector(selector);
    const work={element,count:1,lines:[...element.querySelectorAll(".lines")]};
    works.set(element,work);
    q(".reader-paging").hidden=false;
    q(".advance").onclick=advance;
    q(".restart").onclick=()=>{
      work.count=1;
      art();
      show(work);
      element.focus();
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
    if(location.hash==="#poem") {
      location.replace("#poems");
      return;
    }
    const before=current;
    current=pages.get(location.hash)||null;
    if(!current && !before) return;
    if(before && works.has(before)) {
      setShare(before,false);
      before.querySelector(".reader-message").textContent="";
    }
    for(const el of pages.values()) {
      el.classList.toggle("is-open",current===el);
      el.querySelector("h2").setAttribute("aria-level",current===el ? "1" : "2");
      el.querySelector("h3")?.setAttribute("aria-level",current===el ? "2" : "3");
    }
    body.classList.toggle("reading",!!current);
    body.classList.toggle("browsing",current===library);
    body.classList.remove("complete");
    document.title=current ? "Poems · "+title : title;
    art();
    if(!current) {
      setPlate("Read poems");
      if(location.hash==="#privacy") $("#privacy").focus();
      else $(".read").focus({preventScroll:true});
      return;
    }
    const work=works.get(current);
    if(work) {
      const resume=before?.dataset.book===current.id;
      show(work,resume && work.count>1);
      if(resume && work.count>1) return;
    } else setPlate(current===library ? "Open the first poem" : "Go back to poem");
    current.focus();
  }
  plate.onclick=advance;
  document.addEventListener("still-art",stillArt);
  document.addEventListener("keydown",event=>{
    if(!current || event.key!=="Escape") return;
    if(works.has(current) && !current.querySelector(".reader-panel").hidden) {
      setShare(current,false);
      current.querySelector(".share-open").focus();
    } else if(current.dataset.book) location.hash=current.dataset.book;
    else $(".reader-close").click();
  });
  window.addEventListener("hashchange",mode);
  mode();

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
