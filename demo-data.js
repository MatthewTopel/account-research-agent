// PLACEHOLDER DEMO DATA: to be replaced with real Gemini output before publishing
//
// Each demo has:
//   input:  what the SDR typed
//   result: the brief, shaped EXACTLY like the live Gemini JSON
//   sources: the "Sources" list (live mode fills this from Gemini's grounding metadata)
// Facts are kept deliberately general. Verify anything before using it on a real call.

window.DEMO_DATA = [
  {
    id: "gusto",
    input: { company: "Gusto", domain: "gusto.com", offer: "an HR compliance training platform" },
    sources: [
      { title: "gusto.com", uri: "https://gusto.com" }
    ],
    result: {
      company: "Gusto",
      snapshot: {
        what_they_sell: "Cloud payroll, benefits and HR software, plus related services like time tracking and hiring tools.",
        who_they_sell_to: "Small and mid-sized US businesses, often sold alongside accountants and bookkeepers who manage clients' payroll.",
        size_stage: "Large, venture-backed private company; exact current headcount unknown.",
        hq: "San Francisco, California (verify)"
      },
      triggers: [
        {
          headline: "Keeps expanding beyond payroll into a broader HR platform for small businesses.",
          why_it_matters: "More HR features means more HR and compliance questions from customers, and more internal training needs for their own support teams."
        },
        {
          headline: "Serves employers across many US states, each with its own employment rules.",
          why_it_matters: "Multi-state compliance is a constant moving target, so training content has to stay current for both employees and customer-facing teams."
        },
        {
          headline: "Large partner program with accounting firms.",
          why_it_matters: "Partners need to be trained too. A compliance training angle could cover both internal teams and the partner channel."
        }
      ],
      pains: [
        {
          pain: "Keeping support and advisor teams current on changing state and federal employment rules.",
          tie_in: "A compliance training platform can push short, updated modules when rules change instead of rebuilding internal docs."
        },
        {
          pain: "Proving that employees actually completed required training (for example harassment prevention, where some states require it).",
          tie_in: "Completion tracking and audit-ready reports reduce manual follow-up by HR."
        },
        {
          pain: "Their small-business customers ask for compliance help that Gusto may not want to build itself.",
          tie_in: "Possible partnership or embedded-content conversation, not only an internal-use sale."
        }
      ],
      personas: [
        { title: "Head of People / VP People Operations", why_they_care: "Owns internal compliance training and is on the hook if it lapses." },
        { title: "Director of Learning & Development", why_they_care: "Owns the training stack and wants content that stays current without extra headcount." },
        { title: "Head of Customer Support / Support Enablement", why_they_care: "Support reps answer compliance-adjacent questions daily and need fast, accurate training." },
        { title: "Head of Partnerships", why_they_care: "Could bundle compliance training into the offer for small-business customers or accounting partners." }
      ],
      openers: [
        {
          text: "Gusto helps small businesses run payroll across many states. Curious how your own support team stays current when state employment rules change mid-year?",
          fact_used: "Multi-state payroll and HR for small businesses"
        },
        {
          text: "Saw Gusto keeps adding HR tools beyond payroll. When customers ask compliance questions, how do you make sure every advisor gives the same answer?",
          fact_used: "Expansion from payroll into broader HR"
        },
        {
          text: "Gusto works closely with accounting firms. Have you thought about compliance training as something you offer partners, not just your own team?",
          fact_used: "Accountant and bookkeeper partner program"
        }
      ],
      discovery_questions: [
        "How do you roll out compliance training to employees today, and who owns it?",
        "When a state rule changes, how long does it take before your support team is trained on it?",
        "How do you track and prove training completion if someone asks for records?",
        "Do customers ever ask you for compliance training or guidance you do not offer today?",
        "If you could fix one thing about how training works now, what would it be?"
      ],
      objections: [
        {
          objection: "We already have an LMS.",
          response: "Makes sense. Most teams keep their LMS. The question is who keeps the compliance content current. We can plug into what you already have."
        },
        {
          objection: "We are an HR company, we build this stuff ourselves.",
          response: "Fair. Building the platform is different from keeping 50 states' worth of content updated. Worth 15 minutes to see what that maintenance costs you?"
        },
        {
          objection: "Not a priority this quarter.",
          response: "Understood. When does the next round of required training come up? I can follow up a month before that."
        }
      ],
      confidence: {
        level: "medium",
        note: "Placeholder demo brief. General facts about Gusto's product are widely known; anything about current priorities is an educated guess.",
        verify: [
          "Current headquarters and headcount",
          "Which HR products are live today vs. announced",
          "Whether they already use a compliance training vendor"
        ]
      }
    }
  },

  {
    id: "toast",
    input: { company: "Toast", domain: "toasttab.com", offer: "a restaurant analytics tool" },
    sources: [
      { title: "pos.toasttab.com", uri: "https://pos.toasttab.com" }
    ],
    result: {
      company: "Toast",
      snapshot: {
        what_they_sell: "A restaurant platform: point-of-sale hardware and software, payments, online ordering, payroll and other restaurant operations tools.",
        who_they_sell_to: "Restaurants of all sizes, from single locations to multi-location groups and chains.",
        size_stage: "Publicly traded company (NYSE: TOST); exact current customer count unknown.",
        hq: "Boston, Massachusetts (verify)"
      },
      triggers: [
        {
          headline: "Public company that reports on growth in restaurant locations every quarter.",
          why_it_matters: "Public filings and earnings calls tell you exactly what leadership is focused on. Quote their own priorities back to them."
        },
        {
          headline: "Product suite keeps widening beyond the POS (ordering, payroll, marketing and more).",
          why_it_matters: "More products means more data. That makes analytics a partnership or integration story, not only a competing tool."
        },
        {
          headline: "Has its own reporting and analytics features inside the platform.",
          why_it_matters: "You are not selling 'analytics' in general. You need a sharp answer to 'what do you do that Toast's built-in reports do not?'"
        }
      ],
      pains: [
        {
          pain: "Restaurant customers want insights across locations and tools, not only inside the POS.",
          tie_in: "A deeper analytics tool could be offered as an integration or marketplace partner, adding value to Toast's ecosystem."
        },
        {
          pain: "Building advanced analytics for every restaurant segment competes with other roadmap priorities.",
          tie_in: "Partnering can cover niche use cases Toast does not want to build itself."
        },
        {
          pain: "Retaining restaurants in a competitive POS market.",
          tie_in: "Better insights help restaurants make more money, which helps them stay on the platform."
        }
      ],
      personas: [
        { title: "Head of Partnerships / Integrations", why_they_care: "Owns the partner ecosystem and decides which tools integrate with the platform." },
        { title: "Product Manager, Reporting & Analytics", why_they_care: "Owns the built-in reporting roadmap and knows where the gaps are." },
        { title: "VP Customer Success (Enterprise / Multi-location)", why_they_care: "Larger restaurant groups ask for deeper insights; retention is their number." },
        { title: "Director of Product Marketing", why_they_care: "Needs proof points that restaurants grow on Toast." }
      ],
      openers: [
        {
          text: "Toast already gives restaurants built-in reports. When a multi-location group asks for more than that, what do you point them to today?",
          fact_used: "Toast has built-in reporting features"
        },
        {
          text: "Toast has grown well past the POS into ordering and payroll. Is anyone stitching that data together for your bigger restaurant groups?",
          fact_used: "Product suite beyond POS"
        },
        {
          text: "Saw Toast has a partner ecosystem. We help restaurants act on their sales data. Worth a quick look at whether we fit as an integration?",
          fact_used: "Partner and integration ecosystem"
        }
      ],
      discovery_questions: [
        "What do your largest restaurant customers ask for that built-in reporting does not cover yet?",
        "How do you decide which analytics tools get a partner integration?",
        "When a multi-location customer churns, does reporting ever come up as a reason?",
        "Who owns the reporting roadmap, and what is on it for the next two quarters?",
        "How would you measure whether an analytics partner made restaurants more successful?"
      ],
      objections: [
        {
          objection: "We have our own analytics.",
          response: "You do, and it covers the basics well. We focus on the deeper questions your biggest groups ask. We would extend it, not replace it."
        },
        {
          objection: "We get a lot of partnership requests.",
          response: "I bet. That is why I would start with one customer segment and one metric. If it does not move, we part ways."
        },
        {
          objection: "Send me something.",
          response: "Happy to. So I send the right thing: is this more of a partnerships question or a product roadmap question for you?"
        }
      ],
      confidence: {
        level: "medium",
        note: "Placeholder demo brief. Toast's core product and public-company status are well known; roadmap and partner priorities are assumptions to test on the call.",
        verify: [
          "Latest quarterly results and stated priorities",
          "Current analytics and reporting features",
          "How their partner/integration program works today"
        ]
      }
    }
  },

  {
    id: "hubspot",
    input: { company: "HubSpot", domain: "hubspot.com", offer: "a sales-call coaching tool" },
    sources: [
      { title: "hubspot.com", uri: "https://www.hubspot.com" }
    ],
    result: {
      company: "HubSpot",
      snapshot: {
        what_they_sell: "A customer platform with marketing, sales, service, content and operations software (the 'Hubs'), plus a CRM.",
        who_they_sell_to: "Mostly small and mid-sized businesses, increasingly larger companies too.",
        size_stage: "Publicly traded company (NYSE: HUBS); large global workforce, exact number unknown.",
        hq: "Cambridge, Massachusetts (verify)"
      },
      triggers: [
        {
          headline: "Has been adding AI features across its products.",
          why_it_matters: "AI is top of mind for leadership. Frame call coaching as practical AI that makes reps better, not as another dashboard."
        },
        {
          headline: "Runs a large sales organization selling to SMB and mid-market.",
          why_it_matters: "Big rep teams mean ramp time and consistency matter. Coaching at scale is a real operational problem for them."
        },
        {
          headline: "Large partner and app marketplace ecosystem.",
          why_it_matters: "Two doors: sell to their internal sales team, or integrate so HubSpot customers can use your coaching inside the CRM."
        }
      ],
      pains: [
        {
          pain: "Coaching every rep consistently when managers have limited time.",
          tie_in: "A call-coaching tool scores calls and flags moments so managers coach the 3 calls that matter, not 30."
        },
        {
          pain: "Getting new reps ramped fast.",
          tie_in: "Practice and feedback on real calls can shorten ramp without adding enablement headcount."
        },
        {
          pain: "Keeping messaging consistent across regions and segments.",
          tie_in: "Coaching can track whether reps hit key talk tracks and questions on every call."
        }
      ],
      personas: [
        { title: "VP / Director of Sales Enablement", why_they_care: "Owns onboarding, coaching programs and ramp time." },
        { title: "Regional Sales Director", why_they_care: "Carries a number and needs managers to coach more reps in less time." },
        { title: "Sales Manager (SMB or Mid-Market)", why_they_care: "Day-to-day coach; feels the time crunch the most." },
        { title: "Head of App Marketplace / Partnerships", why_they_care: "Decides whether a coaching integration adds value for HubSpot customers." }
      ],
      openers: [
        {
          text: "HubSpot has been putting AI across its products. How is your own sales team using AI to coach reps on live calls today?",
          fact_used: "AI features being added across products"
        },
        {
          text: "HubSpot runs a big SMB sales team. When a manager has 10 reps, how do they pick which calls to review each week?",
          fact_used: "Large sales organization selling to SMB"
        },
        {
          text: "Your app marketplace is huge. We coach reps on their calls. Ever looked at call coaching as something HubSpot customers could get inside the CRM?",
          fact_used: "Large app marketplace ecosystem"
        }
      ],
      discovery_questions: [
        "How do managers decide which calls to review today, and how long does that take?",
        "How long does it take a new rep to hit full productivity, and what slows it down?",
        "What tools do you already use for call recording or conversation intelligence?",
        "How do you know if reps are actually using the talk tracks enablement teaches?",
        "If coaching got 2x faster for managers, what would they do with the extra time?"
      ],
      objections: [
        {
          objection: "HubSpot already has call recording and conversation features.",
          response: "True, and we work alongside it. Recording tells you what happened. We focus on what the rep should do differently next call."
        },
        {
          objection: "We have a big enablement team already.",
          response: "That is exactly who we help. We give them data on every call so they spend time on the right reps."
        },
        {
          objection: "Budget is locked.",
          response: "Got it. When does planning start for next year? I would rather show you a small pilot now so you have proof when budget opens."
        }
      ],
      confidence: {
        level: "medium",
        note: "Placeholder demo brief. HubSpot's product lineup and public status are well known; internal sales team structure and tooling are assumptions.",
        verify: [
          "Which conversation-intelligence features HubSpot already ships",
          "Whether their internal sales team uses a third-party coaching tool",
          "Current AI announcements and product names"
        ]
      }
    }
  }
];
