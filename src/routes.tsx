import { Suspense, lazy, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useStore } from '@/store/store';
import { LIVE } from '@/api/live';
import { Skeleton } from '@/components/DataState';
import * as On from './screens/onboarding/Onboarding';
import { Compose, Home, Notifications, PostDetail } from './screens/home/Home';
import { BloomViewer, CreateBloom } from './screens/blooms/Blooms';
import { Applications, CourseDetail, EventDetail, JobDetail, Opportunities } from './screens/opportunities/Opportunities';
import { LiveApplications, LiveJobDetail, LiveOpportunities } from './screens/opportunities/LiveJobs';
import { Explore, LiveViewer, SearchScreen } from './screens/explore/Explore';
import { Invitations, Network, Suggested } from './screens/network/Network';
import { ChatScreen, Inbox, NewMessage } from './screens/messages/Messages';
import { EditProfile, MyProfile, OtherProfile, SectionForm, SkillsEditor } from './screens/profile/Profile';
import { Blocked, CareerPush, ChangePassword, DownloadData, LanguageScreen, Sessions, Settings, SocialAlerts } from './screens/settings/Settings';
import { RecruiterPlans, StudentPlus } from './screens/pay/Pay';
import { JoinEmployer, RecruiterBuild, RecruiterCompany, RecruiterEmail, RecruiterPreview, RecruiterStart, RecruiterStatus } from './screens/recruiter/Recruiter';
import { Applicants, Campaign, Candidate, CompanyPage, Team, VideoPost, Workspace, WorkspaceJobs } from './screens/workspace/Workspace';
import { LiveApplicants, LiveCandidate, LiveWorkspaceJobs } from './screens/workspace/LiveWorkspace';
// Dev server only (see vite.config.ts): the prototype tools page is not bundled in builds.
const DevPage = __PROTOTYPE__ ? lazy(() => import('./dev/DevPanel').then((m) => ({ default: m.DevPage }))) : null;

function Auth({ children }: { children: ReactNode }) {
  const authed = useStore((s) => s.authed);
  const checked = useStore((s) => s.sessionChecked);
  // Wait for the server to say who is signed in, instead of flashing the welcome screen.
  if (LIVE && !checked) return <Skeleton kind="detail" />;
  return authed ? <>{children}</> : <Navigate to="/welcome" replace />;
}

/** Route ↔ screen code map: see the dev panel or docs/SCREENS.md. */
export function AppRoutes() {
  const a = (el: ReactNode) => <Auth>{el}</Auth>;
  return (
    <Routes>
      {/* Onboarding & auth (ON-01 → ON-13) */}
      <Route path="/" element={<On.Splash />} />
      <Route path="/language" element={<On.LanguagePick />} />
      <Route path="/welcome" element={<On.Carousel />} />
      <Route path="/signup/phone" element={<On.SignupPhone />} />
      <Route path="/signup/verify" element={<On.VerifyCode mode="signup" />} />
      <Route path="/signup/name" element={<On.SignupName />} />
      <Route path="/signup/underage" element={<On.Underage />} />
      <Route path="/signup/username" element={<On.SignupUsername />} />
      <Route path="/signup/password" element={<On.SignupPassword />} />
      <Route path="/signup/questions" element={<On.SignupQuestions />} />
      <Route path="/welcome-done" element={a(<On.Congrats />)} />
      <Route path="/verify/university" element={a(<On.UniEmail />)} />
      <Route path="/verify/university/code" element={a(<On.UniCode />)} />
      <Route path="/verify/university/done" element={a(<On.UniDone />)} />
      <Route path="/signin" element={<On.SignIn />} />
      <Route path="/reset" element={<On.ResetPassword />} />
      <Route path="/reset/verify" element={<On.VerifyCode mode="reset" />} />
      <Route path="/reset/new" element={<On.NewPassword />} />
      <Route path="/reset/done" element={<On.ResetDone />} />
      <Route path="/terms" element={<On.Terms />} />

      {/* Home, posting, notifications (HM) + Blooms (BL) */}
      <Route path="/home" element={a(<Home />)} />
      <Route path="/post/:id" element={a(<PostDetail />)} />
      <Route path="/compose" element={a(<Compose />)} />
      <Route path="/compose/video" element={a(<VideoPost />)} />
      <Route path="/notifications" element={a(<Notifications />)} />
      <Route path="/bloom/new" element={a(<CreateBloom />)} />
      <Route path="/bloom/:authorId" element={a(<BloomViewer />)} />

      {/* Opportunities (OP) */}
      {/* With the backend on, the job screens use real data (DECISIONS #112) */}
      <Route path="/opportunities" element={a(LIVE ? <LiveOpportunities /> : <Opportunities />)} />
      <Route path="/job/:id" element={a(LIVE ? <LiveJobDetail /> : <JobDetail />)} />
      <Route path="/applications" element={a(LIVE ? <LiveApplications /> : <Applications />)} />
      <Route path="/course/:id" element={a(<CourseDetail />)} />
      <Route path="/event/:id" element={a(<EventDetail />)} />

      {/* Explore (EX) */}
      <Route path="/explore" element={a(<Explore />)} />
      <Route path="/live/:id" element={a(<LiveViewer />)} />
      <Route path="/search" element={a(<SearchScreen />)} />

      {/* Network (NW) */}
      <Route path="/network" element={a(<Network />)} />
      <Route path="/network/invitations" element={a(<Invitations />)} />
      <Route path="/network/suggested" element={a(<Suggested />)} />

      {/* Messages (MS) */}
      <Route path="/messages" element={a(<Inbox />)} />
      <Route path="/messages/new" element={a(<NewMessage />)} />
      <Route path="/chat/:id" element={a(<ChatScreen />)} />

      {/* Profile & settings (PR) */}
      <Route path="/me" element={a(<MyProfile />)} />
      <Route path="/me/edit" element={a(<EditProfile />)} />
      <Route path="/me/skills" element={a(<SkillsEditor />)} />
      <Route path="/me/section/:section" element={a(<SectionForm />)} />
      <Route path="/me/section/:section/:itemId" element={a(<SectionForm />)} />
      <Route path="/u/:username" element={a(<OtherProfile />)} />
      <Route path="/settings" element={a(<Settings />)} />
      <Route path="/settings/career" element={a(<CareerPush />)} />
      <Route path="/settings/social" element={a(<SocialAlerts />)} />
      <Route path="/settings/password" element={a(<ChangePassword />)} />
      <Route path="/settings/sessions" element={a(<Sessions />)} />
      <Route path="/settings/blocked" element={a(<Blocked />)} />
      <Route path="/settings/language" element={a(<LanguageScreen />)} />
      <Route path="/settings/data" element={a(<DownloadData />)} />
      <Route path="/plus" element={a(<StudentPlus />)} />
      <Route path="/workspace/plans" element={a(<RecruiterPlans />)} />

      {/* Recruiter verification (RC) + workspace (RW) */}
      <Route path="/recruiter/start" element={a(<RecruiterStart />)} />
      <Route path="/recruiter/company" element={a(<RecruiterCompany />)} />
      <Route path="/recruiter/email" element={a(<RecruiterEmail />)} />
      <Route path="/recruiter/build" element={a(<RecruiterBuild />)} />
      <Route path="/recruiter/preview" element={a(<RecruiterPreview />)} />
      <Route path="/recruiter/status" element={a(<RecruiterStatus />)} />
      <Route path="/recruiter/join" element={a(<JoinEmployer />)} />
      <Route path="/workspace" element={a(<Workspace />)} />
      <Route path="/workspace/jobs" element={a(LIVE ? <LiveWorkspaceJobs /> : <WorkspaceJobs />)} />
      <Route path="/workspace/jobs/:jobId" element={a(LIVE ? <LiveApplicants /> : <Applicants />)} />
      <Route path="/workspace/applicant/:appId" element={a(LIVE ? <LiveCandidate /> : <Candidate />)} />
      <Route path="/workspace/team" element={a(<Team />)} />
      <Route path="/workspace/campaign" element={a(<Campaign />)} />
      <Route path="/company/:id" element={a(<CompanyPage />)} />

      {DevPage ? <Route path="/dev" element={<Suspense fallback={null}><DevPage /></Suspense>} /> : null}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
