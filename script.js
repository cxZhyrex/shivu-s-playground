(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = { score: 100, played: 0, theme: "galaxy", customAccent: null, reflexTimer: null, reflexStart: 0, reflexState: "idle", secret: 0, attempts: 3, memory: [], flipped: [], matched: 0, locked: false, roundDone: false };
  const scoreEl = $("#score"), playedEl = $("#gamesPlayed"), rankEl = $("#rank");
  const modal = $("#gameModal"), area = $("#gameArea"), feedback = $("#feedback");

  function updateStats() {
    scoreEl.textContent = state.score;
    playedEl.textContent = state.played;
    rankEl.textContent = state.score >= 300 ? "Legend" : state.score >= 200 ? "Pro" : state.score >= 100 ? "Rookie+" : "Rookie";
    scoreEl.animate?.([{transform:"scale(1.18)",color:"var(--accent)"},{transform:"scale(1)",color:"var(--text)"}], {duration:300});
  }
  function changeScore(points, reason) {
    state.score = Math.max(0, state.score + points);
    updateStats();
    if (reason) showToast(`${points >= 0 ? "+" : ""}${points} points · ${reason}`);
  }
  function showToast(message) {
    const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2100);
  }
  function celebrate() {
    for (let i=0;i<42;i++) {
      const bit=document.createElement("i"); bit.className="confetti"; bit.style.left=Math.random()*100+"vw";
      bit.style.background=["var(--accent)","#55e6a4","#ffcf70","#ff78bd","#68baff"][i%5];
      bit.style.animationDelay=Math.random()*.45+"s"; bit.style.transform=`rotate(${Math.random()*180}deg)`;
      document.body.append(bit); setTimeout(()=>bit.remove(),2400);
    }
  }
  function openGame(name) {
    cleanupGame(); state.roundDone=false; modal.hidden=false; document.body.style.overflow="hidden";
    const configs = {
      reflex:["Reflex Rush","Wait until the button turns green, then click or tap as quickly as possible. Clicking too early costs 10 points."],
      memory:["Memory Match","Flip two cards at a time. Find all six matching pairs. Correct pairs earn 10 points; misses cost 5."],
      number:["Number Quest","A secret number from 1 to 10 is waiting. You have three attempts to find it."]
    };
    $("#modalTitle").textContent=configs[name][0]; $("#modalInstructions").textContent=configs[name][1];
    $("#modalEyebrow").textContent="ARCADE GAME · "+(name==="reflex"?"REACTION":name==="memory"?"MEMORY":"NUMBER CHALLENGE");
    feedback.textContent="Let's play!"; modal.dataset.game=name;
    ({reflex:startReflex,memory:startMemory,number:startNumber})[name]();
    $("#modalClose").focus();
  }
  function closeGame() { cleanupGame(); modal.hidden=true; document.body.style.overflow=""; }
  function cleanupGame() {
    clearTimeout(state.reflexTimer); state.reflexState="idle"; state.locked=false;
  }
  function finishGame() { state.played++; updateStats(); }
  function startReflex() {
    area.innerHTML=`<div class="reflex-zone"><button class="reflex-button" id="reflexButton">START ROUND</button></div><div style="text-align:center;color:var(--muted);font-size:11px;margin-top:12px" id="reflexResult">Your reaction time will appear here.</div>`;
    const btn=$("#reflexButton");
    btn.addEventListener("click",()=>{
      if(state.reflexState==="idle"||state.reflexState==="done"){
        state.reflexState="waiting"; btn.disabled=true; btn.textContent="WAIT FOR GREEN…"; btn.classList.remove("ready"); feedback.textContent="Stay sharp…";
        state.reflexTimer=setTimeout(()=>{state.reflexState="ready";state.reflexStart=performance.now();btn.disabled=false;btn.classList.add("ready");btn.textContent="CLICK NOW!";feedback.textContent="GO GO GO!";},1200+Math.random()*2800);
      } else if(state.reflexState==="waiting"){
        clearTimeout(state.reflexTimer);state.reflexState="done";changeScore(-10,"Too early!");btn.disabled=false;btn.textContent="TRY AGAIN";$("#reflexResult").textContent="False start! Wait for the green signal.";feedback.textContent="Oops, too soon!";
      } else if(state.reflexState==="ready"){
        const ms=Math.round(performance.now()-state.reflexStart);state.reflexState="done";finishGame();
        const points=ms<200?30:ms<300?20:ms<450?15:10;changeScore(points,`${ms} ms reaction`);
        btn.textContent="PLAY AGAIN";btn.classList.remove("ready");$("#reflexResult").textContent=`${ms} ms · ${ms<200?"Lightning fast!":ms<300?"Super quick!":"Nice reaction!"}`;
        feedback.textContent=`Round complete! +${points} points`;celebrate();
      }
    });
  }
  function startMemory() {
    const symbols=["🚀","🎧","👾","🍕","⭐","🐸"];state.memory=[...symbols,...symbols].sort(()=>Math.random()-.5);state.flipped=[];state.matched=0;state.locked=false;
    area.innerHTML=`<div class="memory-meta"><span>PAIRS <b id="pairCount">0 / 6</b></span><span>MOVES <b id="moveCount">0</b></span></div><div class="memory-grid" id="memoryGrid"></div><div style="text-align:center;margin-top:14px"><button class="action-btn" id="memoryRestart">↻ Shuffle & restart</button></div>`;
    let moves=0;
    state.memory.forEach((symbol,index)=>{const card=document.createElement("button");card.className="memory-card";card.type="button";card.textContent="✦";card.setAttribute("aria-label",`Hidden card ${index+1}`);card.dataset.symbol=symbol;card.addEventListener("click",()=>{
      if(state.locked||card.classList.contains("flipped")||card.classList.contains("matched"))return;
      card.classList.add("flipped");card.textContent=symbol;card.setAttribute("aria-label",symbol);state.flipped.push(card);
      if(state.flipped.length===2){moves++;$("#moveCount").textContent=moves;const [a,b]=state.flipped;
        if(a.dataset.symbol===b.dataset.symbol){a.classList.add("matched");b.classList.add("matched");a.disabled=b.disabled=true;state.matched++;$("#pairCount").textContent=`${state.matched} / 6`;state.flipped=[];changeScore(10,"Pair found!");feedback.textContent="Match found! Nice one ✨";
          if(state.matched===6){finishGame();feedback.textContent="Perfect memory! You found every pair!";celebrate();}
        }else{state.locked=true;changeScore(-5,"Wrong pair");feedback.textContent="Not a match. Try to remember them!";setTimeout(()=>{for(const c of [a,b]){c.classList.remove("flipped");c.textContent="✦";c.setAttribute("aria-label","Hidden card");}state.flipped=[];state.locked=false;},850);}
      }
    });$("#memoryGrid").append(card);});
    $("#memoryRestart").addEventListener("click",startMemory);
  }
  function startNumber() {
    state.secret=Math.floor(Math.random()*10)+1;state.attempts=3;
    area.innerHTML=`<div class="number-panel"><div class="eyebrow">THE SECRET NUMBER IS</div><div class="big-number">?</div><div style="color:var(--muted);font-size:11px">Between 1 and 10</div></div><div class="guess-row"><input id="guessInput" type="number" min="1" max="10" inputmode="numeric" placeholder="1–10" aria-label="Your guess"><button class="action-btn" id="guessBtn">Guess it!</button></div><div class="memory-meta"><span>ATTEMPTS LEFT <b id="attemptsLeft">3</b></span><span>RANGE <b>1–10</b></span></div><div style="text-align:center"><button class="action-btn" id="numberReplay" hidden>↻ Play again</button></div>`;
    const input=$("#guessInput"),btn=$("#guessBtn");
    function submit(){if(state.roundDone)return;const guess=Number(input.value);if(!Number.isInteger(guess)||guess<1||guess>10){feedback.textContent="Enter a whole number from 1 to 10.";input.focus();return;}
      state.attempts--;$("#attemptsLeft").textContent=state.attempts;input.value="";
      if(guess===state.secret){state.roundDone=true;finishGame();changeScore(25,"Secret number found!");$(".big-number").textContent=state.secret;feedback.textContent="You got it! Number wizard!";celebrate();end();}
      else if(state.attempts===0){state.roundDone=true;finishGame();changeScore(-20,"No attempts left");$(".big-number").textContent=state.secret;feedback.textContent=`Out of tries! The number was ${state.secret}.`;end();}
      else feedback.textContent=guess>state.secret?"Too high! Go lower.":"Too low! Go higher.";
    }
    function end(){btn.disabled=true;input.disabled=true;$("#numberReplay").hidden=false;}
    btn.addEventListener("click",submit);input.addEventListener("keydown",e=>{if(e.key==="Enter")submit();});$("#numberReplay").addEventListener("click",startNumber);input.focus();
  }

  $("#themes").addEventListener("click",e=>{const button=e.target.closest("[data-theme]");if(!button)return;state.theme=button.dataset.theme;document.body.dataset.theme=state.theme;$$(".theme-choice").forEach(b=>b.classList.toggle("active",b===button));$("#accentColor").value=({galaxy:"#a78bfa",blue:"#42c7ff",pink:"#ff78bd",forest:"#7bdc9a",sunset:"#ff9b58",gold:"#f4cb58"})[state.theme];});
  $("#accentColor").addEventListener("input",e=>{const hex=e.target.value;const rgb=hex.match(/[A-Fa-f0-9]{2}/g).map(v=>parseInt(v,16));document.documentElement.style.setProperty("--accent",hex);document.documentElement.style.setProperty("--accent-rgb",rgb.join(","));});
  $("#arcadeName").addEventListener("input",e=>{$("#brandName").textContent=e.target.value.trim()||"Your Playground";document.title=($("#brandName").textContent)+" 🎮";});
  $("#settingsToggle").addEventListener("click",()=>$("#sidebar").classList.add("open"));$("#settingsClose").addEventListener("click",()=>$("#sidebar").classList.remove("open"));
  $$("[data-open]").forEach(btn=>btn.addEventListener("click",()=>{openGame(btn.dataset.open);$("#sidebar").classList.remove("open");}));
  $("#modalClose").addEventListener("click",closeGame);modal.addEventListener("click",e=>{if(e.target===modal)closeGame();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)closeGame();});
  $("#resetScore").addEventListener("click",()=>{if(confirm("Reset your score to 100 and games played to 0?")){state.score=100;state.played=0;updateStats();showToast("Score reset. Fresh start!");}});
  updateStats();
})();