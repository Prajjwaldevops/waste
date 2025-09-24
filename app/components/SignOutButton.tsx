import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { useClerk } from '@clerk/clerk-expo';
import { useRouter } from 'expo-router';

export const SignOutButton: React.FC = () => {
  const { signOut } = useClerk();
  const router = useRouter();
  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/dustbin-id' as any);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <TouchableOpacity onPress={handleSignOut} style={{ paddingVertical: 10 }}>
      <Text style={{ color: '#ef4444', fontWeight: '700' }}>Sign out</Text>
    </TouchableOpacity>
  );
};
