import { useSignIn } from '@clerk/clerk-expo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function SignInScreen() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  const onSignInPress = async () => {
    if (!isLoaded) return;
    setError(null);
    try {
      // Admin bypass
      if (email.trim() === 'admin' && password === 'root@2309') {
        await AsyncStorage.setItem('adminBypass', 'true');
        // Ensure we still have a dustbin context; if not, user can navigate back and set one
        router.replace('/analytics' as any);
        return;
      }
      try { await (signIn as any)?.reload?.(); } catch {}
      const attempt = await signIn!.create({ identifier: email, password });
      if (attempt.status === 'complete') {
        await setActive!({ session: attempt.createdSessionId });
        router.replace('/post-auth' as any);
      } else {
        // Try to proceed if a session id exists even when status isn't complete
        // @ts-ignore
        const createdSessionId = (signIn as any)?.createdSessionId || attempt?.createdSessionId;
        if (createdSessionId) {
          await setActive!({ session: createdSessionId });
          router.replace('/post-auth' as any);
          return;
        }
        setError('Sign-in requires additional steps.');
        console.log('[sign-in] attempt result', attempt);
      }
    } catch (err: any) {
      console.error(err);
      const msg = err?.errors?.[0]?.message as string | undefined;
      setError(msg || 'Failed to sign in');
    }
  };

  return (
    <View style={{ padding: 20, flex: 1, justifyContent: 'center' }}>
      <Text style={{ fontSize: 24, fontWeight: '700', marginBottom: 16 }}>Sign in</Text>
      {!!error && <Text style={{ color: 'red', marginBottom: 12 }}>{error}</Text>}
      <TextInput
        autoCapitalize="none"
        value={email}
        placeholder="Email"
        onChangeText={setEmail}
        style={{ borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8, marginBottom: 12 }}
      />
      <TextInput
        value={password}
        placeholder="Password"
        secureTextEntry
        onChangeText={setPassword}
        style={{ borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8, marginBottom: 16 }}
      />
      <TouchableOpacity onPress={onSignInPress} style={{ backgroundColor: '#0ea5e9', padding: 14, borderRadius: 10, alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '700' }}>Continue</Text>
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', marginTop: 16 }}>
        <Text>Don't have an account? </Text>
        <TouchableOpacity onPress={() => router.push('/sign-up' as any)}>
          <Text style={{ color: '#0ea5e9' }}>Sign up</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
