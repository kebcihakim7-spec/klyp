import React from 'react';
import { TabScreenShell } from '../../src/components/TabScreenShell';
import { HomeScreen } from '../../src/screens/HomeScreen';

export default function HomeTab() {
  return (
    <TabScreenShell>
      <HomeScreen />
    </TabScreenShell>
  );
}
