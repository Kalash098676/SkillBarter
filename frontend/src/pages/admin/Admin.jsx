// The admin site, downloaded only by people who open /admin.
import PageHeader from '../../components/PageHeader.jsx';
import MemberList from './Members.jsx';
import NumberList from './Overview.jsx';
import ReportList from './Reports.jsx';
import SkillList from './Skills.jsx';

export { default as AdminLayout } from './AdminLayout.jsx';
export { default as AdminLogin } from './AdminLogin.jsx';

const page = (title, Content) => () => (
  <>
    <PageHeader title={title} />
    <Content />
  </>
);
export const Overview = page('Overview', NumberList);
export const Reports = page('Reports', ReportList);
export const Members = page('Members', MemberList);
export const Skills = page('Skills', SkillList);
