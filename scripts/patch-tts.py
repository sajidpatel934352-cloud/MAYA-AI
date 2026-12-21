from pathlib import Path

p = Path("node_modules/@capacitor-community/text-to-speech/android/src/main/java/com/getcapacitor/community/tts/TextToSpeech.java")
s = p.read_text()

old = "        Set<Voice> supportedVoices = tts.getVoices();"
new = """        if (!isAvailable()) return new ArrayList<Voice>();
        Set<Voice> supportedVoices = tts.getVoices();
        if (supportedVoices == null) return new ArrayList<Voice>();"""

if "if (!isAvailable()) return new ArrayList<Voice>();" not in s:
    assert old in s
    p.write_text(s.replace(old, new, 1))

print("TTS PATCH OK")
