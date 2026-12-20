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