import { useSignIn, useSignUp } from '@clerk/clerk-expo';
import { useRouter } from 'expo-router';
import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function SignUpScreen() {
  const router = useRouter();
  const { isLoaded: isSignUpLoaded, signUp, setActive } = useSignUp();
  const { isLoaded: isSignInLoaded, signIn } = useSignIn();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [code, setCode] = React.useState('');
  const [pendingVerification, setPendingVerification] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const onSignUpPress = async () => {
    if (!isSignUpLoaded) return;
    setError(null);
    try {
      await signUp!.create({ emailAddress: email, password });
      await signUp!.prepareEmailAddressVerification({ strategy: 'email_code' });
      setPendingVerification(true);
    } catch (e: any) {
      setError(e?.errors?.[0]?.message || 'Failed to sign up');
    }
  };

  const onVerifyPress = async () => {
    if (!isSignUpLoaded) return;
    setError(null);
    try {
      const attempt = await signUp!.attemptEmailAddressVerification({ code });
      if (attempt.status === 'complete') {
        await setActive!({ session: attempt.createdSessionId });
        router.replace('/post-auth' as any);
        return;
      }
      // Fallback: if not complete (e.g., 'additional steps' or 'already verified'), try signing in with same creds
      if (isSignInLoaded && signIn) {
        const sAttempt = await signIn.create({ identifier: email, password });
        if (sAttempt?.status === 'complete' && sAttempt?.createdSessionId) {
          await setActive!({ session: sAttempt.createdSessionId });
          router.replace('/post-auth' as any);
          return;
        }
      }
      setError('Could not verify. Please try again or sign in.');
    } catch (e: any) {
      const msg = e?.errors?.[0]?.message as string | undefined;
      // If code already used / already verified, sign in with same credentials
      if (isSignInLoaded && signIn && msg && /already verified|code has already|verification has already/i.test(msg)) {
        try {
          const sAttempt = await signIn.create({ identifier: email, password });
          if (sAttempt?.status === 'complete' && sAttempt?.createdSessionId) {
            await setActive!({ session: sAttempt.createdSessionId });
            router.replace('/post-auth' as any);
            return;
          }
        } catch {}
      }
      setError(msg || 'Failed to verify');
    }
  };

  if (pendingVerification) {
    return (
      <View style={{ padding: 20, flex: 1, justifyContent: 'center' }}>
        <Text style={{ fontSize: 24, fontWeight: '700', marginBottom: 16 }}>Verify your email</Text>
        {!!error && <Text style={{ color: 'red', marginBottom: 12 }}>{error}</Text>}
        <TextInput
          value={code}
          placeholder="Enter code"
          onChangeText={setCode}
          style={{ borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8, marginBottom: 16 }}
        />
        <TouchableOpacity onPress={onVerifyPress} style={{ backgroundColor: '#16a34a', padding: 14, borderRadius: 10, alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Verify</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ padding: 20, flex: 1, justifyContent: 'center' }}>
      <Text style={{ fontSize: 24, fontWeight: '700', marginBottom: 16 }}>Create account</Text>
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
      <TouchableOpacity onPress={onSignUpPress} style={{ backgroundColor: '#0ea5e9', padding: 14, borderRadius: 10, alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '700' }}>Continue</Text>
      </TouchableOpacity>
    </View>
  );
}
