import React from 'react';
import { TabScreenShell } from '../../src/components/TabScreenShell';
import { TrashScreen } from '../../src/screens/TrashScreen';

export default function TrashTab() {
  return (
    <TabScreenShell>
      <TrashScreen />
    </TabScreenShell>
  );
}
