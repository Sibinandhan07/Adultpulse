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
import { AppInput } from '../components/AppInput';
import { listLearningCentres, LearningCentre } from '../services/learners';
import {
  assignTrainerGroups,
  LearnerGroup,
  listAssignedLearners,
  listGroups,
  listTrainerGroups,
  listTrainers,
  saveTrainer,
  Trainer,
  TrainerInput,
} from '../services/trainers';
import { colors, radii, spacing, typography } from '../theme/tokens';

type TrainersScreenProps = { onBack: () => void };

const availabilityOptions: Trainer['availability'][] = ['available', 'busy', 'unavailable'];

export function TrainersScreen({ onBack }: TrainersScreenProps) {
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [centres, setCentres] = useState<LearningCentre[]>([]);
  const [groups, setGroups] = useState<LearnerGroup[]>([]);
  const [query, setQuery] = useState('');
  const [centreFilter, setCentreFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Trainer | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [speciality, setSpeciality] = useState('');
  const [centreId, setCentreId] = useState<number | null>(null);
  const [availability, setAvailability] = useState<Trainer['availability']>('available');
  const [selectedGroups, setSelectedGroups] = useState<number[]>([]);
  const [assignedLearners, setAssignedLearners] = useState<{ full_name: string; learner_id: string }[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    const [trainerResult, centreResult, groupResult] = await Promise.all([
      listTrainers(),
      listLearningCentres(),
      listGroups(),
    ]);
    setTrainers(trainerResult.data);
    setCentres(centreResult.data);
    setGroups(groupResult.data);
    setError(trainerResult.error ?? centreResult.error ?? groupResult.error ?? '');
  };

  useEffect(() => {
    void Promise.all([listTrainers(), listLearningCentres(), listGroups()]).then(
      ([trainerResult, centreResult, groupResult]) => {
        setTrainers(trainerResult.data);
        setCentres(centreResult.data);
        setGroups(groupResult.data);
        setError(trainerResult.error ?? centreResult.error ?? groupResult.error ?? '');
      },
    );
  }, []);

  const resetForm = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setSpeciality('');
    setCentreId(null);
    setAvailability('available');
    setSelectedGroups([]);
    setAssignedLearners([]);
  };

  const openEdit = async (trainer: Trainer) => {
    setEditing(trainer);
    setFullName(trainer.full_name);
    setEmail(trainer.email);
    setPhone(trainer.phone);
    setSpeciality(trainer.speciality ?? '');
    setCentreId(trainer.learning_centre_id);
    setAvailability(trainer.availability);
    const groupResult = await listTrainerGroups(trainer.id);
    setSelectedGroups(groupResult.data);
    const learnerResult = await listAssignedLearners(groupResult.data);
    setAssignedLearners(learnerResult.data);
    setShowForm(true);
  };

  const save = async () => {
    setError('');
    if (fullName.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      phone.replace(/\D/g, '').length < 7 || !centreId) {
      setError('Enter valid trainer details and select a learning centre.');
      return;
    }
    const input: TrainerInput = {
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      speciality: speciality.trim(),
      learning_centre_id: centreId,
      availability,
    };
    const result = await saveTrainer(input, editing?.id);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (editing) {
      const assignment = await assignTrainerGroups(editing.id, selectedGroups);
      if (assignment.error) setError(assignment.error);
    }
    setShowForm(false);
    resetForm();
    await load();
  };

  const toggleGroup = (id: number) => {
    setSelectedGroups((current) =>
      current.includes(id) ? current.filter((groupId) => groupId !== id) : [...current, id],
    );
  };

  const filtered = trainers.filter((trainer) => {
    const centreName = centres.find((centre) => centre.id === trainer.learning_centre_id)?.name ?? '';
    return trainer.full_name.toLowerCase().includes(query.toLowerCase()) &&
      (centreFilter === 'All' || centreName === centreFilter);
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View><Text style={styles.brand}>AdultPulse</Text><Text style={styles.title}>Trainer management</Text></View>
          <Pressable onPress={onBack} style={styles.back}><Text style={styles.backText}>Dashboard</Text></Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <TextInput
          onChangeText={setQuery}
          placeholder="Search trainers by name"
          placeholderTextColor={colors.slate500}
          style={styles.search}
          value={query}
        />
        <ScrollView horizontal contentContainerStyle={styles.filters} showsHorizontalScrollIndicator={false}>
          {['All', ...centres.map((centre) => centre.name)].map((centre) => (
            <Pressable key={centre} onPress={() => setCentreFilter(centre)} style={[styles.filter, centreFilter === centre && styles.filterSelected]}>
              <Text style={[styles.filterText, centreFilter === centre && styles.filterTextSelected]}>{centre}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <AppButton label={showForm ? 'Close form' : 'Add trainer'} onPress={() => {
          if (showForm) setShowForm(false);
          else { resetForm(); setShowForm(true); }
        }} />

        {showForm ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>{editing ? 'Edit trainer' : 'New trainer'}</Text>
            <AppInput label="Full name" onChangeText={setFullName} value={fullName} />
            <AppInput autoCapitalize="none" keyboardType="email-address" label="Email" onChangeText={setEmail} value={email} />
            <AppInput keyboardType="phone-pad" label="Phone" onChangeText={setPhone} value={phone} />
            <AppInput label="Speciality" onChangeText={setSpeciality} value={speciality} />
            <Text style={styles.fieldLabel}>Learning centre</Text>
            <ScrollView horizontal contentContainerStyle={styles.filters} showsHorizontalScrollIndicator={false}>
              {centres.map((centre) => (
                <Pressable key={centre.id} onPress={() => setCentreId(centre.id)} style={[styles.filter, centreId === centre.id && styles.filterSelected]}>
                  <Text style={[styles.filterText, centreId === centre.id && styles.filterTextSelected]}>{centre.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Availability</Text>
            <ScrollView horizontal contentContainerStyle={styles.filters} showsHorizontalScrollIndicator={false}>
              {availabilityOptions.map((option) => (
                <Pressable key={option} onPress={() => setAvailability(option)} style={[styles.filter, availability === option && styles.filterSelected]}>
                  <Text style={[styles.filterText, availability === option && styles.filterTextSelected]}>{option}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {editing ? (
              <>
                <Text style={styles.fieldLabel}>Learner groups</Text>
                <View style={styles.groupList}>
                  {groups.map((group) => (
                    <Pressable key={group.id} onPress={() => toggleGroup(group.id)} style={[styles.filter, selectedGroups.includes(group.id) && styles.filterSelected]}>
                      <Text style={styles.filterText}>{group.name}</Text>
                    </Pressable>
                  ))}
                </View>
                {assignedLearners.length ? (
                  <>
                    <Text style={styles.fieldLabel}>Assigned learners</Text>
                    {assignedLearners.map((learner) => (
                      <Text key={learner.learner_id} style={styles.assigned}>{learner.full_name} · {learner.learner_id}</Text>
                    ))}
                  </>
                ) : <Text style={styles.empty}>No assigned learners.</Text>}
              </>
            ) : null}
            <AppButton label="Save trainer" onPress={save} />
          </View>
        ) : null}

        {filtered.map((trainer) => {
          const centre = centres.find((item) => item.id === trainer.learning_centre_id)?.name ?? 'Unassigned';
          return (
            <View key={trainer.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{trainer.full_name.slice(0, 1).toUpperCase()}</Text></View>
                <View style={styles.cardIdentity}><Text style={styles.cardName}>{trainer.full_name}</Text><Text style={styles.cardMeta}>{trainer.speciality || 'Trainer'}</Text></View>
                <Text style={styles.availability}>{trainer.availability}</Text>
              </View>
              <Text style={styles.detail}>{trainer.email}</Text>
              <Text style={styles.detail}>{trainer.phone}</Text>
              <Text style={styles.detail}>Learning centre: {centre}</Text>
              <AppButton label="View / Edit" onPress={() => openEdit(trainer)} variant="secondary" />
            </View>
          );
        })}
        {!filtered.length ? <Text style={styles.empty}>No trainers match your search.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.slate50 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { ...typography.caption, color: colors.navy800 },
  title: { ...typography.title, color: colors.navy950 },
  back: { borderWidth: 1, borderColor: colors.navy800, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  backText: { ...typography.caption, color: colors.navy900 },
  error: { ...typography.label, color: colors.danger, backgroundColor: '#FFF0F2', padding: spacing.md, borderRadius: radii.sm },
  search: { minHeight: 52, borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  filters: { gap: spacing.sm, paddingVertical: spacing.xs },
  filter: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderColor: colors.slate300, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.md },
  filterSelected: { borderColor: colors.cyan500, backgroundColor: colors.cyan100 },
  filterText: { ...typography.caption, color: colors.navy900 },
  filterTextSelected: { fontWeight: '700' },
  form: { gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  formTitle: { ...typography.heading, color: colors.navy950 },
  fieldLabel: { ...typography.label, color: colors.navy900 },
  groupList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  assigned: { ...typography.caption, color: colors.slate700 },
  card: { gap: spacing.xs, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  avatar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.navy900 },
  avatarText: { color: colors.cyan300, fontSize: 20, fontWeight: '800' },
  cardIdentity: { flex: 1, marginLeft: spacing.md },
  cardName: { ...typography.heading, color: colors.navy950 },
  cardMeta: { ...typography.caption, color: colors.navy800 },
  availability: { ...typography.caption, color: colors.success, textTransform: 'capitalize' },
  detail: { ...typography.caption, color: colors.slate700 },
  empty: { ...typography.caption, color: colors.slate500 },
});
