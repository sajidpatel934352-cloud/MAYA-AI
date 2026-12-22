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

    const names = ["MAYA", "FRIDAY", "JARVIS", "ULTRON", "VENOM", "HACKING", "TRADER", "SKILL", "PROJECT", "LEGAL"];
    const selected = names.includes(personality) ? personality : "MAYA";
    const agent = selected;
    const agentPrompt = getAgentPrompt(agent);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",

      contents: `${agentPrompt}
${/[\u0900-\u097F]/.test(message) ? "The user wrote in Hindi. Reply only in natural Hindi using Devanagari script. Never switch to another language." : "Reply in the same language as the user."}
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
