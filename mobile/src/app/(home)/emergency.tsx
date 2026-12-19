import { useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';

export default function EmergencyScreen() {
  const router = useRouter();
  const { language, copy } = useSangathLanguage();
  const isHindi = language === 'hi';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [savedContact, setSavedContact] = useState<{ name: string; phone: string } | null>(null);
  const [locationConsent, setLocationConsent] = useState(false);

  const saveContact = () => {
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/[^\d+]/g, '').trim();
    if (cleanName.length < 2 || cleanPhone.replace(/\D/g, '').length < 7) {
      Alert.alert(
        isHindi ? 'जानकारी जाँचें' : 'Check the details',
        isHindi ? 'नाम और सही फ़ोन नंबर भरें।' : 'Enter a name and a valid phone number.',
      );
      return;
    }
    setSavedContact({ name: cleanName, phone: cleanPhone });
    setName('');
    setPhone('');
  };

  const showDemoSos = () => {
    Alert.alert(
      isHindi ? 'SOS डेमो' : 'SOS demo',
      isHindi
        ? 'यह केवल डेमो है। कोई कॉल, संदेश या लोकेशन साझा नहीं की गई। तुरंत सहायता के लिए स्थानीय आपातकालीन सेवा से सीधे संपर्क करें।'
        : 'This is only a demo. No call, message, or location was sent. For immediate help, contact your local emergency service directly.',
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backText}>‹ {copy.back}</Text>
        </Pressable>

        <Text style={styles.title}>{copy.emergency}</Text>
        <Text style={styles.intro}>
          {isHindi
            ? 'भरोसेमंद संपर्क सेव करें और SOS डेमो देखें।'
            : 'Save a trusted contact and review the SOS demo.'}
        </Text>

        <View style={styles.notice} accessibilityRole="text">
          <Text style={styles.noticeTitle}>{isHindi ? 'ज़रूरी जानकारी' : 'Important'}</Text>
          <Text style={styles.body}>
            {isHindi
              ? 'यह स्क्रीन अभी किसी आपातकालीन सेवा से जुड़ी नहीं है। इसमें कोई कॉल, संदेश या लोकेशन साझा नहीं होगी।'
              : 'This screen is not connected to an emergency service. It will not place a call, send a message, or share your location.'}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>{isHindi ? 'भरोसेमंद संपर्क' : 'Trusted contact'}</Text>
        {savedContact ? (
          <View style={styles.contactCard}>
            <View style={styles.contactCopy}>
              <Text style={styles.contactName}>{savedContact.name}</Text>
              <Text style={styles.body}>{savedContact.phone}</Text>
              <Text style={styles.sessionNote}>
                {isHindi ? 'केवल इस ऐप सत्र में सेव है।' : 'Saved for this app session only.'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isHindi ? 'संपर्क हटाएँ' : 'Remove contact'}
              onPress={() => setSavedContact(null)}
              style={styles.removeButton}>
              <Text style={styles.removeText}>{isHindi ? 'हटाएँ' : 'Remove'}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.label}>{isHindi ? 'नाम' : 'Name'}</Text>
            <TextInput
              accessibilityLabel={isHindi ? 'संपर्क का नाम' : 'Contact name'}
              value={name}
              onChangeText={setName}
              placeholder={isHindi ? 'संपर्क का नाम' : 'Contact name'}
              style={styles.input}
              maxLength={60}
              returnKeyType="next"
            />
            <Text style={styles.label}>{isHindi ? 'फ़ोन नंबर' : 'Phone number'}</Text>
            <TextInput
              accessibilityLabel={isHindi ? 'संपर्क का फ़ोन नंबर' : 'Contact phone number'}
              value={phone}
              onChangeText={setPhone}
              placeholder={isHindi ? 'फ़ोन नंबर' : 'Phone number'}
              style={styles.input}
              keyboardType="phone-pad"
              maxLength={20}
            />
            <Pressable accessibilityRole="button" onPress={saveContact} style={styles.primaryButton}>
              <Text style={styles.primaryText}>{isHindi ? 'संपर्क सेव करें' : 'Save contact'}</Text>
            </Pressable>
          </View>
        )}

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: locationConsent }}
          onPress={() => setLocationConsent((current) => !current)}
          style={styles.consentRow}>
          <View style={[styles.checkbox, locationConsent && styles.checkboxChecked]}>
            {locationConsent ? <Text style={styles.checkmark}>✓</Text> : null}
          </View>
          <Text style={styles.consentText}>
            {isHindi
              ? 'मैं समझता/समझती हूँ कि यह डेमो लोकेशन नहीं लेता या साझा नहीं करता।'
              : 'I understand this demo does not access or share location.'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityHint={isHindi ? 'कोई कॉल या संदेश नहीं भेजा जाएगा' : 'No call or message will be sent'}
          onPress={showDemoSos}
          style={styles.sosButton}>
          <Text style={styles.sosButtonText}>{isHindi ? 'SOS डेमो देखें' : 'Preview SOS demo'}</Text>
        </Pressable>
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
  intro: { color: SangathColors.muted, fontSize: 17, lineHeight: 25, marginBottom: 6 },
  notice: { backgroundColor: '#FFF7E6', borderColor: '#E9CF91', borderWidth: 1, borderRadius: 16, padding: 16, gap: 6 },
  noticeTitle: { color: SangathColors.ink, fontSize: 17, fontWeight: '800' },
  body: { color: SangathColors.ink, fontSize: 16, lineHeight: 24 },
  sectionTitle: { color: SangathColors.ink, fontSize: 21, fontWeight: '800', marginTop: 10 },
  form: { gap: 9 },
  label: { color: SangathColors.ink, fontSize: 16, fontWeight: '700', marginTop: 5 },
  input: { minHeight: 54, borderWidth: 1, borderColor: SangathColors.border, borderRadius: 12, paddingHorizontal: 14, backgroundColor: SangathColors.surface, color: SangathColors.ink, fontSize: 17 },
  primaryButton: { minHeight: TouchTargets.comfortable, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: SangathColors.primary, marginTop: 6 },
  primaryText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  contactCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: SangathColors.surface, borderRadius: 16, borderWidth: 1, borderColor: SangathColors.border },
  contactCopy: { flex: 1, gap: 4 },
  contactName: { color: SangathColors.ink, fontSize: 18, fontWeight: '800' },
  sessionNote: { color: SangathColors.muted, fontSize: 14, lineHeight: 20 },
  removeButton: { minHeight: TouchTargets.minimum, justifyContent: 'center', paddingHorizontal: 10 },
  removeText: { color: '#A12A21', fontSize: 15, fontWeight: '700' },
  consentRow: { minHeight: TouchTargets.comfortable, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  checkbox: { width: 28, height: 28, borderRadius: 6, borderWidth: 2, borderColor: SangathColors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: SangathColors.surface },
  checkboxChecked: { backgroundColor: SangathColors.primary },
  checkmark: { color: '#FFFFFF', fontWeight: '800', fontSize: 18 },
  consentText: { flex: 1, color: SangathColors.ink, fontSize: 15, lineHeight: 22 },
  sosButton: { minHeight: 60, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#B42318', marginTop: 8, padding: 12 },
  sosButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
});
