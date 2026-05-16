import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";
import { generateTone, toneToBase64 } from "@/utils/toneGenerator";
import { AlarmSound } from "@/types";

let currentSound: Audio.Sound | null = null;

async function stopCurrent() {
  if (currentSound) {
    try {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
    } catch {}
    currentSound = null;
  }
}

async function playOnWeb(sound: AlarmSound): Promise<void> {
  try {
    const { AudioContext } = window as unknown as { AudioContext: typeof globalThis.AudioContext };
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const buffer = generateTone(sound);
    const audioBuffer = await ctx.decodeAudioData(buffer);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    source.start(0);
    setTimeout(() => {
      source.stop();
      ctx.close();
    }, audioBuffer.duration * 1000 + 200);
  } catch (e) {
    console.warn("Web audio playback error:", e);
  }
}

async function playOnNative(sound: AlarmSound): Promise<void> {
  await stopCurrent();

  const buffer = generateTone(sound);
  const base64 = toneToBase64(buffer);
  const path = `${FileSystem.cacheDirectory}alarm_${sound}.wav`;

  await FileSystem.writeAsStringAsync(path, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: false,
  });

  const { sound: avSound } = await Audio.Sound.createAsync(
    { uri: path },
    { shouldPlay: true, volume: 1.0 }
  );

  currentSound = avSound;

  avSound.setOnPlaybackStatusUpdate((status) => {
    if (status.isLoaded && status.didJustFinish) {
      avSound.unloadAsync();
      currentSound = null;
    }
  });
}

export async function previewSound(sound: AlarmSound): Promise<void> {
  if (Platform.OS === "web") {
    await playOnWeb(sound);
  } else {
    await playOnNative(sound);
  }
}

export async function stopPreview(): Promise<void> {
  await stopCurrent();
}
