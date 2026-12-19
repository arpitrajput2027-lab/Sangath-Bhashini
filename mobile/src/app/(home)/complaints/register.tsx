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

const categoryCopyKeys: Record<ComplaintCategory, string> = {
  pension: 'categoryPension',
  healthcare: 'categoryHealthcare',
  publicServices: 'categoryPublicServices',
  other: 'categoryOther',
};

const maxDescriptionLength = 1000;

export default function RegisterComplaintScreen() {
  const navigation = useRouter();
  const { copy } = useSangathLanguage();
  const { createComplaint } = useComplaints();
  const [category, setCategory] = useState<ComplaintCategory | null>(null);
  const [description, setDescription] = useState('');
  const canSave = category !== null && description.trim().length > 0;

  const saveDemoComplaint = () => {
    if (!category || !description.trim()) return;

    const complaint = createComplaint(category, description);
    navigation.push({
      pathname: '/(home)/complaints/[complaintId]',
      params: { complaintId: complaint.id },
    });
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
          <Text style={styles.noticeText}>{copy.complaintSessionNotice}</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          disabled={!canSave}
          onPress={saveDemoComplaint}
          style={({ pressed }) => [
            styles.submitButton,
            !canSave && styles.submitButtonDisabled,
            pressed && canSave && styles.pressed,
          ]}>
          <Text style={styles.submitText}>{copy.submitDemoComplaint}</Text>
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
