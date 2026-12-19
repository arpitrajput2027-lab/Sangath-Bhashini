import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

export default function ComplaintDetailsScreen() {
  const navigation = useRouter();
  const { complaintId } = useLocalSearchParams<{ complaintId: string }>();
  const { language, copy } = useSangathLanguage();
  const { findComplaint } = useComplaints();
  const localComplaint = complaintId ? findComplaint(complaintId) : undefined;
  const [serverComplaint, setServerComplaint] = useState<ReturnType<typeof findComplaint>>();
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const complaint = localComplaint ?? serverComplaint;

  useEffect(() => {
    let active = true;
    if (!complaintId || localComplaint || !isComplaintApiConfigured()) return () => { active = false; };

    setIsLoading(true);
    fetchComplaint(complaintId)
      .then((result) => {
        if (active) {
          setServerComplaint(result ?? undefined);
          setLoadError(false);
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [complaintId, localComplaint]);

  const savedAt = complaint
    ? new Date(complaint.createdAt).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN')
    : '';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <ComplaintScreenHeader />
        {complaint ? (
          <>
            <Text style={styles.eyebrow}>{copy.complaintConfirmation}</Text>
            <Text style={styles.heading}>{copy.complaintDetails}</Text>

            <View style={styles.referenceCard}>
              <Text style={styles.referenceLabel}>{copy.demoReferenceId}</Text>
              <Text selectable style={styles.referenceId}>
                {complaint.id}
              </Text>
              <Text style={styles.savedStatus}>
                {complaint.status === 'demo_received'
                  ? language === 'hi'
                    ? 'Sangath demo backend में प्राप्त (केवल डेमो)'
                    : 'Received by Sangath demo backend (demo only)'
                  : copy.savedLocally}
              </Text>
            </View>

            <InfoRow
              label={copy.categoryLabel}
              value={copy[categoryCopyKeys[complaint.category] as keyof typeof copy]}
            />
            <InfoRow label={copy.savedAtLabel} value={savedAt} />
            <InfoRow label={copy.descriptionLabel} value={complaint.description} />

            <View style={styles.notice}>
              <Text style={styles.noticeText}>{copy.noOfficialSubmission}</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.push('/(home)/complaints/track')}
              style={({ pressed }) => [styles.trackButton, pressed && styles.pressed]}>
              <Text style={styles.trackButtonText}>{copy.openComplaintTracker}</Text>
            </Pressable>
          </>
        ) : (
          <View style={styles.missingCard}>
            <Text style={styles.heading}>
              {isLoading
                ? language === 'hi' ? 'शिकायत खोज रहे हैं…' : 'Loading complaint…'
                : copy.complaintNotFound}
            </Text>
            <Text style={styles.missingText}>
              {loadError
                ? language === 'hi'
                  ? 'Backend से संपर्क नहीं हो सका। Internet और server जाँचें।'
                  : 'Could not reach the backend. Check the connection and server.'
                : copy.noSessionComplaints}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.replace('/(home)/complaints/track')}
              style={({ pressed }) => [styles.trackButton, pressed && styles.pressed]}>
              <Text style={styles.trackButtonText}>{copy.trackComplaint}</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text selectable style={styles.infoValue}>
        {value}
      </Text>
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
    fontSize: 27,
    lineHeight: 36,
    fontWeight: '800',
  },
  referenceCard: {
    padding: 18,
    borderRadius: 18,
    backgroundColor: SangathColors.primaryTint,
    gap: 6,
  },
  referenceLabel: {
    color: SangathColors.muted,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  referenceId: {
    color: SangathColors.ink,
    fontSize: 23,
    lineHeight: 31,
    fontWeight: '800',
  },
  savedStatus: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: SangathColors.surface,
    color: SangathColors.primary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
  infoRow: {
    padding: 16,
    borderWidth: 1,
    borderColor: SangathColors.border,
    borderRadius: 14,
    backgroundColor: SangathColors.surface,
    gap: 5,
  },
  infoLabel: {
    color: SangathColors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  infoValue: {
    color: SangathColors.ink,
    fontSize: 16,
    lineHeight: 24,
  },
  notice: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: SangathColors.primaryTint,
  },
  noticeText: {
    color: SangathColors.ink,
    fontSize: 15,
    lineHeight: 22,
  },
  trackButton: {
    minHeight: TouchTargets.comfortable,
    paddingHorizontal: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SangathColors.primary,
  },
  trackButtonText: {
    color: SangathColors.surface,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
  missingCard: {
    padding: 18,
    borderRadius: 16,
    backgroundColor: SangathColors.surface,
    gap: 12,
  },
  missingText: {
    color: SangathColors.muted,
    fontSize: 16,
    lineHeight: 24,
  },
});
