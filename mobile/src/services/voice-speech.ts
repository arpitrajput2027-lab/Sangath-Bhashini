import { Platform } from 'react-native';
import { setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio';
import * as Speech from 'expo-speech';

import { synthesizeAssistantSpeech } from '@/services/assistant-api';

function cleanForSpeech(text: string): string {
  return text
    .replace(/[*_`#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function resolveDeviceVoice(language: 'en' | 'hi'): Promise<string | undefined> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const prefix = language === 'hi' ? 'hi' : 'en';
    const preferredCountry = language === 'hi' ? 'hi-in' : 'en-in';
    const exact = voices.find((v) => v.language?.toLowerCase().replace('_', '-') === preferredCountry);
    if (exact) return exact.identifier;
    const match = voices.find((v) => v.language?.toLowerCase().startsWith(prefix));
    return match?.identifier;
  } catch {
    return undefined;
  }
}

export async function stopAllSpeech(player?: AudioPlayer | null): Promise<void> {
  await Speech.stop().catch(() => undefined);
  try {
    player?.pause();
  } catch {
    // Ignore if player already released
  }
}

export async function speakWithDeviceTts(
  text: string,
  language: 'en' | 'hi',
  signal?: AbortSignal,
): Promise<void> {
  const spoken = cleanForSpeech(text);
  if (!spoken || signal?.aborted) return;

  await Speech.stop().catch(() => undefined);
  if (Platform.OS !== 'web') {
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
      shouldRouteThroughEarpiece: false,
      interruptionMode: 'duckOthers',
    }).catch(() => undefined);
  }

  const voice = await resolveDeviceVoice(language);
  const langTag = language === 'hi' ? 'hi-IN' : 'en-IN';
  const maxLen = Math.min(Speech.maxSpeechInputLength || 3500, 3500);
  const clipped = spoken.slice(0, maxLen);

  await new Promise<void>((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    let settled = false;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (safetyTimer) clearTimeout(safetyTimer);
      signal?.removeEventListener('abort', onAbort);
      resolve();
    };
    const onAbort = () => {
      void Speech.stop().finally(finish);
    };
    signal?.addEventListener('abort', onAbort);

    // Fallback timeout in case an Android TTS engine never fires onDone
    safetyTimer = setTimeout(finish, Math.max(8000, Math.min(45000, clipped.length * 95)));

    Speech.speak(clipped, {
      language: langTag,
      voice,
      rate: 0.95,
      onDone: finish,
      onStopped: finish,
      onError: () => {
        // Retry once without explicit voice identifier in case device voice failed
        if (voice && !signal?.aborted) {
          Speech.speak(clipped, {
            language: langTag,
            rate: 0.95,
            onDone: finish,
            onStopped: finish,
            onError: finish,
          });
          return;
        }
        finish();
      },
    });
  });
}

async function playAudioFileAndWait(
  player: AudioPlayer,
  uri: string,
  signal?: AbortSignal,
): Promise<boolean> {
  if (signal?.aborted) return false;

  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
    shouldRouteThroughEarpiece: false,
    interruptionMode: 'duckOthers',
  }).catch(() => undefined);

  return new Promise<boolean>((resolve) => {
    let settled = false;
    let sawPlayback = false;

    const cleanupAndResolve = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(startTimeout);
      clearTimeout(maxTimeout);
      sub.remove();
      signal?.removeEventListener('abort', onAbort);
      resolve(ok);
    };

    const onAbort = () => {
      try {
        player.pause();
      } catch {
        // Ignore
      }
      cleanupAndResolve(true);
    };

    const sub = player.addListener('playbackStatusUpdate', (status: AudioStatus) => {
      if (status.playing || status.currentTime > 0) {
        sawPlayback = true;
      }
      if ('error' in status && status.error) {
        cleanupAndResolve(false);
        return;
      }
      if (status.didJustFinish) {
        cleanupAndResolve(true);
      }
    });

    signal?.addEventListener('abort', onAbort);

    // If ExoPlayer hasn't even started playing within 4s, fall back to device TTS
    const startTimeout = setTimeout(() => {
      if (!sawPlayback) {
        try {
          player.pause();
        } catch {
          // Ignore
        }
        cleanupAndResolve(false);
      }
    }, 4000);

    const maxTimeout = setTimeout(() => cleanupAndResolve(true), 60000);

    try {
      player.replace(uri);
      player.volume = 1.0;
      player.play();
    } catch {
      cleanupAndResolve(false);
    }
  });
}

export async function speakReplyWithFallback({
  text,
  language,
  player,
  signal,
}: {
  text: string;
  language: 'en' | 'hi';
  player: AudioPlayer;
  signal?: AbortSignal;
}): Promise<void> {
  const spoken = cleanForSpeech(text);
  if (!spoken || signal?.aborted) return;

  await stopAllSpeech(player);
  if (signal?.aborted) return;

  if (Platform.OS !== 'web') {
    try {
      const uri = await synthesizeAssistantSpeech(spoken, language);
      if (signal?.aborted) return;
      const played = await playAudioFileAndWait(player, uri, signal);
      if (played || signal?.aborted) return;
    } catch {
      // Fall through cleanly to on-device TTS (covers 422 PII guard, 502/503 BHASHINI outage)
    }
  }

  await speakWithDeviceTts(spoken, language, signal);
}
