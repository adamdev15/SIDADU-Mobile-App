import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { useAuthStore } from '@/src/store/authStore';
import { api } from '@/src/services/api';

export default function TabLayout() {
  const router = useRouter();
  const { user, clearSession } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const doLogout = async () => {
    try {
      await api.post('/logout');
    } catch {}
    await clearSession();
    router.replace('/(auth)/login');
  };

  const getTitle = (name: string) => {
    if (name === 'home') return 'Home';
    if (name === 'data-desa') return 'Data Desa';
    if (name === 'peta') return 'Peta';
    if (name === 'profil') return 'Profil';
    return 'SIDADU';
  };

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={({ route }) => ({
          tabBarActiveTintColor: '#132440',
          tabBarInactiveTintColor: '#64748b',
          tabBarStyle: {
            height: 62,
            paddingTop: 6,
            paddingBottom: 8,
          paddingHorizontal: 10,
            borderTopColor: '#e2e8f0',
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '700',
          },
          // Disable static header render on web.
          headerShown: useClientOnlyValue(false, true),
          headerTitle: getTitle(route.name),
          headerTitleStyle: { color: '#132440', fontWeight: '800', fontSize: 18 },
          headerTitleAlign: 'center',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: '#f8fafc' },
          headerLeftContainerStyle: { paddingLeft: 12 },
          headerRightContainerStyle: { paddingRight: 12 },
          headerLeft: () => (
            <Pressable style={styles.headerIconBtn} onPress={() => setSidebarOpen(true)}>
              <Ionicons name="menu" size={22} color="#0f172a" />
            </Pressable>
          ),
          headerRight: () => (
            <Pressable style={styles.headerIconBtn}>
              <Ionicons name="notifications-outline" size={20} color="#0f172a" />
            </Pressable>
          ),
        })}>
        <Tabs.Screen
          name="home"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="data-desa"
          options={{
            title: 'Data Desa',
            tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="database-outline" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="peta"
          options={{
            title: 'Peta',
            tabBarIcon: ({ color, size }) => <Ionicons name="map-outline" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="profil"
          options={{
            title: 'Profil',
            tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
          }}
        />
      </Tabs>

      {sidebarOpen ? (
        <View style={styles.sidebarOverlay}>
          <Pressable style={styles.backdrop} onPress={() => setSidebarOpen(false)} />
          <View style={styles.sidebar}>
            <View style={styles.sidebarHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(user?.name?.[0] ?? 'U').toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sidebarName}>{user?.name ?? 'User'}</Text>
                <Text style={styles.sidebarEmail}>{user?.email ?? '-'}</Text>
              </View>
            </View>

            <View style={styles.menuList}>
              <Pressable style={styles.menuItem} onPress={() => { setSidebarOpen(false); router.push('/(tabs)/home'); }}>
                <Ionicons name="home-outline" size={20} color="#132440" />
                <Text style={styles.menuText}>Home</Text>
              </Pressable>
              <Pressable style={styles.menuItem} onPress={() => { setSidebarOpen(false); router.push('/(tabs)/data-desa'); }}>
                <MaterialCommunityIcons name="database-outline" size={20} color="#132440" />
                <Text style={styles.menuText}>Data Desa</Text>
              </Pressable>
              <Pressable style={styles.menuItem} onPress={() => { setSidebarOpen(false); router.push('/(tabs)/peta'); }}>
                <Ionicons name="map-outline" size={20} color="#132440" />
                <Text style={styles.menuText}>Peta Desa</Text>
              </Pressable>
              <Pressable style={styles.menuItem} onPress={() => { setSidebarOpen(false); router.push('/(tabs)/profil'); }}>
                <Ionicons name="person-outline" size={20} color="#132440" />
                <Text style={styles.menuText}>Profil</Text>
              </Pressable>
              <Pressable style={styles.menuItem} onPress={doLogout}>
                <Ionicons name="log-out-outline" size={20} color="#dc2626" />
                <Text style={[styles.menuText, { color: '#dc2626' }]}>Logout</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sidebarOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    zIndex: 20,
  },
  backdrop: { width: '30%', backgroundColor: 'rgba(15,23,42,0.25)' },
  sidebar: {
    width: '70%',
    backgroundColor: '#fff',
    paddingTop: 46,
    paddingHorizontal: 16,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: '#132440',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: 18 },
  sidebarName: { color: '#132440', fontWeight: '900', fontSize: 16 },
  sidebarEmail: { color: '#64748b', fontSize: 12, marginTop: 2 },
  menuList: { marginTop: 8, gap: 6 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 11,
    borderRadius: 10,
  },
  menuText: { color: '#132440', fontWeight: '700' },
});
