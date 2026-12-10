// Sidecar demo runtime.
// Stands in for Claude's platform so the demo runs on any website with no sign-in:
// - data is saved in this browser (localStorage + IndexedDB for screenshots)
// - "Claude" filing and drafting are simulated with simple, honest rules
(() => {
  const KEY = "sidecar-demo-v2";
  const day = 86400000;
  window.__SIDECAR_DEMO = true;

  /* ---------- seed: the real story of building Sidecar ---------- */
  function seed() {
    const st = { projects: {}, captures: {}, drafts: {} };
    st.projects.pside = {
      name: "Sidecar", brief: "How might designers keep a record of why they made each decision, without breaking their flow?",
      description: "A capture tool that remembers my design process as I work", role: "Designer and builder",
      timeline: "Nov–Dec 2026", scope: "Research, UX, prototyping, build", currentPhase: "Deliver",
      createdAt: "2026-11-09T21:00:00Z", setupDone: true,
    };
    const t0 = Date.parse("2026-11-09T22:00:00Z");
    // [id, phase, type, title, note, why, asset, links, starred, host, dayOffset]
    const C = [
      ["s1", "Discover", "Insight", "Lost screenshots when writing case studies", "Couldn't find old screenshots when writing the Fit AI case study.", "", "img_figma.png", [], true, "figma.com", 0],
      ["s2", "Discover", "Insight", "Small fixes never got logged", "Fixed things in the moment and forgot to log them, so the why was gone.", "", null, [], false, "", 0.2],
      ["s3", "Define", "Decision", "Picked the case study builder", "Going with a case study builder over a crit simulator.", "The pain is lost evidence, not writing.", null, ["s1", "s2"], true, "", 0.4],
      ["s4", "Develop", "Iteration", "First wireframes: sidebar + web app", "Sidebar captures, web app does the AI.", "", "img_wireframes.png", ["s3"], false, "", 0.7],
      ["s5", "Develop", "Decision", "Cut the inbox (v1)", "Cut the inbox, capturing is already intentional.", "Fewer steps for a class deadline.", "img_inbox.png", ["s4"], false, "", 0.9],
      ["s6", "Develop", "Decision", "Quick note + phase buttons", "Swapped “What changed, and why?” for a quick note and phase buttons.", "The long prompt slowed capture down.", "img_sidebar.png", ["s4"], false, "figma.com", 1.1],
      ["s7", "Develop", "Decision", "Picked logo A", "Logo A: a browser window with a sidebar riding next to it.", "It shows the product at a glance.", "img_logos.png", [], false, "", 1.3],
      ["s8", "Deliver", "Iteration", "First live end-to-end capture", "First real test: a capture from the sidebar showed up live on the timeline.", "", null, ["s6"], true, "", 1.6],
      ["s9", "Discover", "Feedback", "Peer: is this a feature or a product?", "Feedback: strong product, but it feels like it works best as an extension or a feature inside a tool designers already use.", "", null, [], true, "", 29],
      ["s10", "Discover", "Insight", "Wispr Flow: one install, works everywhere", "Wispr Flow works in every app with no integrations. Dictation is an OS feature, yet Flow became a product by being the layer across tools.", "", null, ["s9"], false, "wisprflow.ai", 29.1],
      ["s11", "Develop", "Decision", "Brought the Inbox back", "Captures land in an Inbox first, where I confirm how they were filed.", "AI filing and link suggestions need a quick human check.", null, ["s5", "s8"], true, "", 29.3],
      ["s12", "Develop", "Decision", "Folded the decision trail into the timeline", "Decisions are now a view inside Timeline instead of their own tab.", "Five tabs felt complicated.", null, ["s11"], false, "", 29.5],
      ["s13", "Develop", "Decision", "Decisions can skip the why", "Added “It doesn't need one” for decisions without a reason.", "Some choices are intentional, and the warnings felt overwhelming.", null, ["s12"], false, "", 29.6],
      ["s14", "Develop", "Decision", "Capture from any app, not just Chrome", "Added a Mac app mode: one shortcut captures from Figma, Safari or anything else.", "Not everyone works in Chrome.", null, ["s10"], true, "", 29.8],
      ["s15", "Deliver", "Decision", "A public demo anyone can open", "Built this demo: no sign-in, saved in the browser, works with the Chrome extension.", "Reviewers need a link they can open.", null, ["s14"], false, "", 30],
    ];
    st.captures.s0 = { projectId: "pside", phase: "Discover", type: "Note", title: "Project brief", note: st.projects.pside.brief, why: "", assetId: null, visual: "", starred: true, links: [], suggestedLinks: [], url: "", createdAt: new Date(t0 - 3600000).toISOString(), tagStatus: "done", reviewed: true, source: "brief" };
    for (const [id, phase, type, title, note, why, asset, links, starred, host, d] of C) {
      st.captures[id] = { projectId: "pside", phase, type, title, note, why, assetId: asset, visual: "", starred, links, suggestedLinks: [],
        url: host ? "https://" + host + "/" : "", createdAt: new Date(t0 + d * day).toISOString(), tagStatus: "done", reviewed: true, source: "example" };
    }
    // two fresh captures waiting in the Inbox, to show the review step
    st.captures.s16 = { projectId: "pside", phase: "Deliver", type: "Feedback", title: "“The start is confusing”", note: "Looking at the example, I wasn't sure how someone begins when they press Create project.", why: "", assetId: null, visual: "", starred: false, links: [], suggestedLinks: ["s15"], url: "", createdAt: new Date(t0 + 30.1 * day).toISOString(), tagStatus: "done", reviewed: false, source: "sidebar" };
    st.captures.s17 = { projectId: "pside", phase: "Deliver", type: "Decision", title: "Guided setup with a checklist", note: "New projects start with three questions and a getting-started checklist.", why: "", assetId: null, visual: "", starred: false, links: [], suggestedLinks: ["s16"], url: "", createdAt: new Date(t0 + 30.2 * day).toISOString(), tagStatus: "done", reviewed: false, source: "sidebar" };
    return st;
  }

  let state;
  try { state = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_) {}
  const firstRun = !state;
  if (!state) state = seed();
  if (firstRun) { try { localStorage.setItem("sidecar.last", JSON.stringify({ projectId: "pside", tab: "overview" })); } catch (_) {} }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} };
  persist();

  /* ---------- db ---------- */
  const subs = { projects: [], captures: [], drafts: [] };
  const fire = (n) => { const docs = Object.entries(state[n]).map(([id, d]) => ({ id, data: () => d })); subs[n].forEach((f) => f({ docs, metadata: { fromCache: false } })); };
  const db = {
    collection: (n) => ({
      doc: (id) => ({
        set: async (d) => { state[n][id] = d; persist(); fire(n); },
        update: async (d) => { state[n][id] = { ...(state[n][id] || {}), ...d }; persist(); fire(n); },
        delete: async () => { delete state[n][id]; persist(); fire(n); },
      }),
      onSnapshot: (next) => { subs[n].push(next); setTimeout(() => next({ docs: Object.entries(state[n]).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } }), 10); return () => {}; },
    }),
  };

  /* ---------- screenshots: IndexedDB ---------- */
  const urls = new Map();
  window.__sidecarBlobUrl = (id) => urls.get(id) || null;
  let idb = null;
  const openIdb = () => new Promise((res) => {
    try { const r = indexedDB.open("sidecar-demo", 1); r.onupgradeneeded = () => r.result.createObjectStore("blobs"); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (_) { res(null); }
  });
  const idbAll = () => new Promise((res) => {
    if (!idb) return res([]);
    const out = []; const tx = idb.transaction("blobs"); const c = tx.objectStore("blobs").openCursor();
    c.onsuccess = () => { const cur = c.result; if (cur) { out.push([cur.key, cur.value]); cur.continue(); } else res(out); };
    c.onerror = () => res(out);
  });
  const assets = {
    upload: async (blob) => {
      const id = "local_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      urls.set(id, URL.createObjectURL(blob));
      if (idb) { try { idb.transaction("blobs", "readwrite").objectStore("blobs").put(blob, id); } catch (_) {} }
      return { id };
    },
  };
  const ready = (async () => { idb = await openIdb(); for (const [k, v] of await idbAll()) urls.set(k, URL.createObjectURL(v)); })();

  window.__SIDECAR_DEMO_RESET = async () => {
    try { localStorage.removeItem(KEY); localStorage.removeItem("sidecar.last"); localStorage.removeItem("sidecar.target"); } catch (_) {}
    if (idb) { try { idb.transaction("blobs", "readwrite").objectStore("blobs").clear(); } catch (_) {} }
    location.reload();
  };

  /* ---------- simulated Claude ---------- */
  const STOP = new Set("the a an and or but to of in on for with is are was were be this that it its i my we our they them from at as by about into not just so than then there their have has had what when which who will would can could should".split(" "));
  const words = (t) => String(t || "").toLowerCase().match(/[a-z][a-z'-]{3,}/g)?.filter((w) => !STOP.has(w)) || [];
  const grab = (prompt, label) => { const m = prompt.match(new RegExp(label + ': "([\\s\\S]*?)"\\n')); return m ? m[1] : ""; };
  const TYPE_RULES = [
    ["Decision", /\b(decid|decision|chose|choos|picked|pick|going with|cut|cutting|switch|swapp|moved|moving|settled|dropp|instead)/i],
    ["Feedback", /\b(feedback|tester|testers|crit|critique|professor|peer|said|asked|told|review|user said|comment)/i],
    ["Fix", /\b(fix|fixed|bug|typo|broken|rewrote|polish)/i],
    ["Iteration", /\b(v\d|version|iteration|iterat|updated|redesign|reworked|changed|new layout|prototype)/i],
    ["Insight", /\b(research|found|finding|study|survey|interview|article|data|%|percent|insight|learned|noticed)/i],
  ];
  const PHASE_FOR = { Insight: "Discover", Decision: "Develop", Feedback: "Develop", Iteration: "Develop", Fix: "Deliver", Artifact: "Develop", Note: "Discover" };
  function fileCapture(prompt) {
    const note = grab(prompt, "Note written in the moment");
    const why = grab(prompt, "Reason they gave");
    const text = note === "(no note)" ? "" : note;
    const keepType = (prompt.match(/already marked this as a (\w+)/) || [])[1];
    const keepPhase = (prompt.match(/already filed this under the (\w+) phase/) || [])[1];
    const current = (prompt.match(/currently in the (\w+) phase/) || [])[1];
    const page = (prompt.match(/Page they were on: (.*)/) || [])[1] || "";
    let type = keepType || (TYPE_RULES.find(([, re]) => re.test(text + " " + why)) || [])[0] || (text ? "Note" : "Artifact");
    const phase = keepPhase || current || PHASE_FOR[type] || "Develop";
    const app = (page.match(/^From (.+?) /) || [])[1];
    const title = text ? text.replace(/^["“]|["”]$/g, "").split(/\s+/).slice(0, 7).join(" ").replace(/[.,;:]$/, "") : app ? "Screenshot from " + app : "Screenshot";
    // suggest links: earlier captures that share the most meaningful words
    const mine = new Set(words(text + " " + why));
    const earlier = [];
    const block = prompt.split("Earlier captures in this project (one JSON per line):")[1] || "";
    for (const line of block.split("\n")) { if (!line.startsWith("{")) continue; try { earlier.push(JSON.parse(line)); } catch (_) {} }
    const scored = earlier.map((e) => ({ id: e.id, n: words(e.title + " " + e.note).filter((w) => mine.has(w)).length })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n);
    const reasonStated = /\b(because|since|so that|after|based on|due to|testers?|users?|feedback|crit|research)\b/i.test(text + " " + why) || !!why;
    return { phase, type, title, visual: "", links: scored.slice(0, 2).map((x) => x.id), reasonStated };
  }
  function draftCaseStudy(prompt) {
    const caps = [];
    const block = prompt.split("Captures, one JSON object per line.")[1] || "";
    for (const line of block.split("\n")) { if (!line.startsWith("{")) continue; try { caps.push(JSON.parse(line)); } catch (_) {} }
    const deck = /FORMAT: a presentation deck/.test(prompt);
    const clean = (t) => String(t || "").replace(/^Q: .*\nA: /, "").trim();
    const say = (c) => [clean(c.note), c.why ? (deck ? "Why: " : "Why: ") + c.why : ""].filter(Boolean).join(" ");
    const blk = (c, heading) => ({ heading: heading || "", text: say(c), sources: [c.id, ...(c.basedOn || [])].slice(0, 4), visual: c.screenshot ? c.id : null });
    const by = (f) => caps.filter(f);
    const brief = by((c) => c.title === "Project brief")[0];
    const insights = by((c) => c.type === "Insight" || (c.phase === "Discover" && c.type !== "Decision" && c !== brief));
    const decisions = by((c) => c.type === "Decision");
    const builds = by((c) => (c.type === "Iteration" || c.type === "Artifact") && c.phase !== "Deliver");
    const tests = by((c) => c.phase === "Deliver" && c.type !== "Decision");
    const key = caps.filter((c) => c.keyMoment);
    const sec = (name, heading, blocks, questions) => blocks.length ? { name, heading, status: "drafted", blocks, questions: [] } : { name, heading: name, status: "thin", blocks: [], questions };
    const sections = [
      sec("Overview", "Overview", (brief ? [blk(brief)] : key.slice(0, 1).map((c) => blk(c))), ["In one sentence, what did you make and for whom?"]),
      sec("Problem", "The problem", insights.slice(0, 2).map((c) => blk(c, c.title)), ["What problem were you solving, and how did you notice it?"]),
      sec("Research", "What I learned", insights.slice(2, 5).map((c) => blk(c, c.title)), ["What research or evidence shaped the direction?"]),
      sec("Solution", "What I built", builds.slice(-3).map((c) => blk(c, c.title)), ["What does the solution look like?"]),
      sec("Design decisions", "Key decisions", decisions.slice(0, 6).map((c) => blk(c, c.title)), ["What was the hardest choice you made, and why?"]),
      sec("Testing", "Testing", tests.slice(0, 3).map((c) => blk(c, c.title)), ["Did anyone else try it? What did they do or say?"]),
      sec("Reflection", "Reflection", [], ["What would you change next, and why?"]),
    ];
    const gaps = decisions.filter((c) => !c.why).slice(0, 4).map((c) => ({ title: "No reason for “" + (c.title || "a decision") + "”", detail: "The draft mentions this decision but no capture says why.", question: "Why did you decide: " + (c.title || clean(c.note)).slice(0, 80) + "?", phase: c.phase || "Develop" }));
    return { meta: { role: "", timeline: "", scope: "" }, sections, gaps };
  }
  const sample = async () => ({ text: "" });
  sample.limits = async () => ({ images: true });
  sample.json = async (prompt, opts = {}) => {
    if (prompt.includes("You are filing one capture")) { await new Promise((r) => setTimeout(r, 500)); return fileCapture(prompt); }
    const out = draftCaseStudy(prompt);
    const s = JSON.stringify(out, null, 1); let i = 0;
    await new Promise((r) => setTimeout(r, 600));
    while (i < s.length) {
      if (opts.signal && opts.signal.aborted) throw { code: "cancelled" };
      i = Math.min(s.length, i + 160); opts.onText && opts.onText({ text: s.slice(0, i), delta: "" });
      await new Promise((r) => setTimeout(r, 40));
    }
    return out;
  };

  window.claude = {
    use: async (n) => { await ready; return n === "db" ? db : n === "sample" ? sample : n === "assets" ? assets : null; },
  };
})();
