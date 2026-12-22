import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text } from 'react-native';
import { AuthenticatedScreen } from './screens/AuthenticatedScreen';
import { LoginScreen } from './screens/LoginScreen';
import { LearnersScreen } from './screens/LearnersScreen';
import { LearningCentresScreen } from './screens/LearningCentresScreen';
import { AttendanceScreen } from './screens/AttendanceScreen';
import { AttendanceHistoryScreen } from './screens/AttendanceHistoryScreen';
import { AssessmentsScreen } from './screens/AssessmentsScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { ActivitiesScreen } from './screens/ActivitiesScreen';
import { GoalsScreen } from './screens/GoalsScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { ReportExportScreen } from './screens/ReportExportScreen';
import { LearnerProfileScreen } from './screens/LearnerProfileScreen';
import { ConnectivityBanner } from './components/ConnectivityBanner';
import { RegisterScreen } from './screens/RegisterScreen';
import { SplashScreen } from './screens/SplashScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { TrainersScreen } from './screens/TrainersScreen';
import { AppRole, getRoleSafely, logoutUser } from './services/auth';
import { supabase } from './services/supabase';

function UnauthorizedScreen({ onBack }: { onBack: () => void }) {
  return (
    <>
      <ConnectivityBanner />
      <SafeAreaView style={unauthorizedStyles.safeArea}>
        <Text style={unauthorizedStyles.title}>Access restricted</Text>
        <Text style={unauthorizedStyles.message}>
          This area is not available for your current role.
        </Text>
        <Pressable accessibilityRole="button" onPress={onBack} style={unauthorizedStyles.button}>
          <Text style={unauthorizedStyles.buttonText}>Return to dashboard</Text>
        </Pressable>
      </SafeAreaView>
    </>
  );
}

const unauthorizedStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7F9FC',
    paddingHorizontal: 24,
  },
  title: { color: '#071B33', fontSize: 24, fontWeight: '700' },
  message: { color: '#64748B', fontSize: 16, textAlign: 'center', marginVertical: 16 },
  button: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#18C3D8',
    paddingHorizontal: 24,
  },
  buttonText: { color: '#071B33', fontWeight: '700' },
});

export default function App() {
  const [route, setRoute] = useState<
    'splash' | 'welcome' | 'login' | 'register' | 'authenticated' | 'learners' | 'trainers' | 'centres' | 'attendance' | 'attendanceHistory' | 'assessments' | 'progress' | 'activities' | 'goals' | 'notifications' | 'reports' | 'reportExport' | 'learnerProfile'
  >('splash');
  const [role, setRole] = useState<AppRole>('Adult Learner');
  const [profileError, setProfileError] = useState('');
  const routeRef = useRef(route);

  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  useEffect(() => {
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void getRoleSafely(session.user.id)
          .then((roleResult) => {
            setRole(roleResult.role);
            setProfileError(roleResult.error ?? '');
            setRoute('authenticated');
          });
      } else if (routeRef.current !== 'splash') {
        setRoute('welcome');
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const finishSplash = useCallback(async () => {
    if (!supabase) {
      setRoute('welcome');
      return;
    }
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        const roleResult = await getRoleSafely(data.session.user.id);
        setRole(roleResult.role);
        setProfileError(roleResult.error ?? '');
        setRoute('authenticated');
      } else {
        setRoute('welcome');
      }
    } catch {
      setRoute('welcome');
    }
  }, []);

  if (route === 'splash') {
    return (
      <>
        <SplashScreen onFinish={finishSplash} />
        <StatusBar style="light" />
      </>
    );
  }

  if (route === 'welcome') {
    return (
      <>
        <WelcomeScreen
          onGetStarted={() => setRoute('register')}
          onLogin={() => setRoute('login')}
          onRegister={() => setRoute('register')}
        />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'login') {
    return (
      <>
        <LoginScreen
          onAuthenticated={(authenticatedRole, authProfileError) => {
            setRole(authenticatedRole);
            setProfileError(authProfileError ?? '');
            setRoute('authenticated');
          }}
          onBack={() => setRoute('welcome')}
          onRegister={() => setRoute('register')}
        />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'register') {
    return (
      <>
        <RegisterScreen onBack={() => setRoute('welcome')} onLogin={() => setRoute('login')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'authenticated') {
    return (
      <>
        <ConnectivityBanner />
        <AuthenticatedScreen
          role={role}
          profileError={profileError}
          onOpenLearners={() => setRoute('learners')}
          onOpenTrainers={() => setRoute('trainers')}
          onOpenCentres={() => setRoute('centres')}
          onOpenAttendance={() => setRoute('attendance')}
          onOpenAttendanceHistory={() => setRoute('attendanceHistory')}
          onOpenAssessments={() => setRoute('assessments')}
          onOpenProgress={() => setRoute('progress')}
          onOpenActivities={() => setRoute('activities')}
          onOpenGoals={() => setRoute('goals')}
          onOpenNotifications={() => setRoute('notifications')}
          onOpenReports={() => setRoute('reports')}
          onOpenProfile={() => setRoute('learnerProfile')}
          onLogout={async () => {
            await logoutUser();
            setRoute('welcome');
          }}
        />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'learners') {
    if (role === 'Adult Learner') {
      return <UnauthorizedScreen onBack={() => setRoute('authenticated')} />;
    }
    return (
      <>
        <LearnersScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'trainers') {
    if (role === 'Adult Learner') {
      return <UnauthorizedScreen onBack={() => setRoute('authenticated')} />;
    }
    return (
      <>
        <TrainersScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'centres') {
    if (role === 'Adult Learner') {
      return <UnauthorizedScreen onBack={() => setRoute('authenticated')} />;
    }
    return (
      <>
        <LearningCentresScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'attendance') {
    if (role === 'Adult Learner') {
      return <UnauthorizedScreen onBack={() => setRoute('authenticated')} />;
    }
    return (
      <>
        <AttendanceScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'attendanceHistory') {
    if (role === 'Adult Learner') {
      return <UnauthorizedScreen onBack={() => setRoute('authenticated')} />;
    }
    return (
      <>
        <AttendanceHistoryScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'assessments') {
    if (role === 'Adult Learner') {
      return <UnauthorizedScreen onBack={() => setRoute('authenticated')} />;
    }
    return (
      <>
        <AssessmentsScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'progress') {
    return (
      <>
        <ProgressScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'activities') {
    return (
      <>
        <ActivitiesScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'goals') {
    return (
      <>
        <GoalsScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'notifications') {
    return (
      <>
        <NotificationsScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'reports') {
    if (role === 'Adult Learner') {
      return <UnauthorizedScreen onBack={() => setRoute('authenticated')} />;
    }
    return (
      <>
        <ReportsScreen
          onBack={() => setRoute('authenticated')}
          onOpenExport={() => setRoute('reportExport')}
        />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'reportExport') {
    if (role === 'Adult Learner') {
      return <UnauthorizedScreen onBack={() => setRoute('authenticated')} />;
    }
    return (
      <>
        <ReportExportScreen onBack={() => setRoute('reports')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'learnerProfile') {
    return (
      <>
        <LearnerProfileScreen role={role} onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  return (
    <>
      <AuthenticatedScreen
        role={role}
        profileError={profileError}
        onOpenLearners={() => setRoute('learners')}
        onOpenTrainers={() => setRoute('trainers')}
        onOpenCentres={() => setRoute('centres')}
        onOpenAttendance={() => setRoute('attendance')}
        onOpenAttendanceHistory={() => setRoute('attendanceHistory')}
        onOpenAssessments={() => setRoute('assessments')}
        onOpenProgress={() => setRoute('progress')}
        onOpenActivities={() => setRoute('activities')}
        onOpenGoals={() => setRoute('goals')}
        onOpenNotifications={() => setRoute('notifications')}
        onOpenReports={() => setRoute('reports')}
        onOpenProfile={() => setRoute('learnerProfile')}
        onLogout={async () => {
          await logoutUser();
          setRoute('welcome');
        }}
      />
      <StatusBar style="dark" />
    </>
  );
}
