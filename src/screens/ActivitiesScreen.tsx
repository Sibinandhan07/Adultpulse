import { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import {
  ActivityAssignment,
  ActivityType,
  assignActivity,
  createActivity,
  LearningActivity,
  listActivities,
  listAssignments,
  updateAssignmentStatus,
} from '../services/activities';
import { Learner, listLearners } from '../services/learners';
import { colors, radii, spacing, typography } from '../theme/tokens';

type ActivitiesScreenProps = { onBack: () => void };

const activityTypes: ActivityType[] = ['reading', 'writing', 'vocabulary', 'mathematics'];

export function ActivitiesScreen({ onBack }: ActivitiesScreenProps) {
  const [activities, setActivities] = useState<LearningActivity[]>([]);
  const [assignments, setAssignments] = useState<ActivityAssignment[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [selectedLearnerIds, setSelectedLearnerIds] = useState<string[]>([]);
  const [selectedActivityId, setSelectedActivityId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [activityType, setActivityType] = useState<ActivityType>('reading');
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    const [activityResult, assignmentResult, learnerResult] = await Promise.all([
      listActivities(),
      listAssignments(),
      listLearners(),
    ]);
    setActivities(activityResult.data);
    setAssignments(assignmentResult.data);
    setLearners(learnerResult.data);
    setError(activityResult.error ?? assignmentResult.error ?? learnerResult.error ?? '');
  };

  useEffect(() => {
    void Promise.all([listActivities(), listAssignments(), listLearners()]).then(
      ([activityResult, assignmentResult, learnerResult]) => {
        setActivities(activityResult.data);
        setAssignments(assignmentResult.data);
        setLearners(learnerResult.data);
        setError(activityResult.error ?? assignmentResult.error ?? learnerResult.error ?? '');
      },
    );
  }, []);

  const saveActivity = async () => {
    setError('');
    setNotice('');
    if (title.trim().length < 2) {
      setError('Enter an activity title.');
      return;
    }
    const result = await createActivity({
      title: title.trim(),
      description: description.trim(),
      activityType,
    });
    if (result.error) {
      setError(result.error);
      return;
    }
    setTitle('');
    setDescription('');
    setShowCreate(false);
    setNotice('Activity created.');
    await load();
  };

  const toggleLearner = (learnerId: string) => {
    setSelectedLearnerIds((current) =>
      current.includes(learnerId)
        ? current.filter((id) => id !== learnerId)
        : [...current, learnerId],
    );
  };

  const assign = async () => {
    setError('');
    setNotice('');
    if (!selectedActivityId || !selectedLearnerIds.length) {
      setError('Select an activity and at least one learner.');
      return;
    }
    const result = await assignActivity(selectedActivityId, selectedLearnerIds);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNotice('Activity assigned.');
    await load();
  };

  const setStatus = async (assignment: ActivityAssignment, status: 'pending' | 'completed') => {
    const result = await updateAssignmentStatus(assignment.id, status);
    if (result.error) setError(result.error);
    else {
      setAssignments((current) =>
        current.map((item) => item.id === assignment.id ? { ...item, status } : item),
      );
      setNotice(status === 'completed' ? 'Activity completion recorded.' : 'Activity reopened.');
    }
  };

  const completedCount = assignments.filter((item) => item.status === 'completed').length;
  const pendingCount = assignments.filter((item) => item.status === 'pending').length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Learning activities</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{activities.length}</Text>
            <Text style={styles.summaryLabel}>Available</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{completedCount}</Text>
            <Text style={styles.summaryLabel}>Completed</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{pendingCount}</Text>
            <Text style={styles.summaryLabel}>Pending</Text>
          </View>
        </View>

        <AppButton
          label={showCreate ? 'Close activity form' : 'Add learning activity'}
          onPress={() => setShowCreate((current) => !current)}
          variant="secondary"
        />

        {showCreate ? (
          <View style={styles.form}>
            <Text style={styles.sectionTitle}>Create activity</Text>
            <AppInput label="Activity title" onChangeText={setTitle} value={title} />
            <AppInput label="Instructions / description" onChangeText={setDescription} value={description} />
            <Text style={styles.fieldLabel}>Activity type</Text>
            <View style={styles.typeGrid}>
              {activityTypes.map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setActivityType(type)}
                  style={[styles.typeChoice, activityType === type && styles.typeChoiceSelected]}
                >
                  <Text style={styles.typeText}>{type}</Text>
                </Pressable>
              ))}
            </View>
            <AppButton label="Save activity" onPress={saveActivity} />
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Available activities</Text>
        {activities.map((activity) => (
          <Pressable
            key={activity.id}
            onPress={() => setSelectedActivityId(activity.id)}
            style={[styles.activityCard, selectedActivityId === activity.id && styles.activitySelected]}
          >
            <Text style={styles.activityType}>{activity.activity_type}</Text>
            <Text style={styles.activityTitle}>{activity.title}</Text>
            {activity.description ? <Text style={styles.activityDescription}>{activity.description}</Text> : null}
          </Pressable>
        ))}
        {!activities.length ? <Text style={styles.empty}>No activities are available.</Text> : null}

        <Text style={styles.sectionTitle}>Assign to learners</Text>
        <View style={styles.learnerGrid}>
          {learners.map((learner) => (
            <Pressable
              key={learner.id}
              onPress={() => toggleLearner(learner.id)}
              style={[styles.learnerChoice, selectedLearnerIds.includes(learner.id) && styles.learnerSelected]}
            >
              <Text style={styles.learnerName}>{learner.full_name}</Text>
              <Text style={styles.learnerCode}>{learner.learner_id}</Text>
            </Pressable>
          ))}
        </View>
        <AppButton label="Assign activity" onPress={assign} />

        <Text style={styles.sectionTitle}>Completion status</Text>
        {assignments.map((assignment) => {
          const activity = activities.find((item) => item.id === assignment.activity_id);
          const learner = learners.find((item) => item.id === assignment.learner_id);
          return (
            <View key={assignment.id} style={styles.assignmentCard}>
              <View>
                <Text style={styles.assignmentTitle}>{activity?.title ?? 'Activity'}</Text>
                <Text style={styles.assignmentLearner}>{learner?.full_name ?? 'Learner'} · {learner?.learner_id ?? ''}</Text>
              </View>
              <View style={styles.statusActions}>
                <Pressable
                  onPress={() => setStatus(assignment, 'pending')}
                  style={[styles.statusButton, assignment.status === 'pending' && styles.pendingSelected]}
                >
                  <Text style={styles.statusText}>Pending</Text>
                </Pressable>
                <Pressable
                  onPress={() => setStatus(assignment, 'completed')}
                  style={[styles.statusButton, assignment.status === 'completed' && styles.completedSelected]}
                >
                  <Text style={styles.statusText}>Completed</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
        {!assignments.length ? <Text style={styles.empty}>No activities have been assigned.</Text> : null}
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
  summary: { flexDirection: 'row', gap: spacing.sm },
  summaryItem: { flex: 1, alignItems: 'center', borderRadius: radii.md, backgroundColor: colors.navy900, paddingVertical: spacing.md },
  summaryValue: { color: colors.cyan300, fontSize: 22, fontWeight: '800' },
  summaryLabel: { ...typography.caption, color: colors.white },
  form: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.navy950 },
  fieldLabel: { ...typography.label, color: colors.navy900 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  typeChoice: { width: '48%', alignItems: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, padding: spacing.sm },
  typeChoiceSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  typeText: { ...typography.label, color: colors.navy900, textTransform: 'capitalize' },
  activityCard: { borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  activitySelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  activityType: { ...typography.caption, color: colors.navy800, textTransform: 'capitalize' },
  activityTitle: { ...typography.heading, color: colors.navy950 },
  activityDescription: { ...typography.caption, color: colors.slate700, marginTop: spacing.xs },
  learnerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  learnerChoice: { width: '48%', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, padding: spacing.md },
  learnerSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  learnerName: { ...typography.label, color: colors.navy950 },
  learnerCode: { ...typography.caption, color: colors.navy800 },
  assignmentCard: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  assignmentTitle: { ...typography.heading, color: colors.navy950 },
  assignmentLearner: { ...typography.caption, color: colors.navy800 },
  statusActions: { flexDirection: 'row', gap: spacing.sm },
  statusButton: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.sm, paddingVertical: spacing.sm },
  pendingSelected: { backgroundColor: '#FFF0F2', borderColor: colors.danger },
  completedSelected: { backgroundColor: '#EAF8F4', borderColor: colors.success },
  statusText: { ...typography.caption, color: colors.navy900 },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center' },
});
