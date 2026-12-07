/* Pure simulation. Money is in millions, market share in tenths of a percent. */
(function (root) {
  "use strict";
  const Story = root.Story || (typeof require === "function" && require("./story.js"));
  const endDate = "December 2036";

  function companyName(input) {
    const text = typeof input === "string" ? input.trim() : "";
    return Array.from(text).slice(0, 24).join("").trim() || "Yet Another AI";
  }

  function create(input, marketSeed = 1) {
    return {
      version: 1, company: companyName(input), marketSeed: marketSeed >>> 0, idx: 0, date: Story.decisions[0].date,
      C: 50, M: 24, A: 40, R: 10, D: 15, O: 70,
      history: [], news: [], ending: null, early: false
    };
  }

  function cap(n, max) { return Math.min(max, Math.max(0, n)); }

  function applyDelta(s, [cash, market, augment, replace, authority, oversight]) {
    return {
      C: s.C + cash, M: cap(s.M + market, 600),
      A: cap(s.A + augment, 100), R: cap(s.R + replace, 100),
      D: cap(s.D + authority, 100), O: cap(s.O + oversight, 100)
    };
  }

  function lossOfControl(s) {
    return s.D >= 65 && (s.O <= 40 || s.D - s.O >= 35);
  }

  function resolve(s, final) {
    if (s.C <= 0) return "bubble";
    if (!final) return null;
    if (s.C < 35) return "bubble";
    if (s.M < 170) return "behind";
    if (lossOfControl(s)) return "last";
    if (s.A < 50 || s.R >= 65 || s.A - s.R < 12) return "obsolete";
    return "together";
  }

  function decision(s) {
    if (s.ending || s.idx >= Story.decisions.length) return null;
    const record = Story.decisions[s.idx];
    const alternate = (s.idx === 7 && s.R >= 40) ||
      (s.idx === 9 && (s.D >= 60 || s.O <= 40)) ||
      (s.idx === 11 && lossOfControl(s));
    return {
      idx: s.idx, date: record.date, sender: record.sender.replace("[Company]", () => s.company),
      body: record.bodies[alternate ? 1 : 0], variant: alternate ? "B" : "A", options: record.options
    };
  }

  // Select exactly one newspaper story from the appropriate post-decision state.
  function newsIndex(s, slot, id) {
    switch (slot) {
      case 3: case 5: return id - 1;
      case 7: return s.R >= 40 ? 0 : s.A >= 60 ? 1 : 2;
      case 8: return s.R >= 50 ? 0 : s.A >= 60 ? 1 : 2;
      case 9: return s.D >= 65 && s.O <= 50 ? 0 : 1;
      case 10: return s.C < 45 ? 0 : s.D >= 65 && s.O <= 50 ? 1 : 2;
      case 11: return lossOfControl(s) ? 0 : s.R >= 65 ? 1 : s.A >= 60 ? 2 : 3;
      default: return 0;
    }
  }

  function newsFor(s, entry) {
    const slot = s.idx;
    const variant = newsIndex(s, slot, entry.id);
    const article = Story.news[slot - 1][variant];
    let body = article.body;
    if (slot === 7 && s.history[1].id === 1 && s.history[2].id === 1 && variant === 0) {
      body = "The market’s early preference for complete, ready-to-use results is now influencing hiring decisions.";
    } else if (slot === 8 && s.history[1].id === 2 && entry.id === 2 && variant === 1) {
      body = "The interactive tools popular with creative professionals are finding new uses in classrooms.";
    } else if (slot === 10 && s.history[4].id === 1 && s.C < 45) {
      body = "The earlier race for larger models left several firms with commitments that are difficult to sustain.";
    } else if (slot === 11 && s.history[8].id === 1 && entry.id === 1) {
      body = "The same coordination architecture first used in offices is being adapted to public services.";
    }
    return { ...article, date: entry.date, id: 'news-' + slot + '-' + variant, body };
  }

  function choose(s, optionId, expectedIdx = s.idx) {
    if (s.ending || expectedIdx !== s.idx || !Number.isInteger(optionId) || optionId < 1 || optionId > 3) return s;
    const mail = decision(s);
    const option = mail.options[optionId - 1];
    const stats = applyDelta(s, option.delta);
    const idx = s.idx + 1;
    const ending = resolve(stats, idx === Story.decisions.length);
    const entry = {
      idx: s.idx, date: mail.date, sender: mail.sender, body: mail.body,
      variant: mail.variant, id: optionId, text: option.text, dc: stats.C - s.C, dm: stats.M - s.M
    };
    const next = {
      ...s, ...stats, idx, ending, early: stats.C <= 0 && idx < Story.decisions.length,
      date: ending ? endDate : Story.decisions[idx].date,
      history: [...s.history, entry]
    };
    if (!ending) next.news = [...s.news, newsFor(next, entry)];
    return next;
  }

  // Replay the choices to reject stale/corrupt saves and rebuild the actual archive.
  function restore(company, ids, marketSeed = 1) {
    if (!Array.isArray(ids) || ids.length > Story.decisions.length) return null;
    let s = create(company, marketSeed);
    for (const id of ids) {
      const next = choose(s, id, s.idx);
      if (next === s) return null;
      s = next;
    }
    return s;
  }

  // Each run has its own market cycle. The rivals trade places as the dates
  // advance, while a stored seed reproduces the same market after a reload.
  function rivalWeights(s) {
    if (!s.marketSeed) return Story.rivals.map(r => r.weight);
    let seed = s.marketSeed;
    function sample() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const start = sample() * 2 * Math.PI;
    const pace = .62 + sample() * .24;
    const cycle = start + s.idx * pace;
    const pulse = sample() * 2 * Math.PI + s.idx * .41;
    return Story.rivals.map((_, i) => {
      const offset = i * 2 * Math.PI / 3;
      return 86 / 3 + 6.3 * Math.cos(cycle + offset) + 1.5 * Math.sin(pulse - offset);
    });
  }

  function leaderboard(s) {
    const remaining = 1000 - s.M;
    const weights = rivalWeights(s);
    const rivals = Story.rivals.map((r, i) => ({
      name: r.name, share: Math.round(remaining * weights[i] / 100), player: false, aggregate: false
    }));
    const isRival = [...Story.rivals.map(r => r.name), "Others"].some(n =>
      n.toLocaleLowerCase() === s.company.toLocaleLowerCase());
    const rows = [
      { name: isRival ? "Your company" : s.company, share: s.M, player: true, aggregate: false },
      ...rivals
    ].sort((a, b) => b.share - a.share);
    let rank = 0;
    rows.forEach((r, i) => {
      if (!i || rows[i - 1].share !== r.share) rank = i + 1;
      r.rank = rank;
    });
    rows.push({
      name: "Others", share: remaining - rivals.reduce((sum, r) => sum + r.share, 0),
      player: false, aggregate: true, rank: null
    });
    return rows;
  }

  // Each capability is released only after its matching decision was approved.
  const releases = [
    { slot: 1, version: "1.0", items: [
      "Text and coding assistant for complete business deliverables.",
      "A drafting workspace for professionals to review and refine ideas.",
      "A general text and coding assistant for individuals."
    ] },
    { slot: 2, items: [
      "Polished, ready-to-use results with minimal input.",
      "Editable alternatives that can be combined into a new draft.",
      "Adaptive assistance based on customer usage history."
    ] },
    { slot: 3, version: "2.0", items: [
      "End-to-end workflows with review after completion.",
      "Multi-step workflows with human approval at important checkpoints.",
      "Adjustable autonomy and customer-defined approval settings."
    ] },
    { slot: 5, version: "3.0", items: [
      "A larger general-purpose model trained with expanded compute.",
      "A portfolio of smaller models specialized for industry tasks.",
      "An efficiency update to the existing model."
    ] },
    { slot: 7, version: "4.0", items: [
      "Enterprise automation billed by completed workflow.",
      "AI directly in employee tools, with training and team support.",
      "A configurable platform for enterprise deployments."
    ] },
    { slot: 8, items: [
      "On-demand explanations and worked examples for students.",
      "Adaptive hints, practice and feedback for students.",
      "School-managed assistance settings for learning tools."
    ] },
    { slot: 9, version: "5.0", items: [
      "Central task allocation across customer organizations.",
      "Independent agent networks managed by department administrators.",
      "Shared agent coordination with cross-team review."
    ] },
    { slot: 10, version: "6.0", items: [
      "Continuous updates with automated performance validation.",
      "System-proposed updates with engineering release approval.",
      "Scheduled releases with a manual deployment process."
    ] },
    { slot: 11, items: [
      "Unified public-service operations with automatic adjustments.",
      "Agency-bounded planning with trained operators and override access.",
      "Interoperable local systems with agency-defined operating rules."
    ] },
    { slot: 12, items: [
      "System-managed policy adjustments with periodic reports.",
      "Operator-authorized policy changes supported by forecasts.",
      "An independent authorization and override review."
    ] }
  ];

  function product(s) {
    let version = "0.9";
    const capabilities = [];
    for (const release of releases) {
      if (s.idx < release.slot) break;
      if (release.version) version = release.version;
      capabilities.push(release.items[s.history[release.slot - 1].id - 1]);
    }
    if (!capabilities.length) capabilities.push("Prototype ready for commercial development. Awaiting your launch strategy.");
    return { version, capabilities };
  }

  function slogan(s) {
    if (s.C < 35) return "Building tomorrow, eventually.";
    if (s.D >= 70) return "Everything under control.";
    if (s.R >= 45) return "Productivity without limits.";
    if (s.A >= 60) return "Better, together.";
    return "Intelligence for everyone.";
  }

  function report(s) {
    if (!s.ending) return null;
    const data = Story.endings[s.ending];
    const paragraphs = data.paragraphs.map(p => p.replaceAll("[Company]", () => s.company));
    const rank = leaderboard(s).find(r => r.player).rank;
    if (s.ending === "obsolete" && s.A >= 46 && s.R < 68 && s.A - s.R >= 8) {
      paragraphs[0] = "Firms can produce more than ever. A growing number of workers, though, are struggling to find a first job or a path into a new profession. Without a route back in, the gap threatens to deepen.";
    }
    if (s.ending === "bubble") {
      const last = s.history[s.idx - 1];
      paragraphs[1] = s.C <= 0
        ? s.company + " suspended operations in " + last.date + " when its funding ran out. Some of its ideas may survive through acquisitions, but its original vision remains unfinished."
        : s.company + " could not secure enough capital for its next operating cycle. Some of its ideas may survive through acquisitions, but its original vision remains unfinished.";
    }
    const won = s.ending === "together";
    let status = "Ending discovered";
    if (won) status = rank === 1 ? "You won." : "You won. A different kind of success.";
    else if (rank === 1 && s.ending !== "bubble") status = "Market objective completed.";
    return {
      ...data, paragraphs, date: endDate, rank, status,
      metricsLabel: s.ending === "bubble" && s.C <= 0 ? "At suspension · " + s.history[s.idx - 1].date : "Final position"
    };
  }

  const Engine = { create, restore, decision, choose, leaderboard, product, slogan, report, applyDelta, resolve };
  root.Engine = Engine;
  if (typeof module !== "undefined" && module.exports) module.exports = Engine;
})(typeof globalThis !== "undefined" ? globalThis : this);
