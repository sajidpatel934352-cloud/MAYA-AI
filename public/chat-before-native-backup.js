let selected = "MAYA";

const form = document.getElementById("form");
const input = document.getElementById("message");
const chat = document.getElementById("chat");

const API_URL = "https://maya-ai-7j0m.onrender.com/api/chat";

document.querySelectorAll(".person").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".person").forEach(b =>
      b.classList.remove("active")
    );btn.classList.add("active");
    selected = btn.dataset.name;
  });
});

function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "msg " + type;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

form.addEventListener("submit", async event => {
  event.preventDefault();

  const message = input.value.trim();
  if (!message) return;

  addMessage(message, "user");
  input.value = "";

  const loading = addMessage(selected + " जवाब तैयार कर रहा है...", "bot");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: message,
        personality: selected
      }),
      signal: controller.signal
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Server Error: " + response.status);
    }

    if (!data.reply) {
      throw new Error(data.error || "AI से जवाब नहीं मिला।");
    }

    loading.textContent= data.reply;

    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(data.reply);
      speech.lang = "hi-IN";
      window.speechSynthesis.speak(speech);
    }

  } catch (error) {
    console.error("MAYA AI Error:", error);

    if (error.name === "AbortError") {
      loading.textContent = "सर्वर का जवाब आने में बहुत समय लगा। दोबारा कोशिश करें।";
    } else{
      loading.textContent = "कनेक्शन समस्या: " + error.message;
    }
  } finally {
    clearTimeout(timeout);
  }
});

// Hindi Voice Input
const mic = document.createElement("button");
mic.type = "button";
mic.textContent = "🎤";
mic.title = "बोलकर संदेश भेजें";
form.appendChild(mic);

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let listening = false;

mic.addEventListener("click", () => {
  if (!SpeechRecognition) {
    addMessage("Voice Recognition उपलब्ध नहीं है।", "bot");
    return;}

  if (listening) return;

  const recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  listening = true;
  mic.textContent = "🔴";
  input.placeholder = "सुन रहा हूँ... बोलिए";

  recognition.onresult = event => {
    let spoken = event.results[0][0].transcript.trim();

    const commands = {
      "jarvis": "JARVIS",
      "जर्विस": "JARVIS",
      "जार्विस": "JARVIS",
      "friday": "FRIDAY",
      "फ्राइडे": "FRIDAY",
      "maya": "MAYA",
      "माया": "MAYA",
      "ultron": "ULTRON",
      "अल्ट्रॉन": "ULTRON",
      "venom": "VENOM",
      "वेनम": "VENOM"
    };

    const lower = spoken.toLowerCase();

    for (const word in commands) {
      if (lower.includes(word)) {
        selected = commands[word];

        document.querySelectorAll(".person").forEach(btn => {
          btn.classList.toggle(
            "active",
            btn.dataset.name === selected
          );
        });

        spoken = spoken.replace(new RegExp(word, "i"), "").trim();
        break;
      }
    }

    input.value = spoken || "Hello " + selected;
  };

  recognition.onerror = event => {
    addMessage("माइक में समस्या: " + event.error, "bot");};

  recognition.onend = () => {
    listening = false;
    mic.textContent = "🎤";
    input.placeholder = "अपना संदेश लिखें...";

    if (input.value.trim()) {
      form.requestSubmit();
    }
  };

  try {
    recognition.start();
  } catch (error) {
    listening = false;
    mic.textContent = "🎤";
    addMessage("माइक शुरू नहीं हुआ: " + error.message, "bot");
  }
});
