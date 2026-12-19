import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LanguagePicker } from '@/components/language-picker';
import { ServiceCard } from '@/components/service-card';
import { SangathColors, TouchTargets } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';

const categoryKeys = ['all', 'benefits', 'complaints', 'wellbeing'] as const;
type CategoryKey = (typeof categoryKeys)[number];
type ServiceKey = 'schemes' | 'registerComplaint' | 'trackComplaint' | 'wellbeing';

const categoryCopyKeys: Record<CategoryKey, string> = {
  all: 'categoryAll',
  benefits: 'categoryBenefits',
  complaints: 'categoryComplaints',
  wellbeing: 'categoryWellbeing',
};

const services: { key: ServiceKey; category: Exclude<CategoryKey, 'all'>; descriptionKey: string }[] = [
  { key: 'schemes', category: 'benefits', descriptionKey: 'schemesDescription' },
  { key: 'registerComplaint', category: 'complaints', descriptionKey: 'registerComplaintDescription' },
  { key: 'trackComplaint', category: 'complaints', descriptionKey: 'trackComplaintDescription' },
  { key: 'wellbeing', category: 'wellbeing', descriptionKey: 'wellbeingDescription' },
];

export default function ExploreScreen() {
  const { copy } = useSangathLanguage();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('all');

  const filteredServices = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return services.filter((service) => {
      const matchesCategory = selectedCategory === 'all' || service.category === selectedCategory;
      const title = copy[service.key];
      const description = copy[service.descriptionKey as keyof typeof copy];
      const category = copy[categoryCopyKeys[service.category] as keyof typeof copy];
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${title} ${description} ${category}`.toLocaleLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [copy, query, selectedCategory]);

  const showServiceInfo = (title: string, description: string) => {
    Alert.alert(title, `${description} ${copy.servicePreparing}`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={styles.eyebrow}>{copy.exploreEyebrow}</Text>
          <LanguagePicker />
        </View>
        <Text style={styles.heading}>{copy.explore}</Text>
        <Text style={styles.intro}>{copy.exploreIntro}</Text>

        <TextInput
          accessibilityLabel={copy.searchServices}
          placeholder={copy.searchServices}
          placeholderTextColor={SangathColors.muted}
          returnKeyType="search"
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
          clearButtonMode="while-editing"
        />

        <Text style={styles.sectionHeading}>{copy.browseTopics}</Text>
        <View
          style={styles.categoryList}
          accessibilityRole="radiogroup"
          accessibilityLabel={copy.browseTopics}>
          {categoryKeys.map((category) => {
            const selected = selectedCategory === category;
            return (
              <Pressable
                key={category}
                accessibilityRole="radio"
                accessibilityLabel={copy[categoryCopyKeys[category] as keyof typeof copy]}
                accessibilityState={{ selected }}
                onPress={() => setSelectedCategory(category)}
                style={[styles.categoryButton, selected && styles.categoryButtonSelected]}>
                <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>
                  {copy[categoryCopyKeys[category] as keyof typeof copy]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.serviceHeadingRow}>
          <Text style={styles.sectionHeading}>{copy.availableServices}</Text>
          <Text style={styles.resultCount} accessibilityLiveRegion="polite">
            {filteredServices.length} {copy.found}
          </Text>
        </View>

        {filteredServices.length > 0 ? (
          <View style={styles.serviceList}>
            {filteredServices.map((service) => (
              <ServiceCard
                key={service.key}
                title={copy[service.key]}
                description={copy[service.descriptionKey as keyof typeof copy]}
                category={copy[categoryCopyKeys[service.category] as keyof typeof copy]}
                onPress={() =>
                  showServiceInfo(
                    copy[service.key],
                    copy[service.descriptionKey as keyof typeof copy],
                  )
                }
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{copy.noServices}</Text>
            <Text style={styles.emptyDescription}>{copy.noServicesHint}</Text>
          </View>
        )}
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
    gap: 10,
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
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heading: {
    color: SangathColors.ink,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
  },
  intro: {
    color: SangathColors.muted,
    fontSize: 17,
    lineHeight: 25,
    marginBottom: 10,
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
    color: SangathColors.ink,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '800',
  },
  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  categoryButton: {
    minHeight: TouchTargets.minimum,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: SangathColors.border,
    backgroundColor: SangathColors.surface,
  },
  categoryButtonSelected: {
    borderColor: SangathColors.primary,
    backgroundColor: SangathColors.primary,
  },
  categoryText: {
    color: SangathColors.ink,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  categoryTextSelected: {
    color: SangathColors.surface,
  },
  serviceHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 2,
  },
  resultCount: {
    color: SangathColors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  serviceList: {
    gap: 12,
  },
  emptyState: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: SangathColors.surface,
    borderWidth: 1,
    borderColor: SangathColors.border,
  },
  emptyTitle: {
    color: SangathColors.ink,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700',
  },
  emptyDescription: {
    marginTop: 4,
    color: SangathColors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
});
