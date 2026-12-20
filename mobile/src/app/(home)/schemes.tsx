import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { useAudioPlayer } from 'expo-audio';

import { LanguagePicker } from '@/components/language-picker';
import { ServiceCard } from '@/components/service-card';
import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';
import { governmentSchemes } from '@/features/schemes/data';
import { fetchSchemes, isSchemeApiConfigured } from '@/services/schemes-api';
import { synthesizeAssistantSpeech } from '@/services/assistant-api';

export default function GovernmentSchemesScreen() {
  const navigation = useRouter();
  const params = useLocalSearchParams<{ speak?: string }>();
  const { language, copy } = useSangathLanguage();
  const speechPlayer = useAudioPlayer(null);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string | null>(null);
  const [apiSchemes, setApiSchemes] = useState<typeof governmentSchemes | null>(null);
  const [apiError, setApiError] = useState(false);
  const [apiLoading, setApiLoading] = useState(false);
  const hasSpoken = useRef(false);


  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (!isSchemeApiConfigured()) {
        setApiSchemes(null);
        setApiError(false);
        setApiLoading(false);
        return;
      }

      setApiLoading(true);
      try {
        const result = await fetchSchemes(query, region);
        if (active) {
          setApiSchemes(result);
          setApiError(false);
        }
      } catch {
        if (active) {
          setApiSchemes(null);
          setApiError(true);
        }
      } finally {
        if (active) setApiLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, region]);

  useEffect(() => {
    if (params.speak !== '1' || hasSpoken.current || apiLoading) return;
    hasSpoken.current = true;
    const shown = apiSchemes ?? governmentSchemes;
    const titles = shown.map((scheme) => scheme.title[language]).join(', ');
    const announcement = language === 'hi'
      ? `संगत की छोटी डेमो सूची में ये योजनाएँ हैं: ${titles}। यह लाइव सरकारी खोज नहीं है; आवेदन से पहले आधिकारिक स्रोत पर जानकारी जाँचें।`
      : `Sangath's small curated demo catalogue shows ${shown.length} schemes: ${titles}. This is not a live government search; please check the official source before applying.`;
    if (Platform.OS === 'web') {
      Speech.speak(announcement, { language: language === 'hi' ? 'hi-IN' : 'en-IN' });
    } else {
      void synthesizeAssistantSpeech(announcement, language)
        .then((uri) => { speechPlayer.replace(uri); speechPlayer.play(); })
        .catch(() => Speech.speak(announcement, { language: language === 'hi' ? 'hi-IN' : 'en-IN' }));
    }
  }, [apiLoading, apiSchemes, language, params.speak, speechPlayer]);

  const filteredSchemes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return (apiSchemes ?? governmentSchemes).filter((scheme) => {
      const matchesText = `${scheme.title[language]} ${scheme.region[language]} ${scheme.summary[language]}`
        .toLocaleLowerCase()
        .includes(normalizedQuery);
      const matchesRegion = !region || scheme.region.en === region;
      return matchesText && matchesRegion;
    });
  }, [apiSchemes, language, query, region]);

  const regionOptions = [
    { value: null, label: language === 'hi' ? 'सभी क्षेत्र' : 'All regions' },
    { value: 'Central Government', label: language === 'hi' ? 'केंद्र सरकार' : 'Central Government' },
    { value: 'Maharashtra', label: language === 'hi' ? 'महाराष्ट्र' : 'Maharashtra' },
  ];

  const catalogueMessage = apiError
    ? language === 'hi'
      ? 'सर्वर उपलब्ध नहीं है; स्थानीय डेमो सूची दिखाई जा रही है।'
      : 'Server unavailable; showing the local demo catalogue.'
    : apiLoading
      ? language === 'hi'
        ? 'योजनाएँ लोड हो रही हैं…'
        : 'Loading schemes…'
      : apiSchemes
        ? language === 'hi'
          ? 'Sangath backend की छोटी डेमो सूची (लाइव सरकारी खोज नहीं)। आवेदन से पहले आधिकारिक स्रोत जाँचें।'
          : 'Curated demo catalogue from Sangath backend (not a live government search). Verify the official source before applying.'
        : copy.demoScope;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={styles.eyebrow}>{copy.essentialServices}</Text>
          <LanguagePicker />
        </View>
        <Text style={styles.heading}>{copy.schemes}</Text>
        <Text style={styles.intro}>{copy.schemesIntro}</Text>
        <Text accessibilityRole="text" style={styles.sourceNote}>{catalogueMessage}</Text>
        <TextInput
          accessibilityLabel={copy.searchSchemes}
          placeholder={copy.searchSchemes}
          placeholderTextColor={SangathColors.muted}
          returnKeyType="search"
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
          clearButtonMode="while-editing"
        />

        <Text style={styles.filterLabel}>
          {language === 'hi' ? 'क्षेत्र के अनुसार फ़िल्टर करें' : 'Filter by region'}
        </Text>
        <View style={styles.filterList}>
          {regionOptions.map((option) => {
            const selected = region === option.value;
            return (
              <Pressable
                key={option.value ?? 'all'}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setRegion(option.value)}
                style={[styles.filterChip, selected && styles.filterChipSelected]}>
                <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionHeading}>{copy.availableServices}</Text>
        {filteredSchemes.length > 0 ? (
          <View style={styles.schemeList}>
            {filteredSchemes.map((scheme) => (
              <ServiceCard
                key={scheme.id}
                title={scheme.title[language]}
                description={`${scheme.region[language]} · ${scheme.summary[language]}`}
                category={scheme.region[language]}
                icon="₹"
                accessibilityHint={copy.openScheme}
                onPress={() =>
                  navigation.push({
                    pathname: '/(home)/schemes/[schemeId]',
                    params: { schemeId: scheme.id },
                  })
                }
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{copy.noSchemes}</Text>
            <Text style={styles.emptyText}>{copy.noSchemesHint}</Text>
          </View>
        )}

        <Text style={styles.disclaimer}>{copy.verifyDetails}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: SangathColors.canvas,
  },
  content: {
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    padding: 20,
    paddingBottom: 36,
    gap: 12,
  },
  topRow: {
    minHeight: TouchTargets.minimum,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  eyebrow: {
    flex: 1,
    color: SangathColors.primary,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  heading: {
    color: SangathColors.ink,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '800',
  },
  intro: {
    color: SangathColors.muted,
    fontSize: 17,
    lineHeight: 25,
  },
  sourceNote: {
    color: SangathColors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  searchInput: {
    minHeight: TouchTargets.comfortable,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: SangathColors.border,
    borderRadius: 14,
    backgroundColor: SangathColors.surface,
    color: SangathColors.ink,
    fontSize: 17,
  },
  filterLabel: {
    color: SangathColors.ink,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  filterList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    minHeight: TouchTargets.minimum,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SangathColors.border,
    backgroundColor: SangathColors.surface,
  },
  filterChipSelected: {
    borderColor: SangathColors.primary,
    backgroundColor: SangathColors.primaryTint,
  },
  filterChipText: {
    color: SangathColors.ink,
    fontSize: 15,
    fontWeight: '600',
  },
  filterChipTextSelected: {
    color: SangathColors.primary,
    fontWeight: '800',
  },
  sectionHeading: {
    marginTop: 4,
    color: SangathColors.ink,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '800',
  },
  schemeList: {
    gap: 12,
  },
  emptyState: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SangathColors.border,
    backgroundColor: SangathColors.surface,
  },
  emptyTitle: {
    color: SangathColors.ink,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700',
  },
  emptyText: {
    color: SangathColors.muted,
    fontSize: 16,
    lineHeight: 23,
  },
  disclaimer: {
    marginTop: 4,
    padding: 14,
    borderRadius: 14,
    backgroundColor: SangathColors.primaryTint,
    color: SangathColors.ink,
    fontSize: 15,
    lineHeight: 22,
  },
});
