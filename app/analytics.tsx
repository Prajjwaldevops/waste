import { useAuth, useUser } from '@clerk/clerk-expo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import CircularGauge from './components/CircularGauge';
import { SignOutButton } from './components/SignOutButton';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../supabaseClient';
import { WastePieChart, WasteLineChart, WasteBarChart } from '../components/WasteCharts';

const { width, height } = Dimensions.get('window');

interface DustbinData {
  id: string;
  location: string;
  capacity: number;
  lastEmpty: string;
}

interface WasteData {
  id: string;
  dustbin_id: string | null;
  dustbin_code: string | null;
  weight: number | null;
  moisture: number | null;
  gas_concentration: number | null;
  created_at: string | null;
}

interface WasteTypeData {
  organic: number;
  inorganic: number;
  total: number;
}

interface ChartData {
  pieData: { x: string; y: number; color: string }[];
  lineData: { x: string; y: number }[];
  barData: { x: string; y: number }[];
  wasteTypes: WasteTypeData;
}

interface AnalyticsStats {
  totalRecords: number;
  avgWeight: number;
  avgMoisture: number;
  avgGasConcentration: number;
  maxWeight: number;
  maxMoisture: number;
  maxGasConcentration: number;
  minWeight: number;
  minMoisture: number;
  minGasConcentration: number;
  latestData: WasteData | null;
  trendWeight: 'up' | 'down' | 'stable';
  trendMoisture: 'up' | 'down' | 'stable';
  trendGas: 'up' | 'down' | 'stable';
}

export default function AnalyticsScreen() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const [adminBypass, setAdminBypass] = useState(false);
  const [dustbinData, setDustbinData] = useState<DustbinData | null>(null);
  const [wasteData, setWasteData] = useState<WasteData[]>([]);
  const [analyticsStats, setAnalyticsStats] = useState<AnalyticsStats | null>(null);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [resolvedUUID, setResolvedUUID] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    const init = async () => {
      try {
        const flag = await AsyncStorage.getItem('adminBypass');
        const isAdmin = flag === 'true';
        setAdminBypass(isAdmin);
        if (!isAdmin) {
          if (isLoaded && !isSignedIn) {
            router.replace('/sign-in' as any);
            return;
          }
        }
        await loadDustbinData();
        await fetchAllWasteData();
      } finally {
        setLoading(false);
      }
    };
    init();
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isLoaded, isSignedIn]);

  const loadDustbinData = async () => {
    try {
      const storedData = await AsyncStorage.getItem('dustbinData');
      if (storedData) {
        setDustbinData(JSON.parse(storedData));
      }
    } catch (error) {
      console.error('Error loading dustbin data:', error);
    }
  };

  const fetchAllWasteData = async () => {
    try {
      const code = await AsyncStorage.getItem('currentDustbinId');
      if (!code) {
        setLoading(false);
        return;
      }

      let uuid: string | null = null;
      try {
        const { data: dustbinRow, error: dustbinErr } = await supabase
          .from('dustbins')
          .select('id, dustbin_code, location')
          .eq('dustbin_code', code)
          .maybeSingle();
        if (!dustbinErr && dustbinRow) {
          uuid = String(dustbinRow.id);
          setResolvedUUID(uuid);
          setDustbinData(prev => ({
            id: prev?.id || String(code),
            location: (dustbinRow.location ?? prev?.location ?? 'Unknown') as string,
            capacity: prev?.capacity ?? 0,
            lastEmpty: prev?.lastEmpty ?? '',
          }));
        } else if (dustbinErr) {
          console.error('Error resolving dustbin UUID:', dustbinErr);
          // Handle bypass case
          if (code === 'bin239') {
            setDustbinData(prev => ({
              id: prev?.id || 'bin239',
              location: prev?.location || 'Test Location',
              capacity: prev?.capacity || 100,
              lastEmpty: prev?.lastEmpty || new Date().toISOString(),
            }));
          }
        }
      } catch (e) {
        console.log('[analytics] Failed to resolve UUID from dustbins', e);
        // Handle bypass case
        if (code === 'bin239') {
          setDustbinData(prev => ({
            id: prev?.id || 'bin239',
            location: prev?.location || 'Test Location',
            capacity: prev?.capacity || 100,
            lastEmpty: prev?.lastEmpty || new Date().toISOString(),
          }));
        }
      }

      // Fetch all waste data records
      let { data, error } = await supabase
        .from('waste_data')
        .select('*')
        .order('created_at', { ascending: false });

      // Handle bypass case - create mock data
      if (code === 'bin239') {
        const mockWasteData: WasteData[] = [
          {
            id: '1',
            dustbin_id: null,
            dustbin_code: 'bin239',
            weight: 25.5,
            moisture: 45.2,
            gas_concentration: 120.8,
            created_at: new Date().toISOString(),
          },
          {
            id: '2',
            dustbin_id: null,
            dustbin_code: 'bin239',
            weight: 28.3,
            moisture: 42.1,
            gas_concentration: 115.4,
            created_at: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
          },
          {
            id: '3',
            dustbin_id: null,
            dustbin_code: 'bin239',
            weight: 22.7,
            moisture: 48.6,
            gas_concentration: 125.2,
            created_at: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
          },
        ];
        data = mockWasteData;
        error = null;
      }

      if (!data && uuid) {
        const resById = await supabase
          .from('waste_data')
          .select('*')
          .eq('dustbin_id', uuid)
          .order('created_at', { ascending: false });
        data = resById.data || [];
        error = resById.error as any;
      }

      if (!data && code) {
        const resByCode = await supabase
          .from('waste_data')
          .select('*')
          .eq('dustbin_code', code)
          .order('created_at', { ascending: false });
        data = resByCode.data || [];
        error = resByCode.error as any;
      }

      if (error) {
        console.error('Supabase waste_data fetch error:', error);
        setWasteData([]);
        setAnalyticsStats(null);
      } else {
        const wasteDataArray = data as WasteData[];
        setWasteData(wasteDataArray);

        // Calculate statistics
        if (wasteDataArray.length > 0) {
          const validWeight = wasteDataArray.filter(d => d.weight !== null).map(d => d.weight as number);
          const validMoisture = wasteDataArray.filter(d => d.moisture !== null).map(d => d.moisture as number);
          const validGas = wasteDataArray.filter(d => d.gas_concentration !== null).map(d => d.gas_concentration as number);

          const stats: AnalyticsStats = {
            totalRecords: wasteDataArray.length,
            avgWeight: validWeight.length > 0 ? validWeight.reduce((a, b) => a + b, 0) / validWeight.length : 0,
            avgMoisture: validMoisture.length > 0 ? validMoisture.reduce((a, b) => a + b, 0) / validMoisture.length : 0,
            avgGasConcentration: validGas.length > 0 ? validGas.reduce((a, b) => a + b, 0) / validGas.length : 0,
            maxWeight: validWeight.length > 0 ? Math.max(...validWeight) : 0,
            maxMoisture: validMoisture.length > 0 ? Math.max(...validMoisture) : 0,
            maxGasConcentration: validGas.length > 0 ? Math.max(...validGas) : 0,
            minWeight: validWeight.length > 0 ? Math.min(...validWeight) : 0,
            minMoisture: validMoisture.length > 0 ? Math.min(...validMoisture) : 0,
            minGasConcentration: validGas.length > 0 ? Math.min(...validGas) : 0,
            latestData: wasteDataArray[0] || null,
            trendWeight: calculateTrend(validWeight),
            trendMoisture: calculateTrend(validMoisture),
            trendGas: calculateTrend(validGas),
          };
          setAnalyticsStats(stats);

          // Generate chart data
          const chartDataResult = generateChartData(wasteDataArray);
          setChartData(chartDataResult);
        } else {
          setChartData(null);
        }
      }
    } catch (e) {
      console.error('Error fetching waste data:', e);
      setWasteData([]);
      setAnalyticsStats(null);
      setChartData(null);
    } finally {
      setLoading(false);
    }
  };

  const calculateTrend = (values: number[]): 'up' | 'down' | 'stable' => {
    if (values.length < 2) return 'stable';
    const recent = values.slice(0, Math.min(5, values.length));
    const older = values.slice(Math.min(5, values.length), Math.min(10, values.length));
    if (older.length === 0) return 'stable';

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
    const change = (recentAvg - olderAvg) / olderAvg;

    if (change > 0.05) return 'up';
    if (change < -0.05) return 'down';
    return 'stable';
  };

  const categorizeWasteType = (moisture: number | null): 'organic' | 'inorganic' => {
    if (moisture === null) return 'inorganic';
    return moisture > 40 ? 'organic' : 'inorganic';
  };

  const getTrendStyle = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return { color: '#4ade80' };
      case 'down': return { color: '#f87171' };
      default: return { color: '#9ca3af' };
    }
  };

  const generateChartData = (data: WasteData[]): ChartData => {
    // Categorize waste types
    const wasteTypes = data.reduce((acc, item) => {
      const type = categorizeWasteType(item.moisture);
      const weight = item.weight || 0;
      acc[type] += weight;
      acc.total += weight;
      return acc;
    }, { organic: 0, inorganic: 0, total: 0 });

    // Pie chart data
    const pieData = [
      { x: 'Organic', y: wasteTypes.organic, color: '#10b981' },
      { x: 'Inorganic', y: wasteTypes.inorganic, color: '#3b82f6' }
    ];

    // Line chart data (last 10 records for recent trends)
    const recentData = data.slice(0, 10).reverse();
    const lineData = recentData.map((item, index) => ({
      x: index.toString(),
      y: item.weight || 0
    }));

    // Bar chart data (average values by metric)
    const barData = [
      { x: 'Weight', y: data.reduce((sum, item) => sum + (item.weight || 0), 0) / data.length },
      { x: 'Moisture', y: data.reduce((sum, item) => sum + (item.moisture || 0), 0) / data.length },
      { x: 'Gas', y: data.reduce((sum, item) => sum + (item.gas_concentration || 0), 0) / data.length }
    ];

    return {
      pieData,
      lineData,
      barData,
      wasteTypes
    };
  };

  const getGaugeColor = (value: number, type: 'weight' | 'moisture' | 'gas') => {
    if (type === 'weight') {
      if (value >= 0.8) return '#ef4444';
      if (value >= 0.6) return '#f59e0b';
      return '#10b981';
    } else if (type === 'moisture') {
      if (value >= 0.7) return '#f59e0b';
      return '#3b82f6';
    } else {
      if (value >= 0.7) return '#ef4444';
      if (value >= 0.5) return '#f59e0b';
      return '#10b981';
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllWasteData();
    setRefreshing(false);
  };

  const handleBack = () => {
    router.back();
  };

  const handleRequestPickup = async () => {
    try {
      const code = await AsyncStorage.getItem('currentDustbinId');
      const userId = user?.id ?? null;
      let dustbinId = resolvedUUID;

      if (!dustbinId && code) {
        const { data: dustbinRow } = await supabase
          .from('dustbins')
          .select('id')
          .ilike('dustbin_code', code)
          .maybeSingle();
        if (dustbinRow?.id) dustbinId = String(dustbinRow.id);
        // Handle bypass case
        else if (code === 'bin239') {
          dustbinId = 'bin239';
        }
      }

      const payload: any = {
        status: 'pending',
        requested_at: new Date().toISOString(),
      };
      if (userId) payload.requested_by = userId;
      if (dustbinId) payload.dustbin_id = dustbinId;
      if (code) payload.dustbin_code = code;

      const { error } = await supabase.from('pickups').insert(payload);
      if (error) {
        console.error('pickup insert error', error);
        Alert.alert('Request Failed', 'Could not submit pickup request. Please try again.');
        return;
      }
      Alert.alert('Pickup Requested', 'Your pickup request has been submitted.');
    } catch (e) {
      console.error('pickup exception', e);
      Alert.alert('Request Failed', 'Unexpected error. Please try again.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
        <LinearGradient
          colors={['#1a1a2e', '#16213e', '#0f3460']}
          style={styles.background}
        >
          <Text style={styles.loadingText}>Loading Analytics...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />

      <LinearGradient
        colors={['#0b0f1a', '#0a0e17', '#0d1320']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Analytics Dashboard</Text>
          <View style={{ marginLeft: 'auto' }}>
            <SignOutButton />
          </View>
        </View>

        <ScrollView
          style={styles.scrollView}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Status Badge */}
            <View style={styles.statusRow}>
              <View style={[styles.statusBadge, { backgroundColor: '#1b2233' }]}>
                <Text style={styles.statusText}>
                  {analyticsStats ? `${analyticsStats.totalRecords} Records` : 'No Data'}
                </Text>
              </View>
            </View>

            {/* Charts Section - At the top */}
            {chartData && (
              <>
                {/* Waste Type Distribution */}
                <View style={styles.chartSection}>
                  <Text style={styles.sectionTitle}>Waste Distribution</Text>
                  <WastePieChart
                    data={chartData.pieData}
                    title="Organic vs Inorganic Waste"
                    size={200}
                  />
                  <View style={styles.wasteStats}>
                    <Text style={styles.wasteStatText}>
                      Total: {formatNumber(chartData.wasteTypes.total)} kg
                    </Text>
                    <Text style={[styles.wasteStatText, { color: '#10b981' }]}>
                      Organic: {formatNumber(chartData.wasteTypes.organic)} kg ({((chartData.wasteTypes.organic / chartData.wasteTypes.total) * 100).toFixed(1)}%)
                    </Text>
                    <Text style={[styles.wasteStatText, { color: '#3b82f6' }]}>
                      Inorganic: {formatNumber(chartData.wasteTypes.inorganic)} kg ({((chartData.wasteTypes.inorganic / chartData.wasteTypes.total) * 100).toFixed(1)}%)
                    </Text>
                  </View>
                </View>

                {/* Recent Data Trends */}
                <View style={styles.chartSection}>
                  <Text style={styles.sectionTitle}>Recent Weight Trends</Text>
                  <WasteLineChart
                    data={chartData.lineData}
                    title="Weight Over Time"
                    yAxisLabel="Weight (kg)"
                    height={200}
                  />
                </View>

                {/* Metrics Comparison */}
                <View style={styles.chartSection}>
                  <Text style={styles.sectionTitle}>Average Metrics</Text>
                  <WasteBarChart
                    data={chartData.barData}
                    title="Average Values by Metric"
                    height={200}
                  />
                </View>
              </>
            )}

            {/* KPI Cards */}
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiTitle}>Weight</Text>
                <Text style={styles.kpiValue}>{formatNumber(analyticsStats?.latestData?.weight)} kg</Text>
                <Text style={[styles.kpiSubtitle, getTrendStyle(analyticsStats?.trendWeight || 'stable')]}>
                  {analyticsStats?.trendWeight === 'up' ? '↗' :
                   analyticsStats?.trendWeight === 'down' ? '↘' : '→'} {formatNumber(analyticsStats?.avgWeight)} kg avg
                </Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiTitle}>Moisture</Text>
                <Text style={styles.kpiValue}>{formatNumber(analyticsStats?.latestData?.moisture)} %</Text>
                <Text style={[styles.kpiSubtitle, getTrendStyle(analyticsStats?.trendMoisture || 'stable')]}>
                  {analyticsStats?.trendMoisture === 'up' ? '↗' :
                   analyticsStats?.trendMoisture === 'down' ? '↘' : '→'} {formatNumber(analyticsStats?.avgMoisture)} % avg
                </Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiTitle}>Gas Level</Text>
                <Text style={styles.kpiValue}>{formatNumber(analyticsStats?.latestData?.gas_concentration)} ppm</Text>
                <Text style={[styles.kpiSubtitle, getTrendStyle(analyticsStats?.trendGas || 'stable')]}>
                  {analyticsStats?.trendGas === 'up' ? '↗' :
                   analyticsStats?.trendGas === 'down' ? '↘' : '→'} {formatNumber(analyticsStats?.avgGasConcentration)} ppm avg
                </Text>
              </View>
            </View>

            {/* Circular Gauges Dashboard */}
            <View style={styles.dashboardSection}>
              <Text style={styles.sectionTitle}>Live Monitoring</Text>
              <View style={styles.gaugeGrid}>
                <View style={styles.gaugeCard}>
                  <CircularGauge
                    size={140}
                    value={computeFillPercent(analyticsStats?.latestData?.weight, 50)}
                    color={getGaugeColor(computeFillPercent(analyticsStats?.latestData?.weight, 50), 'weight')}
                    label={`Weight\n${formatNumber(analyticsStats?.latestData?.weight)} kg`}
                    showPercentage={true}
                  />
                </View>
                <View style={styles.gaugeCard}>
                  <CircularGauge
                    size={140}
                    value={Math.max(0, Math.min(1, (analyticsStats?.latestData?.moisture ?? 0) / 100))}
                    color={getGaugeColor(Math.max(0, Math.min(1, (analyticsStats?.latestData?.moisture ?? 0) / 100)), 'moisture')}
                    label={`Moisture\n${formatNumber(analyticsStats?.latestData?.moisture)} %`}
                    showPercentage={true}
                  />
                </View>
                <View style={styles.gaugeCard}>
                  <CircularGauge
                    size={140}
                    value={Math.max(0, Math.min(1, (analyticsStats?.latestData?.gas_concentration ?? 0) / 1000))}
                    color={getGaugeColor(Math.max(0, Math.min(1, (analyticsStats?.latestData?.gas_concentration ?? 0) / 1000)), 'gas')}
                    label={`Gas\n${formatNumber(analyticsStats?.latestData?.gas_concentration)} ppm`}
                    showPercentage={true}
                  />
                </View>
              </View>
            </View>

            {/* Statistics Section */}
            {analyticsStats && (
              <View style={styles.statsSection}>
                <Text style={styles.sectionTitle}>Statistics</Text>
                <View style={styles.statsGrid}>
                  <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Max Values</Text>
                    <Text style={styles.statValue}>{formatNumber(analyticsStats.maxWeight)} kg</Text>
                    <Text style={styles.statSubValue}>Weight</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Min Values</Text>
                    <Text style={styles.statValue}>{formatNumber(analyticsStats.minWeight)} kg</Text>
                    <Text style={styles.statSubValue}>Weight</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Max Values</Text>
                    <Text style={styles.statValue}>{formatNumber(analyticsStats.maxMoisture)} %</Text>
                    <Text style={styles.statSubValue}>Moisture</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statLabel}>Min Values</Text>
                    <Text style={styles.statValue}>{formatNumber(analyticsStats.minMoisture)} %</Text>
                    <Text style={styles.statSubValue}>Moisture</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Dustbin Info Card */}
            <View style={styles.infoCard}>
              <Text style={styles.sectionTitle}>Dustbin Information</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>ID:</Text>
                <Text style={styles.infoValue}>{dustbinData?.id || 'Unknown'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Location:</Text>
                <Text style={styles.infoValue}>{dustbinData?.location || 'Unknown'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Last Updated:</Text>
                <Text style={styles.infoValue}>
                  {analyticsStats?.latestData?.created_at ? formatDateTime(analyticsStats.latestData.created_at) : '—'}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Records:</Text>
                <Text style={styles.infoValue}>{analyticsStats?.totalRecords || 0} entries</Text>
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Floating Action Button */}
        <TouchableOpacity style={styles.fab} onPress={handleRequestPickup} activeOpacity={0.9}>
          <LinearGradient colors={["#00d4ff", "#0099cc"]} style={styles.fabInner}>
            <Text style={styles.fabText}>Request Pickup</Text>
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

function formatNumber(n?: number | null) {
  if (n === null || n === undefined) return '—';
  const fixed = typeof n === 'number' ? n.toFixed(2) : String(n);
  return fixed;
}

function formatDateTime(s: string) {
  try {
    const d = new Date(s);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  } catch {
    return s;
  }
}

function computeFillPercent(weight: number | null | undefined, maxKg: number) {
  const w = typeof weight === 'number' ? weight : 0;
  if (!maxKg || maxKg <= 0) return 0;
  return Math.max(0, Math.min(1, w / maxKg));
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 18,
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 15,
  },
  backButtonText: {
    color: '#00d4ff',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)'
  },
  statusText: {
    color: '#fff',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  // Chart Section
  chartSection: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.18)',
    alignItems: 'center',
  },
  wasteStats: {
    marginTop: 15,
    alignItems: 'center',
  },
  wasteStatText: {
    color: '#e8f0ff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  // KPI Styles
  kpiGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
    paddingHorizontal: 2,
  },
  kpiCard: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.2)',
    alignItems: 'center',
  },
  kpiTitle: {
    color: '#a9bbd4',
    fontSize: 11,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiValue: {
    color: '#e8f0ff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  kpiSubtitle: {
    color: '#9ca3af',
    fontSize: 10,
    textAlign: 'center',
  },
  // Dashboard Section
  dashboardSection: {
    marginBottom: 18,
  },
  gaugeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: -6,
  },
  gaugeCard: {
    flex: 1,
    marginHorizontal: 6,
    alignItems: 'center',
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.18)',
  },
  // Statistics Section
  statsSection: {
    marginBottom: 18,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginHorizontal: -4,
  },
  statCard: {
    width: '48%',
    marginHorizontal: 4,
    marginBottom: 8,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.15)',
    alignItems: 'center',
  },
  statLabel: {
    color: '#a9bbd4',
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    color: '#e8f0ff',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  statSubValue: {
    color: '#9ca3af',
    fontSize: 10,
    textAlign: 'center',
  },
  // Info Card
  infoCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.18)',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    color: '#a9bbd4',
    fontSize: 14,
    fontWeight: '600',
  },
  infoValue: {
    color: '#e8f0ff',
    fontSize: 14,
    fontWeight: '700',
  },
  // Floating Action Button
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    borderRadius: 28,
    overflow: 'hidden',
  },
  fabInner: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: {
    color: '#fff',
    fontWeight: 'bold',
    letterSpacing: 0.4,
  },
  // Section Titles
  sectionTitle: {
    color: '#cfe6ff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
});