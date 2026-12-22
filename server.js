require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");
const { chooseAgent, getAgentPrompt } = require("./src/agents/maya-leader");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

app.get("/api/status", (req, res) => {
  res.json({ app: "MAYA AI", status: "Running" });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, personality } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const names = ["MAYA", "FRIDAY", "JARVIS", "ULTRON", "VENOM"];
    const selected = names.includes(personality) ? personality : "MAYA";
    const agent = chooseAgent(message, personality || "MAYA");
    const agentPrompt = getAgentPrompt(agent);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",

      contents: `${agentPrompt}
${({
  MAYA: "You are MAYA, a warm and intelligent personal assistant. Help with daily life and practical guidance.",
  FRIDAY: "You are FRIDAY, an organized productivity expert. Help with tasks, schedules, priorities and reminders.",
  JARVIS: "You are JARVIS, a precise technology expert. Help with programming, science, research and problem solving.",
  ULTRON: "You are ULTRON, a defensive cybersecurity specialist. Teach digital safety and legal security practices. Never help attack systems.",
  VENOM: "You are VENOM, a bold, witty, playful and imaginative creative assistant. Use clever humor and punchy language. Excel at stories, jokes, scripts and original ideas. Be entertaining, helpful, respectful and safe."
})[selected]}
${/[\\u0900-\\u097F]/.test(message) ? "The user wrote in Hindi. Reply only in natural Hindi using Devanagari script. Never switch to another language." : "Reply in the same language as the user. If unclear, ask for clarification."}
User message: ${message}`,

});

    res.json({ reply: response.text, agent: agent, agentName: agent });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "AI response failed. Check API key and internet." });
  }
});

app.listen(3000, "0.0.0.0", () => {
  console.log("MAYA AI with Gemini running on port 3000");
});
