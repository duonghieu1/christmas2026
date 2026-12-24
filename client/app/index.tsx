import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '@our-little-christmas/shared';
import { IslandScene } from '@/world';
import {
  getStoredToken,
  loginWithPasscode,
  restoreSession,
  setStoredToken,
} from '@/services';
import { useGameStore } from '@/store';

export default function LoginScreen() {
  const router = useRouter();
  const setSession = useGameStore((s) => s.setSession);
  const authError = useGameStore((s) => s.authError);
  const setAuthError = useGameStore((s) => s.setAuthError);

  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const shakeX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    restoreSession(token)
      .then((res) => {
        if (res.ok) {
          setSession(res.session);
          router.replace('/game');
        } else {
          setStoredToken(null);
        }
      })
      .catch(() => {
        // Server might not be running yet; stay on login screen
      });
  }, [router, setSession]);

  const triggerShake = () => {
    shakeX.setValue(0);
    Animated.sequence([
      Animated.timing(shakeX, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 6, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  };

  const handleEnter = async () => {
    if (!passcode.trim() || submitting) return;
    setSubmitting(true);
    setAuthError(null);

    try {
      const res = await loginWithPasscode(passcode);
      if (!res.ok) {
        setAuthError(res.message);
        triggerShake();
        return;
      }
      setStoredToken(res.session.token);
      setSession(res.session);
      router.replace('/game');
    } catch {
      setAuthError('Không kết nối được máy chủ. Hãy kiểm tra server đang chạy.');
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={StyleSheet.absoluteFill}>
        <IslandScene />
      </View>

      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Our Little Christmas</Text>
          <Text style={styles.subtitle}>A little world made just for us.</Text>

          <Animated.View style={{ transform: [{ translateX: shakeX }], width: '100%' }}>
            <TextInput
              value={passcode}
              onChangeText={(text) => {
                setPasscode(text);
                if (authError) setAuthError(null);
              }}
              onSubmitEditing={handleEnter}
              placeholder="Nhập mật mã riêng..."
              placeholderTextColor="rgba(245, 248, 255, 0.55)"
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
            />
          </Animated.View>

          {authError ? <Text style={styles.errorText}>{authError}</Text> : null}

          <Pressable
            onPress={handleEnter}
            disabled={submitting}
            style={({ pressed }) => [styles.button, pressed && { opacity: 0.88 }]}
          >
            <Text style={styles.buttonText}>
              {submitting ? 'Đang mở cửa...' : 'Enter our world'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.nightBlue,
  },
  overlay: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: 'rgba(18, 29, 53, 0.93)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 128, 0.35)',
    padding: 28,
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: COLORS.snow,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 22,
    fontSize: 15,
    color: COLORS.warmGold,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    backgroundColor: 'rgba(245, 248, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 248, 255, 0.25)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: COLORS.snow,
    fontSize: 16,
  },
  errorText: {
    marginTop: 10,
    color: COLORS.heartPink,
    fontSize: 13,
    textAlign: 'center',
  },
  button: {
    marginTop: 18,
    width: '100%',
    backgroundColor: COLORS.red,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  buttonText: {
    color: COLORS.snow,
    fontWeight: '700',
    fontSize: 16,
  },
});
