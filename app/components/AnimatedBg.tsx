import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// A lightweight animated layered gradient background to evoke a 3D environment vibe
// without heavy GL shaders. It slowly drifts layers to create depth.
export function AnimatedBg() {
  const drift1 = useRef(new Animated.Value(0)).current;
  const drift2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = (val: Animated.Value, to: number, duration: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: to, duration, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration, useNativeDriver: true }),
        ])
      ).start();

    loop(drift1, 20, 14000);
    loop(drift2, -15, 11000);
  }, []);

  return (
    <View style={styles.container} pointerEvents="none">
      <Animated.View style={[styles.layer, { transform: [{ translateY: drift1 }] }] }>
        <LinearGradient
          colors={["#0b0f1a", "#0a0e17", "#0d1320"]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[styles.layer, { opacity: 0.6, transform: [{ translateX: drift2 }] }] }>
        <LinearGradient
          colors={["rgba(30,60,114,0.25)", "rgba(72,85,99,0.15)", "rgba(0,0,0,0)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[styles.layer, { opacity: 0.35, transform: [{ translateY: drift2 }] }]}>
        <LinearGradient
          colors={["rgba(58,123,213,0.15)", "rgba(0,0,0,0)"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
  },
  layer: {
    ...StyleSheet.absoluteFillObject,
  },
});

export default AnimatedBg;
