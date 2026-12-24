import React from 'react';
import { TabScreenShell } from '../../src/components/TabScreenShell';
import { SummaryScreen } from '../../src/screens/SummaryScreen';

export default function SummaryTab() {
  return (
    <TabScreenShell>
      <SummaryScreen />
    </TabScreenShell>
  );
}
