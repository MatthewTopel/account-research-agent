const MODEL = "gemini-2.5-flash";

(function () {
  "use strict";

  const KEY_STORAGE = "ara_gemini_key";
  const API_URL = () =>
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

  const $ = (id) => document.getElementById(id);
  const els = {
    form: $("research-form"),
    company: $("company"),
    domain: $("domain"),
    offer: $("offer"),
    run: $("run-btn"),
    hint: $("run-hint"),
    demoButtons: $("demo-buttons"),
    keyBox: $("key-box"),
    keyInput: $("api-key"),
    saveKey: $("save-key"),
    clearKey: $("clear-key"),
    keyStatus: $("key-status"),
    badge: $("mode-badge"),
    status: $("status"),
    empty: $("empty"),
    brief: $("brief"),
  };

  const DEMOS = Array.isArray(window.DEMO_DATA) ? window.DEMO_DATA : [];
  let busy = false;
  let current = null; // { result, sources, input, mode }

  /* ---------- helpers ---------- */

  function getKey() {
    try { return (localStorage.getItem(KEY_STORAGE) || "").trim(); } catch (e) { return ""; }
  }

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function str(v, fallback) {
    if (v == null) return fallback || "unknown";
    const s = String(v).trim();
    return s ? s : (fallback || "unknown");
  }

  function arr(v) { return Array.isArray(v) ? v : []; }

  function safeUrl(u) {
    try {
      const url = new URL(String(u));
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (e) { return ""; }
  }

  function setStatus(msg, kind) {
    els.status.className = "status" + (kind ? " " + kind : "");
    if (kind === "loading") {
      els.status.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>' + esc(msg) + "</span>";
    } else {
      els.status.textContent = msg || "";
    }
  }

  function setBusy(on) {
    busy = on;
    els.run.disabled = on;
    els.run.textContent = on ? "Researching…" : "Build the brief";
    els.demoButtons.querySelectorAll("button").forEach((b) => (b.disabled = on));
    els.saveKey.disabled = on;
    els.clearKey.disabled = on;
  }

  function refreshMode() {
    const live = !!getKey();
    els.badge.textContent = live ? "Live mode" : "Demo mode";
    els.badge.className = "mode-badge " + (live ? "live" : "demo");
    els.hint.textContent = live
      ? "Live mode: Gemini searches Google, then writes the brief. Takes about 20–40 seconds."
      : "Demo mode: pick an example above. To research any company, add your free Gemini key below.";
    els.keyStatus.textContent = live ? "Key saved in this browser. Live mode is on." : "";
  }

  /* ---------- demo mode ---------- */

  function buildDemoButtons() {
    DEMOS.forEach((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "demo-btn";
      b.setAttribute("aria-pressed", "false");
      b.dataset.id = d.id;
      b.innerHTML = esc(d.input.company) + "<small>selling " + esc(d.input.offer) + "</small>";
      b.addEventListener("click", () => showDemo(d.id));
      els.demoButtons.appendChild(b);
    });
  }

  function showDemo(id) {
    const d = DEMOS.find((x) => x.id === id);
    if (!d || busy) return;
    els.company.value = d.input.company;
    els.domain.value = d.input.domain || "";
    els.offer.value = d.input.offer || "";
    els.company.removeAttribute("aria-invalid");
    els.demoButtons.querySelectorAll("button").forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.id === id ? "true" : "false"));
    setStatus("");
    render({ result: d.result, sources: d.sources, input: d.input, mode: "demo" });
  }

  /* ---------- live mode: Gemini + Google Search grounding ---------- */

  function buildPrompt(input) {
    const offerLine = input.offer
      ? `The SDR sells: ${input.offer}. Tie pains, openers, questions and objections to that offer.`
      : "The SDR did not say what they sell. Keep pains, openers, questions and objections general (useful for most B2B sellers).";
    const domainLine = input.domain ? `Company website domain: ${input.domain} (use it to make sure you research the right company).` : "";

    return [
      "You are a senior SDR preparing a 1-page pre-call account brief. Use Google Search to find current, real information.",
      `Target company: ${input.company}`,
      domainLine,
      offerLine,
      "",
      "STRICT RULES:",
      "- Never invent facts, numbers, dates, funding rounds, customers, or people. If you are not sure, write \"unknown\".",
      "- Do NOT name any individual people. Use job titles only.",
      "- Recent triggers must come from your search results. If you find none, return an empty array.",
      "- Each cold opener must reference one specific fact from this brief and be under 40 words.",
      "- Plain, direct language. No hype.",
      "",
      "Respond with ONLY a single JSON object, no markdown fences, no commentary before or after. Use exactly this shape:",
      "{",
      '  "company": "official company name",',
      '  "snapshot": {',
      '    "what_they_sell": "1-2 sentences",',
      '    "who_they_sell_to": "1 sentence",',
      '    "size_stage": "approx size / stage (public, private, funding stage, headcount range) or unknown",',
      '    "hq": "city, region or unknown"',
      "  },",
      '  "triggers": [ { "headline": "recent news or change, with month/year if known", "why_it_matters": "why this matters for outreach" } ],',
      '  "pains": [ { "pain": "likely pain", "tie_in": "how the SDR\'s offer helps (or general angle)" } ],',
      '  "personas": [ { "title": "job title only", "why_they_care": "1 sentence" } ],',
      '  "openers": [ { "text": "cold opener under 40 words", "fact_used": "the specific fact it references" } ],',
      '  "discovery_questions": [ "question" ],',
      '  "objections": [ { "objection": "likely objection", "response": "short response, 1-2 sentences" } ],',
      '  "confidence": { "level": "high | medium | low", "note": "1-2 sentences on how solid this research is", "verify": [ "fact the SDR should double-check before the call" ] }',
      "}",
      "",
      "Counts: triggers 0-4, pains 3, personas 3-4, openers exactly 3, discovery_questions exactly 5, objections 3, verify 2-5.",
    ].filter((l) => l !== null).join("\n");
  }

  function extractJson(text) {
    if (!text) throw new Error("BAD_JSON");
    let t = String(text).trim();
    t = t.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "");
    try { return JSON.parse(t); } catch (e) { /* fall through */ }
    const start = t.indexOf("{");
    const end = t.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try { return JSON.parse(t.slice(start, end + 1)); } catch (e) { /* fall through */ }
    }
    throw new Error("BAD_JSON");
  }

  function extractSources(candidate) {
    const chunks = arr(candidate && candidate.groundingMetadata && candidate.groundingMetadata.groundingChunks);
    const seen = new Set();
    const out = [];
    chunks.forEach((c) => {
      const web = c && c.web;
      if (!web || !web.uri) return;
      const uri = safeUrl(web.uri);
      if (!uri || seen.has(uri)) return;
      seen.add(uri);
      out.push({ title: str(web.title, uri), uri });
    });
    return out;
  }

  async function runLive(input) {
    const key = getKey();
    const body = {
      contents: [{ role: "user", parts: [{ text: buildPrompt(input) }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.4 },
    };

    let res;
    try {
      res = await fetch(API_URL(), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
      });
    } catch (e) {
      throw new Error("NETWORK");
    }

    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }

    if (!res.ok) {
      const msg = (data && data.error && data.error.message) || "";
      if (res.status === 429) throw new Error("RATE_LIMIT");
      if (res.status === 400 && /api key/i.test(msg)) throw new Error("BAD_KEY");
      if (res.status === 401 || res.status === 403) throw new Error("BAD_KEY");
      const err = new Error("API");
      err.detail = msg || ("HTTP " + res.status);
      throw err;
    }

    const cand = data && data.candidates && data.candidates[0];
    if (!cand) {
      const reason = data && data.promptFeedback && data.promptFeedback.blockReason;
      const err = new Error("API");
      err.detail = reason ? "Request blocked: " + reason : "Gemini returned no answer.";
      throw err;
    }
    const text = arr(cand.content && cand.content.parts).map((p) => p.text || "").join("");
    const result = extractJson(text);
    return { result, sources: extractSources(cand) };
  }

  function friendlyError(e) {
    switch (e && e.message) {
      case "BAD_KEY": return "That Gemini key did not work. Double-check it at aistudio.google.com/apikey, then save it again.";
      case "RATE_LIMIT": return "Gemini's free tier is rate-limited (429). Wait a minute and try again.";
      case "NETWORK": return "Could not reach Gemini. Check your internet connection and try again.";
      case "BAD_JSON": return "Gemini answered, but not in the format this tool expects. Hit Build the brief again; it usually works on a retry.";
      case "API": return "Gemini returned an error: " + (e.detail || "unknown error") + ".";
      default: return "Something went wrong. Please try again.";
    }
  }

  /* ---------- render ---------- */

  function render(state) {
    current = state;
    const r = state.result || {};
    const s = r.snapshot || {};
    const sources = arr(state.sources);
    const offer = state.input && state.input.offer;
    const conf = r.confidence || {};
    const level = str(conf.level, "unknown").toLowerCase();

    const triggers = arr(r.triggers);
    const triggersHtml = triggers.length
      ? "<ul>" + triggers.map((t) =>
          `<li><strong>${esc(str(t.headline))}</strong><span class="why">Why it matters: ${esc(str(t.why_it_matters))}</span></li>`).join("") + "</ul>"
      : "<p>No recent triggers found. Check their newsroom, LinkedIn page and job postings before the call.</p>";

    const sourcesHtml = sources.length
      ? "<ol>" + sources.map((x) =>
          `<li><a href="${esc(x.uri)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a></li>`).join("") + "</ol>"
      : '<p class="warn">No live sources returned: verify before using.</p>';

    const html = `
      <div class="brief-head">
        <div>
          <p class="label">Pre-call account brief ${state.mode === "demo" ? '<span class="tag">Demo · sample data</span>' : '<span class="tag">Live · Gemini + Google Search</span>'}</p>
          <h2 id="brief-title">${esc(str(r.company, state.input.company))}</h2>
          <p class="brief-meta">${offer ? "Selling: " + esc(offer) : "Selling: not specified (general brief)"}${state.input.domain ? " · " + esc(state.input.domain) : ""}</p>
        </div>
        <div class="brief-tools">
          <button type="button" class="btn btn-small" id="copy-all">Copy whole brief</button>
          <button type="button" class="btn btn-small btn-ghost" id="print-brief">Print / PDF</button>
        </div>
      </div>

      <div class="grid">
        <section class="tile t-lilac wide" aria-labelledby="h-snap">
          <h3 id="h-snap">Company snapshot</h3>
          <dl class="snap">
            <div><dt>What they sell</dt><dd>${esc(str(s.what_they_sell))}</dd></div>
            <div><dt>Who they sell to</dt><dd>${esc(str(s.who_they_sell_to))}</dd></div>
            <div><dt>Size / stage</dt><dd>${esc(str(s.size_stage))}</dd></div>
            <div><dt>HQ</dt><dd>${esc(str(s.hq))}</dd></div>
          </dl>
        </section>

        <section class="tile t-sky" aria-labelledby="h-trig">
          <h3 id="h-trig">Recent triggers</h3>
          ${triggersHtml}
        </section>

        <section class="tile t-tang" aria-labelledby="h-pain">
          <h3 id="h-pain">Likely pains</h3>
          <ul>${arr(r.pains).map((p) =>
            `<li><strong>${esc(str(p.pain))}</strong><span class="why">${esc(str(p.tie_in))}</span></li>`).join("") || "<li>unknown</li>"}</ul>
        </section>

        <section class="tile t-mint" aria-labelledby="h-who">
          <h3 id="h-who">Who to target</h3>
          <ul>${arr(r.personas).map((p) =>
            `<li><strong>${esc(str(p.title))}</strong><span class="why">${esc(str(p.why_they_care))}</span></li>`).join("") || "<li>unknown</li>"}</ul>
        </section>

        <section class="tile t-paper" aria-labelledby="h-disc">
          <h3 id="h-disc">Discovery questions</h3>
          <ol>${arr(r.discovery_questions).map((q) => `<li>${esc(str(q))}</li>`).join("") || "<li>unknown</li>"}</ol>
        </section>

        <section class="tile t-lime wide" aria-labelledby="h-open">
          <h3 id="h-open">Cold openers</h3>
          ${arr(r.openers).map((o, i) => `
            <div class="opener">
              <p>${esc(str(o.text))}<span class="fact">Based on: ${esc(str(o.fact_used))}</span></p>
              <button type="button" class="btn btn-small btn-ghost copy-btn" data-copy-opener="${i}" aria-label="Copy opener ${i + 1}">Copy</button>
            </div>`).join("") || "<p>unknown</p>"}
        </section>

        <section class="tile t-pink" aria-labelledby="h-obj">
          <h3 id="h-obj">Likely objections</h3>
          ${arr(r.objections).map((o) =>
            `<div class="obj"><strong>"${esc(str(o.objection))}"</strong><span class="why">${esc(str(o.response))}</span></div>`).join("") || "<p>unknown</p>"}
        </section>

        <section class="tile t-paper" aria-labelledby="h-conf">
          <h3 id="h-conf">Confidence · verify these facts</h3>
          <span class="tag conf-level">Confidence: ${esc(level)}</span>
          <p>${esc(str(conf.note, "No confidence note returned."))}</p>
          ${arr(conf.verify).length ? "<ul>" + arr(conf.verify).map((v) => `<li>${esc(str(v))}</li>`).join("") + "</ul>" : ""}
        </section>

        <section class="tile t-paper wide sources" aria-labelledby="h-src">
          <h3 id="h-src">Sources</h3>
          ${state.mode === "demo" ? '<p class="small">Demo brief: sample data, not live research. Live mode lists the pages Google Search actually used.</p>' : ""}
          ${sourcesHtml}
        </section>
      </div>`;

    els.brief.innerHTML = html;
    els.brief.hidden = false;
    els.empty.hidden = true;

    $("copy-all").addEventListener("click", (ev) => copyText(briefToText(), ev.currentTarget));
    $("print-brief").addEventListener("click", () => window.print());
    els.brief.querySelectorAll("[data-copy-opener]").forEach((b) => {
      b.addEventListener("click", (ev) => {
        const o = arr(r.openers)[Number(b.dataset.copyOpener)];
        if (o) copyText(str(o.text), ev.currentTarget);
      });
    });
  }

  function briefToText() {
    if (!current) return "";
    const r = current.result || {};
    const s = r.snapshot || {};
    const conf = r.confidence || {};
    const L = [];
    L.push(`ACCOUNT BRIEF: ${str(r.company, current.input.company)}`);
    if (current.input.offer) L.push(`Selling: ${current.input.offer}`);
    if (current.mode === "demo") L.push("(Demo: sample data, not live research)");
    L.push("", "COMPANY SNAPSHOT",
      `- What they sell: ${str(s.what_they_sell)}`,
      `- Who they sell to: ${str(s.who_they_sell_to)}`,
      `- Size / stage: ${str(s.size_stage)}`,
      `- HQ: ${str(s.hq)}`);
    L.push("", "RECENT TRIGGERS");
    const trig = arr(r.triggers);
    if (!trig.length) L.push("- None found");
    trig.forEach((t) => L.push(`- ${str(t.headline)}`, `  Why it matters: ${str(t.why_it_matters)}`));
    L.push("", "LIKELY PAINS");
    arr(r.pains).forEach((p) => L.push(`- ${str(p.pain)}`, `  ${str(p.tie_in)}`));
    L.push("", "WHO TO TARGET");
    arr(r.personas).forEach((p) => L.push(`- ${str(p.title)}: ${str(p.why_they_care)}`));
    L.push("", "COLD OPENERS");
    arr(r.openers).forEach((o, i) => L.push(`${i + 1}. ${str(o.text)}`));
    L.push("", "DISCOVERY QUESTIONS");
    arr(r.discovery_questions).forEach((q, i) => L.push(`${i + 1}. ${str(q)}`));
    L.push("", "LIKELY OBJECTIONS");
    arr(r.objections).forEach((o) => L.push(`- "${str(o.objection)}"`, `  ${str(o.response)}`));
    L.push("", `CONFIDENCE: ${str(conf.level)}`, str(conf.note, ""));
    arr(conf.verify).forEach((v) => L.push(`- Verify: ${str(v)}`));
    L.push("", "SOURCES");
    const src = arr(current.sources);
    if (!src.length) L.push("No live sources returned: verify before using.");
    src.forEach((x) => L.push(`- ${x.title}: ${x.uri}`));
    return L.join("\n");
  }

  async function copyText(text, btn) {
    const original = btn.textContent;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      document.body.removeChild(ta);
    }
    btn.textContent = ok ? "Copied!" : "Copy failed";
    setTimeout(() => (btn.textContent = original), 1600);
  }

  /* ---------- events ---------- */

  els.form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (busy) return;
    const input = {
      company: els.company.value.trim(),
      domain: els.domain.value.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, ""),
      offer: els.offer.value.trim(),
    };
    if (!input.company) {
      els.company.setAttribute("aria-invalid", "true");
      setStatus("Type a company name first.", "error");
      els.company.focus();
      return;
    }
    els.company.removeAttribute("aria-invalid");

    if (!getKey()) {
      const match = DEMOS.find((d) => d.input.company.toLowerCase() === input.company.toLowerCase());
      if (match) { showDemo(match.id); return; }
      els.keyBox.open = true;
      setStatus("Live research needs a free Gemini key. Paste one in the box below and hit Build the brief again, or try one of the demo examples.", "error");
      els.keyInput.focus();
      return;
    }

    els.demoButtons.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false"));
    setBusy(true);
    setStatus(`Researching ${input.company} with Google Search… usually 20–40 seconds.`, "loading");
    try {
      const out = await runLive(input);
      render({ result: out.result, sources: out.sources, input, mode: "live" });
      setStatus(out.sources.length ? "" : "Brief ready, but no live sources came back. Treat every fact as unverified.", out.sources.length ? "" : "error");
      els.brief.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      setStatus(friendlyError(e), "error");
    } finally {
      setBusy(false);
    }
  });

  els.saveKey.addEventListener("click", () => {
    const k = els.keyInput.value.trim();
    if (!k) { els.keyStatus.textContent = "Paste a key first."; els.keyInput.focus(); return; }
    try { localStorage.setItem(KEY_STORAGE, k); } catch (e) {
      els.keyStatus.textContent = "Could not save the key (browser storage is blocked)."; return;
    }
    els.keyInput.value = "";
    setStatus("");
    refreshMode();
  });

  els.clearKey.addEventListener("click", () => {
    try { localStorage.removeItem(KEY_STORAGE); } catch (e) { /* ignore */ }
    els.keyInput.value = "";
    refreshMode();
    els.keyStatus.textContent = "Key removed from this browser. Back to demo mode.";
  });

  els.company.addEventListener("input", () => els.company.removeAttribute("aria-invalid"));

  /* ---------- init ---------- */
  buildDemoButtons();
  refreshMode();
  if (getKey()) els.keyBox.open = false;
})();
