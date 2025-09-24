import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { View, StatusBar, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AnimatedBg from '../components/AnimatedBg';

export default function AuthRoutesLayout() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) return null;

  if (isSignedIn) {
    return <Redirect href={'/post-auth'} /> // redirect to membership gate
  }

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" backgroundColor="#0b0f1a" />
      <LinearGradient colors={['#0b0f1a', '#0a0e17', '#0d1320']} style={styles.bg}>
        <AnimatedBg />
        <Stack screenOptions={{ headerShown: false }} />
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
});
