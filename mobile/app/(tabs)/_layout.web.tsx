import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Tabs, TabList, TabTrigger, TabSlot } from 'expo-router/ui';
import { BarChart3, Home, Layers, SlidersHorizontal, Trash2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';

const TABS = [
  { name: 'index', href: '/', label: 'Accueil', Icon: Home },
  { name: 'swipe', href: '/swipe', label: 'Trier', Icon: Layers },
  { name: 'trash', href: '/trash', label: 'Corbeille', Icon: Trash2 },
  { name: 'summary', href: '/summary', label: 'Bilan', Icon: BarChart3 },
  { name: 'settings', href: '/settings', label: 'Réglages', Icon: SlidersHorizontal },
] as const;

export default function WebTabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  return (
    <Tabs style={styles.tabs}>
      <TabSlot style={styles.slot} />
      <TabList
        style={[
          styles.tabList,
          {
            paddingBottom: Math.max(insets.bottom, 8),
            backgroundColor: isDark ? 'rgba(9,16,32,0.72)' : 'rgba(248,251,255,0.78)',
            borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
          },
        ]}
      >
        {TABS.map(({ name, href, label, Icon }) => (
          <TabTrigger key={name} name={name} href={href} asChild>
            <WebTabButton label={label} Icon={Icon} activeColor={colors.blue} idleColor={colors.textMuted} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

function WebTabButton({
  label,
  Icon,
  activeColor,
  idleColor,
  isFocused,
  ...props
}: {
  label: string;
  Icon: typeof Home;
  activeColor: string;
  idleColor: string;
  isFocused?: boolean;
} & React.ComponentProps<typeof Pressable>) {
  const color = isFocused ? activeColor : idleColor;
  return (
    <Pressable {...props} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }}>
      <Icon size={22} color={color} strokeWidth={isFocused ? 2.25 : 1.85} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flex: 1,
    height: '100%',
    overflow: 'hidden',
  },
  slot: {
    ...StyleSheet.absoluteFillObject,
    flex: 1,
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  tabList: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
    flexDirection: 'row',
    flexShrink: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 49,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
  },
});
