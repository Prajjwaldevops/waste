import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface CollapsibleProps {
  title: string;
  children: React.ReactNode;
}

export const Collapsible: React.FC<CollapsibleProps> = ({ title, children }) => {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [animation] = useState(new Animated.Value(0));

  const toggleCollapse = () => {
    Animated.timing(animation, {
      toValue: isCollapsed ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
    setIsCollapsed(!isCollapsed);
  };

  const height = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 200], // Adjust this value based on your content
  });

  return (
    <ThemedView style={styles.container}>
      <TouchableOpacity onPress={toggleCollapse} style={styles.header}>
        <ThemedText type="subtitle">{title}</ThemedText>
        <ThemedText style={styles.icon}>{isCollapsed ? '▼' : '▲'}</ThemedText>
      </TouchableOpacity>
      <Animated.View style={[styles.content, { height, opacity: animation }]}>
        <ThemedView>
          {children}
        </ThemedView>
      </Animated.View>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 10,
    overflow: 'hidden',
    borderRadius: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  icon: {
    fontSize: 12,
  },
  content: {
    padding: 16,
  },
});
