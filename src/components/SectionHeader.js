import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../theme/colors';

export default function SectionHeader({ title, action }) {
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {action ? <Text style={styles.action}>{action}</Text> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 },
  title: { fontFamily: 'Nunito_800ExtraBold', fontSize: 17, color: COLORS.ink, letterSpacing: -0.25 },
  action: { fontFamily: 'Inter_600SemiBold', fontSize: 10, color: COLORS.teal }
});
