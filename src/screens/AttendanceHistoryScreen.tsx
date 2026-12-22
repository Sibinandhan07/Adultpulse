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
import { AttendanceStatus } from '../services/attendance';
import {
  AttendanceHistoryRecord,
  listAttendanceHistory,
} from '../services/attendanceHistory';
import { colors, radii, spacing, typography } from '../theme/tokens';

type AttendanceHistoryScreenProps = { onBack: () => void };

const statuses: (AttendanceStatus | 'all')[] = ['all', 'present', 'absent', 'late', 'excused'];

export function AttendanceHistoryScreen({ onBack }: AttendanceHistoryScreenProps) {
  const [records, setRecords] = useState<AttendanceHistoryRecord[]>([]);
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState<AttendanceStatus | 'all'>('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void listAttendanceHistory({
      date: date || undefined,
      month: month || undefined,
      status,
    }).then((result) => {
      setRecords(result.data);
      setError(result.error ?? '');
      setLoading(false);
    });
  }, [date, month, status]);

  const filtered = records.filter((record) =>
    record.learnerName.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const present = filtered.filter((record) => record.status === 'present').length;
  const absent = filtered.filter((record) => record.status === 'absent').length;
  const attended = filtered.filter((record) =>
    record.status === 'present' || record.status === 'late',
  ).length;
  const percentage = filtered.length ? Math.round((attended / filtered.length) * 100) : 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Attendance history</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? <Text style={styles.loading}>Loading history...</Text> : null}

        <TextInput
          onChangeText={setSearch}
          placeholder="Search learner name"
          placeholderTextColor={colors.slate500}
          style={styles.input}
          value={search}
        />
        <Text style={styles.fieldLabel}>Filter by date (YYYY-MM-DD)</Text>
        <TextInput onChangeText={setDate} style={styles.input} value={date} />
        <Text style={styles.fieldLabel}>Monthly view (YYYY-MM)</Text>
        <TextInput onChangeText={setMonth} style={styles.input} value={month} />

        <Text style={styles.fieldLabel}>Status</Text>
        <ScrollView horizontal contentContainerStyle={styles.statusFilters} showsHorizontalScrollIndicator={false}>
          {statuses.map((option) => (
            <Pressable
              key={option}
              onPress={() => setStatus(option)}
              style={[styles.statusFilter, status === option && styles.statusFilterSelected]}
            >
              <Text style={[styles.statusFilterText, status === option && styles.statusFilterTextSelected]}>
                {option}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{present}</Text>
            <Text style={styles.summaryLabel}>Present days</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{absent}</Text>
            <Text style={styles.summaryLabel}>Absent days</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{percentage}%</Text>
            <Text style={styles.summaryLabel}>Percentage</Text>
          </View>
        </View>

        {month ? <Text style={styles.monthTitle}>Monthly attendance · {month}</Text> : null}

        {filtered.map((record) => (
          <View key={record.id} style={styles.record}>
            <View style={styles.recordIdentity}>
              <Text style={styles.recordName}>{record.learnerName}</Text>
              <Text style={styles.recordCode}>{record.learnerCode}</Text>
            </View>
            <View style={styles.recordInfo}>
              <Text style={styles.recordDate}>{record.attendance_date}</Text>
              <Text style={[styles.recordStatus, record.status === 'present' && styles.present]}>
                {record.status}
              </Text>
            </View>
          </View>
        ))}
        {!filtered.length && !loading ? (
          <Text style={styles.empty}>No attendance records match these filters.</Text>
        ) : null}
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
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md, color: colors.navy950 },
  fieldLabel: { ...typography.label, color: colors.navy900 },
  statusFilters: { gap: spacing.sm, paddingVertical: spacing.xs },
  statusFilter: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  statusFilterSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  statusFilterText: { ...typography.caption, color: colors.navy900, textTransform: 'capitalize' },
  statusFilterTextSelected: { fontWeight: '700' },
  summary: { flexDirection: 'row', gap: spacing.sm },
  summaryItem: { flex: 1, alignItems: 'center', borderRadius: radii.md, backgroundColor: colors.navy900, paddingVertical: spacing.md },
  summaryValue: { color: colors.cyan300, fontSize: 22, fontWeight: '800' },
  summaryLabel: { ...typography.caption, color: colors.white, textAlign: 'center' },
  monthTitle: { ...typography.heading, color: colors.navy950 },
  record: { flexDirection: 'row', alignItems: 'center', borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  recordIdentity: { flex: 1 },
  recordName: { ...typography.heading, color: colors.navy950 },
  recordCode: { ...typography.caption, color: colors.navy800 },
  recordInfo: { alignItems: 'flex-end' },
  recordDate: { ...typography.caption, color: colors.slate500 },
  recordStatus: { ...typography.label, color: colors.danger, textTransform: 'capitalize', marginTop: spacing.xs },
  present: { color: colors.success },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center', marginTop: spacing.xl },
});
