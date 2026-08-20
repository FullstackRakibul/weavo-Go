/**
 * Static mock data — user profile shown in the header / profile panel
 * when no authenticated user is available.
 */
import { UserProfile } from '../components/header/types';

export const MOCK_USER: UserProfile = {
  name: 'Rahajul Amin Shuvo',
  jobTitle: 'Senior Manager',
  role: 'ADMIN',
  roles: ['ADMIN', 'MERCHANDISER', 'HR_MANAGER'],
  units: ['Ha-Meem Group HQ'],
  directPermissions: [],
  email: 'shuvo.it@hameemgroup.com',
  image: 'assets/images/user.png',
  employeeId: '001548',
};
