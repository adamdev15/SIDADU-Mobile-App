import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '@/src/services/api';
import { getApiErrorMessage } from '@/src/utils/apiErrors';

type RumahItem = {
  id: number;
  kode_rumah: string;
  alamat: string | null;
  rt: string | null;
  rw: string | null;
  latitude: number | null;
  longitude: number | null;
  jumlah_penghuni?: number;
};

type PendudukItem = {
  id: number;
  nama: string;
  nik: string | null;
  no_kk: string | null;
  jenis_kelamin: 'L' | 'P' | null;
  status_keluarga: string | null;
  rumah?: Pick<RumahItem, 'alamat' | 'rt' | 'rw'> | null;
};

type ApiListResponse<T> = {
  data: T[];
  meta?: {
    type?: string;
    pagination?: {
      current_page: number;
      last_page: number;
      per_page: number;
      total: number;
    };
  };
};

function Segmented({
  value,
  onChange,
}: {
  value: 'penduduk' | 'rumah';
  onChange: (v: 'penduduk' | 'rumah') => void;
}) {
  return (
    <View style={styles.segment}>
      {(['penduduk', 'rumah'] as const).map((v) => (
        <Pressable
          key={v}
          style={[styles.segmentBtn, value === v && styles.segmentBtnActive]}
          onPress={() => onChange(v)}>
          <Text style={[styles.segmentText, value === v && styles.segmentTextActive]}>
            {v === 'penduduk' ? 'Penduduk' : 'Rumah'}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function DataDesaScreen() {
  const [type, setType] = useState<'penduduk' | 'rumah'>('penduduk');
  const [search, setSearch] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [jk, setJk] = useState<'L' | 'P' | ''>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Array<RumahItem | PendudukItem>>([]);

  const params = useMemo(() => {
    const p: Record<string, string> = { type };
    if (search.trim()) p.search = search.trim();
    if (rt.trim()) p.rt = rt.trim();
    if (rw.trim()) p.rw = rw.trim();
    if (type === 'penduduk' && jk) p.jenis_kelamin = jk;
    p.per_page = '20';
    return p;
  }, [type, search, rt, rw, jk]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ApiListResponse<any>>('/data-desa', { params });
      setItems(res.data.data ?? []);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [params]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Data Desa</Text>
      <Segmented value={type} onChange={setType} />

      <View style={styles.filters}>
        <TextInput style={styles.input} placeholder="Search nama/NIK/KK / alamat" value={search} onChangeText={setSearch} />
        <View style={styles.row}>
          <TextInput style={[styles.input, styles.half]} placeholder="RT" value={rt} onChangeText={setRt} />
          <TextInput style={[styles.input, styles.half]} placeholder="RW" value={rw} onChangeText={setRw} />
        </View>
        {type === 'penduduk' ? (
          <View style={styles.row}>
            <Pressable style={[styles.chip, jk === '' && styles.chipActive]} onPress={() => setJk('')}>
              <Text style={[styles.chipText, jk === '' && styles.chipTextActive]}>Semua</Text>
            </Pressable>
            <Pressable style={[styles.chip, jk === 'L' && styles.chipActive]} onPress={() => setJk('L')}>
              <Text style={[styles.chipText, jk === 'L' && styles.chipTextActive]}>L</Text>
            </Pressable>
            <Pressable style={[styles.chip, jk === 'P' && styles.chipActive]} onPress={() => setJk('P')}>
              <Text style={[styles.chipText, jk === 'P' && styles.chipTextActive]}>P</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {loading ? <ActivityIndicator style={{ marginTop: 10 }} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={items}
        keyExtractor={(item: any) => String(item.id)}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item }) => {
          if (type === 'rumah') {
            const r = item as RumahItem;
            return (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{r.kode_rumah}</Text>
                <Text style={styles.muted}>{r.alamat || '-'}</Text>
                <Text style={styles.muted}>
                  RT {r.rt ?? '-'} / RW {r.rw ?? '-'} • Penghuni: {r.jumlah_penghuni ?? 0}
                </Text>
              </View>
            );
          }

          const p = item as PendudukItem;
          return (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{p.nama}</Text>
              <Text style={styles.muted}>NIK: {p.nik || '-'}</Text>
              <Text style={styles.muted}>JK: {p.jenis_kelamin || '-'}</Text>
              <Text style={styles.muted}>
                RT {p.rumah?.rt ?? '-'} / RW {p.rumah?.rw ?? '-'}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: '#132440', marginBottom: 10 },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    padding: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  segmentBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: '#132440' },
  segmentText: { fontWeight: '700', color: '#334155' },
  segmentTextActive: { color: '#fff' },
  filters: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#f59f00', borderColor: '#f59f00' },
  chipText: { fontWeight: '700', color: '#334155' },
  chipTextActive: { color: '#132440' },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
  },
  cardTitle: { fontWeight: '800', color: '#0f172a', marginBottom: 4 },
  muted: { color: '#64748b' },
  error: { marginTop: 10, color: '#b91c1c' },
});

