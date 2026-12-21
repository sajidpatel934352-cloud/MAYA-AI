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

    if (window.MayaTextToSpeech) {
      await window.MayaTextToSpeech.speak({
        text: data.reply,
        lang: "hi-IN",
        rate: 1,
        pitch: 1,
        volume: 1
      });
    } else if (window.speechSynthesis) {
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