import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { COLORS } from '../theme/colors';

const ITEMS = [
  { label: 'Home', glyph: '⌂' },
  { label: 'Chat', glyph: '♡' },
  { label: 'Check-in', glyph: '✓' },
  { label: 'Discover', glyph: '✧' },
  { label: 'My Space', glyph: '◉' }
];

export default function BottomNavigation({ active = 'Home', onChange = () => {} }) {
  return (
    <View style={styles.bar}>
      {ITEMS.map(item => {
        const selected = active === item.label;
        return (
          <Pressable key={item.label} onPress={() => onChange(item.label)}
            style={styles.item} accessibilityRole="button" accessibilityState={{ selected }}
            accessibilityLabel={item.label}>
            <View style={[styles.iconWrap, selected && styles.iconWrapActive]}>
              <Text style={[styles.glyph, selected && styles.glyphActive]}>{item.glyph}</Text>
            </View>
            <Text style={[styles.label, selected && styles.labelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: COLORS.cream, paddingTop: 8, paddingBottom: 5,
    paddingHorizontal: 7, borderTopWidth: 1, borderTopColor: COLORS.border },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 51, gap: 2 },
  iconWrap: { width: 33, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  iconWrapActive: { backgroundColor: COLORS.paleMint },
  glyph: { fontSize: 18, lineHeight: 23, color: '#9AA9A3', fontWeight: '700' },
  glyphActive: { color: COLORS.teal },
  label: { fontSize: 9, color: '#91A099', fontFamily: 'Inter_500Medium' },
  labelActive: { color: COLORS.teal, fontFamily: 'Inter_700Bold' }
});
