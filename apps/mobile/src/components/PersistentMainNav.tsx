import { usePathname } from 'expo-router';
import { useAccount } from '@/features/account/AccountContext';
import { FloatingMainNav } from './FloatingMainNav';

const ROOT_TABS = ['/', '/discover', '/create', '/portfolio', '/profile'];
export function PersistentMainNav() {
  const pathname = usePathname();
  const { onboardingCompletedAt } = useAccount();
  if (!onboardingCompletedAt || ROOT_TABS.includes(pathname)) return null;
  return <FloatingMainNav />;
}
