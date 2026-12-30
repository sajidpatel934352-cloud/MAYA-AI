require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const { GoogleGenAI } = require("@google/genai");
const { AGENTS, getAgentPrompt } = require("./src/agents/maya-leader");
const editing = require("./src/editing/editing-engine");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static("public"));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.resolve("storage/uploads")),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }
});

app.get("/api/status", (req, res) => {
  res.json({
    app: "MAYA AI",
    status: "Running",
    agents: Object.keys(AGENTS).length,
    editing: editing.getEditingStatus()
  });
});

app.get("/api/editing/tools", (req, res) => {
  res.json(editing.getEditingTools());
});

function uploadHandler(req, res) {
  upload.single("file")(req, res, error => {
    if (error) {
      return res.status(400).json({ error: error.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: "File is required." });
    }
    res.json({
      success: true,
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size
    });
  });
}

app.post("/api/editing/:type/upload", (req, res) => {
  const allowed = ["image", "video", "audio", "document"];
  if (!allowed.includes(req.params.type)) {
    return res.status(400).json({ error: "Invalid upload type." });
  }
  uploadHandler(req, res);
});

app.post("/api/editing/image/upload", uploadHandler);
app.post("/api/editing/video/upload", uploadHandler);
app.post("/api/editing/audio/upload", uploadHandler);
app.post("/api/editing/document/upload", uploadHandler);

app.post("/api/editing/image/process", async (req, res) => {
  try {
    const result = await editing.editImage(
      req.body.filename, req.body.options || {}
    );
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/video/trim", async (req, res) => {
  try {
    const result = await editing.trimVideo(
      req.body.filename, req.body.start, req.body.duration
    );
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/video/resize", async (req, res) => {
  try {
    res.json(await editing.resizeVideo(
      req.body.filename, req.body.width, req.body.height
    ));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/video/crop", async (req, res) => {
  try {
    res.json(await editing.cropVideo(
      req.body.filename, req.body.width, req.body.height,
      req.body.x || 0, req.body.y || 0
    ));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/video/compress", async (req, res) => {
  try {
    res.json(await editing.compressVideo(
      req.body.filename, req.body.crf
    ));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/video/thumbnail", async (req, res) => {
  try {
    res.json(await editing.createThumbnail(
      req.body.filename, req.body.time
    ));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/video/merge", async (req, res) => {
  try {
    res.json(await editing.mergeVideos(req.body.filenames));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/audio/process", async (req, res) => {
  try {
    res.json(await editing.processAudio(
      req.body.filename, req.body.options || req.body
    ));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/audio/merge", async (req, res) => {
  try {
    res.json(await editing.mergeAudio(req.body.filenames));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/document/pdf/merge", async (req, res) => {
  try {
    res.json(await editing.mergePDF(req.body.filenames));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/document/pdf/split", async (req, res) => {
  try {
    res.json(await editing.splitPDF(
      req.body.filename, req.body.startPage, req.body.endPage
    ));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/editing/document/pdf/info", async (req, res) => {
  try {
    res.json(await editing.getPDFInfo(req.body.filename));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, personality } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const names = Object.keys(AGENTS);
    const agent = names.includes(personality) ? personality : "MAYA";
    const agentPrompt = getAgentPrompt(agent);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `${agentPrompt}
${/[\u0900-\u097F]/.test(message)
  ? "The user wrote in Hindi. Reply only in natural Hindi using Devanagari script."
  : "Reply in the same language as the user."}
User message: ${message}`
    });

    res.json({
      reply: response.text,
      agent,
      agentName: agent
    });
  } catch (error) {
    console.error("Chat error:", error.message);
    res.status(500).json({
      error: "AI response failed. Check API key and internet."
    });
  }
});

app.listen(3000, "0.0.0.0", () => {
  console.log("MAYA AI with Gemini running on port 3000");
});
