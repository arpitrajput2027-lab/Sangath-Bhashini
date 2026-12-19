import { Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExternalLink } from '@/components/external-link';
import { LanguagePicker } from '@/components/language-picker';
import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';
import { governmentSchemes, type GovernmentScheme } from '@/features/schemes/data';
import { fetchScheme, isSchemeApiConfigured } from '@/services/schemes-api';

export default function SchemeDetailsScreen() {
  const { schemeId } = useLocalSearchParams<{ schemeId: string }>();
  const navigation = useRouter();
  const { language, copy } = useSangathLanguage();
  const localScheme = governmentSchemes.find((item) => item.id === schemeId);
  const [apiScheme, setApiScheme] = useState<GovernmentScheme | null>(null);
  const [apiError, setApiError] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isSchemeApiConfigured() || !schemeId) {
      return () => {
        active = false;
      };
    }

    fetchScheme(schemeId)
      .then((result) => {
        if (active) {
          setApiScheme(result);
          setApiError(false);
        }
      })
      .catch(() => {
        if (active) {
          setApiScheme(null);
          setApiError(true);
        }
      });

    return () => {
      active = false;
    };
  }, [schemeId]);

  const scheme = apiScheme ?? localScheme;

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.back}
            onPress={() => navigation.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <Text style={styles.backText}>‹ {copy.back}</Text>
          </Pressable>
          <LanguagePicker />
        </View>

        {scheme ? (
          <>
            <Text style={styles.eyebrow}>{copy.schemeDetails}</Text>
            <Text style={styles.title}>{scheme.title[language]}</Text>
            <Text style={styles.region}>{scheme.region[language]}</Text>
            <Text style={styles.department}>{scheme.department[language]}</Text>
            <Text style={styles.summary}>{scheme.summary[language]}</Text>

            <InfoSection title={copy.eligibility} body={scheme.eligibility[language]} />
            <InfoSection title={copy.benefits} body={scheme.benefit[language]} />
            <InfoSection title={copy.documents} body={scheme.documents[language]} />
            <InfoSection title={copy.application} body={scheme.application[language]} />

            <View style={styles.sourceCard}>
              <Text style={styles.sourceTitle}>{copy.source}</Text>
              <Text style={styles.sourceNote}>
                {apiError
                  ? language === 'hi'
                    ? 'सर्वर उपलब्ध नहीं है; स्थानीय सूची दिखाई जा रही है।'
                    : 'Server unavailable; showing the local catalogue.'
                  : scheme?.lastVerifiedAt
                    ? `${language === 'hi' ? 'स्रोत जाँचने की तारीख' : 'Source checked'}: ${scheme.lastVerifiedAt.slice(0, 10)}`
                    : copy.demoScope}
              </Text>
              <ExternalLink href={scheme.sourceUrl as Href & string} asChild>
                <Pressable
                  accessibilityRole="link"
                  style={({ pressed }) => [styles.sourceLink, pressed && styles.pressed]}>
                  <Text style={styles.sourceLinkText}>{scheme.sourceName} ↗</Text>
                </Pressable>
              </ExternalLink>
            </View>
            <Text style={styles.verificationNote}>{copy.verifyDetails}</Text>
          </>
        ) : (
          <View style={styles.notFound}>
            <Text style={styles.title}>{copy.schemeNotFound}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoSection({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.infoSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionBody}>{body}</Text>
    </View>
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
    paddingBottom: 40,
    gap: 14,
  },
  topRow: {
    minHeight: TouchTargets.minimum,
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    minHeight: TouchTargets.minimum,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 12,
  },
  backText: {
    color: SangathColors.primary,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
  eyebrow: {
    color: SangathColors.primary,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  title: {
    color: SangathColors.ink,
    fontSize: 27,
    lineHeight: 36,
    fontWeight: '800',
  },
  region: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: SangathColors.primaryTint,
    color: SangathColors.primary,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  department: {
    color: SangathColors.muted,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '600',
  },
  summary: {
    color: SangathColors.ink,
    fontSize: 17,
    lineHeight: 25,
  },
  infoSection: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SangathColors.border,
    backgroundColor: SangathColors.surface,
    gap: 7,
  },
  sectionTitle: {
    color: SangathColors.ink,
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '800',
  },
  sectionBody: {
    color: SangathColors.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  sourceCard: {
    padding: 18,
    borderRadius: 16,
    backgroundColor: SangathColors.primaryTint,
    gap: 8,
  },
  sourceTitle: {
    color: SangathColors.ink,
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '800',
  },
  sourceNote: {
    color: SangathColors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  sourceLink: {
    minHeight: TouchTargets.comfortable,
    justifyContent: 'center',
  },
  sourceLinkText: {
    color: SangathColors.primary,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  verificationNote: {
    color: SangathColors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  notFound: {
    padding: 18,
    borderRadius: 16,
    backgroundColor: SangathColors.surface,
  },
});
