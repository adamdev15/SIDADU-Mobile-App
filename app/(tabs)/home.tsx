import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '@/src/services/api';
import { getApiErrorMessage } from '@/src/utils/apiErrors';
import { formatNumber } from '@/src/utils/formatNumber';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/src/store/authStore';

type HomePayload = {
  data: {
    total_penduduk: number;
    total_rumah: number;
    total_laki_laki: number;
    total_perempuan: number;
    jumlah_per_rw: Array<{ rw: string; total_penduduk: number }>;
  };
};

const HERO_CONTENT = {
  title: 'BULAKWARU',
  subtitle: 'Desa Cerdas & Berdata',
  description:
    'Desa menjadi lebih efektif dan efisien dalam melakukan tugas dan fungsi dengan baik dalam melayani masyarakat.',
};

const HERO_IMAGES = [
  { id: 'hero-1', image: require('@/assets/images/hero-1.jpeg') },
  { id: 'hero-2', image: require('@/assets/images/hero-2.jpg') },
  { id: 'hero-3', image: require('@/assets/images/hero-3.jpg') },
];

function StatCard({
  label,
  value,
  icon,
  color,
  progress,
}: {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  progress: number;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.cardIconWrap, { backgroundColor: color }]}>
          <Ionicons name={icon} size={16} color="#fff" />
        </View>
        <Text style={styles.cardLabel}>{label}</Text>
      </View>
      <Text style={styles.cardValue}>{value}</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.max(8, Math.min(100, progress))}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<HomePayload['data'] | null>(null);
  const [search, setSearch] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<HomePayload>('/home');
      setData(res.data.data);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const maxStat = data
    ? Math.max(data.total_penduduk, data.total_rumah, data.total_laki_laki, data.total_perempuan, 1)
    : 1;

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.greeting}>Hi {user?.name ?? 'User'}!</Text>
        <Text style={styles.subGreeting}>Welcome application SIDADU</Text>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color="#64748b" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search"
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
          />
        </View>

        <View style={styles.heroSection}>
          <View style={styles.heroTop}>
            <Text style={styles.heroGov}>Pemerintah Desa</Text>
            <Text style={styles.heroTitle}>{HERO_CONTENT.title}</Text>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>{HERO_CONTENT.subtitle}</Text>
            </View>
            <Text style={styles.heroDesc}>{HERO_CONTENT.description}</Text>
          </View>

          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(event) => {
              const width = event.nativeEvent.layoutMeasurement.width;
              const offsetX = event.nativeEvent.contentOffset.x;
              const idx = Math.round(offsetX / Math.max(width, 1));
              setActiveSlide(idx);
            }}
            scrollEventThrottle={16}>
            {HERO_IMAGES.map((slide) => (
              <View key={slide.id} style={styles.heroSlide}>
                <View style={styles.heroImageWrap}>
                  <Image source={slide.image} style={styles.heroImage} resizeMode="cover" />
                </View>
              </View>
            ))}
          </ScrollView>
          <View style={styles.heroIndicators}>
            {HERO_IMAGES.map((item, idx) => (
              <View
                key={item.id}
                style={[styles.heroDot, idx === activeSlide ? styles.heroDotActive : null]}
              />
            ))}
          </View>
        </View>

        {loading ? <ActivityIndicator style={{ marginTop: 20 }} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {data ? (
          <>
            <Text style={styles.sectionTitle}>Statistik Utama</Text>
            <View style={styles.grid}>
              <StatCard
                label="Total Penduduk"
                value={formatNumber(data.total_penduduk)}
                icon="people-outline"
                color="#f59f00"
                progress={(data.total_penduduk / maxStat) * 100}
              />
              <StatCard
                label="Total Rumah"
                value={formatNumber(data.total_rumah)}
                icon="home-outline"
                color="#f59f00"
                progress={(data.total_rumah / maxStat) * 100}
              />
              <StatCard
                label="Laki-laki"
                value={formatNumber(data.total_laki_laki)}
                icon="male-outline"
                color="#f59f00"
                progress={(data.total_laki_laki / maxStat) * 100}
              />
              <StatCard
                label="Perempuan"
                value={formatNumber(data.total_perempuan)}
                icon="female-outline"
                color="#f59f00"
                progress={(data.total_perempuan / maxStat) * 100}
              />
            </View>

          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f8fafc' },
  container: { padding: 16, paddingBottom: 28 },
  greeting: { fontSize: 30, fontWeight: '900', color: '#132440' },
  subGreeting: { color: '#64748b', marginBottom: 12, marginTop: 2 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  searchInput: { flex: 1, paddingVertical: 12, paddingHorizontal: 8, color: '#0f172a' },
  heroSection: {
    marginBottom: 14,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#132440',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  heroTop: {
    padding: 14,
  },
  heroGov: { color: '#cbd5e1', fontWeight: '700', marginBottom: 3, fontSize: 12 },
  heroTitle: { color: '#fff', fontWeight: '900', fontSize: 24, marginBottom: 8 },
  heroBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#f59f00',
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  heroBadgeText: { color: '#132440', fontWeight: '800', fontSize: 11 },
  heroDesc: { color: '#e2e8f0', lineHeight: 17, fontSize: 12, marginBottom: 2 },
  heroSlide: {
    width: Dimensions.get('window').width - 32,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  heroImageWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
    height: 170,
  },
  heroImage: { width: '100%', height: '100%' },
  heroIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 2,
    marginBottom: 12,
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#cbd5e1',
  },
  heroDotActive: {
    width: 22,
    backgroundColor: '#132440',
  },
  error: { color: '#b91c1c', marginTop: 8, marginBottom: 8 },
  sectionTitle: { color: '#132440', fontWeight: '800', marginBottom: 10, fontSize: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    borderRadius: 16,
    padding: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexGrow: 1,
    flexBasis: '48%',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  cardIconWrap: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  cardLabel: { color: '#475569', fontSize: 12, fontWeight: '700', flex: 1 },
  cardValue: { color: '#0f172a', fontSize: 21, fontWeight: '900', marginBottom: 8 },
  progressTrack: { height: 7, borderRadius: 999, backgroundColor: '#e2e8f0', overflow: 'hidden' },
  progressFill: { height: 7, borderRadius: 999 },
  cardWide: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    padding: 14,
    backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  rowLeft: { color: '#334155', fontWeight: '600' },
  rowRight: { color: '#0f172a', fontWeight: '700' },
  muted: { color: '#64748b' },
});

