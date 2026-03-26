import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import MapView, { Marker, Polygon, Polyline } from 'react-native-maps';
import { api } from '@/src/services/api';
import { getApiErrorMessage } from '@/src/utils/apiErrors';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

type Feature = {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: {
    id: number;
    kode_rumah: string;
    alamat: string | null;
    rt: string | null;
    rw: string | null;
  };
};

type FeatureCollection = {
  type: 'FeatureCollection';
  features: Feature[];
};

type RumahDetail = {
  kode_rumah: string;
  alamat: string | null;
  rt: string | null;
  rw: string | null;
  latitude: number | null;
  longitude: number | null;
  penduduk: Array<{
    nama: string | null;
    nik: string | null;
    jenis_kelamin: string | null;
    status_keluarga: string | null;
  }>;
};

type GeoJsonFeature = {
  type: 'Feature';
  geometry: {
    type: 'Polygon' | 'MultiPolygon' | 'LineString' | 'MultiLineString';
    coordinates: any;
  };
  properties?: Record<string, any>;
};

type GeoJsonData = {
  type: string;
  features: GeoJsonFeature[];
};

export default function PetaScreen() {
  const mapRef = useRef<MapView>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [selected, setSelected] = useState<RumahDetail | null>(null);
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [search, setSearch] = useState('');
  const [batasDesa, setBatasDesa] = useState<GeoJsonData | null>(null);
  const [batasRtRw, setBatasRtRw] = useState<GeoJsonData | null>(null);
  const [zoomDelta, setZoomDelta] = useState(0.01);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [routeCoords, setRouteCoords] = useState<Array<{ latitude: number; longitude: number }>>([]);
  const [routing, setRouting] = useState(false);
  const showHouseMarkers = zoomDelta <= 0.05;

  const load = async (params?: { rt?: string; rw?: string; search?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const [geojsonRes, desaRes, rtRwRes] = await Promise.all([
        api.get<FeatureCollection>('/peta-desa/geojson', {
          params: {
            rt: params?.rt ?? rt,
            rw: params?.rw ?? rw,
            search: params?.search ?? search,
          },
        }),
        api.get<GeoJsonData>('/peta-desa/batas-desa'),
        api.get<GeoJsonData>('/peta-desa/batas-rt-rw'),
      ]);

      const nextFeatures = geojsonRes.data?.features ?? [];
      setFeatures(nextFeatures);
      setBatasDesa(desaRes.data);
      setBatasRtRw(rtRwRes.data);

      const coords = nextFeatures
        .map((f) => ({
          latitude: f.geometry.coordinates[1],
          longitude: f.geometry.coordinates[0],
        }))
        .filter((c) => Number.isFinite(c.latitude) && Number.isFinite(c.longitude));

      if (coords.length && mapRef.current) {
        mapRef.current.fitToCoordinates(coords, {
          edgePadding: { top: 120, right: 60, bottom: 240, left: 60 },
          animated: true,
        });
      }
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    const initUserLocation = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setUserLocation({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      });

      sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 10,
          timeInterval: 5000,
        },
        (pos) => {
          setUserLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        }
      );
    };

    void initUserLocation();
    return () => {
      sub?.remove();
    };
  }, []);

  const onMarkerPress = async (id: number) => {
    try {
      setRouteCoords([]);
      const res = await api.get<RumahDetail>(`/peta-desa/rumah/${id}`);
      setSelected(res.data);
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  };

  const navigateToHouse = async () => {
    if (!selected?.latitude || !selected?.longitude) {
      setError('Koordinat rumah belum tersedia.');
      return;
    }
    if (!userLocation) {
      setError('Lokasi pengguna belum tersedia / belum diizinkan.');
      return;
    }

    setRouting(true);
    setError(null);
    try {
      const url = `https://router.project-osrm.org/route/v1/foot/${userLocation.longitude},${userLocation.latitude};${selected.longitude},${selected.latitude}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const json = await res.json();
      const coords = json?.routes?.[0]?.geometry?.coordinates ?? [];
      const parsed = coords
        .map((c: any) => ({
          latitude: Number(c?.[1]),
          longitude: Number(c?.[0]),
        }))
        .filter((c: any) => Number.isFinite(c.latitude) && Number.isFinite(c.longitude));
      setRouteCoords(parsed);
      if (parsed.length && mapRef.current) {
        mapRef.current.fitToCoordinates(parsed, {
          edgePadding: { top: 130, right: 70, bottom: 260, left: 70 },
          animated: true,
        });
      }
    } catch {
      setError('Gagal mengambil rute navigasi.');
    } finally {
      setRouting(false);
    }
  };

  const mapShapes = useMemo(() => {
    const parsePair = (pair: any): { latitude: number; longitude: number } | null => {
      // Support format: [lng, lat] OR "lng lat"
      if (Array.isArray(pair) && pair.length >= 2) {
        const lng = Number(pair[0]);
        const lat = Number(pair[1]);
        if (Number.isFinite(lat) && Number.isFinite(lng)) return { latitude: lat, longitude: lng };
      }
      if (typeof pair === 'string') {
        const [lngRaw, latRaw] = pair.trim().split(/\s+/);
        const lng = Number(lngRaw);
        const lat = Number(latRaw);
        if (Number.isFinite(lat) && Number.isFinite(lng)) return { latitude: lat, longitude: lng };
      }
      return null;
    };

    const toLatLng = (coords: any[]) =>
      coords
        .map(parsePair)
        .filter((c): c is { latitude: number; longitude: number } => !!c);

    const getCenterPoint = (coords: Array<{ latitude: number; longitude: number }>) => {
      if (!coords.length) return undefined;
      const sum = coords.reduce(
        (acc, c) => {
          acc.lat += c.latitude;
          acc.lng += c.longitude;
          return acc;
        },
        { lat: 0, lng: 0 }
      );
      return {
        latitude: sum.lat / coords.length,
        longitude: sum.lng / coords.length,
      };
    };

    const polygons: Array<{ key: string; coords: Array<{ latitude: number; longitude: number }>; type: 'desa' | 'rtrw' }> = [];
    const lines: Array<{
      key: string;
      coords: Array<{ latitude: number; longitude: number }>;
      type: 'desa' | 'rtrw';
      name?: string;
      rt?: string;
      rw?: string;
      labelPoint?: { latitude: number; longitude: number };
    }> = [];

    const parse = (data: GeoJsonData | null, type: 'desa' | 'rtrw') => {
      if (!data?.features) return;
      data.features.forEach((f, idx) => {
        if (f.geometry.type === 'Polygon') {
          const ring = f.geometry.coordinates?.[0];
          if (Array.isArray(ring)) {
            const coords = toLatLng(ring);
            if (coords.length) polygons.push({ key: `${type}-${idx}`, coords, type });
          }
        } else if (f.geometry.type === 'MultiPolygon') {
          const polys = f.geometry.coordinates;
          if (Array.isArray(polys)) {
            polys.forEach((poly: any, pIdx: number) => {
              const ring = poly?.[0];
              if (Array.isArray(ring)) {
                const coords = toLatLng(ring);
                if (coords.length) polygons.push({ key: `${type}-${idx}-${pIdx}`, coords, type });
              }
            });
          }
        } else if (f.geometry.type === 'LineString') {
          const coords = toLatLng(f.geometry.coordinates ?? []);
          if (coords.length) {
            const center = getCenterPoint(coords);
            lines.push({
              key: `${type}-line-${idx}`,
              coords,
              type,
              name: f.properties?.name != null ? String(f.properties.name) : undefined,
              rt: f.properties?.rt != null ? String(f.properties.rt) : undefined,
              rw: f.properties?.rw != null ? String(f.properties.rw) : undefined,
              labelPoint: center,
            });
          }
        } else if (f.geometry.type === 'MultiLineString') {
          const groups = f.geometry.coordinates ?? [];
          if (Array.isArray(groups)) {
            groups.forEach((line: any, lIdx: number) => {
              const coords = toLatLng(line ?? []);
              if (coords.length) {
                const center = getCenterPoint(coords);
                lines.push({
                  key: `${type}-mline-${idx}-${lIdx}`,
                  coords,
                  type,
                  name: f.properties?.name != null ? String(f.properties.name) : undefined,
                  rt: f.properties?.rt != null ? String(f.properties.rt) : undefined,
                  rw: f.properties?.rw != null ? String(f.properties.rw) : undefined,
                  labelPoint: center,
                });
              }
            });
          }
        }
      });
    };

    parse(batasDesa, 'desa');
    parse(batasRtRw, 'rtrw');

    return { polygons, lines };
  }, [batasDesa, batasRtRw]);

  const first = features[0];
  const initialRegion = {
    latitude: first?.geometry?.coordinates?.[1] ?? -6.9326,
    longitude: first?.geometry?.coordinates?.[0] ?? 109.1938,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterCard}>
        <View style={styles.filterRow}>
          <TextInput value={rt} onChangeText={setRt} placeholder="RT" style={[styles.filterInput, styles.small]} />
          <TextInput value={rw} onChangeText={setRw} placeholder="RW" style={[styles.filterInput, styles.small]} />
        </View>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari NIK / KK / Nama"
          style={styles.filterInput}
        />
        <View style={styles.filterActions}>
          <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => void load()}>
            <Text style={styles.btnPrimaryText}>Cari</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.btnGhost]}
            onPress={() => {
              setRt('');
              setRw('');
              setSearch('');
              setSelected(null);
              void load({ rt: '', rw: '', search: '' });
            }}>
            <Text style={styles.btnGhostText}>Reset</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.overlay}>
          <ActivityIndicator />
          <Text style={styles.muted}>Memuat peta...</Text>
        </View>
      ) : null}
      {error ? (
        <View style={styles.overlay}>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}

      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        mapType="satellite"
        onRegionChangeComplete={(region) => setZoomDelta(region.latitudeDelta)}>
        {mapShapes.polygons.map((poly) => (
          <Polygon
            key={poly.key}
            coordinates={poly.coords}
            strokeColor={poly.type === 'desa' ? '#ff0000' : '#f59f00'}
            strokeWidth={poly.type === 'desa' ? 2 : 1.2}
            fillColor={poly.type === 'desa' ? 'rgba(255,0,0,0.04)' : 'rgba(245,159,0,0.05)'}
          />
        ))}

        {mapShapes.lines.map((line) => (
          <Polyline
            key={line.key}
            coordinates={line.coords}
            strokeColor={line.type === 'desa' ? '#ff0000' : '#f59f00'}
            strokeWidth={line.type === 'desa' ? 2 : 2}
          />
        ))}

        {mapShapes.lines
          .filter((line) => line.type === 'rtrw' && line.labelPoint)
          .map((line) => (
            <Marker key={`label-${line.key}`} coordinate={line.labelPoint!} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={styles.rtLabel}>
                <Text style={styles.rtLabelText}>
                  {line.name ?? `RW ${line.rw ?? '-'} / RT ${line.rt ?? '-'}`}
                </Text>
              </View>
            </Marker>
          ))}

        {showHouseMarkers
          ? features.map((f) => (
              <Marker
                key={f.properties.id}
                coordinate={{ latitude: f.geometry.coordinates[1], longitude: f.geometry.coordinates[0] }}
                title={f.properties.kode_rumah}
                description={`${f.properties.alamat ?? '-'} (RT ${f.properties.rt ?? '-'} / RW ${f.properties.rw ?? '-'})`}
                onPress={() => void onMarkerPress(f.properties.id)}
              />
            ))
          : null}

        {userLocation ? (
          <Marker coordinate={userLocation} title="Lokasi Anda" anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.userLocationDot} />
          </Marker>
        ) : null}

        {routeCoords.length ? (
          <Polyline coordinates={routeCoords} strokeColor="#1368CE" strokeWidth={5} />
        ) : null}
      </MapView>

      {selected ? (
        <View style={styles.detailSheet}>
          <View style={styles.detailHeader}>
            <View>
              <Text style={styles.detailTitle}>Kode: {selected.kode_rumah}</Text>
              <Text style={styles.detailSubtitle}>
                {selected.alamat ?? '-'} • RT {selected.rt ?? '-'} / RW {selected.rw ?? '-'}
              </Text>
            </View>
            <Pressable onPress={() => setSelected(null)} style={styles.closeBtn}>
              <Ionicons name="close" size={18} color="#0f172a" />
            </Pressable>
          </View>

          <Text style={styles.detailCount}>Jumlah penduduk: {selected.penduduk.length}</Text>
          <Pressable
            style={[styles.btn, styles.btnPrimary, { marginBottom: 10 }]}
            onPress={() => void navigateToHouse()}
            disabled={routing}>
            <Text style={styles.btnPrimaryText}>{routing ? 'Memuat rute...' : 'Navigasi ke Rumah'}</Text>
          </Pressable>
          <ScrollView style={{ maxHeight: 160 }} showsVerticalScrollIndicator={false}>
            {selected.penduduk.length ? (
              selected.penduduk.map((p, idx) => (
                <View key={`${p.nik}-${idx}`} style={styles.personRow}>
                  <Text style={styles.personName}>{p.nama ?? '-'}</Text>
                  <Text style={styles.personMeta}>
                    NIK: {p.nik ?? '-'} • JK: {p.jenis_kelamin ?? '-'} • {p.status_keluarga ?? '-'}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.muted}>Tidak ada data penduduk.</Text>
            )}
          </ScrollView>
        </View>
      ) : null}

      {!showHouseMarkers ? (
        <View style={styles.zoomHint}>
          <Text style={styles.zoomHintText}>Perbesar zoom untuk menampilkan marker rumah.</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterCard: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    zIndex: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: '#0f172a',
  },
  small: { flex: 1 },
  filterActions: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: { backgroundColor: '#132440' },
  btnPrimaryText: { color: '#fff', fontWeight: '800' },
  btnGhost: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1' },
  btnGhostText: { color: '#334155', fontWeight: '700' },
  overlay: {
    position: 'absolute',
    top: 132,
    left: 14,
    right: 14,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  muted: { marginTop: 6, color: '#64748b' },
  error: { color: '#b91c1c', fontWeight: '700' },
  detailSheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 14,
    zIndex: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: 'rgba(255,255,255,0.98)',
    padding: 12,
  },
  detailHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  detailTitle: { color: '#132440', fontWeight: '900', fontSize: 16 },
  detailSubtitle: { color: '#334155', marginTop: 2 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  detailCount: { color: '#0f172a', fontWeight: '700', marginBottom: 8 },
  personRow: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  personName: { color: '#0f172a', fontWeight: '800' },
  personMeta: { color: '#64748b', marginTop: 2, fontSize: 12 },
  rtLabel: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: '#f59f00',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  rtLabelText: {
    color: '#132440',
    fontWeight: '700',
    fontSize: 11,
  },
  userLocationDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    backgroundColor: '#1368CE',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  zoomHint: {
    position: 'absolute',
    bottom: 14,
    left: 12,
    right: 12,
    zIndex: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f59f00',
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  zoomHintText: { color: '#92400e', fontWeight: '700', textAlign: 'center' },
});

