(() => {
  const $ = (s) => document.querySelector(s);
  const STORE = "chaosdraft";
  let state = JSON.parse(localStorage.getItem(STORE + "2") || "null") || {
    names: ["", "", "", "", ""], exempt: [false, false, false, false, false],
    mode: "normal", count: 2, boost: 0, ur: 0, cats: [true, true, true, true, true, true], result: null,
  };
  const save = () => localStorage.setItem(STORE + "2", JSON.stringify(state));

  // ---- エージェント一覧（valorant-api.com から取得。失敗時は data.js の AGENTS を使う） ----
  let agentPool = AGENTS;
  const ROLE_KEYS = { "デュエリスト": "duelist", "イニシエーター": "initiator", "コントローラー": "controller", "センチネル": "sentinel",
    Duelist: "duelist", Initiator: "initiator", Controller: "controller", Sentinel: "sentinel" };
  const toAgents = (list) => list.map((a) => ({ name: a.name, role: ROLE_KEYS[a.role] || "duelist", icon: a.icon }));
  // 1) リポジトリ内の agents.json（GitHub Actions が更新。アイコンも同じサイトから配信されるので画像保存OK）
  // 2) だめなら valorant-api.com を直接（表示はできるが、画像保存にアイコンが入らないことがある）
  const agentsReady = fetch("agents.json", { cache: "no-cache" })
    .then((r) => r.ok ? r.json() : Promise.reject(r.status))
    .catch(() => fetch("https://valorant-api.com/v1/agents?language=ja-JP&isPlayableCharacter=true")
      .then((r) => r.ok ? r.json() : Promise.reject(r.status))
      .then(({ data }) => data.filter((a) => a.isPlayableCharacter && a.role)
        .map((a) => ({ name: a.displayName, role: a.role.displayName, icon: a.displayIcon }))))
    .then((list) => { const l = toAgents(list); if (l.length >= 5) agentPool = l; })
    .catch((e) => console.warn("エージェント情報を取得できませんでした。頭文字アイコンで表示します。", e));

  // ---- 乱数ユーティリティ ----
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // high=true なら SSR / UR だけから抽選（確定枠）
  const pickRarity = (high) => {
    const entries = Object.entries(RARITY).filter(([k]) => !high || k === "SSR" || k === "UR");
    const total = entries.reduce((s, [, r]) => s + r.weight, 0);
    let x = Math.random() * total;
    for (const [k, r] of entries) { if ((x -= r.weight) < 0) return k; }
    return entries[0][0];
  };
  const rand = (a) => a[Math.floor(Math.random() * a.length)];
  // UR：カテゴリの違う2種類を同時適用。半分の確率で「喋り方/テンション × キャラなりきり」の事故コンボ
  const makeUR = (pool) => {
    let a, b;
    const voice = pool.filter((t) => t.cat === 3 || t.cat === 5), chara = pool.filter((t) => t.cat === 4);
    if (Math.random() < 0.5 && voice.length && chara.length) { a = rand(voice); b = rand(chara); }
    else {
      if (!pool.length) return null;
      a = rand(pool);
      const rest = pool.filter((t) => t.cat !== a.cat);
      if (!rest.length) return null;
      b = rand(rest);
    }
    return { rarity: "UR", parts: [a, b], text: `${a.text} ＋ ${b.text}` };
  };
  const pickTrolls = (n, high = 0, ur = 0) => {
    const pool = TROLLS.filter((t) => state.cats[t.cat]);
    const used = new Set(), out = [];
    let guard = 0;
    while (out.length < n && guard++ < 1000) {
      // 先頭から UR確定 → SSR以上確定 → 通常 の順。足りなければ通常抽選に戻す
      const r = out.length < ur && guard < 300 ? "UR" : pickRarity(out.length < high && guard < 300);
      const avail = pool.filter((t) => !used.has(t.text));
      let t;
      if (r === "UR") t = makeUR(avail);
      else { const c = avail.filter((x) => x.rarity === r); t = c.length ? rand(c) : null; }
      if (!t) continue;
      (t.parts || [t]).forEach((x) => used.add(x.text));
      out.push(t);
    }
    return out;
  };

  // ---- 抽選 ----
  function roll() {
    const agents = shuffle(agentPool).slice(0, 5);
    const names = state.names.map((n, i) => n.trim() || `プレイヤー${i + 1}`);
    let targets;
    if (state.mode === "wolf") {
      targets = shuffle([0, 1, 2, 3, 4]).slice(0, 1);
    } else {
      const eligible = [0, 1, 2, 3, 4].filter((i) => !state.exempt[i]);
      targets = shuffle(eligible).slice(0, Math.min(state.count, eligible.length));
    }
    if (!state.cats.some(Boolean)) { alert("カテゴリを1つ以上選んでください"); return false; }
    const ur = Math.min(state.ur || 0, targets.length);
    const trolls = pickTrolls(targets.length, Math.max(Math.min(state.boost || 0, targets.length), ur), ur);
    state.result = {
      mode: state.mode,
      players: names.map((name, i) => {
        const k = targets.indexOf(i);
        return { name, agent: agents[i], troll: k >= 0 ? trolls[k] : null, exempt: state.mode === "normal" && state.exempt[i] };
      }),
    };
    save();
    return true;
  }

  // ---- 描画 ----
  function renderEntry() {
    $("#players").innerHTML = state.names.map((n, i) => `
      <div class="prow">
        <span class="no">${String(i + 1).padStart(2, "0")}</span>
        <input type="text" maxlength="16" placeholder="プレイヤー${i + 1}" data-i="${i}" value="${esc(n)}">
        <label class="toggle"><input type="checkbox" data-ex="${i}" ${state.exempt[i] ? "checked" : ""}>免除</label>
      </div>`).join("");
    document.querySelector(`input[name=mode][value=${state.mode}]`).checked = true;
    $("#trollCount").value = state.count;
    $("#boost").value = state.boost || 0;
    $("#ur").value = state.ur || 0;
    $("#cats").innerHTML = CATEGORIES.map((c) => `<label class="toggle"><input type="checkbox" data-cat="${c.id}" ${state.cats[c.id] ? "checked" : ""}>${c.name}${c.control ? "（カスタム向け）" : ""}</label>`).join("");
    syncMode();
  }
  function syncMode() {
    const wolf = state.mode === "wolf";
    $("#countOpt").style.display = wolf ? "none" : "";
    $("#players").classList.toggle("wolf", wolf);
  }

  function renderResult() {
    const r = state.result;
    if (!r) { location.hash = "#/entry"; return; }
    $("#cards").innerHTML = r.players.map((p, i) => {
      const role = ROLES[p.agent.role];
      let bottom;
      if (r.mode === "wolf") {
        bottom = `<div class="secret" data-i="${i}"><button class="reveal" data-i="${i}">自分の縛りを確認</button></div>`;
      } else if (p.troll) {
        bottom = trollHTML(p.troll);
      } else {
        bottom = `<div class="none">${p.exempt ? "免除" : "縛りなし"}</div>`;
      }
      return `<div class="card ${r.mode !== "wolf" && p.troll ? "r-" + p.troll.rarity : ""}" style="animation-delay:${i * 0.15}s">
        <div class="avatar" style="background:${role.color}">${p.agent.icon
          ? `<img src="${esc(p.agent.icon)}" alt="${esc(p.agent.name)}" ${/^https?:/.test(p.agent.icon) ? 'crossorigin="anonymous"' : ""} onerror="if(this.crossOrigin){this.removeAttribute('crossorigin');this.src=this.src}else{this.replaceWith('${esc([...p.agent.name][0])}')}">`
          : esc([...p.agent.name][0])}</div>
        <div class="info"><div class="pname">${esc(p.name)}</div>
        <div class="agent">${esc(p.agent.name)}</div>
        <div class="role">${role.label}</div></div>
        <hr><div class="bottom">${bottom}</div></div>`;
    }).join("");
  }
  const catName = (t) => t.parts ? t.parts.map((x) => CATEGORIES[x.cat].name).join("×") : CATEGORIES[t.cat].name;
  const trollHTML = (t) => `<span class="tag ${t.rarity}">${t.rarity}</span> <span class="tag type">${catName(t)}</span>` +
    (t.parts ? t.parts.map((x) => `<div class="troll">${esc(x.text)}</div>`).join('<div class="plus">＋</div>') : `<div class="troll">${esc(t.text)}</div>`);

  function renderList() {
    $("#rarityTable").innerHTML = Object.entries(RARITY).map(([k, r]) => `<li><span class="tag ${k}">${k}</span><span class="grow">${r.desc}</span><b>${r.weight}%</b></li>`).join("");
    $("#trollList").innerHTML = CATEGORIES.map((c) => {
      const list = TROLLS.filter((t) => t.cat === c.id);
      return `<li class="group">${c.name}（${list.length}種）${c.control ? "<small>※全員同意のカスタムマッチ向け</small>" : ""}</li>` +
        list.map((t) => `<li><span class="tag ${t.rarity}">${t.rarity}</span><span class="grow">${esc(t.text)}</span></li>`).join("");
    }).join("");
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  // ---- 画像保存（canvasに直接描画） ----
  // 画像保存用：CORS付きで読み込む。キャッシュ由来の失敗に備えて、fetch → キャッシュ回避URL の順に再挑戦する
  const imgFrom = (src) => new Promise((res) => {
    const im = new Image(); im.crossOrigin = "anonymous";
    im.onload = () => res(im); im.onerror = () => res(null); im.src = src;
  });
  const loadImg = async (src) => {
    if (!src) return null;
    try {
      const r = await fetch(src, { mode: "cors", cache: "no-store" });
      if (r.ok) { const im = await imgFrom(URL.createObjectURL(await r.blob())); if (im) return im; }
    } catch (e) { /* 次の方法へ */ }
    return (await imgFrom(src + (src.includes("?") ? "&" : "?") + "cors=1")) || null;
  };
  async function saveImage() {
    const r = state.result; if (!r) return;
    const icons = await Promise.all(r.players.map((p) => loadImg(p.agent.icon)));
    const W = 1200, H = 630, c = document.createElement("canvas");
    c.width = W; c.height = H; const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#241a4a"); grad.addColorStop(1, "#14111f");
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.textAlign = "center"; g.fillStyle = "#ffd23f"; g.font = "900 44px sans-serif";
    g.fillText("CHAOS DRAFT 抽選結果", W / 2, 80);
    const cw = 210, gap = 15, x0 = (W - (cw * 5 + gap * 4)) / 2;
    r.players.forEach((p, i) => {
      const x = x0 + i * (cw + gap), y = 130, role = ROLES[p.agent.role];
      g.fillStyle = "#1e1a2e"; roundRect(g, x, y, cw, 420, 16); g.fill();
      g.strokeStyle = p.troll && r.mode !== "wolf" && ["SSR","UR"].includes(p.troll.rarity) ? "#ffd23f" : "#352f4d"; g.lineWidth = 2; g.stroke();
      g.fillStyle = role.color; g.beginPath(); g.arc(x + cw / 2, y + 70, 46, 0, Math.PI * 2); g.fill();
      if (icons[i]) {
        g.save(); g.beginPath(); g.arc(x + cw / 2, y + 70, 46, 0, Math.PI * 2); g.clip();
        g.drawImage(icons[i], x + cw / 2 - 46, y + 24, 92, 92); g.restore();
      } else {
        g.fillStyle = "#14111f"; g.font = "900 40px sans-serif"; g.fillText([...p.agent.name][0], x + cw / 2, y + 84);
      }
      g.fillStyle = "#9c96b8"; g.font = "16px sans-serif"; g.fillText(p.name, x + cw / 2, y + 150);
      g.fillStyle = "#ece9f7"; g.font = "900 24px sans-serif"; g.fillText(p.agent.name, x + cw / 2, y + 185);
      g.fillStyle = "#9c96b8"; g.font = "13px sans-serif"; g.fillText(role.label, x + cw / 2, y + 208);
      let label, text;
      if (r.mode === "wolf") { label = ""; text = "？？？"; }
      else if (p.troll) { label = `${p.troll.rarity}・${catName(p.troll)}`; text = p.troll.text; }
      else { label = ""; text = p.exempt ? "免除" : "縛りなし"; }
      if (label) { g.fillStyle = "#ffd23f"; g.font = "bold 14px sans-serif"; g.fillText(`【${label}】`, x + cw / 2, y + 260); }
      g.fillStyle = "#ece9f7"; g.font = "bold 18px sans-serif";
      wrap(g, text, cw - 30).forEach((line, k) => g.fillText(line, x + cw / 2, y + 295 + k * 26));
    });
    let blob = null;
    try { blob = await new Promise((r) => c.toBlob(r, "image/png")); } catch (e) { blob = null; }
    if (blob && navigator.canShare) {
      const file = new File([blob], "chaos-draft.png", { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
      }
    }
    const a = document.createElement("a");
    a.download = "chaos-draft.png";
    try { a.href = c.toDataURL("image/png"); } catch (e) { alert("アイコン画像の都合で保存できませんでした。もう一度お試しください。"); return; }
    a.click();
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function wrap(g, text, max) { const lines = []; let cur = ""; for (const ch of text) { if (g.measureText(cur + ch).width > max) { lines.push(cur); cur = ch; } else cur += ch; } if (cur) lines.push(cur); return lines.slice(0, 7); }

  function share() {
    const r = state.result; if (!r) return;
    const body = r.players.map((p) => `${p.name}：${p.agent.name}${r.mode === "wolf" ? "" : p.troll ? `／${p.troll.text}` : ""}`).join("\n");
    const text = `CHAOS DRAFTで抽選しました！${r.mode === "wolf" ? "（人狼モード：縛られているのは誰？）" : ""}\n${body}\n#CHAOSDRAFT`;
    const url = location.href.split("#")[0];
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank", "noopener");
  }

  // ---- ルーター ----
  function route() {
    const path = location.hash.replace(/^#/, "") || "/";
    document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.dataset.page === path));
    if (!document.querySelector(".page.active")) { location.hash = "#/"; return; }
    if (path === "/entry") renderEntry();
    if (path === "/result") renderResult();
    if (path === "/list") renderList();
    window.scrollTo(0, 0);
  }

  // ---- イベント ----
  document.addEventListener("input", (e) => {
    if (e.target.dataset.i !== undefined && e.target.type === "text") { state.names[+e.target.dataset.i] = e.target.value; save(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.ex !== undefined) state.exempt[+t.dataset.ex] = t.checked;
    if (t.name === "mode") { state.mode = t.value; syncMode(); }
    if (t.id === "trollCount") state.count = +t.value;
    if (t.id === "boost") state.boost = +t.value;
    if (t.id === "ur") state.ur = +t.value;
    if (t.dataset.cat !== undefined) state.cats[+t.dataset.cat] = t.checked;
    save();
  });
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.id === "rollBtn") { agentsReady.then(() => { if (!roll()) return; location.hash === "#/result" ? renderResult() : (location.hash = "#/result"); }); }
    if (t.id === "againBtn") { if (roll()) renderResult(); }
    if (t.id === "saveBtn") saveImage();
    if (t.id === "shareBtn") share();
    if (t.classList.contains("reveal")) {
      const p = state.result.players[+t.dataset.i], box = t.parentElement;
      if (box.dataset.open) { box.innerHTML = `<button class="reveal" data-i="${t.dataset.i}">自分の縛りを確認</button>`; delete box.dataset.open; return; }
      box.dataset.open = "1";
      box.innerHTML = (p.troll ? trollHTML(p.troll) : `<div class="none">あなたは市民（縛りなし）</div>`)
        + `<br><button class="reveal" data-i="${t.dataset.i}">隠す</button>`;
    }
  });
  window.addEventListener("hashchange", route);
  route();
})();
