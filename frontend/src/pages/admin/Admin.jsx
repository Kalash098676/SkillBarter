import { useState } from 'react';
import PageHeader from '../../components/PageHeader.jsx';
import Tabs from '../../components/Tabs.jsx';
import Members from './Members.jsx';
import Reports from './Reports.jsx';
import Skills from './Skills.jsx';

const TABS = { Reports, Members, Skills };

export default function Admin() {
  const [tab, setTab] = useState('Reports');
  const Tab = TABS[tab];
  return (
    <>
      <PageHeader title="Admin" />
      <Tabs label="Section" options={Object.keys(TABS).map((name) => ({ value: name, label: name }))} value={tab} onChange={setTab} />
      <div key={tab} className="page-in mt-6">
        <Tab />
      </div>
    </>
  );
}
