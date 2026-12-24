import React from 'react';
import { TabScreenShell } from '../../src/components/TabScreenShell';
import { SwipeScreen } from '../../src/screens/SwipeScreen';

export default function SwipeTab() {
  return (
    <TabScreenShell>
      <SwipeScreen />
    </TabScreenShell>
  );
}
