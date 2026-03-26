import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '@/src/services/api';
import { useAuthStore } from '@/src/store/authStore';
import { getApiErrorMessage } from '@/src/utils/apiErrors';
import * as WebBrowser from 'expo-web-browser';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as AuthSession from 'expo-auth-session';
import { makeRedirectUri } from 'expo-auth-session';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons, FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const setSession = useAuthStore((s) => s.setSession);
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const onLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/login', {
        email,
        password,
        access_code: accessCode,
        device_name: 'expo-go',
      });
      const token = res.data?.access_token as string | undefined;
      const user = res.data?.user as any;
      if (!token || !user) {
        throw new Error('Respons login tidak valid.');
      }
      await setSession(token, user);
      router.replace('/(tabs)/home');
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const oauthLogin = async (provider: 'google' | 'facebook') => {
    setLoading(true);
    setError(null);
    try {
      const redirectUri = makeRedirectUri({ scheme: 'exp' });

      // NOTE: perlu isi env berikut:
      // - EXPO_PUBLIC_GOOGLE_CLIENT_ID
      // - EXPO_PUBLIC_FACEBOOK_CLIENT_ID
      const clientId =
        provider === 'google'
          ? process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID
          : process.env.EXPO_PUBLIC_FACEBOOK_CLIENT_ID;

      if (!clientId) {
        throw new Error(`Client ID ${provider} belum dikonfigurasi.`);
      }

      const authUrl =
        provider === 'google'
          ? `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
              client_id: clientId,
              redirect_uri: redirectUri,
              response_type: 'token',
              scope: 'openid email profile',
            }).toString()}`
          : `https://www.facebook.com/v18.0/dialog/oauth?${new URLSearchParams({
              client_id: clientId,
              redirect_uri: redirectUri,
              response_type: 'token',
              scope: 'public_profile,email',
            }).toString()}`;

      const result = (await (AuthSession as any).startAsync({ authUrl, returnUrl: redirectUri })) as any;
      if (result.type !== 'success') {
        throw new Error('Login dibatalkan.');
      }

      const accessToken = result.params?.access_token;
      if (!accessToken) {
        throw new Error('Access token tidak ditemukan.');
      }

      const res = await api.post(`/oauth/${provider}`, {
        access_token: accessToken,
        device_name: 'expo-go',
      });

      const token = res.data?.access_token as string | undefined;
      const user = res.data?.user as any;
      if (!token || !user) throw new Error('Respons login tidak valid.');

      await setSession(token, user);
      router.replace('/(tabs)/home');
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const appleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      });

      // Backend belum diaktifkan (butuh konfigurasi Apple Sign In).
      // Sementara ini tampilkan informasi.
      if (credential.identityToken) {
        throw new Error('Login Apple belum aktif di backend. (Perlu konfigurasi Apple Sign In)');
      }
      throw new Error('Login Apple gagal.');
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED') {
        setError('Login dibatalkan.');
      } else {
        setError(getApiErrorMessage(e));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Image source={require('@/assets/images/logo-sidadu.jpg')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>Login SIDADU</Text>
          <Text style={styles.subtitle}>Masuk untuk mengakses data desa</Text>
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="mail-outline" size={20} color="#64748b" style={styles.inputIcon} />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="lock-closed-outline" size={20} color="#64748b" style={styles.inputIcon} />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry={!showPassword}
            style={styles.input}
          />
          <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#64748b" />
          </Pressable>
        </View>

        <View style={styles.inputWrap}>
          <MaterialCommunityIcons name="shield-key-outline" size={20} color="#64748b" style={styles.inputIcon} />
          <TextInput
            value={accessCode}
            onChangeText={setAccessCode}
            placeholder="Kode Akses"
            autoCapitalize="none"
            style={styles.input}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={[styles.button, loading && styles.buttonDisabled]} onPress={onLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Login</Text>}
        </Pressable>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>atau</Text>
          <View style={styles.divider} />
        </View>

        <Pressable style={[styles.socialBtn, styles.google]} onPress={() => oauthLogin('google')} disabled={loading}>
          <View style={styles.socialInner}>
            <FontAwesome name="google" size={18} color="#ea4335" />
            <Text style={styles.socialTextDark}>Lanjutkan dengan Google</Text>
          </View>
        </Pressable>
        <Pressable style={[styles.socialBtn, styles.facebook]} onPress={() => oauthLogin('facebook')} disabled={loading}>
          <View style={styles.socialInner}>
            <FontAwesome name="facebook-square" size={18} color="#ffffff" />
            <Text style={styles.socialTextLight}>Lanjutkan dengan Facebook</Text>
          </View>
        </Pressable>
        <Pressable style={[styles.socialBtn, styles.apple]} onPress={appleLogin} disabled={loading}>
          <View style={styles.socialInner}>
            <FontAwesome name="apple" size={20} color="#ffffff" />
            <Text style={styles.socialTextLight}>Lanjutkan dengan Apple</Text>
          </View>
        </Pressable>
      </View>

      <Text style={styles.footerText}>SIDADU Mobile v{appVersion}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 16,
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
  },
  content: {
    marginTop: 100,
  },
  header: { marginBottom: 18, alignItems: 'center' },
  logo: { width: 180, height: 68, marginBottom: 10 },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: '#132440',
    marginBottom: 4,
  },
  subtitle: {
    color: '#334155',
    marginBottom: 14,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    backgroundColor: '#fff',
    marginBottom: 12,
    paddingHorizontal: 12,
  },
  inputIcon: { marginRight: 8 },
  input: {
    flex: 1,
    paddingVertical: 12,
  },
  eyeBtn: {
    paddingLeft: 8,
    paddingVertical: 4,
  },
  button: {
    backgroundColor: '#132440',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  error: {
    color: '#b91c1c',
    marginBottom: 8,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, marginBottom: 10 },
  divider: { flex: 1, height: 1, backgroundColor: '#e2e8f0' },
  dividerText: { paddingHorizontal: 10, color: '#64748b', fontWeight: '700' },
  socialBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 10,
  },
  socialInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  google: { borderColor: '#e2e8f0', backgroundColor: '#fff' },
  facebook: { borderColor: '#0b4abf', backgroundColor: '#0b4abf' },
  apple: { borderColor: '#111827', backgroundColor: '#111827' },
  socialTextDark: { fontWeight: '800', color: '#0f172a' },
  socialTextLight: { fontWeight: '800', color: '#ffffff' },
  footerText: {
    textAlign: 'center',
    color: '#64748b',
    fontSize: 11,
    marginTop: 8,
  },
});

