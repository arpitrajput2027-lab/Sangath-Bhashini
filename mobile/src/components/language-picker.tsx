import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSangathLanguage, type Language } from '@/contexts/language-context';
import { SangathColors, TouchTargets } from '@/constants/theme';

const options: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिंदी' },
];

export function LanguagePicker() {
  const { language, setLanguage, copy } = useSangathLanguage();
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${copy.language}: ${options.find((option) => option.value === language)?.label}`}
        accessibilityHint="Opens language choices"
        onPress={() => setVisible(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}>
        <Text style={styles.triggerText}>{language === 'en' ? 'English' : 'हिंदी'}</Text>
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}>
        <View style={styles.backdrop}>
          <View
            style={styles.dialog}
            accessibilityRole="radiogroup"
            accessibilityLabel={copy.language}>
            <Text style={styles.title}>{copy.language}</Text>
            {options.map((option) => {
              const selected = language === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setLanguage(option.value);
                    setVisible(false);
                  }}
                  style={[styles.option, selected && styles.optionSelected]}>
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                    {option.label}
                  </Text>
                  {selected && <Text style={styles.selectedMark} accessible={false}>✓</Text>}
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              onPress={() => setVisible(false)}
              style={styles.closeButton}>
              <Text style={styles.closeText}>{copy.close}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minWidth: 84,
    minHeight: TouchTargets.minimum,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: SangathColors.border,
    backgroundColor: SangathColors.surface,
  },
  triggerText: {
    color: SangathColors.primary,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  backdrop: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: 'rgba(12, 26, 40, 0.48)',
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    padding: 20,
    borderRadius: 22,
    backgroundColor: SangathColors.surface,
    gap: 10,
  },
  title: {
    marginBottom: 4,
    color: SangathColors.ink,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '800',
  },
  option: {
    minHeight: TouchTargets.comfortable,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: SangathColors.border,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionSelected: {
    borderColor: SangathColors.primary,
    backgroundColor: SangathColors.primaryTint,
  },
  optionText: {
    color: SangathColors.ink,
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
  },
  optionTextSelected: {
    color: SangathColors.primary,
    fontWeight: '800',
  },
  selectedMark: {
    color: SangathColors.primary,
    fontSize: 20,
    fontWeight: '800',
  },
  closeButton: {
    minHeight: TouchTargets.minimum,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: SangathColors.muted,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
});
