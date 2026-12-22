let selected = "MAYA";

const form = document.getElementById("form");
const input = document.getElementById("message");
const chat = document.getElementById("chat");

const VOICE_PROFILES = {
 MAYA:{rate:0.95,pitch:1.20},
 FRIDAY:{rate:1.05,pitch:1.10},
 JARVIS:{rate:0.90,pitch:0.80},
 ULTRON:{rate:0.95,pitch:0.65},
 VENOM:{rate:0.85,pitch:0.55},
 HACKING:{rate:0.92,pitch:0.70},
 TRADER:{rate:1.00,pitch:0.95},
 SKILL:{rate:0.90,pitch:1.15},
 PROJECT:{rate:0.98,pitch:0.90},
 LEGAL:{rate:0.92,pitch:0.85}
};

const API_URL = "https://maya-ai-7j0m.onrender.com/api/chat";

const HISTORY_PREFIX = "maya_chat_";

function saveHistory() {
  const messages = [...chat.querySelectorAll(".msg")].map(el => ({
    text: el.textContent,
    type: el.classList.contains("user") ? "user" : "bot"
  }));
  try {
    localStorage.setItem(HISTORY_PREFIX + selected, JSON.stringify(messages));
  } catch (e) {
    console.warn("Chat history save failed", e);
  }
}

function loadHistory() {
  chat.innerHTML = "";
  try {
    const messages = JSON.parse(localStorage.getItem(HISTORY_PREFIX + selected) || "[]");
    messages.forEach(m => addMessage(m.text, m.type));
  } catch (e) {
    console.warn("Chat history load failed", e);
  }
}

document.querySelectorAll(".person").forEach(btn => {
  btn.addEventListener("click", () => {
    saveHistory();
    document.querySelectorAll(".person").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selected = btn.dataset.name;
    loadHistory();
  });
});

loadHistory();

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
  const requestStartedAt = Date.now();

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

    loading.textContent = "🤖 " + (data.agentName || data.agent || selected) + "\n" + data.reply + "\n⏱️ जवाब का समय: " + ((Date.now() - requestStartedAt) / 1000).toFixed(1) + " सेकंड";saveHistory();

    const voiceProfile = VOICE_PROFILES[selected] || VOICE_PROFILES.MAYA;
    if (window.MayaTextToSpeech) {
      await window.MayaTextToSpeech.speak({
        text: data.reply,
        lang: "hi-IN",
        rate: voiceProfile.rate,
        pitch: voiceProfile.pitch,
        volume: 1,
        queueStrategy: 0
      });
    } else if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(data.reply);
      speech.lang = "hi-IN";
      speech.rate = voiceProfile.rate;
      speech.pitch = voiceProfile.pitch;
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

// MAYA AI Native Hindi Voice Input
const mic=document.createElement("button");
mic.type="button";
mic.textContent="🎤";
mic.title="बोलकर संदेश भेजें";
form.appendChild(mic);
const SpeechRecognition=window.MayaSpeechRecognition;
let listening=false;
mic.addEventListener("click",async()=>{
 if(!SpeechRecognition){
  addMessage("Native माइक्रोफोन लोड नहीं हुआ।","bot");
  return;
 }
 if(listening) return;
 listening=true;
 mic.textContent="🔴";
 input.placeholder="सुन रहा हूं... बोलिए";
 try{
  const a=await SpeechRecognition.available();
  if(!a.available)throw new Error("Voice Recognition उनलब्ध नहीं");
  let permission=await SpeechRecognition.checkPermissions();
  if(permission.speechRecognition!=="granted") permission=await SpeechRecognition.requestPermissions();
  if(permission.speechRecognition!=="granted")throw new Error("Microphone permission denied");
  const result=await SpeechRecognition.start({language:"hi-IN",maxResults:1,prompt:"बोलिए...",popup:true,partialResults:false});
  let spoken=result.matches?.[0]?.trim()||"";
  input.value=spoken;
  if(input.value.trim())form.requestSubmit();
 }catch(error){
  addMessage("Mike men samasya: "+(error.message||error),"bot");
 }finally{
  listening=false;
  mic.textContent="🎤";
  input.placeholder="अपना संदेशंऺฎ...";
 }
});