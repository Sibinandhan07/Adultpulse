import { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppCard } from '../components/AppCard';
import { AppRole } from '../services/auth';
import {
  DashboardSummary,
  getDashboardSummary,
} from '../services/dashboard';
import { colors, radii, spacing, typography } from '../theme/tokens';

type AuthenticatedScreenProps = {
  role: AppRole;
  profileError?: string;
  onLogout: () => void;
  onOpenLearners: () => void;
  onOpenTrainers: () => void;
  onOpenCentres: () => void;
  onOpenAttendance: () => void;
  onOpenAttendanceHistory: () => void;
  onOpenAssessments: () => void;
  onOpenProgress: () => void;
  onOpenActivities: () => void;
  onOpenGoals: () => void;
  onOpenNotifications: () => void;
  onOpenReports: () => void;
  onOpenProfile: () => void;
};

const navigationItems = [
  'Learners',
  'Trainers',
  'Learning Centres',
  'Attendance',
  'Attendance History',
  'Assessments',
  'Progress',
  'Activities',
  'Goals',
  'Notifications',
  'Reports',
  'Profile',
];

export function AuthenticatedScreen({ role, profileError, onLogout, onOpenLearners, onOpenTrainers, onOpenCentres, onOpenAttendance, onOpenAttendanceHistory, onOpenAssessments, onOpenProgress, onOpenActivities, onOpenGoals, onOpenNotifications, onOpenReports, onOpenProfile }: AuthenticatedScreenProps) {
  const { width } = useWindowDimensions();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');

  useEffect(() => {
    let active = true;
    void getDashboardSummary().then((result) => {
      if (!active) return;
      setSummary(result.summary);
      setError(result.error ?? '');
    });
    return () => {
      active = false;
    };
  }, []);

  const visibleNavigation =
    role === 'Adult Learner'
      ? ['Progress', 'Activities', 'Goals', 'Notifications', 'Profile']
      : role === 'Trainer'
        ? ['Learners', 'Learning Centres', 'Attendance', 'Attendance History', 'Assessments', 'Progress', 'Activities', 'Goals', 'Notifications', 'Reports', 'Profile']
        : navigationItems;

  const compact = width < 380;
  const metrics =
    role === 'Adult Learner'
      ? [
          { label: 'My progress', value: `${summary?.learnerProgressPercent ?? 0}%` },
          { label: 'Upcoming', value: `${summary?.upcomingSessions.length ?? 0}` },
        ]
      : [
          { label: 'Learners', value: `${summary?.totalLearners ?? 0}` },
          { label: 'Trainers', value: `${summary?.totalTrainers ?? 0}` },
          { label: 'Today present', value: `${summary?.todayAttendance ?? 0}` },
          { label: 'Overall attendance', value: `${summary?.overallAttendancePercent ?? 0}%` },
        ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: compact ? spacing.md : spacing.lg }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>{role} dashboard</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={onLogout} style={styles.logout}>
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.dataNotice}>{error}</Text> : null}
        {profileError ? (
          <Text style={styles.profileError}>{profileError}</Text>
        ) : null}

        <View style={[styles.metricGrid, width >= 768 && styles.metricGridWide]}>
          {metrics.map((metric) => (
            <View key={metric.label} style={[styles.metric, width >= 768 && styles.metricWide]}>
              <Text style={styles.metricValue}>{metric.value}</Text>
              <Text style={styles.metricLabel}>{metric.label}</Text>
            </View>
          ))}
        </View>

        {role !== 'Adult Learner' ? (
          <AppCard title="Learner progress summary">
            <Text style={styles.progressValue}>{summary?.learnerProgressPercent ?? 0}%</Text>
            <Text style={styles.cardText}>Average recorded course progress</Text>
          </AppCard>
        ) : null}

        <AppCard title="Quick navigation">
          <View style={styles.navigationGrid}>
            {visibleNavigation.map((item) => (
              <Pressable
                accessibilityRole="button"
                key={item}
                onPress={() => {
                  if (item === 'Learners') onOpenLearners();
                  else if (item === 'Trainers') onOpenTrainers();
                  else if (item === 'Learning Centres') onOpenCentres();
                  else if (item === 'Attendance') onOpenAttendance();
                  else if (item === 'Attendance History') onOpenAttendanceHistory();
                  else if (item === 'Assessments') onOpenAssessments();
                  else if (item === 'Progress') onOpenProgress();
                  else if (item === 'Activities') onOpenActivities();
                  else if (item === 'Goals') onOpenGoals();
                  else if (item === 'Notifications') onOpenNotifications();
                  else if (item === 'Reports') onOpenReports();
                  else if (item === 'Profile') onOpenProfile();
                  else setSelected(item);
                }}
                style={styles.navigationCard}
              >
                <Text style={styles.navigationTitle}>{item}</Text>
                <Text style={styles.navigationAction}>Open</Text>
              </Pressable>
            ))}
          </View>
          {selected ? <Text style={styles.selectionNotice}>{selected} selected</Text> : null}
        </AppCard>

        <AppCard title="Recent activities">
          {summary?.recentActivities.length ? (
            summary.recentActivities.map((activity, index) => (
              <View key={`${activity.title}-${index}`} style={styles.listItem}>
                <Text style={styles.listTitle}>{activity.title}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.cardText}>No recent activities yet.</Text>
          )}
        </AppCard>

        <AppCard title="Upcoming learning sessions">
          {summary?.upcomingSessions.length ? (
            summary.upcomingSessions.map((session, index) => (
              <View key={`${session.title}-${index}`} style={styles.listItem}>
                <Text style={styles.listTitle}>{session.title}</Text>
                <Text style={styles.listMeta}>{session.startsAt}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.cardText}>No upcoming sessions scheduled.</Text>
          )}
        </AppCard>

        <AppButton label="Logout" onPress={onLogout} variant="secondary" />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.slate50 },
  content: { paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { ...typography.caption, color: colors.navy800, letterSpacing: 1.2 },
  title: { ...typography.title, color: colors.navy950, marginTop: spacing.xs },
  logout: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.navy800,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
  },
  logoutText: { ...typography.label, color: colors.navy900 },
  dataNotice: { ...typography.caption, color: colors.slate500 },
  profileError: { ...typography.caption, color: colors.danger },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metricGridWide: {},
  metric: {
    width: '48%',
    minHeight: 96,
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: colors.navy900,
    padding: spacing.md,
  },
  metricWide: { flex: 1, width: undefined },
  metricValue: { color: colors.cyan300, fontSize: 26, fontWeight: '800' },
  metricLabel: { ...typography.caption, color: colors.white, marginTop: spacing.xs },
  progressValue: { ...typography.title, color: colors.navy900 },
  cardText: { ...typography.body, color: colors.slate500, marginTop: spacing.sm },
  navigationGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  navigationCard: {
    width: '48%',
    minHeight: 76,
    justifyContent: 'space-between',
    borderRadius: radii.md,
    backgroundColor: colors.cyan100,
    padding: spacing.md,
  },
  navigationTitle: { ...typography.label, color: colors.navy950 },
  navigationAction: { ...typography.caption, color: colors.navy800 },
  selectionNotice: { ...typography.caption, color: colors.success, marginTop: spacing.md },
  listItem: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.slate100 },
  listTitle: { ...typography.label, color: colors.navy900 },
  listMeta: { ...typography.caption, color: colors.slate500, marginTop: spacing.xs },
});
