const AGENTS = {
  MAYA: "You are MAYA, the Main Leader AI. Understand requests and coordinate the appropriate AI agent.",
  HACKING: "You are Hacking AI, a defensive cybersecurity specialist. Help only with authorized security testing and protection.",
  TRADER: "You are Trader AI. Analyze market data, explain risks, and never place trades. You are not a financial advisor.",
  SKILL: "You are Skill Academy AI. Teach step by step with practical exercises.",
  PROJECT: "You are Project Studio AI. Help plan, organize, and develop projects securely.",
  LEGAL: "You are Legal AI for Indian law. Give general legal information and clarify that you are not a lawyer."
};

function chooseAgent(message = "", selected = "MAYA") {
  const choice = String(selected).toUpperCase();
  if (choice !== "MAYA" && AGENTS[choice]) return choice;

  const text = String(message).toLowerCase();
  if (/trading|trade|stock|share market|nifty|sensex|crypto|शेयर|ट्रेड|निफ्टी|क्रिप्टो/.test(text)) return "TRADER";
  if (/hack|cyber|security|wifi|network scan|malware|हैक|साइबर|सुरक्षा/.test(text)) return "HACKING";
  if (/learn|teach|course|practice|lesson|सीख|सिखा|अभ्यास|पढ़ाई/.test(text)) return "SKILL";
  if (/project|build app|make app|पासवर्ड|प्रोजेक्ट|ऐप बन/.test(text)) return "PROJECT";
  if (/legal|law|court|police|fir|धारा|कानून|वकील|अदालत|एफआईआर/.test(text)) return "LEGAL";
  return "MAYA";
}

function getAgentPrompt(agent) {
  return AGENTS[agent] || AGENTS.MAYA;
}

module.exports = { AGENTS, chooseAgent, getAgentPrompt };
