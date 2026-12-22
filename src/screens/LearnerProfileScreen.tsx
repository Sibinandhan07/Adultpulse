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
import { AppRole } from '../services/auth';
import { Learner, listLearners, updateLearner } from '../services/learners';
import { supabase } from '../services/supabase';
import {
  canEditLearnerProfile,
  getLearnerProfile,
  LearnerProfileData,
} from '../services/learnerProfile';
import { colors, radii, spacing, typography } from '../theme/tokens';

type LearnerProfileScreenProps = {
  role: AppRole;
  onBack: () => void;
};

const emptyProfile: LearnerProfileData = {
  learner: null,
  centreName: 'Not assigned',
  trainers: [],
  attendancePercent: 0,
  assessments: [],
  progressPercent: null,
  completedActivities: 0,
  achievements: [],
};

export function LearnerProfileScreen({ role, onBack }: LearnerProfileScreenProps) {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [selectedLearnerId, setSelectedLearnerId] = useState('');
  const [profile, setProfile] = useState<LearnerProfileData>(emptyProfile);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async (learnerId?: string) => {
    const result = await getLearnerProfile(learnerId);
    setProfile(result.data);
    setError(result.error ?? '');
    if (result.data.learner) {
      setSelectedLearnerId(result.data.learner.id);
      setFullName(result.data.learner.full_name);
      setEmail(result.data.learner.email);
      setPhone(result.data.learner.phone);
    }
  };

  useEffect(() => {
    void (role === 'Adult Learner'
      ? getLearnerProfile()
      : listLearners()
    ).then((learnerResult) => {
      if (role === 'Adult Learner') {
        const result = learnerResult as Awaited<ReturnType<typeof getLearnerProfile>>;
        setProfile(result.data);
        setError(result.error ?? '');
        if (result.data.learner) {
          setSelectedLearnerId(result.data.learner.id);
          setFullName(result.data.learner.full_name);
          setEmail(result.data.learner.email);
          setPhone(result.data.learner.phone);
        }
      } else {
        const result = learnerResult as Awaited<ReturnType<typeof listLearners>>;
        setLearners(result.data);
        setError(result.error ?? '');
      }
    });
  }, [role]);

  const selectLearner = (learnerId: string) => {
    setSelectedLearnerId(learnerId);
    void load(learnerId);
  };

  const save = async () => {
    if (!profile.learner) return;
    if (role === 'Adult Learner') {
      if (!supabase) {
        setError('Supabase is not configured.');
        return;
      }
      const { error } = await supabase
        .from('learners')
        .update({ phone: phone.trim() })
        .eq('id', profile.learner.id);
      if (error) {
        setError(error.message);
        return;
      }
      setEditing(false);
      setNotice('Contact information updated.');
      await load(profile.learner.id);
      return;
    }
    const result = await updateLearner(profile.learner.id, {
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      learning_centre_id: profile.learner.learning_centre_id,
      status: 'active',
    });
    if (result.error) {
      setError(result.error);
      return;
    }
    setEditing(false);
    setNotice('Profile updated.');
    await load(profile.learner.id);
  };

  const latestAssessment = profile.assessments[0];
  const canEdit = canEditLearnerProfile(role);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>AdultPulse</Text>
            <Text style={styles.title}>Learner profile</Text>
          </View>
          <Pressable onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        {role !== 'Adult Learner' ? (
          <>
            <Text style={styles.fieldLabel}>Select learner</Text>
            <ScrollView horizontal contentContainerStyle={styles.filters} showsHorizontalScrollIndicator={false}>
              {learners.map((learner) => (
                <Pressable
                  key={learner.id}
                  onPress={() => selectLearner(learner.id)}
                  style={[styles.filter, selectedLearnerId === learner.id && styles.filterSelected]}
                >
                  <Text style={styles.filterText}>{learner.full_name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        {profile.learner ? (
          <>
            <View style={styles.identity}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{profile.learner.full_name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={styles.identityText}>
                <Text style={styles.name}>{profile.learner.full_name}</Text>
                <Text style={styles.learnerId}>{profile.learner.learner_id}</Text>
              </View>
            </View>

            {editing ? (
              <View style={styles.editForm}>
                {role !== 'Adult Learner' ? (
                  <>
                    <AppInput label="Full name" onChangeText={setFullName} value={fullName} />
                    <AppInput autoCapitalize="none" keyboardType="email-address" label="Email" onChangeText={setEmail} value={email} />
                  </>
                ) : null}
                <AppInput keyboardType="phone-pad" label="Phone" onChangeText={setPhone} value={phone} />
                <AppButton label="Save profile" onPress={save} />
                <AppButton label="Cancel" onPress={() => setEditing(false)} variant="secondary" />
              </View>
            ) : (
              <>
                <View style={styles.infoCard}>
                  <Text style={styles.sectionTitle}>Contact & registration</Text>
                  <Text style={styles.detail}>Email: {profile.learner.email}</Text>
                  <Text style={styles.detail}>Phone: {profile.learner.phone}</Text>
                  <Text style={styles.detail}>Learning centre: {profile.centreName}</Text>
                  <Text style={styles.detail}>
                    Registered: {profile.learner.registration_date}
                  </Text>
                </View>

                {canEdit ? (
                  <AppButton
                    label={role === 'Adult Learner' ? 'Edit phone number' : 'Edit permitted profile information'}
                    onPress={() => setEditing(true)}
                    variant="secondary"
                  />
                ) : null}
              </>
            )}

            <View style={styles.metricGrid}>
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{profile.attendancePercent}%</Text>
                <Text style={styles.metricLabel}>Attendance</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{profile.progressPercent === null ? '—' : `${profile.progressPercent}%`}</Text>
                <Text style={styles.metricLabel}>Assessment progress</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricValue}>{profile.completedActivities}</Text>
                <Text style={styles.metricLabel}>Completed activities</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Assigned trainer</Text>
              {profile.trainers.length ? (
                profile.trainers.map((trainer) => <Text key={trainer} style={styles.detail}>{trainer}</Text>)
              ) : (
                <Text style={styles.detail}>No trainer currently assigned to this centre.</Text>
              )}
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Latest literacy assessment</Text>
              {latestAssessment ? (
                <>
                  <Text style={styles.detail}>Date: {latestAssessment.assessment_date}</Text>
                  <Text style={styles.detail}>Reading: {latestAssessment.reading_score}%</Text>
                  <Text style={styles.detail}>Writing: {latestAssessment.writing_score}%</Text>
                  <Text style={styles.detail}>Mathematics: {latestAssessment.mathematics_score}%</Text>
                  <Text style={styles.detail}>Vocabulary: {latestAssessment.vocabulary_score}%</Text>
                  <Text style={styles.detail}>Comprehension: {latestAssessment.comprehension_score}%</Text>
                </>
              ) : (
                <Text style={styles.detail}>No assessment results recorded.</Text>
              )}
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Achievements</Text>
              {profile.achievements.length ? (
                profile.achievements.map((badge) => (
                  <View key={`${badge.name}-${badge.earned_at}`} style={styles.badge}>
                    <Text style={styles.badgeIcon}>★</Text>
                    <View style={styles.badgeText}>
                      <Text style={styles.badgeName}>{badge.name}</Text>
                      {badge.description ? <Text style={styles.detail}>{badge.description}</Text> : null}
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.detail}>No achievements earned yet.</Text>
              )}
            </View>
          </>
        ) : (
          <Text style={styles.empty}>Select or link a learner profile to view information.</Text>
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
  filters: { gap: spacing.sm },
  filter: { borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  filterSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  filterText: { ...typography.caption, color: colors.navy900 },
  identity: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 36, backgroundColor: colors.navy900 },
  avatarText: { color: colors.cyan300, fontSize: 30, fontWeight: '800' },
  identityText: { flex: 1, marginLeft: spacing.md },
  name: { ...typography.title, color: colors.navy950 },
  learnerId: { ...typography.caption, color: colors.navy800 },
  editForm: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  infoCard: { gap: spacing.xs, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.navy950, marginBottom: spacing.sm },
  detail: { ...typography.body, color: colors.slate700 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metric: { flex: 1, minWidth: 100, alignItems: 'center', borderRadius: radii.md, backgroundColor: colors.navy900, padding: spacing.md },
  metricValue: { color: colors.cyan300, fontSize: 22, fontWeight: '800' },
  metricLabel: { ...typography.caption, color: colors.white, textAlign: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.slate100, paddingTop: spacing.sm },
  badgeIcon: { color: '#FFD166', fontSize: 28, marginRight: spacing.sm },
  badgeText: { flex: 1 },
  badgeName: { ...typography.label, color: colors.navy950 },
  empty: { ...typography.body, color: colors.slate500, textAlign: 'center' },
});
