import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AuthenticatedScreen } from './screens/AuthenticatedScreen';
import { DesignSystemScreen } from './screens/DesignSystemScreen';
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
import { RegisterScreen } from './screens/RegisterScreen';
import { SplashScreen } from './screens/SplashScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { TrainersScreen } from './screens/TrainersScreen';
import { AppRole, getRole, logoutUser } from './services/auth';
import { supabase } from './services/supabase';

export default function App() {
  const [route, setRoute] = useState<
    'splash' | 'welcome' | 'login' | 'register' | 'authenticated' | 'learners' | 'trainers' | 'centres' | 'attendance' | 'attendanceHistory' | 'assessments' | 'progress' | 'activities' | 'goals' | 'notifications' | 'reports' | 'reportExport' | 'learnerProfile' | 'designSystem'
  >('splash');
  const [role, setRole] = useState<AppRole>('Adult Learner');
  const routeRef = useRef(route);

  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  useEffect(() => {
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void getRole(session.user.id).then((authenticatedRole) => {
          setRole(authenticatedRole);
          setRoute('authenticated');
        });
      } else if (routeRef.current !== 'splash') {
        setRoute('welcome');
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const finishSplash = async () => {
    if (!supabase) {
      setRoute('welcome');
      return;
    }
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) {
      setRole(await getRole(data.session.user.id));
      setRoute('authenticated');
    } else {
      setRoute('welcome');
    }
  };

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
          onAuthenticated={(authenticatedRole) => {
            setRole(authenticatedRole);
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
        <AuthenticatedScreen
          role={role}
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
    if (role === 'Adult Learner') return null;
    return (
      <>
        <LearnersScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'trainers') {
    if (role === 'Adult Learner') return null;
    return (
      <>
        <TrainersScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'centres') {
    if (role === 'Adult Learner') return null;
    return (
      <>
        <LearningCentresScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'attendance') {
    if (role === 'Adult Learner') return null;
    return (
      <>
        <AttendanceScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'attendanceHistory') {
    if (role === 'Adult Learner') return null;
    return (
      <>
        <AttendanceHistoryScreen onBack={() => setRoute('authenticated')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'assessments') {
    if (role === 'Adult Learner') return null;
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
    if (role === 'Adult Learner') return null;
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
    if (role === 'Adult Learner') return null;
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
      <DesignSystemScreen />
      <StatusBar style="dark" />
    </>
  );
}
