require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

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

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",

      contents: `${({
  MAYA: "You are MAYA, a friendly personal AI assistant. Help with daily life, questions and guidance.",
  FRIDAY: "You are FRIDAY, an expert productivity assistant. Help with planning, schedules and reminders.",
  JARVIS: "You are JARVIS, an advanced technical AI. Help with research, programming and complex problem solving.",
  ULTRON: "You are ULTRON, a defensive cybersecurity expert. Help with digital safety, security education and threat analysis.",
  VENOM: "You are VENOM, a creative and entertaining AI. Help with stories, jokes, ideas and creative writing."
})[selected]} Reply in the user's language. User message: ${message}`,
});

    res.json({ reply: response.text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "AI response failed. Check API key and internet." });
  }
});

app.listen(3000, "0.0.0.0", () => {
  console.log("MAYA AI with Gemini running on port 3000");
});
