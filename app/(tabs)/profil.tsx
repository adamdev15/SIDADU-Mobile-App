import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '@/src/services/api';
import { useAuthStore } from '@/src/store/authStore';
import { getApiErrorMessage } from '@/src/utils/apiErrors';
import { formatNumber } from '@/src/utils/formatNumber';

export default function ProfilScreen() {
  const { user, setUser, clearSession, token } = useAuthStore();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [desaLoading, setDesaLoading] = useState(true);
  const [desaError, setDesaError] = useState<string | null>(null);
  const [desa, setDesa] = useState<{
    nama_desa: string;
    deskripsi: string;
    statistik_ringkas: {
      jumlah_penduduk: number;
      jumlah_kk: number;
      jumlah_rumah: number;
      jumlah_rt: number;
      jumlah_rw: number;
    };
  } | null>(null);

  useEffect(() => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
  }, [user?.name, user?.email]);

  useEffect(() => {
    const loadProfilDesa = async () => {
      setDesaLoading(true);
      setDesaError(null);
      try {
        const res = await api.get('/profil-desa');
        setDesa(res.data?.data ?? null);
      } catch (e) {
        setDesaError(getApiErrorMessage(e));
      } finally {
        setDesaLoading(false);
      }
    };
    void loadProfilDesa();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/profile');
      if (res.data?.user) setUser(res.data.user);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await api.put('/profile', { name, email });
      if (res.data?.user) setUser(res.data.user);
      setInfo(res.data?.message || 'Profil tersimpan.');
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    setError(null);
    try {
      await api.post('/logout');
    } catch {
      // ignore network errors on logout
    } finally {
      await clearSession();
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Profil</Text>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Profil Desa</Text>
          {desaLoading ? <ActivityIndicator /> : null}
          {desaError ? <Text style={styles.error}>{desaError}</Text> : null}
          {desa ? (
            <>
              <Text style={styles.desaName}>{desa.nama_desa}</Text>
              <Text style={styles.muted}>{desa.deskripsi}</Text>
              <View style={styles.statsRow}>
                <Text style={styles.stat}>Penduduk: {formatNumber(desa.statistik_ringkas.jumlah_penduduk)}</Text>
                <Text style={styles.stat}>KK: {formatNumber(desa.statistik_ringkas.jumlah_kk)}</Text>
              </View>
              <View style={styles.statsRow}>
                <Text style={styles.stat}>Rumah: {formatNumber(desa.statistik_ringkas.jumlah_rumah)}</Text>
                <Text style={styles.stat}>
                  RT/RW: {formatNumber(desa.statistik_ringkas.jumlah_rt)} / {formatNumber(desa.statistik_ringkas.jumlah_rw)}
                </Text>
              </View>
            </>
          ) : null}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Akun</Text>
          <Text style={styles.muted}>Silakan login dulu untuk mengubah profil dan logout.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profil</Text>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Profil Desa</Text>
        {desaLoading ? <ActivityIndicator /> : null}
        {desaError ? <Text style={styles.error}>{desaError}</Text> : null}
        {desa ? (
          <>
            <Text style={styles.desaName}>{desa.nama_desa}</Text>
            <Text style={styles.muted}>{desa.deskripsi}</Text>
            <View style={styles.statsRow}>
              <Text style={styles.stat}>Penduduk: {formatNumber(desa.statistik_ringkas.jumlah_penduduk)}</Text>
              <Text style={styles.stat}>KK: {formatNumber(desa.statistik_ringkas.jumlah_kk)}</Text>
            </View>
            <View style={styles.statsRow}>
              <Text style={styles.stat}>Rumah: {formatNumber(desa.statistik_ringkas.jumlah_rumah)}</Text>
              <Text style={styles.stat}>
                RT/RW: {formatNumber(desa.statistik_ringkas.jumlah_rt)} / {formatNumber(desa.statistik_ringkas.jumlah_rw)}
              </Text>
            </View>
          </>
        ) : null}
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Akun</Text>
          <Pressable style={styles.link} onPress={loadProfile} disabled={loading}>
            <Text style={styles.linkText}>Refresh</Text>
          </Pressable>
        </View>

        <TextInput style={styles.input} placeholder="Nama" value={name} onChangeText={setName} />
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        {loading ? <ActivityIndicator /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {info ? <Text style={styles.info}>{info}</Text> : null}

        <Pressable style={[styles.button, styles.primary]} onPress={save} disabled={loading}>
          <Text style={styles.buttonText}>Simpan</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.danger]} onPress={logout} disabled={loading}>
          <Text style={styles.buttonText}>Logout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '800', color: '#132440', marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  button: { paddingVertical: 13, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  primary: { backgroundColor: '#132440' },
  danger: { backgroundColor: '#ef4444' },
  buttonText: { color: '#fff', fontWeight: '800' },
  muted: { color: '#64748b' },
  error: { color: '#b91c1c', marginTop: 8 },
  info: { color: '#0f766e', marginTop: 8 },
  link: { alignSelf: 'flex-start', marginBottom: 10 },
  linkText: { color: '#f59f00', fontWeight: '800' },
  sectionCard: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: { color: '#132440', fontWeight: '900', marginBottom: 10 },
  desaName: { fontWeight: '900', color: '#0f172a', marginBottom: 6, fontSize: 16 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 6 },
  stat: { color: '#334155', fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});

