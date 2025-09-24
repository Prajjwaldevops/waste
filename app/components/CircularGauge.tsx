import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface Props {
  size?: number;
  stroke?: number;
  value: number; // 0..1
  label?: string;
  color?: string; // progress color
  showPercentage?: boolean;
}

export default function CircularGauge({
  size = 160,
  stroke = 12,
  value,
  label,
  color = '#00E676',
  showPercentage = true
}: Props) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safe = Math.max(0, Math.min(1, value));
  const dashOffset = circumference * (1 - safe);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {/* Background circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={stroke}
          fill="none"
        />
        {/* Progress circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
        {/* Inner glow effect */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius - stroke / 2}
          stroke={color}
          strokeWidth={1}
          fill="none"
          opacity={0.3}
        />
      </Svg>
      <View style={styles.center}>
        {showPercentage && (
          <Text style={[styles.valueText, { color }]}>
            {Math.round(safe * 100)}%
          </Text>
        )}
        {!!label && <Text style={styles.label}>{label}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});