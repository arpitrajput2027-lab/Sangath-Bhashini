
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { LanguagePicker } from '@/components/language-picker';
import { ServiceCard } from '@/components/service-card';
import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';

export default function HomeScreen() {
  const navigation = useRouter();
  const { copy, language } = useSangathLanguage();
  const showComingSoon = (feature: string) => {
    Alert.alert(feature, copy.comingSoon);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>SANGATH</Text>
            <Text style={styles.tagline}>{copy.tagline}</Text>
          </View>
          <LanguagePicker />
        </View>

        {/* Welcome */}
        <View style={styles.welcome}>
          <Text style={styles.greeting}>{copy.greeting}</Text>
          <Text style={styles.welcomeText}>
            {copy.welcome}
          </Text>
        </View>

        {/* Voice Assistant */}
        <Pressable
          style={styles.voiceCard}
          onPress={() => navigation.push({ pathname: '/(home)/assistant', params: { autoStart: '1' } })}
          accessibilityRole="button"
          accessibilityLabel={`${copy.voiceTitle}, voice assistant`}
        >
          <Text style={styles.mic}>🎙️</Text>
          <Text style={styles.voiceTitle}>{copy.voiceTitle}</Text>
          <Text style={styles.voiceSubtitle}>
            {language === 'hi' ? 'बोलकर या लिखकर पूछें' : 'Speak or type a question'}
          </Text>
          <View style={styles.voiceButton}>
            <Text style={styles.voiceButtonText}>{language === 'hi' ? 'बोलकर पूछें' : copy.tapToSpeak}</Text>
          </View>
        </Pressable>

        {/* Services */}
        <Text style={styles.sectionTitle}>{copy.essentialServices}</Text>

        <View style={styles.serviceList}>
          <ServiceCard
            icon="🏛️"
            title={copy.schemes}
            description={copy.schemesDescription}
            accessibilityHint={copy.serviceComingSoonHint}
          onPress={() => navigation.push('/(home)/schemes')}
          />

          <ServiceCard
            icon="📝"
            title={copy.registerComplaint}
            description={copy.registerComplaintDescription}
          accessibilityHint={copy.registerComplaintHint}
          onPress={() => navigation.push('/(home)/complaints/register')}
          />

          <ServiceCard
            icon="📋"
            title={copy.trackComplaint}
            description={copy.trackComplaintDescription}
          accessibilityHint={copy.trackComplaintHint}
          onPress={() => navigation.push('/(home)/complaints/track')}
          />

          <ServiceCard
            icon="❤️"
            title={copy.wellbeing}
            description={copy.wellbeingDescription}
            accessibilityHint={copy.serviceComingSoonHint}
            onPress={() => navigation.push('/(home)/wellbeing')}
          />
        </View>

        {/* Emergency */}
        <Pressable
          style={styles.emergency}
          onPress={() => navigation.push('/(home)/emergency')}
          accessibilityRole="button"
          accessibilityLabel={copy.emergency}
        >
          <Text style={styles.emergencyEmoji}>🚨</Text>
          <View style={styles.emergencyText}>
            <Text style={styles.emergencyTitle}>{copy.emergency}</Text>
            <Text style={styles.emergencySubtitle}>
              {copy.emergencyDescription}
            </Text>
          </View>
          <Text style={styles.emergencyArrow}>›</Text>
        </Pressable>

        <Text style={styles.footer}>
          {copy.footer} ❤️
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: SangathColors.canvas,
  },
  container: {
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    padding: 20,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  brand: {
    fontSize: 25,
    fontWeight: '800',
    color: SangathColors.primary,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: 15,
    lineHeight: 21,
    color: SangathColors.muted,
    marginTop: 3,
  },
  welcome: {
    marginBottom: 22,
  },
  greeting: {
    fontSize: 29,
    fontWeight: '800',
    color: SangathColors.ink,
  },
  welcomeText: {
    fontSize: 17,
    color: SangathColors.muted,
    marginTop: 7,
  },
  voiceCard: {
    backgroundColor: SangathColors.primary,
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    marginBottom: 30,
  },
  mic: {
    fontSize: 42,
    marginBottom: 8,
  },
  voiceTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  voiceSubtitle: {
    fontSize: 15,
    color: '#E6F3FF',
    marginTop: 6,
  },
  voiceButton: {
    backgroundColor: '#FFFFFF',
    minHeight: TouchTargets.minimum,
    paddingHorizontal: 24,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    marginTop: 18,
  },
  voiceButtonText: {
    color: SangathColors.primary,
    fontWeight: '800',
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: SangathColors.ink,
    marginBottom: 14,
  },
  serviceList: {
    gap: 12,
  },
  emergency: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTargets.comfortable,
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#F2C5C5',
    borderRadius: 16,
    padding: 17,
    marginTop: 12,
  },
  emergencyEmoji: {
    fontSize: 30,
    marginRight: 14,
  },
  emergencyText: {
    flex: 1,
  },
  emergencyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#B42318',
  },
  emergencySubtitle: {
    fontSize: 15,
    lineHeight: 21,
    color: '#7A3333',
    marginTop: 4,
  },
  emergencyArrow: {
    fontSize: 28,
    color: '#B42318',
  },
  footer: {
    textAlign: 'center',
    color: SangathColors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 24,
  },
});
