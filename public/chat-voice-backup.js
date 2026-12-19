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

// Microphone button
const mic = document.createElement("button");
mic.type = "button";
mic.textContent = "🎤";
mic.title = "बोलकर मैसेज भेजें";
mic.style.cssText = "font-size:22px;padding:10px;border-radius:12px;cursor:pointer;";
form.appendChild(mic);

function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "msg " + type;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

// Send message to AI
form.addEventListener("submit", async e => {
  e.preventDefault();

  const value = input.value.trim();
  if (!value) return;

  addMessage(value, "user");
  input.value = "";

  const loading = addMessage(selected + " जवाब तैयार कर रहा है...", "bot");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: value,
        personality: selected
      })
    });

    const data = await response.json();
    loading.textContent = data.reply || data.error ||
"जवाब नहीं मिला।";

    if (data.reply && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(data.reply);
      speech.lang = "hi-IN";
      speech.rate = 1;
      window.speechSynthesis.speak(speech);
    }
  } catch (error) {
    loading.textContent = "कनेक्शन में समस्या है।";
  }
});

// Direct microphone to send
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let listening = false;mic.addEventListener("click", () => {
  if (!SpeechRecognition) {
    alert("इस ब्राउज़र में Voice Recognition उपलब्ध नहीं है। Chrome इस्तेमाल करें।");
    return;
  }

  if (listening) return;

  const recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  listening = true;
  mic.textContent = "🔴";
  input.placeholder = "सुन रहा हूँ... बोलिए";

  recognition.onresult = event => {
input.value = event.results[0][0].transcript;
  };

  recognition.onerror = event => {
    addMessage("माइक में समस्या: " + event.error, "bot");
  };

  recognition.onend = () => {
    listening = false;
    mic.textContent = "🎤";
    input.placeholder = "अपना मैसेज लिखें...";

    if (input.value.trim()) {
      form.requestSubmit();
    }
  };

  recognition.start();
});
