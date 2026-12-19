let selected = "MAYA";

document.querySelectorAll(".person").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".person").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selected = btn.dataset.name;
  });
});

const form = document.getElementById("form");
const input = document.getElementById("message");
const chat = document.getElementById("chat");

function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "msg " + type;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

form.addEventListener("submit", async e => {
  e.preventDefault();

  const value = input.value.trim();
  if (!value) return;

  addMessage(value, "user");
  input.value = "";

  const loading = addMessage("MAYA जवाब तैयार कर रही है...", "bot");

  try {const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: value,
        personality: selected
      })
    });

    const data = await response.json();
    loading.textContent = data.reply || data.error || "जवाब नहीं मिला।";

    if (data.reply && window.speechSynthesis) {
      const speech = new SpeechSynthesisUtterance(data.reply);
      speech.lang = "hi-IN";
      window.speechSynthesis.speak(speech);
    }
  } catch (error) {
    loading.textContent = "कनेक्शन में समस्या है।";
  }
});

// Voice Input
const mic = document.createElement("button");
mic.type = "button";
mic.textContent = "🎤 बोलकर पूछें";
form.appendChild(mic);const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (Recognition) {
  const recognition = new Recognition();
  recognition.lang = "hi-IN";

  mic.addEventListener("click", () => recognition.start());

  recognition.onresult = event => {
    input.value = event.results[0][0].transcript;
  };
} else {
  mic.disabled = true;
  mic.textContent = "Voice उपलब्ध नहीं";
}
