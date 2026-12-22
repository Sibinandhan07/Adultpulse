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
import { Learner, listLearners } from '../services/learners';
import { getReports, ReportData } from '../services/reports';
import { AppButton } from '../components/AppButton';
import { colors, radii, spacing, typography } from '../theme/tokens';

type ReportsScreenProps = { onBack: () => void; onOpenExport: () => void };

const emptyReport: ReportData = {
  totalLearners: 0,
  dailyAttendance: 0,
  monthlyAttendance: 0,
  attendancePercent: 0,
  progressPercent: 0,
  readingImprovement: null,
  writingImprovement: null,
  mathematicsImprovement: null,
  centrePerformance: [],
};

export function ReportsScreen({ onBack, onOpenExport }: ReportsScreenProps) {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [learnerId, setLearnerId] = useState('');
  const [date, setDate] = useState('');
  const [month, setMonth] = useState('');
  const [report, setReport] = useState<ReportData>(emptyReport);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void listLearners().then((result) => {
      setLearners(result.data);
      setError(result.error ?? '');
    });
  }, []);

  useEffect(() => {
    void getReports({
      date: date || undefined,
      month: month || undefined,
      learnerId: learnerId || undefined,
    }).then((result) => {
      setReport(result.data);
      setError(result.error ?? '');
      setLoading(false);
    });
  }, [date, month, learnerId]);

  const formatImprovement = (value: number | null) =>
    value === null ? 'No comparison' : `${value >= 0 ? '+' : ''}${value.toFixed(1)} points`;

  const metricCards = [
    { label: 'Registered learners', value: report.totalLearners },
    { label: 'Daily attendance', value: report.dailyAttendance },
    { label: 'Monthly records', value: report.monthlyAttendance },
    { label: 'Attendance', value: `${report.attendancePercent}%` },
    { label: 'Learner progress', value: `${report.progressPercent}%` },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Reports & analytics</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? <Text style={styles.loading}>Calculating reports...</Text> : null}

        <AppButton label="Generate & export report" onPress={onOpenExport} />

        <Text style={styles.fieldLabel}>Date (YYYY-MM-DD)</Text>
        <TextInput
          style={styles.input}
          value={date}
          onChangeText={(value) => {
            setLoading(true);
            setDate(value);
          }}
        />
        <Text style={styles.fieldLabel}>Month (YYYY-MM)</Text>
        <TextInput
          style={styles.input}
          value={month}
          onChangeText={(value) => {
            setLoading(true);
            setMonth(value);
          }}
        />

        <Text style={styles.fieldLabel}>Learner</Text>
        <ScrollView horizontal contentContainerStyle={styles.filters} showsHorizontalScrollIndicator={false}>
          <Pressable
            onPress={() => {
              setLoading(true);
              setLearnerId('');
            }}
            style={[styles.filter, !learnerId && styles.filterSelected]}
          >
            <Text style={styles.filterText}>All learners</Text>
          </Pressable>
          {learners.map((learner) => (
            <Pressable
              key={learner.id}
              onPress={() => {
                setLoading(true);
                setLearnerId(learner.id);
              }}
              style={[styles.filter, learnerId === learner.id && styles.filterSelected]}
            >
              <Text style={styles.filterText}>{learner.full_name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.metricGrid}>
          {metricCards.map((metric) => (
            <View key={metric.label} style={styles.metric}>
              <Text style={styles.metricValue}>{metric.value}</Text>
              <Text style={styles.metricLabel}>{metric.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.chartCard}>
          <Text style={styles.sectionTitle}>Attendance</Text>
          <View style={styles.barRow}>
            <Text style={styles.barLabel}>Attendance percentage</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${Math.min(100, report.attendancePercent)}%` }]} />
            </View>
            <Text style={styles.barValue}>{report.attendancePercent}%</Text>
          </View>
          <View style={styles.barRow}>
            <Text style={styles.barLabel}>Learner progress</Text>
            <View style={styles.barTrack}>
              <View style={[styles.progressFill, { width: `${Math.min(100, report.progressPercent)}%` }]} />
            </View>
            <Text style={styles.barValue}>{report.progressPercent}%</Text>
          </View>
        </View>

        <View style={styles.improvementCard}>
          <Text style={styles.sectionTitle}>Assessment improvements</Text>
          {[
            { label: 'Reading', value: report.readingImprovement },
            { label: 'Writing', value: report.writingImprovement },
            { label: 'Mathematics', value: report.mathematicsImprovement },
          ].map((item) => (
            <View key={item.label} style={styles.improvementRow}>
              <Text style={styles.improvementLabel}>{item.label}</Text>
              <Text style={[styles.improvementValue, item.value !== null && item.value < 0 && styles.negative]}>
                {formatImprovement(item.value)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.centreCard}>
          <Text style={styles.sectionTitle}>Centre-wise performance</Text>
          {report.centrePerformance.map((centre) => (
            <View key={centre.name} style={styles.centreRow}>
              <View style={styles.centreIdentity}>
                <Text style={styles.centreName}>{centre.name}</Text>
                <Text style={styles.centreLearners}>{centre.learnerCount} learners</Text>
              </View>
              <View style={styles.centreBarTrack}>
                <View style={[styles.centreBarFill, { width: `${centre.attendancePercent}%` }]} />
              </View>
              <Text style={styles.centrePercent}>{centre.attendancePercent}%</Text>
            </View>
          ))}
          {!report.centrePerformance.length ? (
            <Text style={styles.empty}>No centre records are available.</Text>
          ) : null}
        </View>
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
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md, color: colors.navy950 },
  filters: { gap: spacing.sm, paddingVertical: spacing.xs },
  filter: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  filterSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  filterText: { ...typography.caption, color: colors.navy900 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metric: { width: '48%', minHeight: 96, justifyContent: 'center', borderRadius: radii.lg, backgroundColor: colors.navy900, padding: spacing.md },
  metricValue: { color: colors.cyan300, fontSize: 26, fontWeight: '800' },
  metricLabel: { ...typography.caption, color: colors.white },
  chartCard: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.navy900, padding: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.navy950 },
  barRow: { gap: spacing.xs },
  barLabel: { ...typography.caption, color: colors.white },
  barTrack: { height: 12, overflow: 'hidden', borderRadius: radii.pill, backgroundColor: colors.navy800 },
  barFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.cyan500 },
  progressFill: { height: '100%', borderRadius: radii.pill, backgroundColor: '#6EE7B7' },
  barValue: { ...typography.label, color: colors.cyan300 },
  improvementCard: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  improvementRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.slate100, paddingTop: spacing.sm },
  improvementLabel: { ...typography.label, color: colors.navy900 },
  improvementValue: { ...typography.label, color: colors.success },
  negative: { color: colors.danger },
  centreCard: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  centreRow: { gap: spacing.xs },
  centreIdentity: { flexDirection: 'row', justifyContent: 'space-between' },
  centreName: { ...typography.label, color: colors.navy950 },
  centreLearners: { ...typography.caption, color: colors.slate500 },
  centreBarTrack: { height: 8, overflow: 'hidden', borderRadius: radii.pill, backgroundColor: colors.slate100 },
  centreBarFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.cyan500 },
  centrePercent: { ...typography.caption, color: colors.navy800, alignSelf: 'flex-end' },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center' },
});
