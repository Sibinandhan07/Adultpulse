import { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Learner, listLearners } from '../services/learners';
import { getLearnerProgress, ProgressData } from '../services/progress';
import { colors, radii, spacing, typography } from '../theme/tokens';

type ProgressScreenProps = { onBack: () => void };

const skillLabels = [
  { key: 'reading', label: 'Reading' },
  { key: 'writing', label: 'Writing' },
  { key: 'mathematics', label: 'Mathematics' },
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'comprehension', label: 'Comprehension' },
] as const;

export function ProgressScreen({ onBack }: ProgressScreenProps) {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [learnerId, setLearnerId] = useState('');
  const [progress, setProgress] = useState<ProgressData>({
    assessments: [],
    lessons: [],
    lessonProgress: [],
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void listLearners().then((result) => {
      setLearners(result.data);
      setError(result.error ?? '');
    });
  }, []);

  const selectLearner = async (id: string) => {
    setLearnerId(id);
    setLoading(true);
    const result = await getLearnerProgress(id);
    setProgress(result.data);
    setError(result.error ?? '');
    setLoading(false);
  };

  const current = progress.assessments[0];
  const previous = progress.assessments[1];
  const completed = progress.lessons.filter((lesson) =>
    progress.lessonProgress.some(
      (item) => item.lesson_id === lesson.id && item.status === 'completed',
    ),
  ).length;
  const totalLessons = progress.lessons.length;
  const pending = Math.max(0, totalLessons - completed);
  const lessonPercent = totalLessons
    ? Math.round((completed / totalLessons) * 100)
    : 0;

  const skillData = current
    ? skillLabels.map(({ key, label }) => {
        const change = previous ? current[key] - previous[key] : 0;
        return { key, label, value: current[key], change };
      })
    : [];

  const supportAreas = skillData
    .filter((skill) => skill.value < 60)
    .map((skill) => skill.label);
  const improvements = skillData
    .filter((skill) => skill.change > 0)
    .map((skill) => skill.label);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Learning progress</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? <Text style={styles.loading}>Loading progress...</Text> : null}

        <Text style={styles.fieldLabel}>Select learner</Text>
        <ScrollView horizontal contentContainerStyle={styles.learnerChoices} showsHorizontalScrollIndicator={false}>
          {learners.map((learner) => (
            <Pressable
              key={learner.id}
              onPress={() => selectLearner(learner.id)}
              style={[styles.choice, learnerId === learner.id && styles.choiceSelected]}
            >
              <Text style={styles.choiceName}>{learner.full_name}</Text>
              <Text style={styles.choiceCode}>{learner.learner_id}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {learnerId ? (
          <>
            <View style={styles.summary}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{lessonPercent}%</Text>
                <Text style={styles.summaryLabel}>Lessons complete</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{completed}</Text>
                <Text style={styles.summaryLabel}>Completed</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{pending}</Text>
                <Text style={styles.summaryLabel}>Pending</Text>
              </View>
            </View>

            <View style={styles.chartCard}>
              <Text style={styles.sectionTitle}>Skill progress</Text>
              {skillData.map((skill) => (
                <View key={skill.key} style={styles.skillRow}>
                  <View style={styles.skillHeader}>
                    <Text style={styles.skillName}>{skill.label}</Text>
                    <Text style={styles.skillValue}>{skill.value}%</Text>
                  </View>
                  <View style={styles.skillTrack}>
                    <View style={[styles.skillFill, { width: `${Math.min(100, skill.value)}%` }]} />
                  </View>
                  {previous ? (
                    <Text style={[styles.change, skill.change < 0 && styles.changeNegative]}>
                      {skill.change >= 0 ? '+' : ''}{skill.change.toFixed(1)} vs previous assessment
                    </Text>
                  ) : null}
                </View>
              ))}
              {!skillData.length ? (
                <Text style={styles.empty}>No assessment results recorded for this learner.</Text>
              ) : null}
            </View>

            <View style={styles.supportCard}>
              <Text style={styles.sectionTitle}>Support summary</Text>
              <Text style={styles.supportLabel}>Improvement</Text>
              <Text style={styles.supportText}>
                {improvements.length ? improvements.join(', ') : 'No recorded increase in the latest assessment comparison.'}
              </Text>
              <Text style={styles.supportLabel}>Areas requiring support</Text>
              <Text style={styles.supportText}>
                {supportAreas.length ? supportAreas.join(', ') : 'No skill is below the 60% support threshold.'}
              </Text>
            </View>

            <View style={styles.lessonCard}>
              <Text style={styles.sectionTitle}>Recorded lessons</Text>
              {progress.lessons.length ? (
                progress.lessons.map((lesson) => {
                  const status =
                    progress.lessonProgress.find((item) => item.lesson_id === lesson.id)?.status ?? 'pending';
                  return (
                    <View key={lesson.id} style={styles.lessonRow}>
                      <View>
                        <Text style={styles.lessonTitle}>{lesson.title}</Text>
                        <Text style={styles.lessonSkill}>{lesson.skill}</Text>
                      </View>
                      <Text style={[styles.lessonStatus, status === 'completed' && styles.completed]}>
                        {status}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <Text style={styles.empty}>No active lessons are recorded.</Text>
              )}
            </View>
          </>
        ) : (
          <Text style={styles.empty}>Select a learner to view recorded progress.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.slate50 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { ...typography.caption, color: colors.navy800 },
  title: { ...typography.title, color: colors.navy950 },
  back: { borderWidth: 1, borderColor: colors.navy800, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  backText: { ...typography.caption, color: colors.navy900 },
  error: { ...typography.label, color: colors.danger, backgroundColor: '#FFF0F2', borderRadius: radii.sm, padding: spacing.md },
  loading: { ...typography.caption, color: colors.navy800 },
  fieldLabel: { ...typography.label, color: colors.navy900 },
  learnerChoices: { gap: spacing.sm },
  choice: { minWidth: 150, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, padding: spacing.md },
  choiceSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  choiceName: { ...typography.label, color: colors.navy950 },
  choiceCode: { ...typography.caption, color: colors.navy800 },
  summary: { flexDirection: 'row', gap: spacing.sm },
  summaryItem: { flex: 1, alignItems: 'center', borderRadius: radii.md, backgroundColor: colors.navy900, paddingVertical: spacing.md },
  summaryValue: { color: colors.cyan300, fontSize: 22, fontWeight: '800' },
  summaryLabel: { ...typography.caption, color: colors.white, textAlign: 'center' },
  chartCard: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.navy900, padding: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.navy950 },
  skillRow: { gap: spacing.xs },
  skillHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  skillName: { ...typography.caption, color: colors.white },
  skillValue: { ...typography.label, color: colors.cyan300 },
  skillTrack: { height: 9, overflow: 'hidden', borderRadius: radii.pill, backgroundColor: colors.navy800 },
  skillFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.cyan500 },
  change: { ...typography.caption, color: colors.cyan300 },
  changeNegative: { color: '#FF9AA8' },
  supportCard: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  supportLabel: { ...typography.label, color: colors.navy900, marginTop: spacing.sm },
  supportText: { ...typography.body, color: colors.slate700 },
  lessonCard: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  lessonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.slate100, paddingTop: spacing.sm },
  lessonTitle: { ...typography.label, color: colors.navy950 },
  lessonSkill: { ...typography.caption, color: colors.slate500, textTransform: 'capitalize' },
  lessonStatus: { ...typography.caption, color: colors.danger, textTransform: 'capitalize' },
  completed: { color: colors.success },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center' },
});
