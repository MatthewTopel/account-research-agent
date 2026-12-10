// Models are tried in this order. If one is overloaded (503), missing (404),
// rate-limited (429) or erroring (500), the next one is tried.
const MODELS = ["gemini-flash-latest", "gemini-flash-lite-latest"];

/* =====================================================================
   CORE: prompt, Gemini request, parsing. No DOM here, so the exact same
   code can be reused outside the browser (that is how the demo briefs
   in demo-data.js were generated).
   ===================================================================== */
const ARA_CORE = (function () {
  "use strict";

  const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";

  const NO_SEARCH_LINE =
    "IMPORTANT: You do NOT have web access for this request. Only state widely known facts about this company. " +
    "If you are not sure of something, write \"unknown\". Keep recent triggers general (well-known strategic directions, " +
    "not specific news, dates or numbers you cannot confirm).";

  function arr(v) { return Array.isArray(v) ? v : []; }

  function str(v, fallback) {
    if (v == null) return fallback || "unknown";
    const s = String(v).trim();
    return s ? s : (fallback || "unknown");
  }

  function safeUrl(u) {
    try {
      const url = new URL(String(u));
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (e) { return ""; }
  }

  function buildPrompt(input, opts) {
    const search = !opts || opts.search !== false;
    const offerLine = input.offer
      ? `The SDR sells: ${input.offer}. Tie pains, openers, questions and objections to that offer.`
      : "The SDR did not say what they sell. Keep pains, openers, questions and objections general (useful for most B2B sellers).";
    const domainLine = input.domain
      ? `Company website domain: ${input.domain} (use it to make sure you research the right company).`
      : null;

    return [
      search
        ? "You are a senior SDR preparing a 1-page pre-call account brief. Use Google Search to find current, real information."
        : "You are a senior SDR preparing a 1-page pre-call account brief.",
      search ? null : NO_SEARCH_LINE,
      `Target company: ${input.company}`,
      domainLine,
      offerLine,
      "",
      "STRICT RULES:",
      "- Never invent facts, numbers, dates, funding rounds, customers, or people. If you are not sure, write \"unknown\".",
      "- Do NOT name any individual people. Use job titles only.",
      "- Do not make up results, ROI, savings, timelines or customer counts for the SDR's own product. Responses to objections should ask a question or offer a next step instead.",
      search
        ? "- Recent triggers must come from your search results. If you find none, return an empty array."
        : "- Recent triggers: only well-known, general directions for this company. Never make up specific news.",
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

  function buildBody(input, opts) {
    const search = !opts || opts.search !== false;
    const body = {
      contents: [{ role: "user", parts: [{ text: buildPrompt(input, { search }) }] }],
      generationConfig: { temperature: 0.4 },
    };
    if (search) body.tools = [{ google_search: {} }];
    else body.generationConfig.responseMimeType = "application/json";
    return body;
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

  // Shape-only cleanup: make sure every field exists and lists are the right length.
  // Without live search, confidence is capped at "medium".
  function normalizeBrief(r, opts) {
    const noSearch = !!opts && opts.search === false;
    r = r && typeof r === "object" && !Array.isArray(r) ? r : {};
    const s = r.snapshot && typeof r.snapshot === "object" ? r.snapshot : {};
    const c = r.confidence && typeof r.confidence === "object" ? r.confidence : {};
    const objs = (v, keys) => arr(v).filter((x) => x && typeof x === "object")
      .map((x) => { const o = {}; keys.forEach((k) => (o[k] = str(x[k]))); return o; });
    const lvl = String(c.level || "").toLowerCase().trim();
    return {
      company: str(r.company),
      snapshot: {
        what_they_sell: str(s.what_they_sell),
        who_they_sell_to: str(s.who_they_sell_to),
        size_stage: str(s.size_stage),
        hq: str(s.hq),
      },
      triggers: objs(r.triggers, ["headline", "why_it_matters"]).slice(0, 4),
      pains: objs(r.pains, ["pain", "tie_in"]).slice(0, 4),
      personas: objs(r.personas, ["title", "why_they_care"]).slice(0, 4),
      openers: objs(r.openers, ["text", "fact_used"]).slice(0, 3),
      discovery_questions: arr(r.discovery_questions).map((q) => str(q)).slice(0, 5),
      objections: objs(r.objections, ["objection", "response"]).slice(0, 4),
      confidence: {
        level: ["high", "medium", "low"].includes(lvl) ? (noSearch && lvl === "high" ? "medium" : lvl) : "unknown",
        note: str(c.note, "No confidence note returned."),
        verify: arr(c.verify).map((v) => str(v)).slice(0, 6),
      },
    };
  }

  function httpError(status, msg) {
    const e = new Error("HTTP");
    e.status = status;
    e.detail = msg || ("HTTP " + status);
    return e;
  }

  // One request to one model. Returns { result, sources } or throws.
  async function callModel(fetchImpl, key, model, input, search) {
    let res;
    try {
      res = await fetchImpl(API_BASE + model + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(buildBody(input, { search })),
      });
    } catch (e) {
      throw new Error("NETWORK");
    }
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) throw httpError(res.status, (data && data.error && data.error.message) || "");

    const cand = data && data.candidates && data.candidates[0];
    if (!cand) {
      const reason = data && data.promptFeedback && data.promptFeedback.blockReason;
      const e = new Error("API");
      e.detail = reason ? "Request blocked: " + reason : "Gemini returned no answer.";
      throw e;
    }
    const text = arr(cand.content && cand.content.parts).map((p) => p.text || "").join("");
    return { result: normalizeBrief(extractJson(text), { search }), sources: search ? extractSources(cand) : [] };
  }

  const isBadKey = (e) => e.status === 401 || (e.status === 400 && /api[ _-]?key/i.test(e.detail || ""));
  const isSearchBlocked = (e) => e.status === 429 || e.status === 403 || /quota|billing|exceeded/i.test(e.detail || "");
  const isRetryable = (e) => [404, 429, 500, 503].includes(e.status);

  // Full live flow:
  // 1. Try with Google Search grounding.
  // 2. If search is blocked (429 / 403 / quota or billing message), retry the same model once WITHOUT search.
  // 3. If a model is overloaded or missing, move to the next model.
  async function research(input, key, opts) {
    opts = opts || {};
    const fetchImpl = opts.fetch || fetch;
    const models = opts.models || MODELS;
    let searchAllowed = opts.allowSearch !== false;
    let lastErr = null;

    for (const model of models) {
      if (searchAllowed) {
        try {
          const out = await callModel(fetchImpl, key, model, input, true);
          return Object.assign(out, { model, search: true });
        } catch (e) {
          if (e.status && isBadKey(e)) throw new Error("BAD_KEY");
          if (e.status && isSearchBlocked(e)) {
            searchAllowed = false; // fall through to the no-search try on this same model
          } else if (e.status && isRetryable(e)) {
            lastErr = e; continue;
          } else {
            throw e;
          }
        }
      }
      try {
        const out = await callModel(fetchImpl, key, model, input, false);
        return Object.assign(out, { model, search: false });
      } catch (e) {
        if (e.status && (isBadKey(e) || e.status === 403)) throw new Error("BAD_KEY");
        if (e.status && isRetryable(e)) { lastErr = e; continue; }
        throw e;
      }
    }
    if (lastErr && lastErr.status === 429) throw new Error("RATE_LIMIT");
    if (lastErr && (lastErr.status === 503 || lastErr.status === 500)) throw new Error("OVERLOADED");
    const e = new Error("API");
    e.detail = lastErr ? lastErr.detail : "No model answered.";
    throw e;
  }

  return { MODELS, buildPrompt, buildBody, extractJson, extractSources, normalizeBrief, research, str, arr, safeUrl };
})();

if (typeof module !== "undefined" && module.exports) module.exports = ARA_CORE;

/* =====================================================================
   UI (browser only)
   ===================================================================== */
if (typeof document !== "undefined") (function () {
  "use strict";

  const { str, arr } = ARA_CORE;
  const KEY_STORAGE = "ara_gemini_key";
  const NO_SEARCH_BANNER =
    "Live Google Search isn't included in Gemini's free tier, so this brief uses the AI's built-in knowledge only. Verify every fact before you use it.";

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
  let current = null; // { result, sources, input, mode, model, search }

  /* ---------- helpers ---------- */

  function getKey() {
    try { return (localStorage.getItem(KEY_STORAGE) || "").trim(); } catch (e) { return ""; }
  }

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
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
      ? "Live mode: Gemini writes the brief, using Google Search if your key's plan allows it. Takes about 15–40 seconds."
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
    render({ result: d.result, sources: d.sources, input: d.input, mode: "demo", model: d.model, search: !!d.search });
  }

  function friendlyError(e) {
    switch (e && e.message) {
      case "BAD_KEY": return "That Gemini key did not work. Double-check it at aistudio.google.com/apikey, then save it again.";
      case "RATE_LIMIT": return "Gemini's free tier is rate-limited (429). Wait a minute and try again.";
      case "OVERLOADED": return "Gemini's models are overloaded right now (503). Wait a minute and try again.";
      case "NETWORK": return "Could not reach Gemini. Check your internet connection and try again.";
      case "BAD_JSON": return "Gemini answered, but not in the format this tool expects. Hit Build the brief again; it usually works on a retry.";
      case "API": return "Gemini returned an error: " + (e.detail || "unknown error") + ".";
      case "HTTP": return "Gemini returned an error: " + (e.detail || "unknown error") + ".";
      default: return "Something went wrong. Please try again.";
    }
  }

  /* ---------- render ---------- */

  function modeTag(state) {
    if (state.mode === "demo") {
      return state.search
        ? '<span class="tag">Demo · saved real Gemini output</span>'
        : '<span class="tag">Demo · saved real Gemini output · no live search (free tier)</span>';
    }
    return state.search
      ? '<span class="tag">Live · Gemini + Google Search</span>'
      : '<span class="tag">Live · Gemini built-in knowledge (no search)</span>';
  }

  function render(state) {
    current = state;
    const r = ARA_CORE.normalizeBrief(state.result, { search: !!state.search });
    const s = r.snapshot;
    const sources = arr(state.sources);
    const offer = state.input && state.input.offer;
    const conf = r.confidence;

    const triggers = r.triggers;
    const triggersHtml = triggers.length
      ? "<ul>" + triggers.map((t) =>
          `<li><strong>${esc(t.headline)}</strong><span class="why">Why it matters: ${esc(t.why_it_matters)}</span></li>`).join("") + "</ul>"
      : "<p>No recent triggers found. Check their newsroom, LinkedIn page and job postings before the call.</p>";

    let sourcesHtml;
    if (sources.length) {
      sourcesHtml = "<ol>" + sources.map((x) =>
        `<li><a href="${esc(x.uri)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a></li>`).join("") + "</ol>";
    } else if (!state.search) {
      sourcesHtml = '<p class="warn">No live sources (free tier)</p>';
    } else {
      sourcesHtml = '<p class="warn">No live sources returned: verify before using.</p>';
    }

    const html = `
      <div class="brief-head">
        <div>
          <p class="label">Pre-call account brief ${modeTag(state)}</p>
          <h2 id="brief-title">${esc(r.company !== "unknown" ? r.company : state.input.company)}</h2>
          <p class="brief-meta">${offer ? "Selling: " + esc(offer) : "Selling: not specified (general brief)"}${state.input.domain ? " · " + esc(state.input.domain) : ""}</p>
          ${state.model ? `<p class="model-label">Generated by ${esc(state.model)}</p>` : ""}
        </div>
        <div class="brief-tools">
          <button type="button" class="btn btn-small" id="copy-all">Copy whole brief</button>
          <button type="button" class="btn btn-small btn-ghost" id="print-brief">Print / PDF</button>
        </div>
      </div>

      ${state.search ? "" : `<p class="banner-warn" role="note">${esc(NO_SEARCH_BANNER)}</p>`}

      <div class="grid">
        <section class="tile t-lilac wide" aria-labelledby="h-snap">
          <h3 id="h-snap">Company snapshot</h3>
          <dl class="snap">
            <div><dt>What they sell</dt><dd>${esc(s.what_they_sell)}</dd></div>
            <div><dt>Who they sell to</dt><dd>${esc(s.who_they_sell_to)}</dd></div>
            <div><dt>Size / stage</dt><dd>${esc(s.size_stage)}</dd></div>
            <div><dt>HQ</dt><dd>${esc(s.hq)}</dd></div>
          </dl>
        </section>

        <section class="tile t-sky" aria-labelledby="h-trig">
          <h3 id="h-trig">${state.search ? "Recent triggers" : "Triggers & angles"}</h3>
          ${triggersHtml}
        </section>

        <section class="tile t-tang" aria-labelledby="h-pain">
          <h3 id="h-pain">Likely pains</h3>
          <ul>${r.pains.map((p) =>
            `<li><strong>${esc(p.pain)}</strong><span class="why">${esc(p.tie_in)}</span></li>`).join("") || "<li>unknown</li>"}</ul>
        </section>

        <section class="tile t-mint" aria-labelledby="h-who">
          <h3 id="h-who">Who to target</h3>
          <ul>${r.personas.map((p) =>
            `<li><strong>${esc(p.title)}</strong><span class="why">${esc(p.why_they_care)}</span></li>`).join("") || "<li>unknown</li>"}</ul>
        </section>

        <section class="tile t-paper" aria-labelledby="h-disc">
          <h3 id="h-disc">Discovery questions</h3>
          <ol>${r.discovery_questions.map((q) => `<li>${esc(q)}</li>`).join("") || "<li>unknown</li>"}</ol>
        </section>

        <section class="tile t-lime wide" aria-labelledby="h-open">
          <h3 id="h-open">Cold openers</h3>
          ${r.openers.map((o, i) => `
            <div class="opener">
              <p>${esc(o.text)}<span class="fact">Based on: ${esc(o.fact_used)}</span></p>
              <button type="button" class="btn btn-small btn-ghost copy-btn" data-copy-opener="${i}" aria-label="Copy opener ${i + 1}">Copy</button>
            </div>`).join("") || "<p>unknown</p>"}
        </section>

        <section class="tile t-pink" aria-labelledby="h-obj">
          <h3 id="h-obj">Likely objections</h3>
          ${r.objections.map((o) =>
            `<div class="obj"><strong>"${esc(o.objection)}"</strong><span class="why">${esc(o.response)}</span></div>`).join("") || "<p>unknown</p>"}
        </section>

        <section class="tile t-paper" aria-labelledby="h-conf">
          <h3 id="h-conf">Confidence · verify these facts</h3>
          <span class="tag conf-level">Confidence: ${esc(conf.level)}</span>
          <p>${esc(conf.note)}</p>
          ${conf.verify.length ? "<ul>" + conf.verify.map((v) => `<li>${esc(v)}</li>`).join("") + "</ul>" : ""}
        </section>

        <section class="tile t-paper wide sources" aria-labelledby="h-src">
          <h3 id="h-src">Sources</h3>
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
        const o = r.openers[Number(b.dataset.copyOpener)];
        if (o) copyText(o.text, ev.currentTarget);
      });
    });
  }

  function briefToText() {
    if (!current) return "";
    const r = ARA_CORE.normalizeBrief(current.result, { search: !!current.search });
    const s = r.snapshot;
    const conf = r.confidence;
    const L = [];
    L.push(`ACCOUNT BRIEF: ${r.company !== "unknown" ? r.company : current.input.company}`);
    if (current.input.offer) L.push(`Selling: ${current.input.offer}`);
    if (current.model) L.push(`Generated by ${current.model}${current.mode === "demo" ? " (saved demo)" : ""}`);
    if (!current.search) L.push("NOTE: " + NO_SEARCH_BANNER);
    L.push("", "COMPANY SNAPSHOT",
      `- What they sell: ${s.what_they_sell}`,
      `- Who they sell to: ${s.who_they_sell_to}`,
      `- Size / stage: ${s.size_stage}`,
      `- HQ: ${s.hq}`);
    L.push("", current.search ? "RECENT TRIGGERS" : "TRIGGERS & ANGLES");
    if (!r.triggers.length) L.push("- None found");
    r.triggers.forEach((t) => L.push(`- ${t.headline}`, `  Why it matters: ${t.why_it_matters}`));
    L.push("", "LIKELY PAINS");
    r.pains.forEach((p) => L.push(`- ${p.pain}`, `  ${p.tie_in}`));
    L.push("", "WHO TO TARGET");
    r.personas.forEach((p) => L.push(`- ${p.title}: ${p.why_they_care}`));
    L.push("", "COLD OPENERS");
    r.openers.forEach((o, i) => L.push(`${i + 1}. ${o.text}`));
    L.push("", "DISCOVERY QUESTIONS");
    r.discovery_questions.forEach((q, i) => L.push(`${i + 1}. ${q}`));
    L.push("", "LIKELY OBJECTIONS");
    r.objections.forEach((o) => L.push(`- "${o.objection}"`, `  ${o.response}`));
    L.push("", `CONFIDENCE: ${conf.level}`, conf.note);
    conf.verify.forEach((v) => L.push(`- Verify: ${v}`));
    L.push("", "SOURCES");
    const src = arr(current.sources);
    if (!src.length) L.push(current.search ? "No live sources returned: verify before using." : "No live sources (free tier)");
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
    setStatus(`Researching ${input.company}… usually 15–40 seconds.`, "loading");
    try {
      const out = await ARA_CORE.research(input, getKey());
      render({ result: out.result, sources: out.sources, input, mode: "live", model: out.model, search: out.search });
      if (out.search && !out.sources.length) {
        setStatus("Brief ready, but no live sources came back. Treat every fact as unverified.", "error");
      } else {
        setStatus("");
      }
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
  if (DEMOS.length) showDemo(DEMOS[0].id); // open on a filled-in example so the page is never empty
})();
