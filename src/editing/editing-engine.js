const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");
const { PDFDocument } = require("pdf-lib");

const execFileAsync = promisify(execFile);
const UPLOAD_DIR = path.resolve("storage/uploads");
const OUTPUT_DIR = path.resolve("storage/edited");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function safeMediaPath(filename, folder = UPLOAD_DIR) {
  if (!filename || typeof filename !== "string") {
    throw new Error("Filename required.");
  }
  if (filename !== path.basename(filename) || filename.includes("..")) {
    throw new Error("Invalid filename.");
  }
  const base = path.resolve(folder);
  const full = path.resolve(base, filename);
  if (!full.startsWith(base + path.sep)) {
    throw new Error("Invalid file path.");
  }
  if (!fs.existsSync(full)) throw new Error("File not found.");
  return full;
}

function outputName(filename, suffix = "edited") {
  const ext = path.extname(filename);
  const name = path.basename(filename, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${name}-${suffix}-${Date.now()}${ext}`;
}

async function runFFmpeg(args) {
  try {
    const { stdout, stderr } = await execFileAsync(
      "ffmpeg",
      ["-y", "-hide_banner", ...args],
      { maxBuffer: 10 * 1024 * 1024 }
    );
    return { success: true, stdout, stderr };
  } catch (error) {
    throw new Error(error.stderr || error.message);
  }
}

async function getVideoInfo(filename) {
  const input = safeMediaPath(filename);
  const { stdout } = await execFileAsync("ffprobe", [
    "-v", "error", "-show_format", "-show_streams",
    "-of", "json", input
  ]);
  return JSON.parse(stdout);
}

async function trimVideo(filename, start, duration) {
  if (!Number.isFinite(Number(start)) ||
      !Number.isFinite(Number(duration)) ||
      Number(start) < 0 || Number(duration) <= 0) {
    throw new Error("Invalid trim timing.");
  }
  const input = safeMediaPath(filename);
  const output = outputName(filename, "trimmed");
  await runFFmpeg(["-ss", String(start), "-i", input,
    "-t", String(duration), "-c", "copy",
    path.join(OUTPUT_DIR, output)]);
  return { success: true, filename: output };
}

async function resizeVideo(filename, width, height) {
  width = Number(width);
  height = Number(height);
  if (![width, height].every(n => Number.isInteger(n) && n > 0 && n <= 4096)) {
    throw new Error("Invalid video dimensions.");
  }
  const input = safeMediaPath(filename);
  const output = outputName(filename, "resized");
  await runFFmpeg(["-i", input, "-vf",
    `scale=${width}:${height}`, "-c:a", "copy",
    path.join(OUTPUT_DIR, output)]);
  return { success: true, filename: output };
}

async function compressVideo(filename, crf = 28) {
  crf = Number(crf);
  if (!Number.isInteger(crf) || crf < 18 || crf > 40) {
    throw new Error("CRF must be between 18 and 40.");
  }
  const input = safeMediaPath(filename);
  const output = outputName(filename, "compressed");
  await runFFmpeg(["-i", input, "-vcodec", "libx264",
    "-crf", String(crf), "-preset", "veryfast",
    "-c:a", "aac", path.join(OUTPUT_DIR, output)]);
  return { success: true, filename: output };
}

async function cropVideo(filename, width, height, x = 0, y = 0) {
  const values = [width, height, x, y].map(Number);
  if (!values.every(Number.isFinite) ||
      values[0] <= 0 || values[1] <= 0 ||
      values.some(n => n < 0)) {
    throw new Error("Invalid crop dimensions.");
  }
  const input = safeMediaPath(filename);
  const output = outputName(filename, "cropped");
  await runFFmpeg(["-i", input, "-vf",
    `crop=${values.join(":")}`, "-c:a", "copy",
    path.join(OUTPUT_DIR, output)]);
  return { success: true, filename: output };
}

async function createThumbnail(filename, time = 1) {
  time = Number(time);
  if (!Number.isFinite(time) || time < 0) {
    throw new Error("Invalid thumbnail time.");
  }
  const input = safeMediaPath(filename);
  const output = `${path.basename(filename, path.extname(filename))}-thumbnail-${Date.now()}.jpg`;
  await runFFmpeg(["-ss", String(time), "-i", input,
    "-frames:v", "1", path.join(OUTPUT_DIR, output)]);
  return { success: true, filename: output };
}

async function mergeVideos(filenames) {
  if (!Array.isArray(filenames) || filenames.length < 2) {
    throw new Error("At least two videos required.");
  }
  const inputs = filenames.map(name => safeMediaPath(name));
  const listFile = path.join(OUTPUT_DIR, `concat-${Date.now()}.txt`);
  const escape = value => value.replace(/'/g, "'\\''");
  fs.writeFileSync(listFile,
    inputs.map(file => `file '${escape(file)}'`).join("\n"));
  const output = `merged-video-${Date.now()}.mp4`;
  try {
    await runFFmpeg(["-f", "concat", "-safe", "0",
      "-i", listFile, "-c", "copy", path.join(OUTPUT_DIR, output)]);
  } finally {
    fs.unlinkSync(listFile);
  }
  return { success: true, filename: output };
}

async function editImage(filename, options = {}) {
  const input = safeMediaPath(filename);
  const ext = path.extname(filename).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
    throw new Error("Unsupported image format.");
  }

  const filters = [];
  const number = (value, label, min, max) => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < min || n > max) {
      throw new Error(`Invalid ${label}.`);
    }
    return n;
  };

  if (options.width || options.height) {
    const w = options.width ? number(options.width, "width", 1, 4096) : -1;
    const h = options.height ? number(options.height, "height", 1, 4096) : -1;
    filters.push(`scale=${w}:${h}`);
  }
  if (options.crop) {
    const c = options.crop;
    const w = number(c.width, "crop width", 1, 10000);
    const h = number(c.height, "crop height", 1, 10000);
    const x = number(c.x || 0, "crop x", 0, 10000);
    const y = number(c.y || 0, "crop y", 0, 10000);
    filters.push(`crop=${w}:${h}:${x}:${y}`);
  }
  if (options.grayscale) filters.push("hue=s=0");
  if (options.brightness !== undefined) {
    const b = number(options.brightness, "brightness", -1, 1);
    filters.push(`eq=brightness=${b}`);
  }
  if (options.contrast !== undefined) {
    const c = number(options.contrast, "contrast", 0, 3);
    filters.push(`eq=contrast=${c}`);
  }
  if (options.blur) {
    const b = number(options.blur, "blur", 1, 20);
    filters.push(`boxblur=${b}`);
  }
  if (options.sharpen) filters.push("unsharp=5:5:1.0:5:5:0.0");

  if (options.rotate === 90) filters.push("transpose=1");
  if (options.rotate === 180) filters.push("hflip,vflip");
  if (options.rotate === 270) filters.push("transpose=2");

  if (options.rotate && ![90, 180, 270].includes(Number(options.rotate))) {
    throw new Error("Rotation must be 90, 180 or 270.");
  }

  const output = outputName(filename, "edited");
  const args = ["-i", input];
  if (filters.length) args.push("-vf", filters.join(","));
  args.push(path.join(OUTPUT_DIR, output));
  await runFFmpeg(args);
  return { success: true, filename: output };
}

async function processAudio(filename, options = {}) {
  const input = safeMediaPath(filename);
  const filters = [];
  if (options.noiseReduction) filters.push("afftdn");
  if (options.voiceEnhancement) filters.push("equalizer=f=2500:t=q:w=1:g=3");
  if (options.volume !== undefined) {
    const volume = Number(options.volume);
    if (!Number.isFinite(volume) || volume < 0 || volume > 5) {
      throw new Error("Invalid audio volume.");
    }
    filters.push(`volume=${volume}`);
  }

  const output = outputName(filename, "audio-edited");
  const args = ["-i", input];
  if (options.start !== undefined) {
    const start = Number(options.start);
    if (!Number.isFinite(start) || start < 0) throw new Error("Invalid start.");
    args.push("-ss", String(start));
  }
  if (options.duration !== undefined) {
    const duration = Number(options.duration);
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("Invalid duration.");
    }
    args.push("-t", String(duration));
  }
  if (filters.length) args.push("-af", filters.join(","));
  args.push(path.join(OUTPUT_DIR, output));
  await runFFmpeg(args);
  return { success: true, filename: output };
}

async function mergeAudio(filenames) {
  if (!Array.isArray(filenames) || filenames.length < 2) {
    throw new Error("At least two audio files required.");
  }
  const inputs = filenames.map(name => safeMediaPath(name));
  const output = `merged-audio-${Date.now()}.mp3`;
  const args = [];
  inputs.forEach(file => args.push("-i", file));
  const streams = inputs.map((_, i) => `[${i}:a]`).join("");
  args.push("-filter_complex",
    `${streams}concat=n=${inputs.length}:v=0:a=1[out]`,
    "-map", "[out]", path.join(OUTPUT_DIR, output));
  await runFFmpeg(args);
  return { success: true, filename: output };
}

async function mergePDF(filenames) {
  if (!Array.isArray(filenames) || filenames.length < 2) {
    throw new Error("At least two PDF files required.");
  }
  const merged = await PDFDocument.create();
  for (const filename of filenames) {
    const file = safeMediaPath(filename);
    const pdf = await PDFDocument.load(fs.readFileSync(file));
    const pages = await merged.copyPages(pdf, pdf.getPageIndices());
    pages.forEach(page => merged.addPage(page));
  }
  const output = `merged-pdf-${Date.now()}.pdf`;
  fs.writeFileSync(path.join(OUTPUT_DIR, output), await merged.save());
  return { success: true, filename: output };
}

async function splitPDF(filename, startPage = 1, endPage) {
  const input = safeMediaPath(filename);
  const pdf = await PDFDocument.load(fs.readFileSync(input));
  const total = pdf.getPageCount();
  startPage = Number(startPage);
  endPage = endPage === undefined ? total : Number(endPage);
  if (!Number.isInteger(startPage) || !Number.isInteger(endPage) ||
      startPage < 1 || endPage < startPage || endPage > total) {
    throw new Error("Invalid PDF page range.");
  }
  const result = await PDFDocument.create();
  const indices = Array.from(
    { length: endPage - startPage + 1 },
    (_, i) => startPage - 1 + i
  );
  const pages = await result.copyPages(pdf, indices);
  pages.forEach(page => result.addPage(page));
  const output = outputName(filename, "split").replace(/\.pdf$/i, ".pdf");
  fs.writeFileSync(path.join(OUTPUT_DIR, output), await result.save());
  return { success: true, filename: output, pages: indices.length };
}

async function getPDFInfo(filename) {
  const input = safeMediaPath(filename);
  const pdf = await PDFDocument.load(fs.readFileSync(input));
  return { pages: pdf.getPageCount(), title: pdf.getTitle() || "" };
}

const EDITING_TOOLS = {
  video: ["trim", "crop", "merge", "resize", "compress", "thumbnail"],
  image: ["crop", "resize", "rotate", "grayscale", "brightness", "contrast", "blur", "sharpen"],
  audio: ["trim", "merge", "noise-reduction", "voice-enhancement", "volume"],
  document: ["pdf-merge", "pdf-split", "pdf-info"]
};

function getEditingTools() {
  return {
    agent: "EDITING AI",
    categories: Object.keys(EDITING_TOOLS),
    totalTools: Object.values(EDITING_TOOLS).flat().length,
    status: "TOOL_REGISTRY_READY",
    execution: "FFMPEG_AND_PDF_ENGINE",
    tools: EDITING_TOOLS
  };
}

function getEditingStatus() {
  return {
    status: "READY",
    ffmpeg: "available",
    imageEngine: "FFmpeg",
    pdfEngine: "pdf-lib"
  };
}

module.exports = {
  EDITING_TOOLS,
  getEditingTools,
  getEditingStatus,
  safeMediaPath,
  runFFmpeg,
  getVideoInfo,
  trimVideo,
  resizeVideo,
  compressVideo,
  cropVideo,
  createThumbnail,
  mergeVideos,
  editImage,
  processAudio,
  mergeAudio,
  mergePDF,
  splitPDF,
  getPDFInfo
};
