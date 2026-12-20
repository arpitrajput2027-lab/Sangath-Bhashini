import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { File } from 'expo-file-system';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
  useAudioStream,
  type AudioStreamBuffer,
} from 'expo-audio';

import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';
import {
  discardAssistantApproval,
  prepareAssistantDocument,
  prepareAssistantMessage,
  prepareAssistantVoice,
  submitAssistantApproval,
} from '@/services/assistant-api';
import { speakReplyWithFallback, stopAllSpeech } from '@/services/voice-speech';
import type { AssistantReply, AssistantTurn, PreparedAssistantRequest } from '@/types/assistant';

type VoicePhase = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'responding';

type Message = AssistantTurn & {
  id: string;
  sources?: AssistantReply['sources'];
};

// Simple RMS VAD tuned for 16 kHz mono int16 speech on mobile microphones.
const SPEECH_RMS_THRESHOLD = 0.022;
const SILENCE_SUBMIT_MS = 1350;
const MIN_SPEECH_MS = 320;
const MAX_TURN_MS = 18000;

function computeInt16Rms(buffer: ArrayBuffer): number {
  const view = new Int16Array(buffer);
  if (view.length === 0) return 0;
  let sumSq = 0;
  const step = view.length > 640 ? 2 : 1;
  let count = 0;
  for (let i = 0; i < view.length; i += step) {
    const sample = view[i] / 32768;
    sumSq += sample * sample;
    count += 1;
  }
  return count > 0 ? Math.sqrt(sumSq / count) : 0;
}

const labels = {
  en: {
    title: 'Sangath',
    subtitle: 'Voice & Chat Companion',
    input: 'Message Sangath…',
    send: 'Send',
    back: 'Back',
    end: 'End',
    startVoice: 'Voice',
    sendNow: 'Send now',
    previewTitle: 'Review document text',
    previewHelp: 'Only the masked text below will be sent for your answer. Your original file stays on this device.',
    approve: 'Ask Sangath',
    cancel: 'Cancel',
    emptyTitle: 'How can I help you today?',
    emptySub: 'Speak naturally — Sangath listens, answers aloud, and stays ready for your next question.',
    listenAgain: 'Listen',
    error: 'Could not connect to Sangath. Please try again.',
    sources: 'Sources',
    consentTitle: 'Voice privacy note',
    consentBody:
      '• Your voice is converted to text using BHASHINI.\n' +
      '• Common personal details (phone, Aadhaar, email, name/address) are masked locally before reaching the AI.\n' +
      '• Personal health, bank, or legal details are kept off external AI services.',
    consentAccept: 'Start conversation',
    statusListening: 'Listening… just speak naturally',
    statusHearing: 'Hearing you…',
    statusTranscribing: 'Understanding your voice…',
    statusThinking: 'Thinking…',
    statusResponding: 'Speaking…',
    statusDocument: 'Reading document…',
    liveBadge: 'Live voice',
  },
  hi: {
    title: 'संगत',
    subtitle: 'आवाज़ और चैट साथी',
    input: 'संगत को संदेश लिखें…',
    send: 'भेजें',
    back: 'वापस',
    end: 'बंद करें',
    startVoice: 'बोलें',
    sendNow: 'अभी भेजें',
    previewTitle: 'दस्तावेज़ का टेक्स्ट जाँचें',
    previewHelp: 'केवल नीचे दिखाया गया सुरक्षित टेक्स्ट जवाब के लिए भेजा जाएगा। आपकी मूल फ़ाइल फोन पर ही रहती है।',
    approve: 'संगत से पूछें',
    cancel: 'रद्द करें',
    emptyTitle: 'आज मैं आपकी क्या मदद करूँ?',
    emptySub: 'आराम से बोलिए — संगत सुनेगा, बोलकर जवाब देगा और अगले सवाल के लिए तैयार रहेगा।',
    listenAgain: 'सुनें',
    error: 'संगत से संपर्क नहीं हो पाया। कृपया फिर कोशिश करें।',
    sources: 'स्रोत',
    consentTitle: 'आवाज़ की गोपनीयता जानकारी',
    consentBody:
      '• आपकी आवाज़ को टेक्स्ट में बदलने के लिए BHASHINI का उपयोग होता है।\n' +
      '• फ़ोन, आधार, ईमेल, नाम/पता जैसी सामान्य निजी जानकारी AI से पहले फोन पर ही छिपाई जाती है।\n' +
      '• निजी स्वास्थ्य, बैंक या कानूनी जानकारी बाहरी AI को नहीं भेजी जाती।',
    consentAccept: 'बातचीत शुरू करें',
    statusListening: 'सुन रहा हूँ… आराम से बोलें',
    statusHearing: 'आपकी आवाज़ आ रही है…',
    statusTranscribing: 'आपकी बात समझ रहा हूँ…',
    statusThinking: 'जवाब तैयार हो रहा है…',
    statusResponding: 'बोल रहा हूँ…',
    statusDocument: 'दस्तावेज़ पढ़ा जा रहा है…',
    liveBadge: 'लगातार बातचीत',
  },
} as const;

export default function AssistantScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ autoStart?: string }>();
  const { language, voiceConsentGranted, setVoiceConsentGranted } = useSangathLanguage();
  const copy = labels[language];
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const speechPlayer = useAudioPlayer(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [prepared, setPrepared] = useState<PreparedAssistantRequest | null>(null);
  const [pendingUserDisplay, setPendingUserDisplay] = useState('');
  const [busyLabel, setBusyLabel] = useState('');
  const [voicePhase, setVoicePhase] = useState<VoicePhase>('idle');
  const [hearingSpeech, setHearingSpeech] = useState(false);
  const [conversationActive, setConversationActive] = useState(false);
  const [consentModalVisible, setConsentModalVisible] = useState(false);
  const [error, setError] = useState('');
  const [documentName, setDocumentName] = useState('');

  const history = useMemo(() => messages.map(({ role, content }) => ({ role, content })), [messages]);

  // Refs for stable access inside VAD callbacks and async loops.
  const conversationActiveRef = useRef(false);
  const voicePhaseRef = useRef<VoicePhase>('idle');
  const isSubmittingTurnRef = useRef(false);
  const autoStartedRef = useRef(false);
  const speechDetectedRef = useRef(false);
  const speechStartAtRef = useRef(0);
  const lastSpeechAtRef = useRef(0);
  const turnStartAtRef = useRef(0);
  const speechAbortRef = useRef<AbortController | null>(null);
  const stopAndSubmitRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    conversationActiveRef.current = conversationActive;
  }, [conversationActive]);

  useEffect(() => {
    voicePhaseRef.current = voicePhase;
  }, [voicePhase]);

  const handleAudioBuffer = useCallback((buffer: AudioStreamBuffer) => {
    if (Platform.OS === 'web') return;
    if (!conversationActiveRef.current || voicePhaseRef.current !== 'listening' || isSubmittingTurnRef.current) {
      return;
    }
    const now = Date.now();
    const rms = computeInt16Rms(buffer.data);

    if (rms >= SPEECH_RMS_THRESHOLD) {
      if (!speechDetectedRef.current) {
        speechDetectedRef.current = true;
        speechStartAtRef.current = now;
        setHearingSpeech(true);
      }
      lastSpeechAtRef.current = now;
    }

    const spokenMs = speechDetectedRef.current ? now - speechStartAtRef.current : 0;
    const silenceMs = speechDetectedRef.current ? now - lastSpeechAtRef.current : 0;
    const turnMs = now - turnStartAtRef.current;

    if (
      (speechDetectedRef.current && spokenMs >= MIN_SPEECH_MS && silenceMs >= SILENCE_SUBMIT_MS) ||
      (speechDetectedRef.current && turnMs >= MAX_TURN_MS)
    ) {
      isSubmittingTurnRef.current = true;
      void stopAndSubmitRef.current();
    }
  }, []);

  const audioStream = useAudioStream({
    encoding: 'int16',
    sampleRate: 16000,
    channels: 1,
    onBuffer: handleAudioBuffer,
  });

  const resetVadState = () => {
    speechDetectedRef.current = false;
    speechStartAtRef.current = 0;
    lastSpeechAtRef.current = 0;
    turnStartAtRef.current = Date.now();
    setHearingSpeech(false);
  };

  const stopRecordingHardware = useCallback(async () => {
    try {
      if (Platform.OS === 'web') {
        await recorder.stop().catch(() => undefined);
      } else {
        await audioStream.stream.stopFileRecordingAsync().catch(() => undefined);
        audioStream.stream.stop();
      }
    } finally {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
    }
  }, [audioStream.stream, recorder]);

  const startListeningTurn = useCallback(async () => {
    if (!conversationActiveRef.current) return;
    setError('');
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setConversationActive(false);
        conversationActiveRef.current = false;
        throw new Error(
          language === 'hi'
            ? 'बातचीत के लिए माइक्रोफ़ोन की अनुमति आवश्यक है।'
            : 'Microphone permission is required for voice conversation.',
        );
      }
      await stopAllSpeech(speechPlayer);
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      resetVadState();
      isSubmittingTurnRef.current = false;

      if (Platform.OS === 'web') {
        await recorder.prepareToRecordAsync();
        recorder.record();
      } else {
        await audioStream.stream.start();
        await audioStream.stream.startFileRecordingAsync({ format: 'wav' });
      }
      setVoicePhase('listening');
      voicePhaseRef.current = 'listening';
    } catch (cause) {
      setVoicePhase('idle');
      voicePhaseRef.current = 'idle';
      setConversationActive(false);
      conversationActiveRef.current = false;
      setError(cause instanceof Error ? cause.message : copy.error);
    }
  }, [audioStream.stream, copy.error, language, recorder, speechPlayer]);

  const startConversation = useCallback(() => {
    if (!voiceConsentGranted) {
      setConsentModalVisible(true);
      return;
    }
    setConversationActive(true);
    conversationActiveRef.current = true;
    void startListeningTurn();
  }, [startListeningTurn, voiceConsentGranted]);

  const endConversation = useCallback(async () => {
    setConversationActive(false);
    conversationActiveRef.current = false;
    isSubmittingTurnRef.current = false;
    speechAbortRef.current?.abort();
    speechAbortRef.current = null;
    resetVadState();
    setVoicePhase('idle');
    voicePhaseRef.current = 'idle';
    await stopAllSpeech(speechPlayer);
    await stopRecordingHardware();
  }, [speechPlayer, stopRecordingHardware]);

  const speakText = useCallback(async (text: string) => {
    speechAbortRef.current?.abort();
    const controller = new AbortController();
    speechAbortRef.current = controller;
    await speakReplyWithFallback({
      text,
      language,
      player: speechPlayer,
      signal: controller.signal,
    });
  }, [language, speechPlayer]);

  const stopAndSubmitTurn = useCallback(async () => {
    setError('');
    setHearingSpeech(false);
    setVoicePhase('transcribing');
    voicePhaseRef.current = 'transcribing';

    let uri: string | null = null;
    try {
      if (Platform.OS === 'web') {
        await recorder.stop();
        uri = recorder.uri;
      } else {
        const file = await audioStream.stream.stopFileRecordingAsync();
        audioStream.stream.stop();
        uri = file.uri;
      }
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });

      if (!conversationActiveRef.current) {
        setVoicePhase('idle');
        return;
      }
      if (!uri) {
        if (conversationActiveRef.current) {
          void startListeningTurn();
        }
        return;
      }

      const prep = await prepareAssistantVoice(uri, language);
      const userTranscript = (prep.transcript || prep.message_preview || '').trim();
      if (!userTranscript) {
        if (conversationActiveRef.current) void startListeningTurn();
        return;
      }

      setMessages((items) => [
        ...items,
        { id: `user-${Date.now()}`, role: 'user', content: userTranscript },
      ]);

      setVoicePhase('thinking');
      voicePhaseRef.current = 'thinking';
      const result = await submitAssistantApproval(prep.approval_id);

      setMessages((items) => [
        ...items,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: result.reply,
          sources: result.sources,
        },
      ]);

      if (result.intent === 'scheme_search') {
        setConversationActive(false);
        conversationActiveRef.current = false;
        setVoicePhase('idle');
        voicePhaseRef.current = 'idle';
        router.push({ pathname: '/(home)/schemes', params: { speak: '1' } });
        return;
      }

      if (!conversationActiveRef.current) {
        setVoicePhase('idle');
        return;
      }

      setVoicePhase('responding');
      voicePhaseRef.current = 'responding';
      await speakText(result.reply);

      // Continuously loop back into listening for hands-free conversation!
      if (conversationActiveRef.current) {
        await startListeningTurn();
      } else {
        setVoicePhase('idle');
      }
    } catch (cause) {
      isSubmittingTurnRef.current = false;
      const msg = cause instanceof Error ? cause.message : copy.error;
      setError(msg);
      setVoicePhase('idle');
      voicePhaseRef.current = 'idle';
      // Keep conversation alive only if it wasn't a fatal permission/config error.
      if (conversationActiveRef.current && msg.toLowerCase().includes('no transcript')) {
        void startListeningTurn();
      } else {
        setConversationActive(false);
        conversationActiveRef.current = false;
      }
    }
  }, [audioStream.stream, copy.error, language, recorder, router, speakText, startListeningTurn]);

  useEffect(() => {
    stopAndSubmitRef.current = stopAndSubmitTurn;
  }, [stopAndSubmitTurn]);

  // Auto-start conversation immediately when opened from Home or Floating button.
  useEffect(() => {
    if (params.autoStart === '1' && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startConversation();
    }
  }, [params.autoStart, startConversation]);

  // Clean up mic & speech when leaving the screen.
  useEffect(() => () => {
    conversationActiveRef.current = false;
    speechAbortRef.current?.abort();
    void stopAllSpeech(speechPlayer);
    void stopRecordingHardware();
  }, [speechPlayer, stopRecordingHardware]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, voicePhase, busyLabel, error]);

  const queueTextMessage = async (message: string) => {
    const trimmed = message.trim();
    if (!trimmed || !!busyLabel) return;
    if (conversationActive) {
      await endConversation();
    }
    setBusyLabel(copy.statusThinking);
    setError('');
    setDraft('');
    setMessages((items) => [...items, { id: `user-${Date.now()}`, role: 'user', content: trimmed }]);
    try {
      const prep = await prepareAssistantMessage(trimmed, language, history);
      const result = await submitAssistantApproval(prep.approval_id);
      setMessages((items) => [
        ...items,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: result.reply,
          sources: result.sources,
        },
      ]);
      if (result.intent === 'scheme_search') {
        router.push({ pathname: '/(home)/schemes', params: { speak: '1' } });
        return;
      }
      void speakText(result.reply);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusyLabel('');
    }
  };

  const attachDocument = async () => {
    setError('');
    if (conversationActive) {
      await endConversation();
    }
    try {
      const picked = await File.pickFileAsync({
        multipleFiles: false,
        mimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
      });
      if (picked.canceled) return;
      const pickedFile = picked.result;
      if (!pickedFile) return;

      setBusyLabel(copy.statusDocument);
      const fileName = pickedFile.name || 'document.pdf';
      const lowerName = fileName.toLowerCase();
      const mimeType = lowerName.endsWith('.pdf')
        ? 'application/pdf'
        : lowerName.endsWith('.png')
          ? 'image/png'
          : lowerName.endsWith('.webp')
            ? 'image/webp'
            : 'image/jpeg';

      const result = await prepareAssistantDocument(
        pickedFile,
        fileName,
        mimeType,
        language,
        draft.trim(),
      );
      setDocumentName(fileName);
      setPendingUserDisplay(draft.trim() ? `${fileName}\n${draft.trim()}` : fileName);
      setPrepared(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusyLabel('');
    }
  };

  const cancelPrepared = async () => {
    if (prepared) await discardAssistantApproval(prepared.approval_id).catch(() => undefined);
    setPrepared(null);
    setPendingUserDisplay('');
    setDocumentName('');
  };

  const confirmPrepared = async () => {
    if (!prepared || !!busyLabel) return;
    const current = prepared;
    const displayContent = pendingUserDisplay || current.message_preview;
    setPrepared(null);
    setPendingUserDisplay('');
    setDocumentName('');
    setBusyLabel(copy.statusThinking);
    setError('');
    setMessages((items) => [...items, { id: `user-${Date.now()}`, role: 'user', content: displayContent }]);
    setDraft('');
    try {
      const result = await submitAssistantApproval(current.approval_id);
      setMessages((items) => [
        ...items,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: result.reply,
          sources: result.sources,
        },
      ]);
      if (result.intent === 'scheme_search') {
        router.push({ pathname: '/(home)/schemes', params: { speak: '1' } });
        return;
      }
      void speakText(result.reply);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusyLabel('');
    }
  };

  const statusText = voicePhase === 'listening'
    ? (hearingSpeech ? copy.statusHearing : copy.statusListening)
    : voicePhase === 'transcribing'
      ? copy.statusTranscribing
      : voicePhase === 'thinking'
        ? copy.statusThinking
        : voicePhase === 'responding'
          ? copy.statusResponding
          : busyLabel;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable
            onPress={() => {
              void endConversation().finally(() => router.back());
            }}
            style={styles.back}
            accessibilityRole="button"
          >
            <Text style={styles.backText}>‹ {copy.back}</Text>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.title}>{copy.title}</Text>
            <Text style={styles.subtitle}>{copy.subtitle}</Text>
          </View>
          {conversationActive ? (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.livePillText}>{copy.liveBadge}</Text>
            </View>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.messages}
          contentContainerStyle={[
            styles.messageList,
            messages.length === 0 && !statusText && styles.emptyContainer,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {messages.length === 0 && !statusText && (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyEmoji}>🎙️</Text>
              <Text style={styles.emptyTitle}>{copy.emptyTitle}</Text>
              <Text style={styles.emptySub}>{copy.emptySub}</Text>
            </View>
          )}

          {messages.map((item) => (
            <View
              key={item.id}
              style={[
                styles.bubble,
                item.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}
            >
              <Text style={[styles.bubbleText, item.role === 'user' && styles.userBubbleText]}>
                {item.content}
              </Text>
              {item.role === 'assistant' && (
                <Pressable onPress={() => void speakText(item.content)} accessibilityRole="button">
                  <Text style={styles.speak}>🔊 {copy.listenAgain}</Text>
                </Pressable>
              )}
              {!!item.sources?.length && (
                <View style={styles.sources}>
                  <Text style={styles.sourcesTitle}>{copy.sources}</Text>
                  {item.sources.map((source) => (
                    <Text key={source.url} style={styles.source}>{source.title}</Text>
                  ))}
                </View>
              )}
            </View>
          ))}

          {!!statusText && (
            <View style={[styles.statusCard, voicePhase === 'listening' && styles.statusListening]}>
              <ActivityIndicator
                color={voicePhase === 'listening' ? '#0D6E59' : SangathColors.primary}
                size="small"
              />
              <Text style={styles.statusText}>{statusText}</Text>
            </View>
          )}
          {!!error && <Text style={styles.error}>{error}</Text>}
        </ScrollView>

        <View style={styles.composerWrap}>
          {conversationActive && (
            <View style={styles.voiceBar}>
              {voicePhase === 'listening' && (
                <Pressable
                  style={styles.sendNowBtn}
                  onPress={() => {
                    if (!isSubmittingTurnRef.current) {
                      isSubmittingTurnRef.current = true;
                      void stopAndSubmitTurn();
                    }
                  }}
                  accessibilityRole="button"
                >
                  <Text style={styles.sendNowText}>↑ {copy.sendNow}</Text>
                </Pressable>
              )}
              <Pressable
                style={styles.endBtn}
                onPress={() => void endConversation()}
                accessibilityRole="button"
              >
                <Text style={styles.endBtnText}>✕ {copy.end}</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.composerRow}>
            <Pressable
              style={styles.iconBtn}
              onPress={() => void attachDocument()}
              disabled={!!busyLabel}
              accessibilityRole="button"
              accessibilityLabel="Attach PDF or image"
            >
              <Text style={styles.plusText}>+</Text>
            </Pressable>

            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={copy.input}
              placeholderTextColor={SangathColors.muted}
              multiline
              maxLength={1200}
              style={styles.input}
              accessibilityLabel={copy.input}
            />

            {draft.trim() ? (
              <Pressable
                style={[styles.circleAction, !!busyLabel && styles.disabled]}
                onPress={() => void queueTextMessage(draft)}
                disabled={!!busyLabel}
                accessibilityRole="button"
                accessibilityLabel={copy.send}
              >
                <Text style={styles.circleActionText}>↑</Text>
              </Pressable>
            ) : (
              <Pressable
                style={[
                  styles.circleAction,
                  conversationActive && styles.endCircle,
                  !!busyLabel && styles.disabled,
                ]}
                onPress={() => {
                  if (conversationActive) {
                    void endConversation();
                  } else {
                    startConversation();
                  }
                }}
                disabled={!!busyLabel}
                accessibilityRole="button"
                accessibilityLabel={conversationActive ? copy.end : copy.startVoice}
              >
                <Text style={styles.circleActionText}>{conversationActive ? '✕' : '🎙️'}</Text>
              </Pressable>
            )}
          </View>
        </View>

        <Modal
          visible={consentModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setConsentModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{copy.consentTitle}</Text>
              <Text style={styles.consentBody}>{copy.consentBody}</Text>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={() => {
                  setVoiceConsentGranted(true);
                  setConsentModalVisible(false);
                  setConversationActive(true);
                  conversationActiveRef.current = true;
                  void startListeningTurn();
                }}
              >
                <Text style={styles.modalBtnText}>{copy.consentAccept}</Text>
              </Pressable>
              <Pressable style={styles.cancel} onPress={() => setConsentModalVisible(false)}>
                <Text style={styles.cancelText}>{copy.cancel}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        <Modal
          visible={!!prepared}
          transparent
          animationType="fade"
          onRequestClose={() => void cancelPrepared()}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{documentName || copy.previewTitle}</Text>
              <Text style={styles.modalHelp}>{copy.previewHelp}</Text>
              <ScrollView style={styles.previewScroll}>
                <Text style={styles.previewText}>{prepared?.message_preview}</Text>
              </ScrollView>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={() => void confirmPrepared()}
              >
                <Text style={styles.modalBtnText}>{copy.approve}</Text>
              </Pressable>
              <Pressable style={styles.cancel} onPress={() => void cancelPrepared()}>
                <Text style={styles.cancelText}>{copy.cancel}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F8FA' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7EAEE',
  },
  back: { minWidth: 64, minHeight: 40, justifyContent: 'center' },
  backText: { color: SangathColors.primary, fontSize: 16, fontWeight: '700' },
  headerCenter: { alignItems: 'center' },
  title: { color: SangathColors.ink, fontSize: 19, fontWeight: '800' },
  subtitle: { color: SangathColors.muted, fontSize: 12 },
  headerSpacer: { minWidth: 64 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E6F5F0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#0D8A6B' },
  livePillText: { color: '#0B6B53', fontSize: 12, fontWeight: '700' },
  messages: { flex: 1 },
  messageList: { padding: 16, gap: 12, flexGrow: 1 },
  emptyContainer: { justifyContent: 'center' },
  emptyBox: { alignItems: 'center', paddingHorizontal: 24, gap: 10 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { color: SangathColors.ink, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  emptySub: { color: SangathColors.muted, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  bubble: { maxWidth: '86%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 11 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: SangathColors.primary },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E8EC',
  },
  bubbleText: { color: SangathColors.ink, fontSize: 16, lineHeight: 23 },
  userBubbleText: { color: '#FFFFFF' },
  speak: { color: SangathColors.primary, fontWeight: '700', marginTop: 8, fontSize: 14 },
  sources: { borderTopWidth: 1, borderColor: '#EEF1F4', marginTop: 8, paddingTop: 6 },
  sourcesTitle: { color: SangathColors.ink, fontWeight: '700', fontSize: 13 },
  source: { color: SangathColors.primary, marginTop: 3, fontSize: 13, textDecorationLine: 'underline' },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E8EC',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  statusListening: { backgroundColor: '#E8F7F2', borderColor: '#9AD4C1' },
  statusText: { color: SangathColors.ink, fontSize: 14, fontWeight: '600' },
  error: {
    color: '#A12828',
    fontSize: 14,
    padding: 12,
    backgroundColor: '#FDECEC',
    borderRadius: 12,
  },
  composerWrap: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E7EAEE',
    gap: 8,
  },
  voiceBar: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  sendNowBtn: {
    backgroundColor: '#E8F2EF',
    borderWidth: 1,
    borderColor: SangathColors.primary,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sendNowText: { color: SangathColors.primary, fontSize: 14, fontWeight: '700' },
  endBtn: {
    backgroundColor: '#B42318',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  endBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEF2F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: { color: SangathColors.ink, fontSize: 24, fontWeight: '500', lineHeight: 26 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    backgroundColor: '#F3F5F7',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    color: SangathColors.ink,
  },
  circleAction: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: SangathColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endCircle: { backgroundColor: '#B42318' },
  circleActionText: { color: '#FFFFFF', fontSize: 19, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 24, 21, 0.56)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { maxHeight: '85%', borderRadius: 22, backgroundColor: '#FFFFFF', padding: 20, gap: 12 },
  modalTitle: { color: SangathColors.ink, fontSize: 20, fontWeight: '800' },
  modalHelp: { color: SangathColors.muted, fontSize: 14, lineHeight: 20 },
  consentBody: { color: SangathColors.ink, fontSize: 15, lineHeight: 23 },
  previewScroll: { maxHeight: 190, borderWidth: 1, borderColor: '#D6DCE0', borderRadius: 12, padding: 12 },
  previewText: { color: SangathColors.ink, fontSize: 15, lineHeight: 22 },
  modalBtn: {
    minHeight: TouchTargets.minimum,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  modalBtnPrimary: { backgroundColor: SangathColors.primary },
  modalBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  cancel: { minHeight: 40, justifyContent: 'center', alignItems: 'center' },
  cancelText: { color: SangathColors.primary, fontSize: 15, fontWeight: '700' },
});
