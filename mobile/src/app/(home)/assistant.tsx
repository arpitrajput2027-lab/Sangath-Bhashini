import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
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
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioRecorder, useAudioStream } from 'expo-audio';
import * as Speech from 'expo-speech';

import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';
import {
  discardAssistantApproval,
  prepareAssistantDocument,
  prepareAssistantMessage,
  prepareAssistantVoice,
  submitAssistantApproval,
  synthesizeAssistantSpeech,
} from '@/services/assistant-api';
import type { AssistantReply, AssistantTurn, PreparedAssistantRequest } from '@/types/assistant';

type VoicePhase = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'responding';

type Message = AssistantTurn & {
  id: string;
  sources?: AssistantReply['sources'];
  privacyTag?: string;
};

const labels = {
  en: {
    title: 'Talk to Sangath',
    intro: 'Speak or type in English or Hindi.',
    input: 'Type your question (optional with a document)',
    send: 'Send',
    speak: 'Speak',
    stop: 'Stop & Send',
    cancelListen: 'Cancel',
    back: 'Back',
    attach: 'Attach PDF / Image',
    previewTitle: 'Review redacted text',
    previewHelp: 'Only the redacted text below will be sent to Gemini AI. Raw document files are never sent to the AI.',
    approve: 'Approve & Send',
    cancel: 'Cancel',
    empty: 'Tap Speak to talk, type a question, or attach a document.',
    speaking: 'Read aloud',
    error: 'Could not contact Sangath. Check that the backend is running and reachable.',
    sources: 'Sources',
    consentTitle: 'Before you speak',
    consentBody:
      '• Your voice is sent to BHASHINI to convert speech to text.\n' +
      '• Common personal details (phone, Aadhaar, email, labelled name/address) are masked locally before Gemini AI sees the text. Regex masking is best-effort and does not guarantee full anonymity.\n' +
      '• Personal health, financial, or legal details are blocked and will not be sent to AI.\n' +
      '• Replies that may contain personal info are spoken on your device.',
    consentAccept: 'I understand, start speaking',
    statusListening: 'Listening… Tap Stop & Send when finished.',
    statusTranscribing: 'Transcribing your voice via BHASHINI…',
    statusThinking: 'Checking privacy & preparing reply…',
    statusResponding: 'Speaking reply…',
    statusDocument: 'Reading document locally…',
    redactedBadge: 'Sensitive fields masked locally before AI',
    checkedBadge: 'Local privacy check passed',
  },
  hi: {
    title: 'संगत से बात करें',
    intro: 'हिंदी या अंग्रेज़ी में बोलें या लिखें।',
    input: 'अपना सवाल लिखें (दस्तावेज़ के साथ भी लिख सकते हैं)',
    send: 'भेजें',
    speak: 'बोलें',
    stop: 'रोकें और भेजें',
    cancelListen: 'रद्द करें',
    back: 'वापस',
    attach: 'PDF / फोटो जोड़ें',
    previewTitle: 'बदला हुआ टेक्स्ट जाँचें',
    previewHelp: 'Gemini AI को केवल नीचे दिखाया गया बदला हुआ टेक्स्ट भेजा जाएगा। मूल दस्तावेज़ फ़ाइल AI को नहीं भेजी जाती।',
    approve: 'मंज़ूर करें और भेजें',
    cancel: 'रद्द करें',
    empty: 'बात करने के लिए "बोलें" दबाएँ, सवाल लिखें, या दस्तावेज़ जोड़ें।',
    speaking: 'जवाब सुनें',
    error: 'Sangath से संपर्क नहीं हुआ। जाँचें कि backend चालू है और फोन उससे जुड़ सकता है।',
    sources: 'स्रोत',
    consentTitle: 'बोलने से पहले जानकारी',
    consentBody:
      '• आपकी आवाज़ को टेक्स्ट बनाने के लिए BHASHINI को भेजा जाता है।\n' +
      '• फ़ोन, आधार, ईमेल, नाम/पता जैसी सामान्य जानकारी Gemini AI से पहले स्थानीय स्तर पर छिपाई जाती है (यह पूर्ण गुमनामी की गारंटी नहीं है)।\n' +
      '• निजी स्वास्थ्य, बैंक या कानूनी जानकारी रोक दी जाती है और AI को नहीं भेजी जाती।\n' +
      '• निजी जानकारी वाले जवाब केवल आपके फोन पर बोले जाते हैं।',
    consentAccept: 'मैं समझ गया/गई, बोलना शुरू करें',
    statusListening: 'सुन रहा हूँ… पूरा होने पर "रोकें और भेजें" दबाएँ।',
    statusTranscribing: 'BHASHINI से आवाज़ को टेक्स्ट बनाया जा रहा है…',
    statusThinking: 'सुरक्षा जाँच और जवाब तैयार हो रहा है…',
    statusResponding: 'जवाब बोल रहा हूँ…',
    statusDocument: 'दस्तावेज़ स्थानीय स्तर पर पढ़ा जा रहा है…',
    redactedBadge: 'AI से पहले निजी जानकारी स्थानीय रूप से छिपाई गई',
    checkedBadge: 'स्थानीय सुरक्षा जाँच पूरी',
  },
} as const;

export default function AssistantScreen() {
  const router = useRouter();
  const { language } = useSangathLanguage();
  const copy = labels[language];
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const audioStream = useAudioStream({ encoding: 'int16', sampleRate: 16000, channels: 1 });
  const speechPlayer = useAudioPlayer(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [prepared, setPrepared] = useState<PreparedAssistantRequest | null>(null);
  const [pendingUserDisplay, setPendingUserDisplay] = useState('');
  const [busyLabel, setBusyLabel] = useState('');
  const [voicePhase, setVoicePhase] = useState<VoicePhase>('idle');
  const [voiceConsentGranted, setVoiceConsentGranted] = useState(false);
  const [consentModalVisible, setConsentModalVisible] = useState(false);
  const [error, setError] = useState('');
  const [documentName, setDocumentName] = useState('');

  const history = useMemo(() => messages.map(({ role, content }) => ({ role, content })), [messages]);
  const isBusy = voicePhase !== 'idle' || !!busyLabel;

  useEffect(() => () => {
    void Speech.stop();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, voicePhase, busyLabel, error]);

  const speakText = async (text: string) => {
    await Speech.stop();
    if (Platform.OS === 'web') {
      Speech.speak(text, { language: language === 'hi' ? 'hi-IN' : 'en-IN' });
      return;
    }
    try {
      const uri = await synthesizeAssistantSpeech(text, language);
      speechPlayer.replace(uri);
      speechPlayer.play();
    } catch {
      Speech.speak(text, { language: language === 'hi' ? 'hi-IN' : 'en-IN' });
    }
  };

  const startRecording = async () => {
    setError('');
    setDocumentName('');
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        throw new Error(
          language === 'hi'
            ? 'संगत से बात करने के लिए माइक्रोफ़ोन की अनुमति आवश्यक है।'
            : 'Microphone permission is required to speak to Sangath.',
        );
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      if (Platform.OS === 'web') {
        await recorder.prepareToRecordAsync();
        recorder.record();
      } else {
        await audioStream.stream.start();
        await audioStream.stream.startFileRecordingAsync({ format: 'wav' });
      }
      setVoicePhase('listening');
    } catch (cause) {
      setVoicePhase('idle');
      setError(cause instanceof Error ? cause.message : copy.error);
    }
  };

  const handleSpeakPress = () => {
    if (voicePhase === 'listening') {
      void stopAndSubmitVoice();
      return;
    }
    if (!voiceConsentGranted) {
      setConsentModalVisible(true);
      return;
    }
    void startRecording();
  };

  const cancelListening = async () => {
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (Platform.OS === 'web') {
        await recorder.stop();
      } else {
        await audioStream.stream.stopFileRecordingAsync().catch(() => undefined);
        audioStream.stream.stop();
      }
    } finally {
      setVoicePhase('idle');
    }
  };

  const stopAndSubmitVoice = async () => {
    setError('');
    setVoicePhase('transcribing');
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      let uri: string | null = null;
      if (Platform.OS === 'web') {
        await recorder.stop();
        uri = recorder.uri;
      } else {
        const file = await audioStream.stream.stopFileRecordingAsync();
        audioStream.stream.stop();
        uri = file.uri;
      }
      if (!uri) {
        throw new Error(
          language === 'hi'
            ? 'कोई रिकॉर्डिंग नहीं बन सकी। कृपया फिर से बोलें।'
            : 'No recording was created. Please try again.',
        );
      }

      const prep = await prepareAssistantVoice(uri, language);
      const userTranscript = prep.transcript || prep.message_preview;
      const privacyTag = prep.was_redacted ? copy.redactedBadge : copy.checkedBadge;

      setMessages((items) => [
        ...items,
        { id: `user-${Date.now()}`, role: 'user', content: userTranscript, privacyTag },
      ]);

      setVoicePhase('thinking');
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
        setVoicePhase('idle');
        router.push({ pathname: '/(home)/schemes', params: { speak: '1' } });
        return;
      }

      setVoicePhase('responding');
      await speakText(result.reply);
      setVoicePhase('idle');
    } catch (cause) {
      setVoicePhase('idle');
      setError(cause instanceof Error ? cause.message : copy.error);
    }
  };

  const queueTextMessage = async (message: string) => {
    if (!message.trim() || isBusy) return;
    setBusyLabel(copy.statusThinking);
    setError('');
    setDocumentName('');
    try {
      const trimmed = message.trim();
      const result = await prepareAssistantMessage(trimmed, language, history);
      setPendingUserDisplay(trimmed);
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

  const attachDocument = async () => {
    setError('');
    try {
      const selection = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (selection.canceled) return;
      const file = selection.assets[0];
      if (!file) return;
      setBusyLabel(copy.statusDocument);
      const lowerName = file.name.toLowerCase();
      const mimeType = file.mimeType ?? (lowerName.endsWith('.pdf')
        ? 'application/pdf'
        : lowerName.endsWith('.png')
          ? 'image/png'
          : lowerName.endsWith('.webp')
            ? 'image/webp'
            : 'image/jpeg');
      const result = await prepareAssistantDocument(
        file.uri,
        file.name,
        mimeType,
        language,
        draft.trim(),
      );
      setDocumentName(file.name);
      setPendingUserDisplay(
        draft.trim() ? `${file.name}\n${draft.trim()}` : file.name,
      );
      setPrepared(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusyLabel('');
    }
  };

  const confirmPrepared = async () => {
    if (!prepared || isBusy) return;
    const current = prepared;
    const displayContent = pendingUserDisplay || current.transcript || current.message_preview;
    const privacyTag = current.was_redacted ? copy.redactedBadge : copy.checkedBadge;
    setPrepared(null);
    setPendingUserDisplay('');
    setDocumentName('');
    setBusyLabel(copy.statusThinking);
    setError('');
    setMessages((items) => [
      ...items,
      { id: `user-${Date.now()}`, role: 'user', content: displayContent, privacyTag },
    ]);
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
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusyLabel('');
    }
  };

  const statusText = voicePhase === 'listening'
    ? copy.statusListening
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
          <Pressable onPress={() => router.back()} style={styles.back} accessibilityRole="button">
            <Text style={styles.backText}>‹  {copy.back}</Text>
          </Pressable>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.intro}>{copy.intro}</Text>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.messages}
          contentContainerStyle={styles.messageList}
          keyboardShouldPersistTaps="handled"
        >
          {messages.length === 0 && !statusText && <Text style={styles.empty}>{copy.empty}</Text>}
          {messages.map((item) => (
            <View key={item.id} style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.assistantBubble]}>
              <Text style={styles.bubbleText}>{item.content}</Text>
              {!!item.privacyTag && <Text style={styles.privacyTag}>{item.privacyTag}</Text>}
              {item.role === 'assistant' && (
                <Pressable onPress={() => void speakText(item.content)} accessibilityRole="button">
                  <Text style={styles.speak}>🔊 {copy.speaking}</Text>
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
                color={voicePhase === 'listening' ? '#A12828' : SangathColors.primary}
                size="small"
              />
              <Text style={styles.statusText}>{statusText}</Text>
            </View>
          )}
          {!!error && <Text style={styles.error}>{error}</Text>}
        </ScrollView>

        <View style={styles.composer}>
          <View style={styles.actions}>
            <Pressable
              style={[
                styles.action,
                styles.voicePrimary,
                voicePhase === 'listening' && styles.recording,
                voicePhase !== 'idle' && voicePhase !== 'listening' && styles.disabled,
              ]}
              onPress={handleSpeakPress}
              disabled={voicePhase !== 'idle' && voicePhase !== 'listening'}
              accessibilityRole="button"
            >
              <Text style={styles.actionText}>
                {voicePhase === 'listening' ? `⏹ ${copy.stop}` : `🎙️ ${copy.speak}`}
              </Text>
            </Pressable>
            {voicePhase === 'listening' && (
              <Pressable
                style={[styles.action, styles.cancelListenBtn]}
                onPress={() => void cancelListening()}
                accessibilityRole="button"
              >
                <Text style={styles.attachText}>{copy.cancelListen}</Text>
              </Pressable>
            )}
          </View>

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
          <View style={styles.actions}>
            <Pressable
              style={[styles.action, styles.attach, isBusy && styles.disabled]}
              onPress={() => void attachDocument()}
              disabled={isBusy}
              accessibilityRole="button"
            >
              <Text style={styles.attachText}>📎 {copy.attach}</Text>
            </Pressable>
            <Pressable
              style={[styles.action, styles.send, (isBusy || !draft.trim()) && styles.disabled]}
              onPress={() => void queueTextMessage(draft)}
              disabled={isBusy || !draft.trim()}
              accessibilityRole="button"
            >
              <Text style={styles.actionText}>{copy.send}</Text>
            </Pressable>
          </View>
        </View>

        <Modal visible={consentModalVisible} transparent animationType="fade" onRequestClose={() => setConsentModalVisible(false)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{copy.consentTitle}</Text>
              <Text style={styles.consentBody}>{copy.consentBody}</Text>
              <Pressable
                style={[styles.action, styles.send]}
                onPress={() => {
                  setVoiceConsentGranted(true);
                  setConsentModalVisible(false);
                  void startRecording();
                }}
              >
                <Text style={styles.actionText}>{copy.consentAccept}</Text>
              </Pressable>
              <Pressable style={styles.cancel} onPress={() => setConsentModalVisible(false)}>
                <Text style={styles.cancelText}>{copy.cancel}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        <Modal visible={!!prepared} transparent animationType="fade" onRequestClose={() => void cancelPrepared()}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{documentName || copy.previewTitle}</Text>
              <Text style={styles.modalHelp}>{copy.previewHelp}</Text>
              <ScrollView style={styles.previewScroll}>
                <Text style={styles.previewText}>{prepared?.message_preview}</Text>
                {prepared?.history_preview.map((turn, index) => (
                  <Text key={`${turn.role}-${index}`} style={styles.historyPreview}>{turn.role}: {turn.content}</Text>
                ))}
              </ScrollView>
              <Text style={styles.modalHelp}>{prepared?.notice}</Text>
              <Pressable style={[styles.action, styles.send]} onPress={() => void confirmPrepared()}>
                <Text style={styles.actionText}>{copy.approve}</Text>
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
  safe: { flex: 1, backgroundColor: SangathColors.canvas },
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#DDE4E2' },
  back: { minHeight: TouchTargets.minimum, justifyContent: 'center', alignSelf: 'flex-start' },
  backText: { color: SangathColors.primary, fontSize: 16, fontWeight: '700' },
  title: { color: SangathColors.ink, fontSize: 25, fontWeight: '800', marginTop: 4 },
  intro: { color: SangathColors.muted, fontSize: 15, marginTop: 2 },
  messages: { flex: 1 },
  messageList: { padding: 16, gap: 12, flexGrow: 1, justifyContent: 'flex-end' },
  empty: { color: SangathColors.muted, fontSize: 17, textAlign: 'center', marginVertical: 32 },
  bubble: { maxWidth: '88%', borderRadius: 18, padding: 14 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: '#DCEFE9' },
  assistantBubble: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E7E5' },
  bubbleText: { color: SangathColors.ink, fontSize: 17, lineHeight: 24 },
  privacyTag: { color: '#2E5B4F', fontSize: 12, fontWeight: '600', marginTop: 6 },
  speak: { color: SangathColors.primary, fontWeight: '700', marginTop: 10, minHeight: 24 },
  sources: { borderTopWidth: 1, borderColor: '#E1E7E5', marginTop: 10, paddingTop: 8 },
  sourcesTitle: { color: SangathColors.ink, fontWeight: '700' },
  source: { color: SangathColors.primary, marginTop: 4, textDecorationLine: 'underline' },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#E8F2EF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  statusListening: { backgroundColor: '#FDECEC', borderWidth: 1, borderColor: '#D97B7B' },
  statusText: { color: SangathColors.ink, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  error: { color: '#A12828', fontSize: 15, padding: 12, backgroundColor: '#FDECEC', borderRadius: 12 },
  composer: { padding: 12, gap: 10, borderTopWidth: 1, borderTopColor: '#DDE4E2', backgroundColor: '#FFFFFF' },
  input: {
    minHeight: 48,
    maxHeight: 110,
    borderWidth: 1,
    borderColor: '#CBD5D1',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    color: SangathColors.ink,
  },
  actions: { flexDirection: 'row', gap: 10 },
  action: {
    minHeight: TouchTargets.minimum,
    flex: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    backgroundColor: SangathColors.primary,
  },
  voicePrimary: { backgroundColor: SangathColors.primary },
  send: { backgroundColor: SangathColors.primary },
  attach: { backgroundColor: '#E8F2EF', borderWidth: 1, borderColor: SangathColors.primary },
  cancelListenBtn: { backgroundColor: '#F5F7F6', borderWidth: 1, borderColor: '#CBD5D1', flex: 0.6 },
  attachText: { color: SangathColors.primary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  recording: { backgroundColor: '#A12828' },
  disabled: { opacity: 0.45 },
  actionText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(13, 24, 21, 0.58)', justifyContent: 'center', padding: 20 },
  modalCard: { maxHeight: '88%', borderRadius: 22, backgroundColor: '#FFFFFF', padding: 20, gap: 12 },
  modalTitle: { color: SangathColors.ink, fontSize: 22, fontWeight: '800' },
  modalHelp: { color: SangathColors.muted, fontSize: 14, lineHeight: 20 },
  consentBody: { color: SangathColors.ink, fontSize: 15, lineHeight: 22 },
  previewScroll: { maxHeight: 190, borderWidth: 1, borderColor: '#CBD5D1', borderRadius: 12, padding: 12 },
  previewText: { color: SangathColors.ink, fontSize: 17, lineHeight: 24 },
  historyPreview: { color: SangathColors.muted, fontSize: 14, marginTop: 8 },
  cancel: { minHeight: TouchTargets.minimum, justifyContent: 'center', alignItems: 'center' },
  cancelText: { color: SangathColors.primary, fontSize: 16, fontWeight: '700' },
});
