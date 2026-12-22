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
import { Learner, listLearners, LearningCentre, listLearningCentres } from '../services/learners';
import {
  AttendanceSession,
  AttendanceStatus,
  createSession,
  listAttendance,
  listSessions,
  saveAttendance,
} from '../services/attendance';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { supabase } from '../services/supabase';

type AttendanceScreenProps = { onBack: () => void };

const statuses: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

export function AttendanceScreen({ onBack }: AttendanceScreenProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [centres, setCentres] = useState<LearningCentre[]>([]);
  const [centreId, setCentreId] = useState<number | null>(null);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessionTitle, setSessionTitle] = useState('');
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<
    'connecting' | 'live' | 'error' | 'closed'
  >('connecting');

  const refreshAttendance = async (targetSessionId: number) => {
    setLoading(true);
    const result = await listAttendance(targetSessionId);
    setRecords(Object.fromEntries(result.data.map((record) => [record.learner_id, record.status])));
    setError(result.error ?? '');
    setLoading(false);
  };

  useEffect(() => {
    void Promise.all([listLearningCentres(), listLearners()]).then(([centreResult, learnerResult]) => {
      setCentres(centreResult.data);
      setLearners(learnerResult.data);
      setError(centreResult.error ?? learnerResult.error ?? '');
    });
  }, []);

  const loadSessions = async (targetDate = date, targetCentre = centreId) => {
    setError('');
    const result = await listSessions(targetDate, targetCentre ?? undefined);
    setSessions(result.data);
    setSessionId(result.data[0]?.id ?? null);
    setError(result.error ?? '');
  };

  useEffect(() => {
    if (!centreId) return;
    void listSessions(date, centreId).then((result) => {
      setSessions(result.data);
      setSessionId(result.data[0]?.id ?? null);
      setError(result.error ?? '');
    });
  }, [date, centreId]);

  useEffect(() => {
    if (!sessionId) {
      Promise.resolve().then(() => setRecords({}));
      return;
    }
    void listAttendance(sessionId).then((result) => {
      setRecords(Object.fromEntries(result.data.map((record) => [record.learner_id, record.status])));
      setError(result.error ?? '');
    });
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    const realtimeClient = supabase;
    if (!realtimeClient) return;

    Promise.resolve().then(() => setRealtimeStatus('connecting'));
    const channel = realtimeClient
      .channel(`attendance-session-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const record =
            (payload.new as { learner_id?: string; status?: AttendanceStatus } | null) ??
            (payload.old as { learner_id?: string; status?: AttendanceStatus } | null);

          if (payload.eventType === 'DELETE') {
            if (record?.learner_id) {
              setRecords((current) => {
                const next = { ...current };
                delete next[record.learner_id as string];
                return next;
              });
            }
            return;
          }
          if (record?.learner_id && record.status) {
            setRecords((current) => ({
              ...current,
              [record.learner_id as string]: record.status as AttendanceStatus,
            }));
            setNotice('Live attendance update received.');
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimeStatus('live');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('error');
          setError('Real-time connection error. Attendance can still be saved and reloaded.');
        } else if (status === 'CLOSED') setRealtimeStatus('closed');
      });

    return () => {
      void realtimeClient.removeChannel(channel);
    };
  }, [sessionId]);

  const create = async () => {
    if (!centreId || sessionTitle.trim().length < 2) {
      setError('Select a learning centre and enter a session title.');
      return;
    }
    const result = await createSession({ title: sessionTitle.trim(), date, centreId });
    if (result.error) {
      setError(result.error);
      return;
    }
    setSessionTitle('');
    setNotice('Session created.');
    await loadSessions(date, centreId);
  };

  const save = async (learnerId: string, status: AttendanceStatus) => {
    if (!sessionId || !centreId) {
      setError('Select a centre and session first.');
      return;
    }
    const result = await saveAttendance({
      learnerId,
      sessionId,
      status,
      centreId,
      date,
    });
    if (result.error) setError(result.error);
    else {
      setRecords((current) => ({ ...current, [learnerId]: status }));
      setNotice('Attendance saved.');
      void refreshAttendance(sessionId);
    }
  };

  const centreLearners = learners.filter(
    (learner) => learner.status === 'active' &&
      (!centreId || learner.learning_centre_id === centreId),
  );
  const statusCounts = statuses.reduce(
    (counts, status) => ({
      ...counts,
      [status]: Object.values(records).filter((value) => value === status).length,
    }),
    {} as Record<AttendanceStatus, number>,
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View><Text style={styles.brand}>AdultPulse</Text><Text style={styles.title}>Attendance</Text></View>
          <Pressable onPress={onBack} style={styles.back}><Text style={styles.backText}>Dashboard</Text></Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {loading ? <Text style={styles.loading}>Loading attendance...</Text> : null}
        <Text style={[
          styles.realtime,
          realtimeStatus === 'live' && styles.realtimeLive,
          (realtimeStatus === 'error' || realtimeStatus === 'closed') && styles.realtimeError,
        ]}>
          Real-time: {realtimeStatus}
        </Text>

        <Text style={styles.label}>Attendance date (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} value={date} onChangeText={setDate} />

        <Text style={styles.label}>Learning centre</Text>
        <ScrollView horizontal contentContainerStyle={styles.choices} showsHorizontalScrollIndicator={false}>
          {centres.map((centre) => (
            <Pressable key={centre.id} onPress={() => setCentreId(centre.id)} style={[styles.choice, centreId === centre.id && styles.choiceSelected]}>
              <Text style={styles.choiceText}>{centre.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {centreId ? (
          <View style={styles.form}>
            <TextInput
              placeholder="New session title"
              placeholderTextColor={colors.slate500}
              style={styles.input}
              value={sessionTitle}
              onChangeText={setSessionTitle}
            />
            <AppButton label="Create session" onPress={create} variant="secondary" />
            <Text style={styles.label}>Session</Text>
            <ScrollView horizontal contentContainerStyle={styles.choices} showsHorizontalScrollIndicator={false}>
              {sessions.map((session) => (
                <Pressable key={session.id} onPress={() => setSessionId(session.id)} style={[styles.choice, sessionId === session.id && styles.choiceSelected]}>
                  <Text style={styles.choiceText}>{session.title}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {!sessions.length ? <Text style={styles.empty}>No sessions for this date.</Text> : null}
          </View>
        ) : null}

        {sessionId ? (
          <>
            <View style={styles.summary}>
              {statuses.map((status) => (
                <View key={status} style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{statusCounts[status]}</Text>
                  <Text style={styles.summaryLabel}>{status}</Text>
                </View>
              ))}
            </View>

            {centreLearners.map((learner) => (
              <View key={learner.id} style={styles.learnerCard}>
                <View>
                  <Text style={styles.learnerName}>{learner.full_name}</Text>
                  <Text style={styles.learnerId}>{learner.learner_id}</Text>
                </View>
                <View style={styles.statusGrid}>
                  {statuses.map((status) => (
                    <Pressable
                      key={status}
                      onPress={() => save(learner.id, status)}
                      style={[styles.statusButton, records[learner.id] === status && styles.statusSelected]}
                    >
                      <Text style={[styles.statusText, records[learner.id] === status && styles.statusTextSelected]}>
                        {status}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
            {!centreLearners.length ? <Text style={styles.empty}>No active learners in this centre.</Text> : null}
          </>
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
  notice: { ...typography.label, color: colors.success, backgroundColor: '#EAF8F4', borderRadius: radii.sm, padding: spacing.md },
  loading: { ...typography.caption, color: colors.navy800 },
  realtime: { ...typography.caption, color: colors.slate500, textTransform: 'capitalize' },
  realtimeLive: { color: colors.success },
  realtimeError: { color: colors.danger },
  label: { ...typography.label, color: colors.navy900 },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md, color: colors.navy950 },
  choices: { gap: spacing.sm, paddingVertical: spacing.xs },
  choice: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  choiceSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  choiceText: { ...typography.caption, color: colors.navy900, textTransform: 'capitalize' },
  form: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryItem: { width: '48%', alignItems: 'center', borderRadius: radii.md, backgroundColor: colors.navy900, padding: spacing.sm },
  summaryValue: { color: colors.cyan300, fontSize: 22, fontWeight: '800' },
  summaryLabel: { ...typography.caption, color: colors.white, textTransform: 'capitalize' },
  learnerCard: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  learnerName: { ...typography.heading, color: colors.navy950 },
  learnerId: { ...typography.caption, color: colors.navy800 },
  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  statusButton: { width: '48%', alignItems: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.sm, paddingVertical: spacing.sm },
  statusSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  statusText: { ...typography.caption, color: colors.navy900, textTransform: 'capitalize' },
  statusTextSelected: { fontWeight: '700' },
  empty: { ...typography.caption, color: colors.slate500, textAlign: 'center' },
});
