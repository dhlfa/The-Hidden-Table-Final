import { Routes, Route } from 'react-router-dom';
import { ReadingSessionProvider } from './hooks/readingSessionContext';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { MysticLoadingScreen } from './components/ui/MysticLoadingScreen';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { MainChamber } from './pages/MainChamber';
import { ReadingRoom } from './pages/ReadingRoom';
import { CardSelection } from './pages/CardSelection';
import { ReadingResult } from './pages/ReadingResult';
import { CardArchive } from './pages/CardArchive';
import { DailyReflection } from './pages/DailyReflection';
import { ReadingJournal } from './pages/ReadingJournal';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { ProfileChamber } from './pages/ProfileChamber';
import { AccountSettings } from './pages/AccountSettings';
import { FavoriteCardsPage } from './pages/FavoriteCardsPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { ReadingCalendarPage } from './pages/ReadingCalendarPage';
import { MonthlyInsightPage } from './pages/MonthlyInsightPage';
import { NotFound } from './pages/NotFound';

function AppRoutes() {
  const { authLoading } = useAuth();

  // Never render a bare white screen while the initial session check is in flight.
  if (authLoading) return <MysticLoadingScreen />;

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/chamber" element={<MainChamber />} />
        <Route path="/reading" element={<ReadingRoom />} />
        <Route path="/reading/cards" element={<CardSelection />} />
        <Route path="/reading/result" element={<ReadingResult />} />
        <Route path="/archive" element={<CardArchive />} />
        <Route path="/daily" element={<DailyReflection />} />
        <Route path="/journal" element={<ReadingJournal />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/profile" element={<ProfileChamber />} />
        <Route path="/account-settings" element={<AccountSettings />} />
        <Route path="/favorites" element={<FavoriteCardsPage />} />
        <Route path="/collections" element={<CollectionsPage />} />
        <Route path="/calendar" element={<ReadingCalendarPage />} />
        <Route path="/insight" element={<MonthlyInsightPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <AuthProvider>
      <ReadingSessionProvider>
        <AppRoutes />
      </ReadingSessionProvider>
    </AuthProvider>
  );
}
