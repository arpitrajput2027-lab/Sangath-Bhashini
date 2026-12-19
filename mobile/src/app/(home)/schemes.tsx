import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LanguagePicker } from '@/components/language-picker';
import { ServiceCard } from '@/components/service-card';
import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';
import { governmentSchemes } from '@/features/schemes/data';

export default function GovernmentSchemesScreen() {
  const navigation = useRouter();
  const { language, copy } = useSangathLanguage();
  const [query, setQuery] = useState('');

  const filteredSchemes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return governmentSchemes.filter((scheme) =>
      `${scheme.title[language]} ${scheme.region[language]} ${scheme.summary[language]}`
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    );
  }, [language, query]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={styles.eyebrow}>{copy.essentialServices}</Text>
          <LanguagePicker />
        </View>
        <Text style={styles.heading}>{copy.schemes}</Text>
        <Text style={styles.intro}>{copy.schemesIntro}</Text>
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
