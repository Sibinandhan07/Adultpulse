import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { Learner, listLearners } from '../services/learners';
import {
  AchievementBadge,
  LearningGoal,
  listBadges,
  listGoals,
  saveGoal,
  updateGoalProgress,
} from '../services/goals';
import { listAssessments } from '../services/assessments';
import { colors, radii, spacing, typography } from '../theme/tokens';

type GoalsScreenProps = { onBack: () => void };

export function GoalsScreen({ onBack }: GoalsScreenProps) {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [learnerId, setLearnerId] = useState('');
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [badges, setBadges] = useState<AchievementBadge[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [unit, setUnit] = useState('percent');
  const [dueDate, setDueDate] = useState('');
  const [improvement, setImprovement] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    void listLearners().then((result) => {
      setLearners(result.data);
      setError(result.error ?? '');
    });
  }, []);

  const loadLearner = async (id: string) => {
    setLearnerId(id);
    const [goalResult, badgeResult, assessmentResult] = await Promise.all([
      listGoals(id),
      listBadges(id),
      listAssessments(id),
    ]);
    setGoals(goalResult.data);
    setBadges(badgeResult.data);
    setError(goalResult.error ?? badgeResult.error ?? assessmentResult.error ?? '');
    if (assessmentResult.data.length >= 2) {
      const latest = assessmentResult.data[0];
      const previous = assessmentResult.data[1];
      const latestAverage = (
        latest.reading + latest.writing + latest.mathematics +
        latest.vocabulary + latest.comprehension
      ) / 5;
      const previousAverage = (
        previous.reading + previous.writing + previous.mathematics +
        previous.vocabulary + previous.comprehension
      ) / 5;
      setImprovement(Number((latestAverage - previousAverage).toFixed(1)));
    } else {
      setImprovement(null);
    }
  };

  const createGoal = async () => {
    setError('');
    setNotice('');
    const target = Number(targetValue);
    const current = Number(currentValue || 0);
    if (!learnerId || title.trim().length < 2 || !Number.isFinite(target) || target <= 0 ||
      !Number.isFinite(current) || current < 0) {
      setError('Select a learner and enter valid goal values.');
      return;
    }
    const result = await saveGoal({
      learnerId,
      title: title.trim(),
      description: description.trim(),
      targetValue: target,
      currentValue: current,
      unit: unit.trim() || 'percent',
      dueDate,
    });
    if (result.error) {
      setError(result.error);
      return;
    }
    setShowForm(false);
    setTitle('');
    setDescription('');
    setTargetValue('');
    setCurrentValue('');
    setDueDate('');
    setNotice('Learning goal added.');
    await loadLearner(learnerId);
  };

  const updateProgress = async (goal: LearningGoal, value: number) => {
    if (!Number.isFinite(value) || value < 0) return;
    const previousStatus = goal.status;
    const result = await updateGoalProgress(goal.id, value);
    if (result.error) {
      setError(result.error);
      return;
    }
    await loadLearner(goal.learner_id);
    if (previousStatus !== 'achieved' && value >= goal.target_value) {
      setNotice(`Goal achieved: ${goal.title}`);
      Alert.alert('Goal achieved!', `Congratulations — you achieved "${goal.title}".`);
    }
  };

  const achieved = goals.filter((goal) => goal.status === 'achieved').length;
  const active = goals.filter((goal) => goal.status === 'active').length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Goals & achievements</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        <Text style={styles.fieldLabel}>Learner</Text>
        <ScrollView horizontal contentContainerStyle={styles.learnerChoices} showsHorizontalScrollIndicator={false}>
          {learners.map((learner) => (
            <Pressable
              key={learner.id}
              onPress={() => loadLearner(learner.id)}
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
                <Text style={styles.summaryValue}>{active}</Text>
                <Text style={styles.summaryLabel}>Active goals</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{achieved}</Text>
                <Text style={styles.summaryLabel}>Achieved</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{badges.length}</Text>
                <Text style={styles.summaryLabel}>Badges</Text>
              </View>
            </View>

            {improvement !== null ? (
              <View style={styles.improvementCard}>
                <Text style={styles.sectionTitle}>Learning improvement</Text>
                <Text style={styles.improvementValue}>
                  {improvement >= 0 ? '+' : ''}{improvement} points
                </Text>
                <Text style={styles.improvementText}>
                  Change from the previous to the latest assessment average.
                </Text>
              </View>
            ) : null}

            <AppButton
              label={showForm ? 'Close goal form' : 'Create learning goal'}
              onPress={() => setShowForm((current) => !current)}
              variant="secondary"
            />

            {showForm ? (
              <View style={styles.form}>
                <Text style={styles.sectionTitle}>New goal</Text>
                <AppInput label="Goal title" onChangeText={setTitle} value={title} />
                <AppInput label="Description" onChangeText={setDescription} value={description} />
                <AppInput keyboardType="numeric" label="Target value" onChangeText={setTargetValue} value={targetValue} />
                <AppInput keyboardType="numeric" label="Current value" onChangeText={setCurrentValue} value={currentValue} />
                <AppInput label="Unit (for example percent or lessons)" onChangeText={setUnit} value={unit} />
                <Text style={styles.fieldLabel}>Due date (YYYY-MM-DD)</Text>
                <TextInput style={styles.input} value={dueDate} onChangeText={setDueDate} />
                <AppButton label="Save goal" onPress={createGoal} />
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Goals</Text>
            {goals.map((goal) => {
              const percent = goal.target_value
                ? Math.min(100, Math.round((goal.current_value / goal.target_value) * 100))
                : 0;
              return (
                <View key={goal.id} style={styles.goalCard}>
                  <View style={styles.goalHeader}>
                    <View style={styles.goalIdentity}>
                      <Text style={styles.goalTitle}>{goal.title}</Text>
                      {goal.description ? <Text style={styles.goalDescription}>{goal.description}</Text> : null}
                    </View>
                    <Text style={[styles.goalStatus, goal.status === 'achieved' && styles.achieved]}>
                      {goal.status}
                    </Text>
                  </View>
                  <Text style={styles.progressText}>
                    {goal.current_value} / {goal.target_value} {goal.unit} · {percent}%
                  </Text>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${percent}%` }]} />
                  </View>
                  {goal.status !== 'achieved' ? (
                    <View style={styles.progressUpdate}>
                      <TextInput
                        keyboardType="numeric"
                        onSubmitEditing={(event) => updateProgress(goal, Number(event.nativeEvent.text))}
                        placeholder="Update current value"
                        style={styles.progressInput}
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
            {!goals.length ? <Text style={styles.empty}>No goals have been created yet.</Text> : null}

            <Text style={styles.sectionTitle}>Achievement badges</Text>
            <View style={styles.badgeGrid}>
              {badges.map((badge) => (
                <View key={badge.id} style={styles.badge}>
                  <Text style={styles.badgeIcon}>★</Text>
                  <Text style={styles.badgeName}>{badge.name}</Text>
                  {badge.description ? <Text style={styles.badgeDescription}>{badge.description}</Text> : null}
                </View>
              ))}
            </View>
            {!badges.length ? <Text style={styles.empty}>Achievement badges will appear here.</Text> : null}
          </>
        ) : (
          <Text style={styles.empty}>Select a learner to view goals and achievements.</Text>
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
  notice: { ...typography.label, color: colors.success, backgroundColor: '#EAF8F4', borderRadius: radii.sm, padding: spacing.md },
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
  improvementCard: { borderRadius: radii.lg, backgroundColor: colors.cyan100, padding: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.navy950 },
  improvementValue: { ...typography.title, color: colors.navy900 },
  improvementText: { ...typography.caption, color: colors.slate700 },
  form: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  goalCard: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  goalHeader: { flexDirection: 'row', gap: spacing.sm },
  goalIdentity: { flex: 1 },
  goalTitle: { ...typography.heading, color: colors.navy950 },
  goalDescription: { ...typography.caption, color: colors.slate500 },
  goalStatus: { ...typography.caption, color: colors.navy800, textTransform: 'capitalize' },
  achieved: { color: colors.success, fontWeight: '700' },
  progressText: { ...typography.caption, color: colors.navy800 },
  progressTrack: { height: 10, overflow: 'hidden', borderRadius: radii.pill, backgroundColor: colors.slate100 },
  progressFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.cyan500 },
  progressUpdate: {},
  progressInput: { height: 44, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.sm, paddingHorizontal: spacing.md },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badge: { width: '48%', alignItems: 'center', borderRadius: radii.lg, backgroundColor: colors.navy900, padding: spacing.md },
  badgeIcon: { color: '#FFD166', fontSize: 32 },
  badgeName: { ...typography.label, color: colors.white, textAlign: 'center' },
  badgeDescription: { ...typography.caption, color: colors.cyan300, textAlign: 'center' },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center' },
});
