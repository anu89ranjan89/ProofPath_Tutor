import {
  ConceptNode,
  LanguageCode,
  LearnerLevel,
  LearningSession,
  ReframeMode,
} from "../shared/types.js";

export interface StructuredTutorDecision {
  reply: string;
  stageTag: "diagnostic" | "misconception_found" | "scaffolding" | "ready_for_proof";
  detectedMisconception?: {
    id: string;
    label: string;
    explanation: string;
  } | null;
  misconceptionResolved?: boolean;
  masteryDelta: number;
  readyForProof: boolean;
  quickReplies: string[];
}

export interface StructuredProofDecision {
  feynmanScore: number;
  transferScore: number;
  flawDetectionScore: number;
  invariantsHit: string[];
  missingGaps: string[];
  feedback: string;
}

const LEVEL_FLAVOR: Record<LearnerLevel, string> = {
  intuitive: "everyday analogy",
  practical: "step-by-step trace",
  rigorous: "first-principles invariant",
};

function langWrap(lang: LanguageCode, en: string, hi: string, hinglish: string, ta: string, es: string): string {
  switch (lang) {
    case "hi":
      return hi;
    case "hinglish":
      return hinglish;
    case "ta":
      return ta;
    case "es":
      return es;
    default:
      return en;
  }
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s%]/gu, " ").replace(/\s+/g, " ").trim();
}

function hasAny(text: string, keywords: string[]): boolean {
  const norm = normalize(text);
  return keywords.some((kw) => norm.includes(kw.toLowerCase()));
}

export function runDemoTutorTurn(
  session: LearningSession,
  learnerMessage: string,
  activeNode: ConceptNode,
  reframeMode?: ReframeMode
): StructuredTutorDecision {
  const msg = normalize(learnerMessage);
  const lang = session.language;
  const level = session.level;
  const levelTag = LEVEL_FLAVOR[level];
  const isFirstTurnOnNode =
    activeNode.status === "diagnosing" && activeNode.baselineScore === null;

  if (reframeMode) {
    const modePrefix: Record<ReframeMode, string> = {
      analogy: langWrap(
        lang,
        `Let's re-frame **${activeNode.title}** with an **Everyday Analogy**:`,
        `**${activeNode.title}** को एक रोज़मर्रा के उदाहरण (Analogy) से समझते हैं:`,
        `Chalo **${activeNode.title}** ko ek **Everyday Analogy** se samajhte hain:`,
        `**${activeNode.title}**-ஐ ஒரு அன்றாட உதாரணத்துடன் பார்ப்போம்:`,
        `Reenfoquemos **${activeNode.title}** con una **Analogía Cotidiana**:`
      ),
      trace: langWrap(
        lang,
        `Let's trace **${activeNode.title}** **Step-by-Step** with concrete state:`,
        `आइए **${activeNode.title}** को **Step-by-Step** trace करें:`,
        `Chalo **${activeNode.title}** ko **Step-by-Step Trace** se dekhte hain:`,
        `**${activeNode.title}**-ஐ **படிப்படியாக (Trace)** பார்ப்போம்:`,
        `Tracemos **${activeNode.title}** **Paso a Paso**:`
      ),
      first_principles: langWrap(
        lang,
        `Let's strip **${activeNode.title}** down to **First Principles**:`,
        `आइए **${activeNode.title}** को **मूल सिद्धांत (First Principles)** से समझें:`,
        `Chalo **${activeNode.title}** ko **First Principles** se todte hain:`,
        `**${activeNode.title}**-ஐ **அடிப்படை விதியிலிருந்து** பார்ப்போம்:`,
        `Reduzcamos **${activeNode.title}** a **Primeros Principios**:`
      ),
    };

    const modeBody: Record<ReframeMode, string> = {
      analogy: `Imagine a strict checkpoint: **${activeNode.invariants[0]}**. Whenever someone rushes past it, the whole chain collapses downstream.`,
      trace: `Step 1 → Check **${activeNode.invariants[0]}**.\nStep 2 → Verify **${activeNode.invariants[1] ?? activeNode.invariants[0]}**.\nIf Step 1 fails, Step 2 inherits broken state.`,
      first_principles: `By definition, **${activeNode.invariants[0]}**. ${activeNode.invariants[1] ? `Therefore: **${activeNode.invariants[1]}**.` : ""} Everything else is just a consequence of this constraint.`,
    };

    return {
      reply: `${modePrefix[reframeMode]}\n\n${modeBody[reframeMode]}\n\nIn one sentence, how does this change what you'd check first?`,
      stageTag: "scaffolding",
      masteryDelta: 12,
      readyForProof: false,
      quickReplies: [
        `First check: ${activeNode.invariants[0]}`,
        "Got it! Ready for the Mastery Proof Gate.",
      ],
    };
  }

  // Subject-specific sharp diagnostic & Socratic branching
  if (session.subjectId === "recursion" && activeNode.id === "base-case") {
    const mentionsInfiniteLoop = hasAny(msg, ["infinite loop", "forever", "same memory", "stops automatically", "returns 0"]);
    const mentionsStack = hasAny(msg, ["stack frame", "stack overflow", "overflow", "call stack", "memory fills", "crash", "limit"]);

    if (isFirstTurnOnNode && mentionsInfiniteLoop && !mentionsStack) {
      return {
        reply: langWrap(
          lang,
          `Aha — I found the exact misconception! Many learners think recursion is just a loop reusing one variable. In reality (${levelTag}): **each recursive call opens a brand-new stack frame** in memory, like stacking dinner plates that can't be removed until the top one finishes. Without a reachable base case, the stack hits its height limit and crashes with **StackOverflow**.\n\nQuick check before we unlock the Mastery Proof: if \`countdown(3)\` has base case \`if (n === 0) return;\`, what happens if someone calls \`countdown(-2)\`?`,
          `मिल गया कि अटक कहाँ रहे हैं! कई लोग सोचते हैं कि recursion एक सामान्य loop की तरह एक ही memory का उपयोग करता है। असल में (${levelTag}): **हर recursive call एक नया stack frame बनाता है** — जैसे एक के ऊपर एक प्लेटें रखना। बिना base case के stack भर जाता है और **StackOverflow** crash होता है।\n\nआगे बढ़ने से पहले छोटा सा सवाल: अगर base case \`if (n === 0) return;\` है और कोई \`countdown(-2)\` call करे, तो क्या होगा?`,
          `Pakda gaya exact misconception! Bahut log sochte hain recursion bas ek normal loop hai jo same memory reuse karta hai. Sach mein (${levelTag}): **har recursive call apna naya stack frame push karta hai** — bilkul plates stack karne jaisa. Agar reachable base case na ho toh stack bhar jaata hai aur **StackOverflow** crash hota hai!\n\nEk quick check: agar base case \`if (n === 0) return;\` ho aur koi \`countdown(-2)\` call kare, toh kya hoga?`,
          `சரியான குழப்பத்தைக் கண்டுபிடித்துவிட்டோம்! பலரும் recursion என்பது ஒரே memory-ஐ பயன்படுத்தும் loop என நினைக்கிறார்கள். உண்மையில் (${levelTag}): **ஒவ்வொரு recursive call-உம் புதிய stack frame-ஐ உருவாக்கும்**. Base case இல்லையென்றால் StackOverflow ஏற்படும்.\n\nசிறு சோதனை: \`if (n === 0) return;\` இருக்கும்போது \`countdown(-2)\` அழைத்தால் என்ன நடக்கும்?`,
          `¡Encontré exactamente dónde está la confusión! Muchos piensan que la recursión reutiliza la misma memoria como un bucle normal. En realidad (${levelTag}): **cada llamada abre un nuevo marco en la pila (stack frame)**. Sin un caso base alcanzable, la pila se llena y ocurre un **StackOverflow**.\n\nComprobación rápida: si el caso base es \`if (n === 0) return;\`, ¿qué pasa si llamas a \`countdown(-2)\`?`
        ),
        stageTag: "misconception_found",
        detectedMisconception: {
          id: "recursion-as-flat-loop",
          label: "Confused recursion with a flat loop (missed stack frames)",
          explanation:
            "Thought missing base case loops in-place or auto-stops at 0 instead of overflowing the call stack.",
        },
        masteryDelta: 25,
        readyForProof: false,
        quickReplies: [
          "It skips 0 forever (-2, -3, -4...) and overflows the stack!",
          "It stops at 0 because negative numbers become positive.",
        ],
      };
    }

    if (
      activeNode.status === "stuck" ||
      activeNode.status === "scaffolding" ||
      (isFirstTurnOnNode && mentionsStack)
    ) {
      const understoodNegativeTrap = hasAny(msg, [
        "skip",
        "overflow",
        "negative",
        "never reaches",
        "stack",
        "never hits 0",
        "forever",
        "crash",
        "-3",
        "smaller",
      ]);

      if (understoodNegativeTrap || (isFirstTurnOnNode && mentionsStack)) {
        return {
          reply: langWrap(
            lang,
            `Spot on! Every call must move strictly **closer** to the base case — \`n <= 0\` catches negatives, whereas \`n === 0\` skips right past them into a StackOverflow.\n\nYou've nailed the core mental model for **${activeNode.title}**. Ready to **prove** you actually learned it in the 3-step Mastery Proof Gate?`,
            `बिल्कुल सही! हर call को base case की ओर बढ़ना चाहिए — \`n <= 0\` negative numbers को भी रोकता है। अब आप **Mastery Proof Gate** में अपनी समझ साबित करने के लिए तैयार हैं!`,
            `Bilkul sahi! Har recursive call ko base case ke kareeb aana zaroori hai — \`n <= 0\` negative values ko bhi safely rokta hai.\n\nAapne core model pakad liya hai! Ab **Mastery Proof Gate** khol kar prove karein ki concept pakka ho gaya.`,
            `மிகச் சரி! ஒவ்வொரு அழைப்பும் base case-ஐ நோக்கி நகர வேண்டும். இப்போது **Mastery Proof Gate**-இல் உங்கள் புரிதலை நிரூபிக்கலாம்!`,
            `¡Exacto! Cada llamada debe acercarse al caso base. Ya dominas el modelo mental: abre el **Mastery Proof Gate** para demostrarlo.`
          ),
          stageTag: "ready_for_proof",
          misconceptionResolved: Boolean(activeNode.diagnosedMisconception),
          masteryDelta: isFirstTurnOnNode ? 65 : 40,
          readyForProof: true,
          quickReplies: ["Open Mastery Proof Gate now"],
        };
      }
    }
  }

  if (session.subjectId === "bayes" && activeNode.id === "base-rate") {
    const fellForBaseRateFallacy = hasAny(msg, ["99", "50", "coin flip", "test itself"]);
    const gotBaseRate = hasAny(msg, ["false positive", "10", "rare", "999", "drown", "1 in 11", "about 9"]);

    if (isFirstTurnOnNode && fellForBaseRateFallacy && !gotBaseRate) {
      return {
        reply: langWrap(
          lang,
          `Classic **Base-Rate Fallacy** spotted! That's the #1 trap even doctors fall into. Let's trace 1,000 people (${levelTag}):\n- **1** person actually has the condition → tests positive (1 true positive).\n- **999** healthy people → 1% false positive rate means **~10 healthy people** ALSO test positive!\n\nOut of **11 positive tests**, only **1** is truly sick (~9%)!\n\nQuick check: if a disease is 10× more common (10 in 1,000), does your chance after a positive test go up or stay 9%?`,
          `यहीं सबसे बड़ी **Base-Rate Fallacy** पकड़ी गई! 1,000 लोगों में 1 बीमार है (1 सही positive) और 999 स्वस्थ लोगों में 1% (~10 लोग) गलत positive आते हैं। यानी 11 में से सिर्फ 1 (~9%) असली मरीज़ है!\n\nछोटा सवाल: अगर बीमारी 10 गुना ज़्यादा आम हो (1,000 में 10), तो positive test के बाद संभावना बढ़ेगी या 9% ही रहेगी?`,
          `Yahi hai classic **Base-Rate Fallacy**! 1,000 logon mein sirf 1 bimaar hai (1 true positive), aur 999 healthy logon ka 1% (~10 log) false positive aate hain. Matlab 11 positive mein sirf 1 (~9%) asli case hai!\n\nQuick check: agar disease 10x common ho (10 in 1,000), toh positive test ke baad probability badhegi ya 9% hi rahegi?`,
          `இதுவே **Base-Rate Fallacy**! 1,000 பேரில் 1 நோயாளி, ஆனால் 999 ஆரோக்கியமானவர்களில் 1% (~10 பேர்) தவறாக positive வருவார்கள். அதனால் 11-இல் 1 (~9%) மட்டுமே உண்மை!\n\nசிறு கேள்வி: நோய் 10 மடங்கு அதிகமாக இருந்தால், வாய்ப்பு கூடுமா?`,
          `¡Clásica **Falacia de Tasa Base**! De 1,000 personas, 1 está enferma (1 positivo real), pero el 1% de 999 sanas (~10 personas) también dan falso positivo. ¡Solo 1 de 11 (~9%) está realmente enferma!\n\nComprobación: si la enfermedad fuera 10 veces más común, ¿sube la probabilidad?`
        ),
        stageTag: "misconception_found",
        detectedMisconception: {
          id: "base-rate-neglect",
          label: "Base-rate neglect (confusing P(Pos|Disease) with P(Disease|Pos))",
          explanation: "Equated test accuracy (99%) with posterior probability without weighting healthy population false positives.",
        },
        masteryDelta: 25,
        readyForProof: false,
        quickReplies: [
          "It goes way up (~50%) because there are 10 true positives vs ~10 false positives!",
          "It stays 9% because test accuracy didn't change.",
        ],
      };
    }

    if (gotBaseRate || hasAny(msg, ["goes up", "higher", "50", "more true", "10 true", "increase", "badhegi"])) {
      return {
        reply: langWrap(
          lang,
          `Exactly! With 10 true positives and ~10 false positives, a positive test jumps from ~9% to ~50% — **prior prevalence** shapes every test result.\n\nYou're ready for the **Mastery Proof Gate** to lock this in!`,
          `सटीक! 10 सही और ~10 गलत positives से संभावना ~9% से सीधे ~50% हो जाती है। अब **Mastery Proof Gate** में इसे साबित करें!`,
          `Bilkul accurate! 10 true positives aur ~10 false positives ke saath probability ~9% se ~50% ho jaati hai. Ab **Mastery Proof Gate** open karke prove karein!`,
          `மிகச் சரி! 10 உண்மை மற்றும் ~10 தவறான positive எனும்போது வாய்ப்பு ~50% ஆகிறது. இப்போது **Mastery Proof Gate**-ஐ முயற்சிக்கவும்!`,
          `¡Exacto! Con 10 verdaderos positivos y ~10 falsos positivos, sube a ~50%. ¡Abre el **Mastery Proof Gate** para demostrarlo!`
        ),
        stageTag: "ready_for_proof",
        misconceptionResolved: Boolean(activeNode.diagnosedMisconception),
        masteryDelta: isFirstTurnOnNode ? 65 : 40,
        readyForProof: true,
        quickReplies: ["Open Mastery Proof Gate now"],
      };
    }
  }

  if (session.subjectId === "sql-joins" && activeNode.id === "left-join-filter") {
    const fellForLeftJoinTrap = hasAny(msg, ["all 100", "syntax error", "having", "0 for those"]);
    const gotLeftJoinTrap = hasAny(msg, ["only users", "filters out null", "inner join", "where runs after", "null", "40"]);

    if (isFirstTurnOnNode && fellForLeftJoinTrap && !gotLeftJoinTrap) {
      return {
        reply: langWrap(
          lang,
          `Found the exact SQL bug! When you do \`LEFT JOIN orders o\`, the 60 users with no orders get \`o.status = NULL\`. Then \`WHERE o.status = 'paid'\` runs **after** the join, sees \`NULL = 'paid'\` (not true!), and **deletes all 60 unmatched users** — silently turning your \`LEFT JOIN\` into an \`INNER JOIN\`.\n\nWhere should \`o.status = 'paid'\` go so all 100 users remain?`,
          `यही असली SQL bug है! \`LEFT JOIN\` के बाद बिना order वाले 60 users के लिए \`o.status\` NULL होता है। फिर \`WHERE o.status = 'paid'\` उन 60 rows को हटा देता है!\n\nसवाल: सभी 100 users को रखने के लिए \`o.status = 'paid'\` कहाँ लिखना चाहिए?`,
          `Exact SQL bug pakda gaya! \`LEFT JOIN\` ke baad bina order wale 60 users ka \`o.status\` NULL hota hai. Phir \`WHERE o.status = 'paid'\` un sabko uda deta hai — aur \`LEFT JOIN\` silently \`INNER JOIN\` ban jaata hai!\n\nQuick check: all 100 users rakhne ke liye \`o.status = 'paid'\` kahan likhna chahiye?`,
          `சரியான SQL தவறு கண்டுபிடிக்கப்பட்டது! \`LEFT JOIN\`-க்குப் பிறகு \`WHERE\` NULL வரிசைகளை நீக்கிவிடும்.\n\n100 பயனர்களையும் தக்கவைக்க \`o.status = 'paid'\` எங்கே எழுத வேண்டும்?`,
          `¡Error SQL detectado! Tras el \`LEFT JOIN\`, los usuarios sin pedidos tienen \`o.status = NULL\`, y el \`WHERE\` los elimina después.\n\n¿Dónde debería ir \`o.status = 'paid'\` para conservar los 100 usuarios?`
        ),
        stageTag: "misconception_found",
        detectedMisconception: {
          id: "where-kills-left-join",
          label: "Assumed WHERE preserves unmatched LEFT JOIN NULL rows",
          explanation: "WHERE executes after JOIN and discards NULL-padded rows unless the filter is placed inside ON.",
        },
        masteryDelta: 25,
        readyForProof: false,
        quickReplies: [
          "Move `o.status = 'paid'` into the `ON` clause of the LEFT JOIN!",
          "Use HAVING o.status = 'paid' instead.",
        ],
      };
    }

    if (gotLeftJoinTrap || hasAny(msg, ["on clause", "inside on", "in on", "join on", "and o.status"])) {
      return {
        reply: langWrap(
          lang,
          `Nailed it! Putting \`AND o.status = 'paid'\` inside the \`ON\` clause filters orders *before* matching, so all 100 users survive with \`0\` paid orders when unmatched.\n\nReady to unlock the **Mastery Proof Gate**!`,
          `बिल्कुल सही! \`ON\` clause में condition रखने से सभी 100 users सुरक्षित रहते हैं। अब **Mastery Proof Gate** में साबित करें!`,
          `Bilkul sahi! \`ON\` clause mein filter rakhne se matching se pehle filter hota hai aur all 100 users safe rehte hain. Ab **Mastery Proof Gate** open karein!`,
          `மிகச் சரி! \`ON\` clause-இல் வைப்பதால் அனைத்து 100 பயனர்களும் இருப்பார்கள். இப்போது **Mastery Proof Gate**-ஐ முயற்சிக்கவும்!`,
          `¡Exacto! Ponerlo en el \`ON\` filtra antes de emparejar y mantiene los 100 usuarios. ¡Listo para el **Mastery Proof Gate**!`
        ),
        stageTag: "ready_for_proof",
        misconceptionResolved: Boolean(activeNode.diagnosedMisconception),
        masteryDelta: isFirstTurnOnNode ? 65 : 40,
        readyForProof: true,
        quickReplies: ["Open Mastery Proof Gate now"],
      };
    }
  }

  if (session.subjectId === "compound-growth" && activeNode.id === "asymmetric-loss") {
    const fellForAdditive = hasAny(msg, ["100%", "back to", "14%", "2%"]);
    const gotMultiplicative = hasAny(msg, ["75%", "1.9%", "0.75", "smaller base", "multiply"]);

    if (isFirstTurnOnNode && fellForAdditive && !gotMultiplicative) {
      return {
        reply: langWrap(
          lang,
          `Spotted the **Additive Percentage Trap**! Percentages multiply, they don't add:\n- Start with **100**. Drop 50% → **50**.\n- Now gain 50% of **50** (not 100!) → **+25** → you end at **75** (a 25% loss!).\n\nQuick check: if a stock falls **20%** today, does a **20%** gain tomorrow bring it back to 100%, or less?`,
          `यही है **Additive Percentage Trap**! 100 से 50% गिरने पर 50 बचता है, और 50 का 50% बढ़ने पर 75 मिलता है (25% नुकसान)! अगर कोई शेयर आज 20% गिरे और कल 20% बढ़े, तो क्या वह 100% पर वापस आएगा?`,
          `Yahi hai **Additive Percentage Trap**! 100 se 50% gire toh 50 bacha, aur 50 ka 50% badhe toh sirf 75 bana (25% loss!).\n\nQuick check: agar ek stock aaj 20% gire aur kal 20% badhe, toh kya woh 100% par wapas aayega ya kam rahega?`,
          `இதே **Additive Percentage Trap**! 100-இல் 50% குறைந்தால் 50; 50-இல் 50% கூடினால் 75 மட்டுமே! நாளை 20% உயர்ந்தால் 100% வருமா?`,
          `¡Trampa de porcentajes aditivos! De 100, bajar 50% da 50; subir 50% sobre 50 da 75. Si cae 20% y sube 20%, ¿vuelve a 100%?`
        ),
        stageTag: "misconception_found",
        detectedMisconception: {
          id: "additive-percentages",
          label: "Added percentage changes instead of multiplying factors",
          explanation: "Treated -50% and +50% as cancelling to 0% instead of 0.5 × 1.5 = 0.75.",
        },
        masteryDelta: 25,
        readyForProof: false,
        quickReplies: [
          "Less! 0.8 × 1.2 = 0.96 (96%), because the +20% applies to a smaller base.",
          "Back to 100% because -20 and +20 cancel out.",
        ],
      };
    }

    if (gotMultiplicative || hasAny(msg, ["less", "96", "0.96", "smaller", "kam"])) {
      return {
        reply: langWrap(
          lang,
          `Exact! \`0.8 × 1.2 = 0.96\` — you're at **96%** because the rebound multiplies a shrunk base. Now let's verify this in the **Mastery Proof Gate**!`,
          `बिल्कुल सही! \`0.8 × 1.2 = 0.96\` (96%)। अब **Mastery Proof Gate** में अपनी समझ प्रमाणित करें!`,
          `Bilkul sahi! \`0.8 × 1.2 = 0.96\` (96%)! Ab **Mastery Proof Gate** open karke proof complete karein!`,
          `மிகச் சரி! \`0.8 × 1.2 = 0.96\` (96%). இப்போது **Mastery Proof Gate**-ஐத் திறக்கவும்!`,
          `¡Exacto! \`0.8 × 1.2 = 0.96\` (96%). ¡Ya puedes completar el **Mastery Proof Gate**!`
        ),
        stageTag: "ready_for_proof",
        misconceptionResolved: Boolean(activeNode.diagnosedMisconception),
        masteryDelta: isFirstTurnOnNode ? 65 : 40,
        readyForProof: true,
        quickReplies: ["Open Mastery Proof Gate now"],
      };
    }
  }

  if (session.subjectId === "gradient-descent" && activeNode.id === "step-size") {
    const fellForBigStep = hasAny(msg, ["faster", "stays there", "stuck halfway"]);
    const gotOvershoot = hasAny(msg, ["overshoot", "bounce", "diverge", "higher", "nan", "explode"]);

    if (isFirstTurnOnNode && fellForBigStep && !gotOvershoot) {
      return {
        reply: langWrap(
          lang,
          `Classic **Overshooting Misconception**! Because \`step = -η × slope\`, cranking up \`η\` doesn't stop at the valley floor — you **leap clear across the canyon** onto an even steeper opposite wall, causing the error to bounce higher and explode!\n\nTry the **Loss Valley Lab** on the right (set η = 1.15 vs η = 0.25), then answer: why does a smaller step reach the bottom when a huge step diverges?`,
          `यही है **Overshooting Misconception**! \`step = -η × slope\` में अगर \`η\` बहुत बड़ा हो, तो मॉडल घाटी के तले पर रुकने के बजाय **दूसरी दीवार पर छलांग लगा देता है** और error बढ़ने लगता है!\n\nदाईं ओर **Loss Valley Lab** में η = 1.15 बनाम 0.25 आज़माएँ और बताएँ: बड़ा step diverge क्यों होता है?`,
          `Pakda gaya **Overshooting Misconception**! \`step = -η × slope\` mein agar \`η\` bahut bada ho toh model bottom par rukne ki jagah **doosri side wall par kood jaata hai** aur error explode hota hai!\n\nRight side ke **Loss Valley Lab** mein η = 1.15 vs 0.25 try karo, aur batao: chhota step converge kyun karta hai?`,
          `இதுவே **Overshooting தவறு**! \`η\` மிகப் பெரியதாக இருந்தால், பள்ளத்தின் அடிப்பகுதியில் நிற்காமல் எதிர்ப் பக்கத்தில் உயரே குதித்துவிடும்!\n\nவலதுபுற **Loss Valley Lab**-இல் பரிசோதித்துச் சொல்லுங்கள்: சிறிய η ஏன் பாதுகாப்பானது?`,
          `¡Clásico error de **Sobreimpulso (Overshooting)**! Si \`η\` es demasiado grande, el paso salta al lado opuesto más alto del valle y la pérdida diverge.\n\nPrueba el **Laboratorio** a la derecha y dime: ¿por qué un paso menor sí converge?`
        ),
        stageTag: "misconception_found",
        detectedMisconception: {
          id: "overshoot-illusion",
          label: "Assumed larger learning rate always converges faster",
          explanation: "Ignored that step size scales with slope and can jump past the minimum onto steeper opposite walls.",
        },
        masteryDelta: 25,
        readyForProof: false,
        quickReplies: [
          "Because when step > valley width, each bounce lands higher up the opposite slope!",
          "Because big steps hit zero slope instantly.",
        ],
      };
    }

    if (gotOvershoot || hasAny(msg, ["lands higher", "opposite", "smaller step", "valley", "stable"])) {
      return {
        reply: langWrap(
          lang,
          `Spot on! When \`η\` is bounded relative to curvature, each step shrinks as the slope flattens near the bottom — converging smoothly instead of slingshotting across the valley. Ready for the **Mastery Proof Gate**!`,
          `बिल्कुल सही! उचित \`η\` के साथ तल के पास slope कम होने पर कदम छोटे होते जाते हैं। अब **Mastery Proof Gate** में साबित करें!`,
          `Bilkul accurate! Sahi \`η\` ke saath bottom ke paas slope kam hoti hai aur steps smoothly shrink hote hain. Ab **Mastery Proof Gate** open karein!`,
          `மிகச் சரி! சரியான \`η\` உடன் சரிவு குறையும்போது படிகள் சுருங்கி அடிப்பகுதியை அடையும். இப்போது **Mastery Proof Gate**-ஐ முயற்சிக்கவும்!`,
          `¡Exacto! Con un \`η\` adecuado, los pasos se encogen cerca del mínimo y convergen sin rebotar. ¡Abre el **Mastery Proof Gate**!`
        ),
        stageTag: "ready_for_proof",
        misconceptionResolved: Boolean(activeNode.diagnosedMisconception),
        masteryDelta: isFirstTurnOnNode ? 65 : 40,
        readyForProof: true,
        quickReplies: ["Open Mastery Proof Gate now"],
      };
    }
  }

  // Adaptive Socratic progression for subsequent nodes & custom topics
  const wordCount = msg.split(" ").filter(Boolean).length;

  if (isFirstTurnOnNode) {
    if (wordCount < 6 || hasAny(msg, ["confused", "scratch", "dont know", "don't know", "not sure", "stuck", "help"])) {
      return {
        reply: langWrap(
          lang,
          `Great — pinpointing that early saves hours of busywork. Let's build **${activeNode.title}** using a **${levelTag}**:\n\nCore rule: **${activeNode.invariants[0]}**\n${activeNode.invariants[1] ? `And remember: **${activeNode.invariants[1]}**\n` : ""}\nIn your own words, why would breaking that first rule cause things to go wrong?`,
          `बहुत बढ़िया — शुरुआत में ही अटकने की जगह पकड़ लेना ज़रूरी है। आइए **${activeNode.title}** समझें:\n\nमुख्य नियम: **${activeNode.invariants[0]}**\n\nअपने शब्दों में बताइए, अगर यह नियम टूट जाए तो क्या गड़बड़ होगी?`,
          `Badhiya — starting mein hi gap pakad lena sabse smart hai! Chalo **${activeNode.title}** ko **${levelTag}** se samajhte hain:\n\nCore rule: **${activeNode.invariants[0]}**\n\nApne words mein batao: agar yeh rule toot jaaye toh kya gadbad hogi?`,
          `சரி, **${activeNode.title}**-ஐ இப்போது எளிமையாகப் பார்ப்போம்:\n\nமுக்கிய விதி: **${activeNode.invariants[0]}**\n\nஉங்கள் சொந்த வார்த்தைகளில், இந்த விதி மீறப்பட்டால் என்ன நடக்கும்?`,
          `Perfecto — detectar la brecha al inicio ahorra horas. Veamos **${activeNode.title}**:\n\nRegla clave: **${activeNode.invariants[0]}**\n\nCon tus propias palabras, ¿qué falla si se rompe esa regla?`
        ),
        stageTag: "misconception_found",
        detectedMisconception: {
          id: `${activeNode.id}-gap`,
          label: `Foundational uncertainty on ${activeNode.title}`,
          explanation: "Learner signaled uncertainty or partial mental model at initial diagnostic.",
        },
        masteryDelta: 25,
        readyForProof: false,
        quickReplies: [
          `Because without "${activeNode.invariants[0]}", the output or state becomes wrong or unstable.`,
          "Can you give me one concrete example first?",
        ],
      };
    }

    return {
      reply: langWrap(
        lang,
        `Solid intuition! Let's sharpen one critical edge before testing mastery on **${activeNode.title}**:\n\n- **Invariant 1:** ${activeNode.invariants[0]}\n${activeNode.invariants[1] ? `- **Invariant 2:** ${activeNode.invariants[1]}\n` : ""}\nCan you connect how these two ideas work together in one quick sentence?`,
        `अच्छी समझ है! **${activeNode.title}** को पक्का करने के लिए एक छोटा check:\n- ${activeNode.invariants[0]}\n${activeNode.invariants[1] ? `- ${activeNode.invariants[1]}\n` : ""}\nएक वाक्य में बताइए ये दोनों कैसे जुड़े हैं?`,
        `Solid start! **${activeNode.title}** ko lock karne ke liye ek chhota check:\n- ${activeNode.invariants[0]}\n${activeNode.invariants[1] ? `- ${activeNode.invariants[1]}\n` : ""}\nEk line mein batao yeh dono kaise connect hote hain?`,
        `நல்ல புரிதல்! **${activeNode.title}**-இல் இந்த முக்கிய விதிகளை இணைத்து ஒரு வரியில் சொல்ல முடியுமா?`,
        `¡Buen comienzo! Conecta en una frase cómo se relacionan estas dos ideas clave de **${activeNode.title}**.`
      ),
      stageTag: "scaffolding",
      masteryDelta: 35,
      readyForProof: false,
      quickReplies: [
        `They work together so the mechanism stays valid even on edge cases.`,
        "Ready to test myself in the Proof Gate!",
      ],
    };
  }

  // Subsequent turn: check if they asked for another example vs answered with reasoning
  if (hasAny(msg, ["example", "again", "still confused", "explain more", "don't get"])) {
    return {
      reply: langWrap(
        lang,
        `No rush — we keep going until it clicks! Here is a concrete breakdown for **${activeNode.title}**:\n\nThink of it as a strict contract: **${activeNode.invariants[0]}**. Whenever people run into bugs here, it's because they assumed the shortcut works without checking **${activeNode.invariants[1] ?? activeNode.invariants[0]}**.\n\nTry summarizing that contract in 1 short sentence.`,
        `कोई जल्दी नहीं — जब तक समझ न आए हम रुकेंगे! मुख्य बात: **${activeNode.invariants[0]}**। इसे अपने शब्दों में 1 वाक्य में बताइए।`,
        `Koi jaldi nahi — jab tak click na ho tab tak chalenge! Simple contract: **${activeNode.invariants[0]}**. Isse 1 short sentence mein summarize karo!`,
        `அவசரமில்லை — புரியும் வரை தொடர்வோம்! முக்கிய விதி: **${activeNode.invariants[0]}**. இதை 1 வரியில் சுருக்கமாகச் சொல்லுங்கள்.`,
        `Sin prisa — seguimos hasta que haga clic. Regla clave: **${activeNode.invariants[0]}**. Resúmelo en una frase corta.`
      ),
      stageTag: "scaffolding",
      masteryDelta: 15,
      readyForProof: false,
      quickReplies: [
        `The key rule is that ${activeNode.invariants[0].toLowerCase()}`,
      ],
    };
  }

  return {
    reply: langWrap(
      lang,
      `You've got the causal chain clear for **${activeNode.title}**! Now let's **prove** you actually learned it (no passive checkboxes) — open the **Mastery Proof Gate** to complete Teach-Back, Transfer, and Spot-the-Flaw.`,
      `बहुत बढ़िया! **${activeNode.title}** की समझ साफ़ हो चुकी है। अब **Mastery Proof Gate** में अपने ज्ञान का प्रमाण दें!`,
      `Awesome! **${activeNode.title}** ka causal logic clear ho gaya hai. Ab **Mastery Proof Gate** open karke Teach-Back, Transfer aur Spot-the-Flaw pass karein!`,
      `அருமை! **${activeNode.title}** தெளிவாகிவிட்டது. இப்போது **Mastery Proof Gate**-இல் நிரூபிக்கவும்!`,
      `¡Excelente! Ya tienes clara la cadena causal de **${activeNode.title}**. Abre el **Mastery Proof Gate** para demostrarlo.`
    ),
    stageTag: "ready_for_proof",
    misconceptionResolved: Boolean(activeNode.diagnosedMisconception),
    masteryDelta: 35,
    readyForProof: true,
    quickReplies: ["Open Mastery Proof Gate now"],
  };
}

function scoreExplanationDepth(answer: string, keywordHints: string[]): number {
  const norm = normalize(answer);
  if (!norm || norm.length < 18) return 20;

  const words = norm.split(" ").filter(Boolean);
  if (words.length < 5) return 30;

  // Penalize low-effort filler responses
  if (hasAny(norm, ["idk", "dont know", "i don't know", "no idea", "whatever", "test", "asdf"])) {
    return 25;
  }

  let score = 55;
  if (words.length >= 12) score += 15;
  if (words.length >= 22) score += 10;

  // Causal reasoning markers ("because", "so", "when", "since", "therefore", "kyunki", "isliye")
  if (
    hasAny(norm, [
      "because",
      "so that",
      "therefore",
      "which means",
      "otherwise",
      "if",
      "when",
      "until",
      "kyunki",
      "isliye",
      "porque",
      "क्योंकि",
      "ஏனெனில்",
    ])
  ) {
    score += 12;
  }

  const hits = keywordHints.filter((kw) => norm.includes(kw)).length;
  score += Math.min(18, hits * 6);

  return Math.min(98, score);
}

export function runDemoProofEvaluation(
  node: ConceptNode,
  feynmanAnswer: string,
  transferAnswer: string,
  flawAnswer: string,
  language: LanguageCode
): StructuredProofDecision {
  const invariantTokens = node.invariants
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);

  const feynmanScore = scoreExplanationDepth(feynmanAnswer, invariantTokens);
  const transferScore = scoreExplanationDepth(transferAnswer, [
    ...invariantTokens,
    "never",
    "always",
    "only",
    "all",
    "odd",
    "even",
    "negative",
    "null",
    "base",
    "smaller",
    "spam",
    "where",
    "having",
    "on",
  ]);
  const flawScore = scoreExplanationDepth(flawAnswer, [
    "wrong",
    "false",
    "break",
    "fail",
    "miss",
    "negative",
    "null",
    "ignore",
    "base",
    "drop",
    "multiply",
    "cached",
    "caller",
    "stack",
    "galat",
    "error",
  ]);

  const combined = `${feynmanAnswer} ${transferAnswer} ${flawAnswer}`.toLowerCase();
  const invariantsHit = node.invariants.filter((inv) => {
    const words = inv
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);
    const matched = words.filter((w) => combined.includes(w));
    return matched.length >= 1 || (feynmanScore >= 75 && transferScore >= 75);
  });

  const missingGaps: string[] = [];
  if (feynmanScore < 72) {
    missingGaps.push("Teach-Back needs a clearer cause-and-effect explanation in your own words (not just a short phrase).");
  }
  if (transferScore < 72) {
    missingGaps.push("Transfer Challenge needs you to apply the rule to the specific new numbers/case asked.");
  }
  if (flawScore < 72) {
    missingGaps.push(`Spot-the-Flaw needs you to pinpoint exactly what breaks (${node.proofChallenge.flawHint}).`);
  }

  const passed =
    feynmanScore >= 72 && transferScore >= 72 && flawScore >= 72;

  const feedback = passed
    ? langWrap(
        language,
        `Mastery Proven! You explained the core mechanism cleanly, transferred it to an unseen scenario, and caught the subtle flaw without guessing.`,
        `Mastery प्रमाणित! आपने मूल सिद्धांत को अपने शब्दों में समझाया, नए उदाहरण पर लागू किया और छिपी हुई गलती भी पकड़ ली।`,
        `Mastery Proven! Aapne core concept khud ke words mein explain kiya, naye case par apply kiya, aur subtle bug bhi pakad liya!`,
        `தேர்ச்சி நிரூபிக்கப்பட்டது! உங்கள் சொந்த விளக்கம், புதிய சூழல் பயன்பாடு மற்றும் தவறைக் கண்டறிதல் அனைத்தும் சிறப்பு.`,
        `¡Dominio comprobado! Explicaste el mecanismo con claridad, lo aplicaste a un caso nuevo y detectaste el fallo.`
      )
    : langWrap(
        language,
        `Not quite proven yet — don't worry, real mastery takes precision. Strengthen the flagged gap(s) below and resubmit!`,
        `अभी पूरी तरह प्रमाणित नहीं हुआ — नीचे दिए गए बिंदुओं को थोड़ा और स्पष्ट करके फिर से प्रयास करें!`,
        `Abhi thoda gap baaki hai — neeche diye points ko clear karke dubara submit karo!`,
        `இன்னும் முழுமையாக நிரூபிக்கப்படவில்லை — கீழே உள்ள இடைவெளிகளைச் சரிசெய்து மீண்டும் சமர்ப்பிக்கவும்!`,
        `Aún falta un poco — refuerza los puntos señalados abajo y vuelve a enviarlo.`
      );

  return {
    feynmanScore,
    transferScore,
    flawDetectionScore: flawScore,
    invariantsHit: invariantsHit.length > 0 ? invariantsHit : passed ? node.invariants : [],
    missingGaps,
    feedback,
  };
}
