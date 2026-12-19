import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';

const moods = [
  { key: 'good', emoji: '🙂' },
  { key: 'okay', emoji: '😐' },
  { key: 'low', emoji: '🙁' },
] as const;

type Mood = (typeof moods)[number]['key'];

export default function WellbeingScreen() {
  const router = useRouter();
  const { language, copy } = useSangathLanguage();
  const isHindi = language === 'hi';
  const [mood, setMood] = useState<Mood | null>(null);
  const [wouldLikeSupport, setWouldLikeSupport] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(false);

  const moodLabels: Record<Mood, string> = isHindi
    ? { good: 'अच्छा', okay: 'ठीक-ठाक', low: 'उदास' }
    : { good: 'Good', okay: 'Okay', low: 'Low' };

  const saveCheckIn = () => {
    if (mood && wouldLikeSupport !== null) setSaved(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backText}>‹ {copy.back}</Text>
        </Pressable>

        <Text style={styles.title}>{copy.wellbeing}</Text>
        <Text style={styles.intro}>
          {isHindi ? 'आज आप कैसा महसूस कर रहे हैं?' : 'How are you feeling today?'}
        </Text>

        {saved ? (
          <View style={styles.successCard} accessibilityRole="summary">
            <Text style={styles.successTitle}>
              {isHindi ? 'चेक-इन पूरा हुआ' : 'Check-in complete'}
            </Text>
            <Text style={styles.body}>
              {isHindi
                ? 'धन्यवाद। आपने जो चुना है, वह केवल इस ऐप सत्र में रखा गया है।'
                : 'Thank you. Your check-in is kept only in this app session.'}
            </Text>
            {wouldLikeSupport ? (
              <Text style={styles.supportNote}>
                {isHindi
                  ? 'आप चाहें तो किसी भरोसेमंद व्यक्ति से बात कर सकते हैं।'
                  : 'If you like, you can talk with someone you trust.'}
              </Text>
            ) : null}
            <Pressable accessibilityRole="button" onPress={() => setSaved(false)} style={styles.secondaryButton}>
              <Text style={styles.secondaryText}>{isHindi ? 'जवाब बदलें' : 'Edit check-in'}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.moodList} accessibilityRole="radiogroup">
              {moods.map((option) => {
                const selected = mood === option.key;
                return (
                  <Pressable
                    key={option.key}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={moodLabels[option.key]}
                    onPress={() => setMood(option.key)}
                    style={[styles.moodOption, selected && styles.moodSelected]}>
                    <Text style={styles.moodEmoji} accessible={false}>{option.emoji}</Text>
                    <Text style={styles.moodLabel}>{moodLabels[option.key]}</Text>
                    <View style={[styles.radio, selected && styles.radioSelected]}>
                      {selected ? <View style={styles.radioDot} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.question}>
              {isHindi ? 'क्या आप चाहेंगे कि कोई भरोसेमंद व्यक्ति आपसे बात करे?' : 'Would you like to talk with someone you trust?'}
            </Text>
            <View style={styles.supportOptions}>
              {([true, false] as const).map((answer) => {
                const selected = wouldLikeSupport === answer;
                return (
                  <Pressable
                    key={String(answer)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setWouldLikeSupport(answer)}
                    style={[styles.supportOption, selected && styles.supportSelected]}>
                    <Text style={styles.supportOptionText}>
                      {answer ? (isHindi ? 'हाँ' : 'Yes') : (isHindi ? 'अभी नहीं' : 'Not now')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !mood || wouldLikeSupport === null }}
              disabled={!mood || wouldLikeSupport === null}
              onPress={saveCheckIn}
              style={[styles.primaryButton, (!mood || wouldLikeSupport === null) && styles.disabledButton]}>
              <Text style={styles.primaryText}>{isHindi ? 'आज का चेक-इन सेव करें' : 'Save today’s check-in'}</Text>
            </Pressable>
          </>
        )}

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>{isHindi ? 'आपकी जानकारी' : 'About this check-in'}</Text>
          <Text style={styles.body}>
            {isHindi
              ? 'यह सामान्य दैनिक चेक-इन है, चिकित्सा सलाह या निदान नहीं। जवाब सर्वर पर नहीं भेजे जाते और ऐप बंद होने पर मिट जाते हैं।'
              : 'This is a simple daily check-in, not medical advice or a diagnosis. Answers are not sent to a server and are cleared when the app closes.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: SangathColors.canvas },
  container: { width: '100%', maxWidth: 800, alignSelf: 'center', padding: 20, paddingBottom: 36, gap: 14 },
  back: { minHeight: TouchTargets.minimum, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 8 },
  backText: { color: SangathColors.primary, fontSize: 17, fontWeight: '700' },
  title: { color: SangathColors.ink, fontSize: 28, lineHeight: 36, fontWeight: '800' },
  intro: { color: SangathColors.muted, fontSize: 19, lineHeight: 27, marginBottom: 4 },
  moodList: { gap: 10 },
  moodOption: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: SangathColors.border, backgroundColor: SangathColors.surface },
  moodSelected: { borderWidth: 2, borderColor: SangathColors.primary, backgroundColor: SangathColors.primaryTint },
  moodEmoji: { fontSize: 30 },
  moodLabel: { flex: 1, color: SangathColors.ink, fontSize: 18, fontWeight: '700' },
  radio: { width: 24, height: 24, borderWidth: 2, borderRadius: 12, borderColor: SangathColors.muted, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: SangathColors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: SangathColors.primary },
  question: { color: SangathColors.ink, fontSize: 17, lineHeight: 25, fontWeight: '700', marginTop: 6 },
  supportOptions: { flexDirection: 'row', gap: 10 },
  supportOption: { flex: 1, minHeight: TouchTargets.comfortable, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: SangathColors.border, borderRadius: 12, backgroundColor: SangathColors.surface, padding: 8 },
  supportSelected: { borderWidth: 2, borderColor: SangathColors.primary, backgroundColor: SangathColors.primaryTint },
  supportOptionText: { color: SangathColors.ink, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  primaryButton: { minHeight: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: SangathColors.primary, padding: 12, marginTop: 4 },
  disabledButton: { opacity: 0.45 },
  primaryText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  successCard: { backgroundColor: SangathColors.surface, borderColor: SangathColors.success, borderWidth: 1, borderRadius: 16, padding: 18, gap: 10 },
  successTitle: { color: SangathColors.success, fontSize: 21, fontWeight: '800' },
  supportNote: { color: SangathColors.ink, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  secondaryButton: { minHeight: TouchTargets.minimum, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: SangathColors.primaryTint, marginTop: 4 },
  secondaryText: { color: SangathColors.primary, fontSize: 16, fontWeight: '800' },
  notice: { backgroundColor: '#FFFFFF', borderColor: SangathColors.border, borderWidth: 1, borderRadius: 14, padding: 15, gap: 6, marginTop: 8 },
  noticeTitle: { color: SangathColors.ink, fontSize: 16, fontWeight: '800' },
  body: { color: SangathColors.muted, fontSize: 15, lineHeight: 22 },
});
