import React from 'react';
import { TabScreenShell } from '../../src/components/TabScreenShell';
import { SettingsScreen } from '../../src/screens/SettingsScreen';

export default function SettingsTab() {
  return (
    <TabScreenShell>
      <SettingsScreen />
    </TabScreenShell>
  );
}
