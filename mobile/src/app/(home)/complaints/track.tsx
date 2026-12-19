import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ComplaintScreenHeader } from '@/features/complaints/components/complaint-screen-header';
import { useComplaints, type ComplaintCategory } from '@/features/complaints/context';
import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';
import { fetchComplaint, isComplaintApiConfigured } from '@/services/complaints-api';

const categoryCopyKeys: Record<ComplaintCategory, string> = {
  pension: 'categoryPension',
  healthcare: 'categoryHealthcare',
  publicServices: 'categoryPublicServices',
  other: 'categoryOther',
};

export default function TrackComplaintScreen() {
  const navigation = useRouter();
  const { language, copy } = useSangathLanguage();
  const { complaints, findComplaint } = useComplaints();
  const [query, setQuery] = useState('');
  const [searchedId, setSearchedId] = useState('');
  const [serverComplaint, setServerComplaint] = useState<ReturnType<typeof findComplaint>>();
  const [searchError, setSearchError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const complaint = searchedId ? findComplaint(searchedId) ?? serverComplaint : undefined;
  const notFoundMessage = language === 'hi'
    ? 'इस ID की डेमो शिकायत नहीं मिली। ID जाँचकर फिर कोशिश करें।'
    : 'No demo complaint was found for this ID. Check it and try again.';

  const openDetails = (complaintId: string) => {
    navigation.push({
      pathname: '/(home)/complaints/[complaintId]',
      params: { complaintId },
    });
  };

  const search = async () => {
    const normalizedId = query.trim().toUpperCase();
    if (!normalizedId || isSearching) return;
    setSearchedId(normalizedId);
    setServerComplaint(undefined);
    setSearchError('');

    const sessionRecord = findComplaint(normalizedId);
    if (sessionRecord || !isComplaintApiConfigured()) return;

    setIsSearching(true);
    try {
      const result = await fetchComplaint(normalizedId);
      if (result) setServerComplaint(result);
      else setSearchError(notFoundMessage);
    } catch {
      setSearchError(
        language === 'hi'
          ? 'Backend से संपर्क नहीं हो सका। Internet और server जाँचें।'
          : 'Could not reach the backend. Check the connection and server.',
      );
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ComplaintScreenHeader />
        <Text style={styles.eyebrow}>{copy.essentialServices}</Text>
        <Text style={styles.heading}>{copy.trackComplaint}</Text>
        <Text style={styles.intro}>
          {language === 'hi'
            ? 'Backend से मिला ID या इस app session में बना demo ID डालें।'
            : 'Enter a backend reference ID or a demo ID created in this app session.'}
        </Text>

        <Text style={styles.fieldLabel}>{copy.complaintIdLabel}</Text>
        <TextInput
          accessibilityLabel={copy.complaintIdLabel}
          placeholder={language === 'hi' ? 'उदाहरण: SGT-CMP-…' : 'Example: SGT-CMP-…'}
          placeholderTextColor={SangathColors.muted}
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            setSearchedId('');
            setServerComplaint(undefined);
            setSearchError('');
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={search}
          style={styles.searchInput}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: query.trim().length === 0 || isSearching }}
          disabled={query.trim().length === 0 || isSearching}
          onPress={search}
          style={({ pressed }) => [
            styles.searchButton,
            (query.trim().length === 0 || isSearching) && styles.searchButtonDisabled,
            pressed && query.trim().length > 0 && styles.pressed,
          ]}>
          <Text style={styles.searchButtonText}>
            {isSearching ? (language === 'hi' ? 'खोज रहे हैं…' : 'Searching…') : copy.findComplaint}
          </Text>
        </Pressable>

        {searchedId.length > 0 && (
          complaint ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${copy.demoReferenceId} ${complaint.id}`}
              onPress={() => openDetails(complaint.id)}
              style={({ pressed }) => [styles.resultCard, pressed && styles.pressed]}>
              <Text style={styles.resultTitle}>
                {complaint.status === 'demo_received'
                  ? language === 'hi' ? 'Sangath demo backend में सेव' : 'Saved to Sangath demo backend'
                  : copy.savedLocally}
              </Text>
              <Text style={styles.referenceId}>{complaint.id}</Text>
              <Text style={styles.resultDescription}>
                {copy[categoryCopyKeys[complaint.category] as keyof typeof copy]}
              </Text>
            </Pressable>
          ) : (
            <View style={styles.notFoundCard}>
              <Text style={styles.notFoundText}>{searchError || notFoundMessage}</Text>
            </View>
          )
        )}

        <Text style={styles.sectionTitle}>{copy.recentComplaints}</Text>
        {complaints.length > 0 ? (
          <View style={styles.recentList}>
            {complaints.slice(0, 5).map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.id}. ${copy[categoryCopyKeys[item.category] as keyof typeof copy]}`}
                onPress={() => openDetails(item.id)}
                style={({ pressed }) => [styles.recentCard, pressed && styles.pressed]}>
                <Text style={styles.referenceId}>{item.id}</Text>
                <Text style={styles.resultDescription}>
                  {copy[categoryCopyKeys[item.category] as keyof typeof copy]}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.notFoundCard}>
            <Text style={styles.notFoundText}>{copy.noSessionComplaints}</Text>
          </View>
        )}

        <Text style={styles.notice}>{copy.noOfficialSubmission}</Text>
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
    paddingBottom: 40,
    gap: 12,
  },
  eyebrow: {
    color: SangathColors.primary,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  heading: {
    color: SangathColors.ink,
    fontSize: 29,
    lineHeight: 38,
    fontWeight: '800',
  },
  intro: {
    color: SangathColors.muted,
    fontSize: 17,
    lineHeight: 25,
  },
  fieldLabel: {
    marginTop: 4,
    color: SangathColors.ink,
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '800',
  },
  searchInput: {
    minHeight: TouchTargets.comfortable,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: SangathColors.border,
    borderRadius: 14,
    backgroundColor: SangathColors.surface,
    color: SangathColors.ink,
    fontSize: 17,
  },
  searchButton: {
    minHeight: TouchTargets.comfortable,
    paddingHorizontal: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SangathColors.primary,
  },
  searchButtonDisabled: {
    opacity: 0.45,
  },
  searchButtonText: {
    color: SangathColors.surface,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.72,
  },
  resultCard: {
    minHeight: TouchTargets.comfortable,
    padding: 16,
    borderWidth: 1,
    borderColor: SangathColors.primary,
    borderRadius: 16,
    backgroundColor: SangathColors.primaryTint,
    gap: 4,
  },
  resultTitle: {
    color: SangathColors.primary,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '800',
  },
  referenceId: {
    color: SangathColors.ink,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '800',
  },
  resultDescription: {
    color: SangathColors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  notFoundCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: SangathColors.border,
    borderRadius: 16,
    backgroundColor: SangathColors.surface,
  },
  notFoundText: {
    color: SangathColors.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  sectionTitle: {
    marginTop: 8,
    color: SangathColors.ink,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '800',
  },
  recentList: {
    gap: 8,
  },
  recentCard: {
    minHeight: TouchTargets.comfortable,
    padding: 14,
    borderWidth: 1,
    borderColor: SangathColors.border,
    borderRadius: 14,
    backgroundColor: SangathColors.surface,
    gap: 4,
  },
  notice: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: SangathColors.primaryTint,
    color: SangathColors.ink,
    fontSize: 15,
    lineHeight: 22,
  },
});
