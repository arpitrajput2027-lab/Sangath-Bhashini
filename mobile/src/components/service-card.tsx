import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SangathColors, TouchTargets } from '@/constants/theme';

export type ServiceCardProps = {
  title: string;
  description: string;
  category?: string;
  icon?: string;
  accessibilityHint?: string;
  onPress: () => void;
};

export function ServiceCard({
  title,
  description,
  category,
  icon,
  accessibilityHint = 'Opens a short service information message',
  onPress,
}: ServiceCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}`}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View
        style={styles.categoryMark}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <Text style={icon ? styles.icon : styles.categoryMarkText}>
          {icon ?? category?.slice(0, 1)}
        </Text>
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Text style={styles.arrow} accessible={false}>
        ›
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 88,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SangathColors.border,
    backgroundColor: SangathColors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pressed: {
    opacity: 0.78,
  },
  categoryMark: {
    width: TouchTargets.comfortable,
    height: TouchTargets.comfortable,
    borderRadius: 14,
    backgroundColor: SangathColors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryMarkText: {
    color: SangathColors.primary,
    fontSize: 20,
    fontWeight: '800',
  },
  icon: {
    fontSize: 28,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: SangathColors.ink,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  description: {
    color: SangathColors.muted,
    fontSize: 15,
    lineHeight: 21,
  },
  arrow: {
    color: SangathColors.primary,
    fontSize: 28,
    lineHeight: 32,
  },
});
