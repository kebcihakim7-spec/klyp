import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react-native';
import { formatBytes, formatMonthYearFr } from '../types';
import { useKlyp } from '../context/KlypContext';
import { useTheme } from '../context/ThemeContext';
import { GlassButton, LiquidGlass } from '../components/LiquidGlass';
import { LiquidProgressOrb } from '../components/LiquidProgressOrb';
import { useTabChrome } from '../components/tabChrome';

interface MonthProgress {
  label: string;
  total: number;
  done: number;
  sortKey: string;
}

interface YearProgress {
  year: string;
  total: number;
  done: number;
  months: MonthProgress[];
}

export function SummaryScreen() {
  const { colors } = useTheme();
  const { media, keptCount, state, setActiveScreen, openResetDialog } = useKlyp();
  const { headerHeight, tabBarHeight } = useTabChrome();

  const stats = useMemo(() => {
    let trashed = 0;
    let deleted = 0;
    let deletedBytes = 0;
    const byMonth = new Map<string, { label: string; total: number; done: number; sortKey: string }>();

    for (const item of media) {
      const isDeleted = Boolean(state.recentlyDeleted[item.id]);
      const decision = state.decisions[item.id];
      const isProcessed = isDeleted || Boolean(decision);
      if (isDeleted) {
        deleted += 1;
        deletedBytes += item.sizeBytes;
      } else if (decision === 'trash') {
        trashed += 1;
      }
      const d = new Date(item.capturedAt);
      const sortKey = Number.isNaN(d.getTime())
        ? '0000-00'
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const existing = byMonth.get(sortKey) ?? {
        label: formatMonthYearFr(item.capturedAt),
        total: 0,
        done: 0,
        sortKey,
      };
      existing.total += 1;
      if (isProcessed) existing.done += 1;
      byMonth.set(sortKey, existing);
    }

    const keptVisible = media.filter(
      (item) => state.decisions[item.id] === 'keep' && !state.recentlyDeleted[item.id]
    ).length;
    const kept = Math.max(keptCount, keptVisible);
    const total = media.length + Math.max(0, keptCount - keptVisible);
    const processed = kept + trashed + deleted;
    const progressPct = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : 0;
    const months = Array.from(byMonth.values()).sort((a, b) => b.sortKey.localeCompare(a.sortKey));
    const byYear = new Map<string, YearProgress>();
    for (const month of months) {
      const year = month.sortKey.slice(0, 4);
      const existing = byYear.get(year) ?? { year, total: 0, done: 0, months: [] };
      existing.total += month.total;
      existing.done += month.done;
      existing.months.push(month);
      byYear.set(year, existing);
    }
    const years = Array.from(byYear.values()).sort((a, b) => b.year.localeCompare(a.year));
    return { total, kept, trashed, deleted, processed, progressPct, deletedBytes, years };
  }, [media, keptCount, state.decisions, state.recentlyDeleted]);

  const [openYear, setOpenYear] = useState<string | null | undefined>(undefined);
  const openedYear = openYear === undefined ? stats.years[0]?.year : openYear;
  const openedYearData = stats.years.find((year) => year.year === openedYear) ?? null;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.progressPct / 100) * circumference;

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.wrap, { paddingTop: headerHeight, paddingBottom: tabBarHeight + 12 }]}
      contentInsetAdjustmentBehavior="never"
    >
      <GlassButton onPress={openResetDialog} style={styles.resetTop}>
        <RotateCcw size={16} color={colors.red} />
        <Text style={{ color: colors.red, fontWeight: '600' }}>Réinitialiser le tri</Text>
      </GlassButton>

      <LiquidGlass variant="card" style={styles.progressCard}>
        <View style={styles.ring}>
          <Svg width={80} height={80} viewBox="0 0 88 88">
            <Circle cx="44" cy="44" r={radius} fill="none" stroke={colors.track} strokeWidth="7" />
            <Circle
              cx="44"
              cy="44"
              r={radius}
              fill="none"
              stroke={colors.blue}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 44 44)"
            />
          </Svg>
          <View style={styles.ringLabel}>
            <Text style={[styles.pct, { color: colors.text }]}>{stats.progressPct}%</Text>
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.progressTitle, { color: colors.text }]}>Progression</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>
            {stats.processed} / {stats.total} médias triés
          </Text>
          {stats.deleted > 0 && stats.deletedBytes > 0 ? (
            <Text style={{ color: colors.green, fontWeight: '600', marginTop: 2 }}>
              {formatBytes(stats.deletedBytes)} libérés
            </Text>
          ) : null}
        </View>
      </LiquidGlass>

      <View style={styles.statsRow}>
        <LiquidGlass variant="card" style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.green }]}>{stats.kept}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Conservées</Text>
        </LiquidGlass>
        <Pressable onPress={() => setActiveScreen('trash')} style={{ flex: 1 }}>
          <LiquidGlass variant="card" style={styles.stat}>
            <Text style={[styles.statValue, { color: colors.red }]}>{stats.trashed}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Corbeille</Text>
          </LiquidGlass>
        </Pressable>
        <LiquidGlass variant="card" style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.text }]}>{stats.deleted}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Supprimées</Text>
        </LiquidGlass>
      </View>

      <LiquidGlass variant="card" style={styles.yearCard}>
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.monthTitle, { color: colors.text }]}>Par année</Text>
            <Text style={[styles.sectionHint, { color: colors.textMuted }]}>Appuie sur une sphère pour voir les mois</Text>
          </View>
          {stats.years.length > 0 ? (
            <Text style={[styles.yearCount, { color: colors.textMuted }]}>
              {stats.years.length} {stats.years.length > 1 ? 'années' : 'année'}
            </Text>
          ) : null}
        </View>

        {stats.years.length > 0 ? (
          <>
            <View style={styles.yearGrid}>
              {stats.years.map((year) => {
                const pct = year.total > 0 ? Math.round((year.done / year.total) * 100) : 0;
                const isOpen = openedYear === year.year;
                return (
                  <Pressable
                    key={year.year}
                    onPress={() => setOpenYear(isOpen ? null : year.year)}
                    accessibilityRole="button"
                    accessibilityLabel={`${year.year}, ${year.done} sur ${year.total} triés`}
                    style={({ pressed }) => [styles.yearTilePressable, pressed ? { opacity: 0.78 } : null]}
                  >
                    <LiquidGlass
                      style={[
                        styles.yearTile,
                        isOpen ? { borderColor: 'rgba(0,122,255,0.62)' } : null,
                      ]}
                    >
                      <LiquidProgressOrb
                        label={year.year}
                        value={`${pct}%`}
                        progress={pct / 100}
                        size={94}
                        textColor={colors.text}
                        mutedColor={colors.textMuted}
                        trackColor={colors.track}
                        fillColor={pct >= 100 ? colors.green : colors.blue}
                      />
                      <Text style={[styles.orbCount, { color: colors.textMuted }]}>
                        {year.done} / {year.total}
                      </Text>
                      {isOpen ? <ChevronUp size={16} color={colors.blue} /> : <ChevronDown size={16} color={colors.textMuted} />}
                    </LiquidGlass>
                  </Pressable>
                );
              })}
            </View>

            {openedYearData ? (
              <View style={[styles.monthPanel, { borderTopColor: colors.track }]}>
                <View style={styles.monthPanelHeader}>
                  <Text style={[styles.monthPanelTitle, { color: colors.text }]}>{openedYearData.year}</Text>
                  <Text style={[styles.sectionHint, { color: colors.textMuted }]}>Progression par mois</Text>
                </View>
                <View style={styles.monthGrid}>
                  {openedYearData.months.map((month) => {
                    const pct = month.total > 0 ? Math.round((month.done / month.total) * 100) : 0;
                    const monthLabel = month.label.split(' ')[0].slice(0, 3);
                    return (
                      <View key={month.sortKey} style={styles.monthTile}>
                        <LiquidProgressOrb
                          label={monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
                          value={`${pct}%`}
                          progress={pct / 100}
                          size={68}
                          textColor={colors.text}
                          mutedColor={colors.textMuted}
                          trackColor={colors.track}
                          fillColor={pct >= 100 ? colors.green : colors.blue}
                        />
                        <Text style={[styles.monthCount, { color: colors.textMuted }]}>
                          {month.done} / {month.total}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </>
        ) : (
          <Text style={{ color: colors.textMuted }}>Aucune donnée pour le moment.</Text>
        )}
      </LiquidGlass>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minHeight: 0 },
  wrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 12 },
  progressCard: {
    borderRadius: 20,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  ring: { width: 80, height: 80 },
  ringLabel: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pct: { fontSize: 17, fontWeight: '700' },
  progressTitle: { fontSize: 16, fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statValue: { fontSize: 22, fontWeight: '700' },
  statLabel: { marginTop: 6, fontSize: 10.5, fontWeight: '500' },
  yearCard: { borderRadius: 20, padding: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  monthTitle: { fontSize: 14, fontWeight: '600' },
  sectionHint: { fontSize: 11.5, marginTop: 3 },
  yearCount: { fontSize: 11.5, fontWeight: '600' },
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  yearTilePressable: { width: '47%' },
  yearTile: {
    minHeight: 158,
    borderRadius: 18,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  orbCount: { fontSize: 11, fontWeight: '600' },
  monthPanel: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  monthPanelHeader: { marginBottom: 12 },
  monthPanelTitle: { fontSize: 16, fontWeight: '700' },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  monthTile: { width: '29%', alignItems: 'center', gap: 4 },
  monthCount: { fontSize: 10.5, fontWeight: '600' },
  resetTop: {
    minHeight: 44,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
