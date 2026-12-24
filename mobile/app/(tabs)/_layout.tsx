import React from 'react';
import { DynamicColorIOS, Platform } from 'react-native';
import { NativeTabs } from 'expo-router/native-tabs';
import { useTheme } from '../../src/context/ThemeContext';

export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  const tintColor =
    Platform.OS === 'ios'
      ? DynamicColorIOS({ light: '#007AFF', dark: '#0A84FF' })
      : colors.blue;

  return (
    <NativeTabs
      tintColor={tintColor}
      minimizeBehavior="never"
      blurEffect={isDark ? 'systemMaterialDark' : 'systemMaterialLight'}
    >
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets contentStyle={{ backgroundColor: colors.bg }}>
        <NativeTabs.Trigger.Label>Accueil</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="swipe" disableAutomaticContentInsets contentStyle={{ backgroundColor: colors.bg }}>
        <NativeTabs.Trigger.Label>Trier</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'rectangle.stack', selected: 'rectangle.stack.fill' }}
          md="layers"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="trash" disableAutomaticContentInsets contentStyle={{ backgroundColor: colors.bg }}>
        <NativeTabs.Trigger.Label>Corbeille</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'trash', selected: 'trash.fill' }} md="delete" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="summary" disableAutomaticContentInsets contentStyle={{ backgroundColor: colors.bg }}>
        <NativeTabs.Trigger.Label>Bilan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }} md="bar_chart" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings" disableAutomaticContentInsets contentStyle={{ backgroundColor: colors.bg }}>
        <NativeTabs.Trigger.Label>Réglages</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'slider.horizontal.3', selected: 'slider.horizontal.3' }} md="tune" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
