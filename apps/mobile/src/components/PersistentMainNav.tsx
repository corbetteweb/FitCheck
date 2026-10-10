import { usePathname } from 'expo-router';
import { useAccount } from '@/features/account/AccountContext';
import { needsLaunchScreen, useSession } from '@/features/session/SessionContext';
import { FloatingMainNav } from './FloatingMainNav';

const ROOT_TABS = ['/', '/discover', '/create', '/portfolio', '/profile'];
const LAUNCH_SCREENS = ['/welcome', '/sign-in', '/create-account'];
export function PersistentMainNav() {
  const pathname = usePathname();
  const { onboardingCompletedAt } = useAccount();
  const { status } = useSession();
  if (!onboardingCompletedAt || needsLaunchScreen(status) || ROOT_TABS.includes(pathname) || LAUNCH_SCREENS.includes(pathname)) return null;
  return <FloatingMainNav />;
}
