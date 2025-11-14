// src/screens/AuthScreen.tsx
import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, Oxanium_700Bold } from '@expo-google-fonts/oxanium';
import { supabase } from '../lib/supabase';

export default function AuthScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const [fontsLoaded] = useFonts({ Oxanium_700Bold });
  if (!fontsLoaded) return null;

  const validateEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Fill in all fields');
      return;
    }
    if (!validateEmail(email)) {
      Alert.alert('Error', 'Enter a valid email');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be 6+ characters');
      return;
    }

    setLoading(true);
    try {
      let error;

      if (isSignUp) {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
        });
        error = signUpError;
        if (!error) {
          Alert.alert('Success', 'Account created! You can now sign in.', [
            { text: 'OK', onPress: () => setIsSignUp(false) },
          ]);
          setPassword('');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        error = signInError;
      }

      if (error) {
        console.log('Supabase error:', error);
        Alert.alert('Auth Failed', error.message);
      }
      // App.tsx will navigate automatically
    } catch (e) {
      Alert.alert('Network Error', 'Check internet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, justifyContent: 'center' }}
        >
          <View style={styles.card}>
            <Text style={styles.title}>Welcome to JeFLix - A CRUD/SUPABASE PROJECT</Text>
            <Text style={styles.subtitle}>Your Thoughts, Animated</Text>

            <View style={styles.inputWrapper}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                placeholder="username"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
              />
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!loading}
              />
            </View>

            <TouchableOpacity
              onPress={handleAuth}
              disabled={loading}
              style={[styles.button, loading && styles.disabled]}
            >
              <LinearGradient
                colors={loading ? ['#666', '#888'] : ['#ff6ec7', '#7873f5']}
                style={styles.gradient}
              >
                <Text style={styles.btnText}>
                  {loading ? 'Loading…' : isSignUp ? 'Create Account' : 'Enter World'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setIsSignUp(!isSignUp)}
              disabled={loading}
              style={styles.toggleBtn}
            >
              <Text style={styles.toggleTxt}>
                {isSignUp
                  ? 'Already have an account? Sign In'
                  : "Don't have an account? Sign Up"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </>
  );
}

/* -------------------------- STYLES -------------------------- */
const styles = StyleSheet.create({
  container: { flex: 1 },
  card: {
    marginHorizontal: 32,
    padding: 32,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#ff6ec7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  title: {
    fontFamily: 'Oxanium_700Bold',
    fontSize: 38,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 6,
    textShadowColor: '#ff6ec7',
    textShadowRadius: 12,
  },
  subtitle: { fontSize: 15, color: '#ccc', textAlign: 'center', marginBottom: 30 },
  inputWrapper: { marginBottom: 20 },
  label: { color: '#ff6ec7', fontSize: 12, marginBottom: 6, fontWeight: '600' },
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    fontSize: 16,
  },
  button: { marginTop: 12, borderRadius: 12, overflow: 'hidden' },
  disabled: { opacity: 0.7 },
  gradient: { paddingVertical: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  toggleBtn: { marginTop: 22, alignItems: 'center' },
  toggleTxt: { color: '#aaa', fontSize: 14, textDecorationLine: 'underline' },
});