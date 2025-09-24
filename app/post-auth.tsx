import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Alert, StatusBar, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { supabase } from '../supabaseClient';
import { LinearGradient } from 'expo-linear-gradient';
import AnimatedBg from './components/AnimatedBg';

export default function PostAuthGate() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const run = async () => {
      if (!isLoaded) return;
      if (!isSignedIn || !user) {
        router.replace('/sign-in' as any);
        return;
      }
      try {
        const adminBypass = await AsyncStorage.getItem('adminBypass');
        if (adminBypass === 'true') {
          router.replace('/analytics' as any);
          return;
        }
        const dustbinId = await AsyncStorage.getItem('currentDustbinId');
        if (!dustbinId) {
          Alert.alert('Error', 'Missing Dustbin ID context');
          router.replace('/dustbin-id' as any);
          return;
        }
        const { data, error } = await supabase
          .from('dustbins')
          .select('id, dustbin_code, allowed_users')
          .eq('dustbin_code', dustbinId)
          .single();
        if (error || !data) {
          Alert.alert('Error', 'Dustbin not found');
          router.replace('/dustbin-id' as any);
          return;
        }

        const clerkId = user.id;
        const allowed: string[] = Array.isArray(data.allowed_users) ? data.allowed_users : [];
        const already = allowed.includes(clerkId);

        if (!already) {
          if (allowed.length >= 7) {
            Alert.alert('Access limit reached', 'Maximum number of users for this Dustbin has been reached.');
            router.replace('/dustbin-id' as any);
            return;
          }
          const newAllowed = [...allowed, clerkId];
          const { error: updateErr } = await supabase
            .from('dustbins')
            .update({ allowed_users: newAllowed })
            .eq('dustbin_code', dustbinId);
          if (updateErr) {
            console.error(updateErr);
            Alert.alert('Error', 'Failed to register access for this Dustbin.');
            router.replace('/dustbin-id' as any);
            return;
          }
        }

        router.replace('/analytics' as any);
      } catch (e) {
        console.error(e);
        Alert.alert('Error', 'Unexpected error.');
        router.replace('/dustbin-id' as any);
      } finally {
        setChecking(false);
      }
    };
    run();
  }, [isLoaded, isSignedIn]);

  if (checking) {
    return (
      <View style={{ flex: 1 }}>
        <StatusBar barStyle="light-content" backgroundColor="#0b0f1a" />
        <LinearGradient colors={['#0b0f1a', '#0a0e17', '#0d1320']} style={styles.bg}>
          <AnimatedBg />
          <View style={styles.center}>
            <ActivityIndicator color="#00d4ff" />
            <Text style={styles.loadingText}>Checking access...</Text>
          </View>
        </LinearGradient>
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, color: '#9bd8b0', fontWeight: '600' },
});
