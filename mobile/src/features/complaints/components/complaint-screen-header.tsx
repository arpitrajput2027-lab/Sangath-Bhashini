import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LanguagePicker } from '@/components/language-picker';
import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';

export function ComplaintScreenHeader() {
  const navigation = useRouter();
  const { copy } = useSangathLanguage();

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.back();
    } else {
      navigation.replace('/(home)');
    }
  };

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copy.back}
        onPress={goBack}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
        <Text style={styles.backText}>‹ {copy.back}</Text>
      </Pressable>
      <LanguagePicker />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: TouchTargets.minimum,
    marginTop: 8,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  backButton: {
    minHeight: TouchTargets.minimum,
    minWidth: TouchTargets.comfortable,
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
});
