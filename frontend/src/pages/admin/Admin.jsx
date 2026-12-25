import { useState } from 'react';
import { ShieldCheckIcon } from '@phosphor-icons/react';
import PageHeader from '../../components/PageHeader.jsx';
import ChipPicker from '../../components/ChipPicker.jsx';
import Members from './Members.jsx';
import Reports from './Reports.jsx';
import Skills from './Skills.jsx';

const TABS = { Reports, Members, Skills };

export default function Admin() {
  const [tab, setTab] = useState('Reports');
  const Tab = TABS[tab];
  return (
    <>
      <PageHeader title="Admin" tone="ink" icon={ShieldCheckIcon} />
      <ChipPicker label="Section" options={Object.keys(TABS).map((name) => ({ value: name, label: name }))} selected={[tab]} onToggle={setTab} color="sun" />
      <div className="mt-6">
        <Tab />
      </div>
    </>
  );
}
