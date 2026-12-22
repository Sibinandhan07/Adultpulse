import { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { Learner, listLearners } from '../services/learners';
import {
  Assessment,
  AssessmentSkill,
  listAssessments,
  saveAssessment,
} from '../services/assessments';
import { colors, radii, spacing, typography } from '../theme/tokens';

type AssessmentsScreenProps = { onBack: () => void };

const skillLabels: { key: keyof AssessmentSkill; label: string }[] = [
  { key: 'reading', label: 'Reading' },
  { key: 'writing', label: 'Writing' },
  { key: 'mathematics', label: 'Basic mathematics' },
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'comprehension', label: 'Comprehension' },
];

const emptyScores: AssessmentSkill = {
  reading: 0,
  writing: 0,
  mathematics: 0,
  vocabulary: 0,
  comprehension: 0,
};

export function AssessmentsScreen({ onBack }: AssessmentsScreenProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [selectedLearnerId, setSelectedLearnerId] = useState('');
  const [assessmentDate, setAssessmentDate] = useState(today);
  const [scores, setScores] = useState<AssessmentSkill>(emptyScores);
  const [notes, setNotes] = useState('');
  const [history, setHistory] = useState<Assessment[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadHistory = async (learnerId?: string) => {
    const result = await listAssessments(learnerId);
    setHistory(result.data);
    setError(result.error ?? '');
  };

  useEffect(() => {
    void Promise.all([listLearners(), listAssessments()]).then(([learnerResult, assessmentResult]) => {
      setLearners(learnerResult.data);
      setHistory(assessmentResult.data);
      setError(learnerResult.error ?? assessmentResult.error ?? '');
    });
  }, []);

  const selectLearner = (learnerId: string) => {
    setSelectedLearnerId(learnerId);
    setNotice('');
    void loadHistory(learnerId);
  };

  const save = async () => {
    setError('');
    setNotice('');
    if (!selectedLearnerId) {
      setError('Select a learner.');
      return;
    }
    if (!assessmentDate || !/^\d{4}-\d{2}-\d{2}$/.test(assessmentDate)) {
      setError('Enter a valid assessment date.');
      return;
    }
    if (skillLabels.some(({ key }) => scores[key] < 0 || scores[key] > 100)) {
      setError('Assessment scores must be between 0 and 100.');
      return;
    }
    const result = await saveAssessment({
      learnerId: selectedLearnerId,
      assessmentDate,
      notes,
      ...scores,
    });
    if (result.error) {
      setError(result.error);
      return;
    }
    setNotice('Assessment saved.');
    setNotes('');
    await loadHistory(selectedLearnerId);
  };

  const current = history[0];
  const previous = history[1];
  const skillPerformance = current
    ? skillLabels.map(({ key, label }) => ({
        key,
        label,
        current: current[key],
        previous: previous?.[key],
      }))
    : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Literacy assessments</Text>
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
              onPress={() => selectLearner(learner.id)}
              style={[styles.choice, selectedLearnerId === learner.id && styles.choiceSelected]}
            >
              <Text style={styles.choiceName}>{learner.full_name}</Text>
              <Text style={styles.choiceCode}>{learner.learner_id}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.fieldLabel}>Assessment date (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} value={assessmentDate} onChangeText={setAssessmentDate} />

        <View style={styles.form}>
          {skillLabels.map(({ key, label }) => (
            <View key={key} style={styles.scoreRow}>
              <Text style={styles.scoreLabel}>{label}</Text>
              <TextInput
                keyboardType="numeric"
                onChangeText={(value) => {
                  const parsed = value === '' ? 0 : Number(value);
                  setScores((current) => ({ ...current, [key]: Number.isNaN(parsed) ? 0 : parsed }));
                }}
                style={styles.scoreInput}
                value={String(scores[key])}
              />
            </View>
          ))}
          <Text style={styles.fieldLabel}>Trainer notes</Text>
          <TextInput
            multiline
            onChangeText={setNotes}
            placeholder="Observation or recommendations"
            style={[styles.input, styles.notes]}
            value={notes}
          />
          <AppButton label="Save assessment" onPress={save} />
        </View>

        {current ? (
          <View style={styles.comparison}>
            <Text style={styles.sectionTitle}>Skill-wise performance</Text>
            {skillPerformance.map((skill) => {
              const change = previous === undefined ? null : skill.current - (skill.previous ?? 0);
              return (
                <View key={skill.key} style={styles.skillRow}>
                  <View style={styles.skillInfo}>
                    <Text style={styles.skillName}>{skill.label}</Text>
                    <Text style={styles.skillScore}>{skill.current}%</Text>
                  </View>
                  <View style={styles.skillTrack}>
                    <View style={[styles.skillFill, { width: `${Math.min(100, skill.current)}%` }]} />
                  </View>
                  {change !== null ? (
                    <Text style={[styles.change, change < 0 && styles.changeNegative]}>
                      {change >= 0 ? '+' : ''}{change.toFixed(1)} points vs previous
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Assessment history</Text>
        {history.map((assessment) => (
          <View key={assessment.id} style={styles.historyCard}>
            <Text style={styles.historyDate}>{assessment.assessment_date}</Text>
            <Text style={styles.historyLearner}>
              {assessment.learnerName ?? 'Learner'} · {assessment.learnerCode ?? ''}
            </Text>
            <Text style={styles.historyScores}>
              R {assessment.reading}% · W {assessment.writing}% · M {assessment.mathematics}% ·
              V {assessment.vocabulary}% · C {assessment.comprehension}%
            </Text>
            {assessment.notes ? <Text style={styles.historyNotes}>{assessment.notes}</Text> : null}
          </View>
        ))}
        {!history.length ? <Text style={styles.empty}>No assessments found.</Text> : null}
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
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md, color: colors.navy950 },
  form: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  scoreLabel: { ...typography.label, flex: 1, color: colors.navy900 },
  scoreInput: { width: 72, height: 44, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.sm, textAlign: 'center', color: colors.navy950 },
  notes: { height: 96, textAlignVertical: 'top', paddingVertical: spacing.md },
  comparison: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.navy900, padding: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.navy950 },
  skillRow: { gap: spacing.xs },
  skillInfo: { flexDirection: 'row', justifyContent: 'space-between' },
  skillName: { ...typography.caption, color: colors.white },
  skillScore: { ...typography.label, color: colors.cyan300 },
  skillTrack: { height: 8, overflow: 'hidden', borderRadius: radii.pill, backgroundColor: colors.navy800 },
  skillFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.cyan500 },
  change: { ...typography.caption, color: colors.cyan300 },
  changeNegative: { color: '#FF9AA8' },
  historyCard: { gap: spacing.xs, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  historyDate: { ...typography.caption, color: colors.navy800 },
  historyLearner: { ...typography.heading, color: colors.navy950 },
  historyScores: { ...typography.caption, color: colors.slate700 },
  historyNotes: { ...typography.caption, color: colors.slate500 },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center' },
});
