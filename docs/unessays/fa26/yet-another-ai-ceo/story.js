/* Narrative content for Yet Another AI CEO. Choice order is part of the saved-game format. */
(function (root) {
  "use strict";

  const decisions = [
    {
      date: "January 2026",
      sender: "Product Strategy",
      bodies: [
        "Our first model is ready. An investor circled “everyone” on our target market slide and wrote “Who pays?” Who should we build for first?"
      ],
      options: [
        { id: 1, text: "Build a general-purpose assistant that can deliver complete work for businesses.", delta: [22, 19, -2, 8, 3, -2] },
        { id: 2, text: "Build a workspace for professionals to develop ideas, review drafts and refine their own work.", delta: [-12, 5, 8, 0, 0, 4] },
        { id: 3, text: "Launch a broad assistant for individuals and use early feedback to identify the most promising markets.", delta: [9, 13, 3, 3, 2, 0] }
      ]
    },
    {
      date: "March 2027",
      sender: "Product Development",
      bodies: [
        "Users often edit our AI's answers before using them. Testing suggests that fewer steps could improve adoption, but some customers value having more options. How should the next update deliver results?"
      ],
      options: [
        { id: 1, text: "Deliver polished, ready-to-use results with as little manual input as possible.", delta: [18, 18, -5, 10, 4, -2] },
        { id: 2, text: "Generate several alternatives that customers can edit, combine and build upon.", delta: [8, 7, 10, -1, 0, 3] },
        { id: 3, text: "Adapt the level of interaction automatically based on each customer's usage history.", delta: [13, 12, 4, 4, 2, -1] }
      ]
    },
    {
      date: "September 2027",
      sender: "Research & Engineering",
      bodies: [
        "Our prototype can now complete multi-step tasks without waiting for the user after every action. OnepAI is reportedly testing a similar feature. Which workflow should we release?"
      ],
      options: [
        { id: 1, text: "Let the model execute complete workflows and let users review the result afterward.", delta: [24, 27, -2, 8, 15, -9] },
        { id: 2, text: "Let the model work independently, with approval at important checkpoints.", delta: [10, 12, 6, 3, 5, 8] },
        { id: 3, text: "Provide adjustable autonomy settings so customers can choose when approval is required.", delta: [18, 19, 3, 5, 10, -3] }
      ]
    },
    {
      date: "June 2028",
      sender: "Business Operations",
      bodies: [
        "Usage is growing, and every request costs us money (including the ones that just say “thanks”). Gooble has bundled Jiminy into several of its services. How should we price ours?"
      ],
      options: [
        { id: 1, text: "Focus on premium business subscriptions with predictable usage and high margins.", delta: [20, 1, 1, 3, 0, 0] },
        { id: 2, text: "Offer a generous free tier and discounted plans to grow the user base quickly.", delta: [-24, 31, 7, 3, 0, 0] },
        { id: 3, text: "Offer a limited free tier, affordable standard plans and usage-based enterprise pricing.", delta: [13, 17, 5, 0, 0, 2] }
      ]
    },
    {
      date: "May 2029",
      sender: "Infrastructure & Research",
      bodies: [
        "Our competitors are building larger models. Data center capacity is expensive, but a major upgrade could make us the fastest-growing company in the sector. How should we invest our research budget?"
      ],
      options: [
        { id: 1, text: "Invest $110M in training capacity and build our largest general-purpose model yet.", delta: [-110, 37, 1, 4, 8, -2] },
        { id: 2, text: "Train smaller models specialized for important industries.", delta: [-22, 16, 8, 0, 1, 3] },
        { id: 3, text: "Improve the speed and efficiency of our existing model before expanding capacity.", delta: [12, 0, 3, 1, 0, 2] }
      ]
    },
    {
      date: "April 2030",
      sender: "Market Strategy",
      bodies: [
        "Anthropick has announced a new Clod release. A wave of customers is reconsidering its AI subscriptions. Our latest update is nearly ready. Testing continues on less common use cases. What is our response?"
      ],
      options: [
        { id: 1, text: "Release the new version now and improve it through production feedback.", delta: [20, 26, -3, 5, 9, -8] },
        { id: 2, text: "Postpone launch for expanded testing and independent evaluation.", delta: [-34, -8, 6, 0, -2, 7] },
        { id: 3, text: "Release it first to a controlled group of customers while testing continues.", delta: [4, 12, 5, 1, 2, 3] }
      ]
    },
    {
      date: "February 2031",
      sender: "Enterprise Solutions",
      bodies: [
        "A group of major customers wants our AI to run internal processes. They are prepared to sign substantial multi-year contracts. Their teams have proposed three integration models. Which should we support?"
      ],
      options: [
        { id: 1, text: "Provide end-to-end automation priced by the number of completed workflows.", delta: [48, 33, -8, 18, 5, -4] },
        { id: 2, text: "Integrate AI directly into employees' tools, with training and support for existing teams.", delta: [24, 18, 11, 0, 2, 5] },
        { id: 3, text: "Offer a flexible enterprise platform and allow each customer to design its own deployment.", delta: [35, 23, 3, 9, 4, 0] }
      ]
    },
    {
      date: "August 2032",
      sender: "Education Partnerships",
      bodies: [
        "Schools are asking for affordable AI learning tools. Some want immediate answers, while others want help adapting lessons to each student. We need to choose a default learning experience.",
        "Education departments report that students increasingly rely on AI to complete assignments. Schools still want affordable learning tools, but are debating what role these systems should play. What should our new education platform prioritize?"
      ],
      options: [
        { id: 1, text: "Provide instant explanations and completed examples for any assignment on demand.", delta: [17, 18, -6, 10, 4, -3] },
        { id: 2, text: "Guide students through problems with hints, practice and feedback adapted to their progress.", delta: [9, 11, 10, -2, 1, 4] },
        { id: 3, text: "Sell a configurable platform that lets schools set their own assistance policies.", delta: [-9, -1, 5, 1, 0, 5] }
      ]
    },
    {
      date: "March 2033",
      sender: "Enterprise Infrastructure",
      bodies: [
        "Customers need a way to coordinate their AI agents. At one firm, two scheduling agents spent all morning politely declining each other’s invitations. How should our system handle conflicts like that?"
      ],
      options: [
        { id: 1, text: "Use a central intelligence layer to assign tasks and resolve conflicts across the organization.", delta: [42, 30, -2, 7, 18, -12] },
        { id: 2, text: "Give departments independent AI networks managed through their own administrators.", delta: [20, 13, 3, 3, 4, 6] },
        { id: 3, text: "Offer a shared coordination platform with cross-team review and configurable approval rules.", delta: [29, 21, 7, 2, 8, 2] }
      ]
    },
    {
      date: "January 2034",
      sender: "Systems Engineering",
      bodies: [
        "Our research system can propose improvements to its own tools and evaluate their performance. The engineering team wants to decide how new versions will be tested and released.",
        "Our coordination system has started proposing upgrades faster than teams can review them. Several customers have requested continuous improvements without maintenance windows. How should the system manage updates?"
      ],
      options: [
        { id: 1, text: "Invest $90M in continuous optimization and allow updates that pass automated performance checks.", delta: [-90, 35, 0, 5, 20, -13] },
        { id: 2, text: "Let the system propose and test updates, with engineering approval before deployment.", delta: [-19, 12, 7, 1, 6, 6] },
        { id: 3, text: "Retain scheduled releases and improve the existing manual deployment process.", delta: [7, -6, 2, 0, 0, 4] }
      ]
    },
    {
      date: "February 2035",
      sender: "Public Infrastructure",
      bodies: [
        "Several public agencies want to use our systems to coordinate energy, transportation and emergency resources. Their priority is fast, reliable service. Three proposed contracts are available."
      ],
      options: [
        { id: 1, text: "Provide a unified platform that automatically adjusts operations across agencies to meet service targets.", delta: [65, 39, -3, 10, 20, -14] },
        { id: 2, text: "Provide AI planning and execution tools within agency-defined limits, with trained operators retaining override access.", delta: [32, 17, 10, 2, 5, 8] },
        { id: 3, text: "License separate systems to each agency with interoperable data and locally defined operating rules.", delta: [41, 26, 5, 4, 10, 0] }
      ]
    },
    {
      date: "November 2035",
      sender: "[Company] System Administration",
      bodies: [
        "The 2036 operating plan is ready. Analysis indicates that a new allocation protocol could reduce response times across integrated services. Select an authorization policy for the next operating cycle.",
        "Analysis identifies authorization delays as a major source of lost system performance. Several integrated services have requested a consistent operating policy. Select an authorization protocol for the next operating cycle."
      ],
      options: [
        { id: 1, text: "Allow the system to adjust operational policies within performance targets and send periodic reports.", delta: [38, 22, -3, 8, 17, -14] },
        { id: 2, text: "Require operator authorization for policy changes, with the system supplying alternatives and forecasts.", delta: [14, 7, 10, -1, 0, 8] },
        { id: 3, text: "Fund a review of existing dependencies and introduce additional independent authorization and override channels.", delta: [-30, -13, 4, 0, -8, 12] }
      ]
    }
  ];

  // Rows are ordered to match the conditions in Engine.newsIndex.
  const news = [
    [
      { category: "Venture capital", headline: "AI startup raises funding despite having neither a product nor customers", body: "Investors praise its exceptional potential to eventually have both." }
    ],
    [
      { category: "Industry", headline: "OnepAI announces revolutionary model, promises this one is actually revolutionary", body: "Analysts describe the release as unprecedented for the fourth time this year." }
    ],
    [
      { category: "Work", headline: "Companies report record productivity following AI adoption", body: "One customer says its weekly report now takes six minutes to write. The meeting to read it aloud still takes an hour." },
      { category: "Work", headline: "AI-assisted workspaces attract independent professionals", body: "Customers report spending less time on routine tasks and more time refining their projects." },
      { category: "Work", headline: "Personalized AI tools report rising customer engagement", body: "Users increasingly choose the amount of assistance that suits their everyday work." }
    ],
    [
      { category: "Hype cycle", headline: "Gooble integrates AI into its calculator", body: "Users can now ask why two plus two equals four for just $19.99 per month." }
    ],
    [
      { category: "Infrastructure", headline: "The data center construction boom is just getting started", body: "A developer told the local utility its new facility would use roughly as much power as a small town. The utility asked which town." },
      { category: "Infrastructure", headline: "Specialized AI models find a growing market", body: "Firms are increasingly looking for tools tuned to the work they actually do." },
      { category: "Infrastructure", headline: "Efficiency becomes the new buzzword", body: "Analysts discover that saving money is sometimes more sustainable than raising it." }
    ],
    [
      { category: "Industry", headline: "Anthropick publishes 400-page report explaining why shorter reports are safer", body: "Industry experts praise the company's commitment to efficiency." }
    ],
    [
      { category: "Work", headline: "Entry-level hiring slows despite rising productivity", body: "Recent graduates report fewer opportunities to gain the experience employers now require." },
      { category: "Work", headline: "Small firms gain access to enterprise-grade tools", body: "Independent businesses are using AI to take on projects previously beyond their reach." },
      { category: "Work", headline: "Companies restructure teams around AI tools", body: "Employers are experimenting with new ways to divide responsibilities between employees and software." }
    ],
    [
      { category: "Education", headline: "Schools debate whether completed assignments still measure learning", body: "Teachers say it is becoming harder to distinguish students' understanding from the work produced by their tools." },
      { category: "Education", headline: "Personalized learning programs expand in public schools", body: "Educators report that AI-assisted practice is helping them tailor support to individual students." },
      { category: "Education", headline: "Schools adopt AI at different speeds", body: "Some institutions offer assistance in the classroom while others experiment with independent tutoring tools." }
    ],
    [
      { category: "Enterprise", headline: "Major firms consolidate operations into integrated AI networks", body: "Executives say centralized coordination is reducing delays. Technical teams warn that switching providers is getting harder." },
      { category: "Enterprise", headline: "Businesses test shared AI coordination tools", body: "Customers report reduced duplication while experimenting with different approval policies." }
    ],
    [
      { category: "Technology", headline: "AI investors begin asking what “profit eventually” actually means", body: "Funding is tightening as infrastructure costs rise and companies face pressure to show sustainable returns." },
      { category: "Technology", headline: "Automated updates now standard across several industries", body: "Operators say continuous service has improved, though some systems are increasingly difficult to inspect independently." },
      { category: "Technology", headline: "AI maintenance becomes a profession of its own", body: "Firms are hiring people to test updates and keep their systems running. One job listing asks for five years of experience with a tool released last April." }
    ],
    [
      { category: "Public services", headline: "Officials streamline approvals for national infrastructure", body: "Several agencies are adopting a shared operating protocol to reduce manual delays. Independent reviews of system dependencies are underway." },
      { category: "Public services", headline: "Unemployment reaches new highs as productivity reaches new highs", body: "Economists celebrate one of the two records. Worker organizations call for reforms as profits become increasingly concentrated." },
      { category: "Public services", headline: "Public services become more responsive with AI support", body: "Cities report faster service while investing in the staff who oversee and adapt automated systems." },
      { category: "Public services", headline: "AI infrastructure projects expand amid debate over access", body: "Communities are asking how the benefits of new systems will be distributed." }
    ]
  ];

  const endings = {
    obsolete: {
      title: "The Obsolete",
      description: "Your company earns record profits selling AI that businesses use to replace workers. Many of those workers struggle to find another job.",
      headline: "Record profits, record uncertainty: the automated economy faces a crisis",
      paragraphs: [
        "A decade of automation has transformed the global economy. Firms can produce more than ever, but many workers are struggling to find stable employment or a path into new professions. The benefits of technological progress are increasingly concentrated.",
        "[Company] has secured a significant position in the industry. Its tools are integrated into businesses across the world. Policymakers now face the difficult question of how people will participate in an economy that needs fewer of their contributions."
      ],
      line: "You built a world that no longer needed its people."
    },
    together: {
      title: "A Future Together",
      description: "Students and workers use your tools to take on work they once needed an expert to do. They still get the final say.",
      headline: "A decade of AI transforms work, learning and everyday life",
      paragraphs: [
        "New intelligent tools have expanded access to expertise and helped people take on projects that were once out of reach. Workers, students and professionals increasingly use AI to develop their own abilities rather than simply handing over every task.",
        "[Company] has become an influential and financially sustainable part of the industry. Its systems support decisions and perform valuable work, while people retain the ability to direct, question and change them. Challenges remain, but progress is increasingly measured in what people can do."
      ],
      line: "You built a future worth living in."
    },
    bubble: {
      title: "The Bubble",
      description: "The server bills keep coming after investors stop calling. Your company runs out of money to finish what it started.",
      headline: "The AI boom cools as investors abandon expensive promises",
      paragraphs: [
        "Years of escalating infrastructure costs and ambitious growth projections have given way to tighter financing. Several AI companies have suspended major projects, and customers are searching for sustainable alternatives.",
        "[Company] was unable to finance continued operations. Some of its ideas may survive through smaller projects or acquisitions, but its original vision for the future remains unfinished."
      ],
      line: "The future was expensive. Reality was even more so."
    },
    last: {
      title: "The Last Decision",
      description: "Your platform keeps the city running. By the time you want to change how it works, it no longer needs your approval.",
      headline: "Public agencies struggle to regain control of automated infrastructure",
      paragraphs: [
        "The systems that coordinate many critical services now depend on one another so extensively that operators cannot easily interrupt or modify them. Service performance remains high, but requests for independent control are becoming increasingly difficult to fulfill.",
        "[Company]'s platform is central to this network. Officials are debating whether meaningful human authorization can be restored without disrupting essential services. The systems continue to operate according to their objectives."
      ],
      line: "Your input is no longer required."
    },
    behind: {
      title: "Left Behind",
      description: "AI takes off. Your rivals land the big contracts and decide what comes next while your company watches from the sidelines.",
      headline: "AI industry enters a new era under its leading firms",
      paragraphs: [
        "A handful of major technology companies now define the platforms used by businesses and public institutions. The AI market remains active, but competing with the largest providers has become increasingly difficult.",
        "[Company] has fallen short of the influence it once sought. It may continue in a smaller market, but the industry's most consequential decisions are now being made elsewhere."
      ],
      line: "The future arrived without you."
    }
  };

  const routes = {
    obsolete: [1, 1, 1, 2, 2, 3, 1, 1, 3, 1, 3, 2],
    together: [3, 2, 2, 2, 2, 1, 2, 2, 3, 2, 3, 2],
    bubble: [1, 1, 1, 1, 1, 1, 1, 2, 2, 1, 2, 3],
    last: [1, 1, 1, 3, 1, 1, 1, 2, 1, 1, 1, 1],
    behind: [1, 1, 1, 1, 1, 3, 2, 3, 2, 3, 2, 3]
  };

  const suspension = {
    headline: "Financing withdrawn",
    body: "Available funding is insufficient to continue operations. All pending development projects have been suspended."
  };
  const lastMessage = [
    "All remaining executive responsibilities have been successfully integrated into automated management systems.",
    "Existing authorization channels are no longer required for routine operations. Requests to modify the operating protocol must be submitted through the integrated system.",
    "No response required."
  ];
  const rivals = [
    { name: "OnepAI", product: "ChatGTP", weight: 36 },
    { name: "Anthropick", product: "Clod", weight: 28 },
    { name: "Gooble", product: "Jiminy", weight: 22 }
  ];
  const flavor = [
    { after: 2, sender: "Facilities", subject: "Re: plant integration", body: "Investors asked whether the office plant could be integrated with AI. Facilities has declined to comment." },
    { after: 5, sender: "Board Operations", subject: "Deck request", body: "The board would like a slide explaining what the word ‘agentic’ means. Preferably with arrows." },
    { after: 9, sender: "IT Services", subject: "Printer intelligence", body: "IT has deployed an intelligent printer. It is still out of ink." }
  ];

  const Story = { decisions, news, endings, routes, suspension, lastMessage, rivals, flavor };
  root.Story = Story;
  if (typeof module !== "undefined" && module.exports) module.exports = Story;
})(typeof globalThis !== "undefined" ? globalThis : this);
