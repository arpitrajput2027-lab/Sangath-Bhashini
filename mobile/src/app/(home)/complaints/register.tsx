import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ComplaintScreenHeader } from '@/features/complaints/components/complaint-screen-header';
import {
  complaintCategoryKeys,
  useComplaints,
  type ComplaintCategory,
} from '@/features/complaints/context';
import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';
import { isComplaintApiConfigured } from '@/services/complaints-api';

const categoryCopyKeys: Record<ComplaintCategory, string> = {
  pension: 'categoryPension',
  healthcare: 'categoryHealthcare',
  publicServices: 'categoryPublicServices',
  other: 'categoryOther',
};

const maxDescriptionLength = 1000;

export default function RegisterComplaintScreen() {
  const navigation = useRouter();
  const { language, copy } = useSangathLanguage();
  const { createComplaint } = useComplaints();
  const [category, setCategory] = useState<ComplaintCategory | null>(null);
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const canSave = category !== null && description.trim().length > 0;

  const saveDemoComplaint = async () => {
    if (!category || !description.trim() || isSaving) return;

    setIsSaving(true);
    setSaveError('');
    try {
      const complaint = await createComplaint(category, description);
      navigation.push({
        pathname: '/(home)/complaints/[complaintId]',
        params: { complaintId: complaint.id },
      });
    } catch {
      setSaveError(
        language === 'hi'
          ? 'शिकायत backend में सेव नहीं हो सकी। Internet और server जाँचकर फिर कोशिश करें।'
          : 'The complaint could not be saved to the backend. Check the connection and server, then try again.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <ComplaintScreenHeader />
        <Text style={styles.eyebrow}>{copy.essentialServices}</Text>
        <Text style={styles.heading}>{copy.registerComplaint}</Text>
        <Text style={styles.intro}>{copy.complaintRegisterIntro}</Text>

        <Text style={styles.fieldLabel}>{copy.chooseComplaintCategory}</Text>
        <View
          style={styles.categoryList}
          accessibilityRole="radiogroup"
          accessibilityLabel={copy.chooseComplaintCategory}>
          {complaintCategoryKeys.map((item) => {
            const selected = category === item;
            const label = copy[categoryCopyKeys[item] as keyof typeof copy];
            return (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={() => setCategory(item)}
                style={[styles.categoryOption, selected && styles.categoryOptionSelected]}>
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.descriptionHeader}>
          <Text style={styles.fieldLabel}>{copy.complaintDescriptionLabel}</Text>
          <Text style={styles.counter} accessibilityLiveRegion="polite">
            {description.length}/{maxDescriptionLength}
          </Text>
        </View>
        <TextInput
          accessibilityLabel={copy.complaintDescriptionLabel}
          accessibilityHint={copy.complaintDescriptionPlaceholder}
          placeholder={copy.complaintDescriptionPlaceholder}
          placeholderTextColor={SangathColors.muted}
          value={description}
          onChangeText={setDescription}
          maxLength={maxDescriptionLength}
          multiline
          textAlignVertical="top"
          style={styles.descriptionInput}
        />

        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            {isComplaintApiConfigured()
              ? language === 'hi'
                ? 'यह विवरण Sangath के demo backend की local database में सेव होगा। इसे किसी सरकारी विभाग को नहीं भेजा जाएगा।'
                : 'This description will be saved in Sangath’s local demo database. It will not be sent to a government department.'
              : copy.complaintSessionNotice}
          </Text>
        </View>

        {saveError ? <Text accessibilityRole="alert" style={styles.errorText}>{saveError}</Text> : null}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave || isSaving }}
          disabled={!canSave || isSaving}
          onPress={saveDemoComplaint}
          style={({ pressed }) => [
            styles.submitButton,
            (!canSave || isSaving) && styles.submitButtonDisabled,
            pressed && canSave && !isSaving && styles.pressed,
          ]}>
          <Text style={styles.submitText}>
            {isSaving
              ? language === 'hi' ? 'सेव हो रहा है…' : 'Saving…'
              : copy.submitDemoComplaint}
          </Text>
        </Pressable>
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
    marginBottom: 4,
  },
  fieldLabel: {
    color: SangathColors.ink,
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '800',
  },
  categoryList: {
    gap: 8,
  },
  categoryOption: {
    minHeight: TouchTargets.comfortable,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: SangathColors.border,
    borderRadius: 14,
    backgroundColor: SangathColors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  categoryOptionSelected: {
    borderColor: SangathColors.primary,
    backgroundColor: SangathColors.primaryTint,
  },
  radio: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: SangathColors.muted,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: SangathColors.primary,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: SangathColors.primary,
  },
  categoryText: {
    flex: 1,
    color: SangathColors.ink,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '600',
  },
  categoryTextSelected: {
    color: SangathColors.primary,
    fontWeight: '800',
  },
  descriptionHeader: {
    marginTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  counter: {
    color: SangathColors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
    color: '#A12A21',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  descriptionInput: {
    minHeight: 150,
    padding: 14,
    borderWidth: 1,
    borderColor: SangathColors.border,
    borderRadius: 14,
    backgroundColor: SangathColors.surface,
    color: SangathColors.ink,
    fontSize: 17,
    lineHeight: 25,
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
  submitButton: {
    minHeight: 56,
    paddingHorizontal: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SangathColors.primary,
  },
  submitButtonDisabled: {
    opacity: 0.45,
  },
  submitText: {
    color: SangathColors.surface,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
});
