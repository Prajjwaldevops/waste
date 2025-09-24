import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Animated,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabaseClient';

const { width, height } = Dimensions.get('window');

// Supabase-backed validation replaces the earlier mock DB

export default function DustbinIdScreen() {
  const router = useRouter();
  const [dustbinId, setDustbinId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const validateDustbinId = async (id: string) => {
    try {
      setIsLoading(true);
      setError('');

      const normalizedId = id.trim();
      if (!normalizedId) {
        setError('Please enter a Dustbin ID');
        return false;
      }

      const { data, error } = await supabase
        .from('dustbins')
        .select('*')
        .eq('dustbin_code', normalizedId)
        .single();

      if (error || !data) {
        setError('Invalid Dustbin ID. Please check and try again.');
        return false;
      }

      await AsyncStorage.setItem('currentDustbinId', String(data.dustbin_code ?? normalizedId));
      await AsyncStorage.setItem('dustbinData', JSON.stringify(data));
      return true;
    } catch (e) {
      setError('Something went wrong. Please try again.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!dustbinId.trim()) {
      setError('Please enter a Dustbin ID');
      return;
    }

    // Bypass for bin239 - go directly to analytics
    if (dustbinId.trim().toLowerCase() === 'bin239') {
      await AsyncStorage.setItem('currentDustbinId', 'bin239');
      await AsyncStorage.setItem('dustbinData', JSON.stringify({
        id: 'bin239',
        dustbin_code: 'bin239',
        location: 'Test Location',
        capacity: 100,
        lastEmpty: new Date().toISOString()
      }));
      router.replace('/analytics' as any);
      return;
    }

    const isValid = await validateDustbinId(dustbinId);
    if (isValid) {
      // Route to sign-in page instead of analytics directly
      router.push('/(auth)/sign-in');
    }
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
      
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backButtonText}> Back</Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim },
              ],
            },
          ]}
        >
          <View style={styles.iconContainer}>
            <Text style={styles.icon}></Text>
          </View>
          
          <Text style={styles.title}>Enter Dustbin ID</Text>
          <Text style={styles.subtitle}>
            Please enter your assigned dustbin ID to access analytics
          </Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Enter Dustbin ID (e.g., D001)"
              placeholderTextColor="#888"
              value={dustbinId}
              onChangeText={(text) => {
                setDustbinId(text);
                setError('');
              }}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </View>

          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}

          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={isLoading ? ['#666', '#555'] : ['#00d4ff', '#0099cc']}
              style={styles.buttonGradient}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={styles.buttonText}>Access Analytics</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.helpContainer}>
            <Text style={styles.helpTitle}>Tip:</Text>
            <Text style={styles.helpText}>Enter the BIN code Written in your Dustbin</Text>
            <Text style={[styles.helpText, { color: '#00d4ff', marginTop: 5 }]}>
              For testing: Enter "bin239" to bypass sign-in
            </Text>
          </View>
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    alignSelf: 'flex-start',
  },
  backButtonText: {
    color: '#00d4ff',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    marginBottom: 30,
  },
  icon: {
    fontSize: 80,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 15,
  },
  subtitle: {
    fontSize: 16,
    color: '#cccccc',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 15,
    fontSize: 16,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.3)',
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  submitButton: {
    width: '100%',
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 30,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  buttonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 30,
    borderRadius: 15,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  helpContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: 15,
    width: '100%',
  },
  helpTitle: {
    color: '#00d4ff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  helpText: {
    color: '#cccccc',
    fontSize: 12,
  },
});
