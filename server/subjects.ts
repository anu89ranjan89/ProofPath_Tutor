import { ConceptNode, SubjectTemplate } from "../shared/types.js";

export const SUBJECTS: SubjectTemplate[] = [
  {
    id: "recursion",
    title: "Recursion & Call Stacks",
    category: "Computer Science",
    tagline: "Stop tracing in circles — master base cases, stack frames, and unwinding.",
    estimatedMinutes: 8,
    initialDiagnosticQuestion:
      "Quick diagnostic before we begin: Suppose a recursive function `countdown(n)` prints `n` and calls `countdown(n - 1)` — but we forget the `if (n <= 0) return;` base case. What actually happens in memory, and why does it stop?",
    quickReplies: [
      "It prints forever in an infinite loop using the same memory.",
      "Each call pushes a new stack frame until the call stack overflows.",
      "It stops automatically when n hits 0 because functions return 0.",
    ],
    nodes: [
      {
        id: "base-case",
        title: "1. Base Case & Termination",
        summary: "Why every recursive path must shrink toward a halting condition.",
        prerequisites: [],
        invariants: [
          "Every recursive call must move arguments strictly closer to a base case.",
          "The base case returns a concrete value without making another recursive call.",
          "Without a reachable base case, stack frames accumulate until StackOverflow.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain in plain words (no code jargon) what a base case does and why shrinking inputs matter.",
          transferPrompt:
            "Suppose `mystery(n)` checks `if (n === 1) return 1;` and otherwise calls `mystery(n - 2)`. For what inputs does it work, and when does it crash?",
          flawPrompt:
            "Spot the flaw in this teammate's claim and explain what actually breaks:",
          buggyClaim:
            '"My function has `if (n == 0) return 1;` at the top, so it can never cause a stack overflow regardless of what integer `n` you pass."',
          flawHint: "Think about negative numbers or inputs that step past 0.",
        },
      },
      {
        id: "call-stack",
        title: "2. Stack Frames & Unwinding",
        summary: "How local variables are paused in LIFO frames and resolved on return.",
        prerequisites: ["base-case"],
        invariants: [
          "Each call gets its own independent local variables in a stack frame.",
          "Paused callers wait until the inner call returns before finishing work.",
          "Return values bubble upward in Last-In, First-Out (LIFO) order.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Describe how two calls to the same recursive function keep their local variables from overwriting each other.",
          transferPrompt:
            "If `f(n)` prints `n` AFTER calling `f(n - 1)` (with base case `n === 0`), what order does `f(3)` print and why?",
          flawPrompt: "Find the flaw in this mental model:",
          buggyClaim:
            '"Once `factorial(1)` hits the base case and returns 1, the whole function immediately exits with 1."',
          flawHint: "Who receives the returned `1` from `factorial(1)`?",
        },
      },
      {
        id: "tree-recursion",
        title: "3. Branching Recursion & Overlap",
        summary: "Why naive branching explodes exponentially and how memoization fixes it.",
        prerequisites: ["call-stack"],
        invariants: [
          "Making 2 recursive calls per step creates O(2^n) overlapping subproblems.",
          "Memoization caches solved subproblems so each state is computed once.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain why naive recursive Fibonacci becomes painfully slow around n=45 even though addition is instant.",
          transferPrompt:
            "A staircase problem asks how many ways to climb `n` steps taking 1, 2, or 3 steps at a time. How do you know memoization helps here?",
          flawPrompt: "Spot the subtle flaw in this optimization claim:",
          buggyClaim:
            '"Memoizing `fib(n)` only saves memory; it still takes the same number of recursive calls."',
          flawHint: "Think about whether cached branches ever recurse again.",
        },
      },
    ],
  },
  {
    id: "bayes",
    title: "Bayes' Theorem & Base Rates",
    category: "Probability & Decision Making",
    tagline: "Beat the base-rate fallacy and reason accurately under uncertainty.",
    estimatedMinutes: 7,
    initialDiagnosticQuestion:
      "Diagnostic check: A medical test for a rare condition (affecting 1 in 1,000 people) is 99% accurate (1% false positive rate). You test positive. Roughly how likely is it that you actually have the condition?",
    quickReplies: [
      "99% — the test itself is 99% accurate.",
      "Under 10% — false positives from the healthy 999 drown out the 1 true case.",
      "Around 50% — it is a coin flip either way.",
    ],
    nodes: [
      {
        id: "base-rate",
        title: "1. Base Rates & False Positives",
        summary: "Why rare events produce many false alarms even with accurate tests.",
        prerequisites: [],
        invariants: [
          "Test accuracy alone cannot tell you P(Disease | Positive); you need the prior base rate.",
          "When the healthy population is huge, even a tiny false-positive rate yields many false alarms.",
          "Posterior probability compares true positives against ALL positives (true + false).",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain to a friend why a '99% accurate' test can still be wrong most of the time when a disease is rare.",
          transferPrompt:
            "A spam filter catches 98% of spam and flags 2% of real emails as spam. If only 1% of incoming mail is spam, are most flagged emails actually spam or real?",
          flawPrompt: "Spot the flaw in this security team's reasoning:",
          buggyClaim:
            '"Our facial recognition system has a 0.1% false match rate. Therefore, if it flags someone in an airport of 100,000 travelers, there is a 99.9% chance they are on the watchlist."',
          flawHint: "Calculate 0.1% of 100,000 innocent travelers.",
        },
      },
      {
        id: "bayes-update",
        title: "2. Prior-to-Posterior Updating",
        summary: "Updating beliefs proportionally as new evidence arrives.",
        prerequisites: ["base-rate"],
        invariants: [
          "Posterior odds equal Prior odds multiplied by the Likelihood Ratio.",
          "Evidence updates belief gradually rather than replacing the prior completely.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Describe what 'Prior', 'Likelihood', and 'Posterior' mean using an everyday detective or weather example.",
          transferPrompt:
            "If two independent positive tests come back for a rare condition, why does the second positive test raise your probability much higher than the first?",
          flawPrompt: "Spot the error in this claim:",
          buggyClaim:
            '"If a test is positive once and negative once with the same accuracy, the prior doesn’t matter — you end up back at 50/50."',
          flawHint: "What happens when you multiply prior odds by LR and then by 1/LR?",
        },
      },
    ],
  },
  {
    id: "sql-joins",
    title: "SQL Joins & GROUP BY Logic",
    category: "Data & Databases",
    tagline: "Never inflate totals or filter aggregates in the wrong clause again.",
    estimatedMinutes: 7,
    initialDiagnosticQuestion:
      "Diagnostic check: You have `users` (100 rows) and `orders` (only 40 users have placed orders). You write `SELECT u.name, COUNT(o.id) FROM users u LEFT JOIN orders o ON u.id = o.user_id WHERE o.status = 'paid' GROUP BY u.name;`. How many users appear, and why?",
    quickReplies: [
      "All 100 users appear with 0 for those without paid orders.",
      "Only users with paid orders appear, because WHERE filters out NULL rows after the LEFT JOIN.",
      "It throws a syntax error because COUNT(o.id) needs HAVING.",
    ],
    nodes: [
      {
        id: "left-join-filter",
        title: "1. LEFT JOIN vs WHERE Trap",
        summary: "Why putting right-table filters in WHERE silently turns LEFT JOIN into INNER JOIN.",
        prerequisites: [],
        invariants: [
          "LEFT JOIN preserves unmatched left rows by filling right-table columns with NULL.",
          "A WHERE clause runs AFTER the join and drops rows where right-table columns are NULL.",
          "Conditions on the optional right table belong inside the ON clause to keep unmatched left rows.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain to a junior analyst why filtering the right table in `WHERE` breaks a `LEFT JOIN`.",
          transferPrompt:
            "You want every product in `products` plus its count of reviews from 2026 (showing 0 if none). Where should `r.year = 2026` go, and why?",
          flawPrompt: "Find the bug in this query review comment:",
          buggyClaim:
            '"Always put `o.deleted_at IS NULL` in `WHERE` after a `LEFT JOIN orders o` — otherwise deleted orders stay in the result, and unmatched customers still show up with 0."',
          flawHint: "What is `o.deleted_at` for an unmatched customer?",
        },
      },
      {
        id: "where-vs-having",
        title: "2. Execution Order: WHERE vs HAVING",
        summary: "Row-level filtering before grouping vs aggregate filtering after grouping.",
        prerequisites: ["left-join-filter"],
        invariants: [
          "SQL evaluates FROM/JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT.",
          "WHERE filters individual rows before aggregation; HAVING filters whole groups after aggregation.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain the difference between `WHERE` and `HAVING` using a real-world classroom or sales store analogy.",
          transferPrompt:
            "You want customers who spent over $500 total across ONLY their completed orders (`status = 'completed'`). Which condition goes in `WHERE` and which goes in `HAVING`?",
          flawPrompt: "Spot the flaw in this SQL claim:",
          buggyClaim:
            '"`WHERE` and `HAVING` do the exact same thing; `HAVING` is just an alias people use with `GROUP BY`."',
          flawHint: "Can `WHERE` see `SUM(amount)`, and is `HAVING` as efficient for row filters?",
        },
      },
    ],
  },
  {
    id: "compound-growth",
    title: "Compound Growth & Real Returns",
    category: "Finance & Quantitative Literacy",
    tagline: "Understand compounding, Rule of 72, and why inflation silently eats nominal gains.",
    estimatedMinutes: 6,
    initialDiagnosticQuestion:
      "Diagnostic check: Suppose your savings earn 8% per year, and inflation is 6% per year. Roughly how fast is your actual purchasing power growing, and what happens if an investment drops 50% one year and gains 50% the next?",
    quickReplies: [
      "Purchasing power grows 2%, and -50% then +50% brings you back to 100%.",
      "Purchasing power grows ~1.9%, and -50% then +50% leaves you at 75% of your money.",
      "Purchasing power grows 14%, and -50% then +50% leaves you slightly ahead.",
    ],
    nodes: [
      {
        id: "asymmetric-loss",
        title: "1. Multiplicative vs Additive Percentages",
        summary: "Why -50% followed by +50% is a 25% loss, not break-even.",
        prerequisites: [],
        invariants: [
          "Percentage changes multiply sequentially rather than adding together.",
          "After a percentage drop, the recovery base is smaller, so equal gain % never recovers the drop.",
          "Order of multiplicative returns doesn't change the final product, but volatility drags compound growth.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain without equations why losing 50% and then gaining 50% does NOT get you back to even.",
          transferPrompt:
            "A store raises a ₹1,000 jacket price by 20% before a festival, then offers a '20% discount'. Is the final price ₹1,000, higher, or lower?",
          flawPrompt: "Spot the flaw in this fund pitch:",
          buggyClaim:
            '"Our fund averaged +10% per year (+50% in year 1, -30% in year 2), so over 2 years your ₹100 grew by 20% to ₹120."',
          flawHint: "Multiply 1.50 × 0.70 and compare to 1.20.",
        },
      },
      {
        id: "real-vs-nominal",
        title: "2. Nominal vs Real Purchasing Power",
        summary: "Separating sticker returns from actual goods you can buy.",
        prerequisites: ["asymmetric-loss"],
        invariants: [
          "Real return adjusts nominal return by dividing by (1 + inflation).",
          "Fees and inflation compound against you every single year.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain the difference between 'having more rupees/dollars' and 'having more purchasing power'.",
          transferPrompt:
            "If an account pays 5% interest while inflation is 7%, are you safer keeping money there for 10 years, or losing purchasing power?",
          flawPrompt: "Spot the flaw in this retirement claim:",
          buggyClaim:
            '"If prices double in 12 years and my fixed pension stays ₹40,000/month, at least I didn’t lose any money."',
          flawHint: "What can ₹40,000 buy after prices double?",
        },
      },
    ],
  },
  {
    id: "gradient-descent",
    title: "Gradient Descent & Learning Rates",
    category: "AI & Machine Learning",
    tagline: "Feel how neural networks learn — and why learning rate makes them converge or explode.",
    estimatedMinutes: 7,
    initialDiagnosticQuestion:
      "Diagnostic check: Imagine training a model down a smooth U-shaped error valley. You think 'bigger steps train faster,' so you crank the learning rate η way up. What actually happens to the error?",
    quickReplies: [
      "It hits the bottom much faster and stays there accurately.",
      "It overshoots across the valley and bounces higher until loss diverges!",
      "It gets stuck halfway up the slope and stops moving.",
    ],
    nodes: [
      {
        id: "step-size",
        title: "1. Slope Direction & Overshooting",
        summary: "Why step size η multiplies the gradient — and when big steps explode.",
        prerequisites: [],
        invariants: [
          "Gradient descent moves opposite the slope: w_new = w_old - η × slope.",
          "Near steep slopes, a large learning rate η overshoots past the minimum to higher loss.",
          "Too small an η converges safely but wastes thousands of compute steps.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain using an everyday walking-in-fog analogy why taking giant leaps down a canyon can make you climb HIGHER instead of reaching the bottom.",
          transferPrompt:
            "Your training loss drops cleanly for 5 epochs, then suddenly jumps to `NaN` / infinity. What single hyperparameter should you lower first, and why?",
          flawPrompt: "Spot the flaw in this ML engineer's claim:",
          buggyClaim:
            '"If my gradient is pointing toward the minimum, any positive learning rate η will eventually get me closer to the minimum."',
          flawHint: "What happens if your step lands farther up the opposite wall than where you started?",
        },
      },
      {
        id: "saddle-momentum",
        title: "2. Plateaus, Saddle Points & Momentum",
        summary: "Why flat regions stall plain descent and how velocity carries through.",
        prerequisites: ["step-size"],
        invariants: [
          "When the slope approaches zero on a plateau or saddle point, plain steps shrink to zero.",
          "Momentum accumulates past gradients like a heavy rolling ball to cross flat valleys.",
        ],
        proofChallenge: {
          feynmanPrompt:
            "Explain why a heavy rolling ball escapes a flat plateau better than a memoryless hiker taking tiny local steps.",
          transferPrompt:
            "In a narrow ravine (steep side walls, gentle downhill floor), why does momentum damp side-to-side zigzagging while accelerating downhill?",
          flawPrompt: "Find the flaw in this optimizer claim:",
          buggyClaim:
            '"Zero gradient always means we found the global minimum loss."',
          flawHint: "Think about flat plateaus, local minima, and saddle points.",
        },
      },
    ],
  },
];

export function buildCustomSubject(topic: string): SubjectTemplate {
  const clean = topic.trim() || "Custom Concept";
  return {
    id: "custom",
    title: clean,
    category: "Custom Topic",
    tagline: `Adaptive diagnostic & mastery proof path for ${clean}.`,
    estimatedMinutes: 8,
    initialDiagnosticQuestion: `Let's pinpoint where you are with **${clean}** right now: in 1–2 sentences, how do you think ${clean} works at its core, or where do you usually get stuck?`,
    quickReplies: [
      `I know the name ${clean}, but I get confused about why it works that way.`,
      `I can follow examples of ${clean}, but struggle on new problems.`,
      `I'm starting from scratch — explain it with an everyday analogy.`,
    ],
    nodes: [
      {
        id: "core-mechanism",
        title: `1. Core Intuition of ${clean}`,
        summary: `Pinpointing your mental model and core cause-and-effect in ${clean}.`,
        prerequisites: [],
        invariants: [
          `Identify the core mechanism driving ${clean}.`,
          `Distinguish surface terminology from actual cause-and-effect.`,
          `Avoid the most common beginner misconception in ${clean}.`,
        ],
        proofChallenge: {
          feynmanPrompt: `Explain ${clean} in your own words as if teaching a curious 12-year-old — no textbook buzzwords.`,
          transferPrompt: `Describe a brand-new real-world situation where ${clean} applies and predict what changes if one key input doubles or fails.`,
          flawPrompt: `Spot the flaw in this plausible-sounding statement about ${clean}:`,
          buggyClaim: `"${clean} always behaves identically regardless of boundary conditions, constraints, or edge cases."`,
          flawHint: "Ask what assumption or boundary condition breaks down first.",
        },
      },
      {
        id: "applied-transfer",
        title: `2. Edge Cases & Transfer in ${clean}`,
        summary: `Applying ${clean} to unseen problems and catching subtle flaws.`,
        prerequisites: ["core-mechanism"],
        invariants: [
          `Apply ${clean} accurately in a novel scenario.`,
          `Identify boundary conditions where naive rules fail.`,
        ],
        proofChallenge: {
          feynmanPrompt: `What is the #1 mistake learners make when applying ${clean}, and how do you guard against it?`,
          transferPrompt: `Walk through how you would debug or verify a result involving ${clean} without guessing.`,
          flawPrompt: "Identify what's missing in this overconfident claim:",
          buggyClaim: `"Once you memorize the formula or definition of ${clean}, you don't need to check underlying assumptions."`,
          flawHint: "Consider what happens when assumptions are violated.",
        },
      },
    ],
  };
}

export function createInitialNodes(template: SubjectTemplate): ConceptNode[] {
  return template.nodes.map((node, index) => ({
    ...node,
    status: index === 0 ? "diagnosing" : "locked",
    masteryScore: 0,
    baselineScore: null,
    diagnosedMisconception: null,
  }));
}
