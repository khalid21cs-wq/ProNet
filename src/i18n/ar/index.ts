import type { en } from '../en';
import type { Shape } from '../shape';
import common from './common';
import onboarding from './onboarding';
import home from './home';
import tabs from './tabs';
import profile from './profile';
import recruiter from './recruiter';
import admin from './admin';

export const ar: Shape<typeof en> = { ...common, ...onboarding, ...home, ...tabs, ...profile, ...recruiter, ...admin };
