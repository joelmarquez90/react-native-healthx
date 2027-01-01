import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import HealthX, {
  type SleepSession,
  type SleepAggregateResult,
  type FullPermissionStatus,
  type WorkoutSession,
} from 'react-native-healthx';

type LogEntry = {
  id: string;
  timestamp: Date;
  type: 'info' | 'success' | 'error';
  message: string;
};

export default function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<FullPermissionStatus | null>(null);
  const [sleepSessions, setSleepSessions] = useState<SleepSession[]>([]);
  const [aggregation, setAggregation] = useState<SleepAggregateResult | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = useCallback((type: LogEntry['type'], message: string) => {
    setLogs(prev => [
      { id: Date.now().toString(), timestamp: new Date(), type, message },
      ...prev.slice(0, 49), // Keep last 50 logs
    ]);
  }, []);

  // ==================== INITIALIZATION ====================

  const handleCheckAvailability = async () => {
    setIsLoading(true);
    try {
      const available = await HealthX.checkAvailability();
      addLog('info', `Health data available: ${available.isAvailable}`);

      if (!available.isAvailable) {
        Alert.alert(
          'Not Available',
          Platform.OS === 'ios'
            ? 'HealthKit is not available on this device. Make sure you are running on a real device.'
            : 'Health Connect is not available. Please install the Health Connect app from the Play Store.'
        );
      }
    } catch (error) {
      addLog('error', `Check availability error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInitialize = async () => {
    setIsLoading(true);
    try {
      addLog('info', 'Initializing HealthX...');
      await HealthX.initialize();
      setIsInitialized(true);
      addLog('success', 'HealthX initialized successfully!');
    } catch (error) {
      addLog('error', `Initialize error: ${error}`);
      Alert.alert('Error', `Failed to initialize: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // ==================== PERMISSIONS ====================

  const handleCheckPermissions = async () => {
    setIsLoading(true);
    try {
      const status = await HealthX.getPermissionStatus();
      setPermissionStatus(status);
      addLog('info', 'Checked the available read permission status.');
    } catch (error) {
      addLog('error', `Check permissions error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestPermissions = async () => {
    setIsLoading(true);
    try {
      addLog('info', 'Requesting read access to sleep and workouts...');
      await HealthX.requestPermissions({ sleep: { read: true }, workouts: { read: true } });
      setPermissionStatus(await HealthX.getPermissionStatus());
      addLog('success', 'Permission request completed.');
    } catch (error) {
      addLog('error', `Request permissions error: ${error}`);
      Alert.alert('Error', `Failed to request permissions: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // ==================== SLEEP DATA ====================

  const handleGetSleepSessions = async () => {
    setIsLoading(true);
    try {
      // Get last 7 days of sleep data
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      addLog('info', `Fetching sleep sessions from ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}...`);

      const sessions = await HealthX.sleep.getSessions({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });

      setSleepSessions(sessions);
      addLog('success', `Found ${sessions.length} sleep session(s)`);

      if (sessions.length === 0) {
        Alert.alert(
          'No Sleep Data',
          'No sleep sessions found in the last 7 days. Try adding sleep data in the Health app.'
        );
      }
    } catch (error) {
      addLog('error', `Get sleep sessions error: ${error}`);
      Alert.alert('Error', `Failed to get sleep sessions: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetAggregation = async () => {
    setIsLoading(true);
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      addLog('info', 'Fetching sleep aggregation...');

      const agg = await HealthX.sleep.aggregate({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });

      setAggregation(agg);
      const summary = agg.data[0];
      addLog('success', `Aggregation: ${summary?.sessionCount ?? 0} sessions, ${Math.round((summary?.totalDuration ?? 0) / 60)} min`);
    } catch (error) {
      addLog('error', `Get aggregation error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetWorkouts = async () => {
    setIsLoading(true);
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      const sessions = await HealthX.workouts.getSessions({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        limit: 50,
        ascending: false,
      });
      setWorkouts(sessions);
      addLog('success', `Found ${sessions.length} workout session(s)`);
    } catch (error) {
      addLog('error', `Get workouts error: ${error}`);
      Alert.alert('Error', `Failed to get workouts: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // ==================== RENDER HELPERS ====================

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.round((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatTime = (dateString: string): string => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const getStageColor = (stage: string): string => {
    const colors: Record<string, string> = {
      AWAKE: '#FF6B6B',
      LIGHT: '#4ECDC4',
      CORE: '#45B7D1',
      DEEP: '#5D5FEF',
      REM: '#A855F7',
      IN_BED: '#94A3B8',
      ASLEEP: '#3B82F6',
      UNKNOWN: '#9CA3AF',
    };
    return colors[stage] || colors.UNKNOWN;
  };

  // ==================== RENDER ====================

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>HealthX Example</Text>
          <Text style={styles.subtitle}>react-native-healthx v0.2.0</Text>
          <Text style={styles.platform}>{Platform.OS === 'ios' ? 'iOS HealthKit' : 'Android Health Connect'}</Text>
        </View>

        {/* Initialization Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Initialization</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.button}
              onPress={handleCheckAvailability}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>Check Availability</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary]}
              onPress={handleInitialize}
              disabled={isLoading || isInitialized}
            >
              <Text style={[styles.buttonText, styles.buttonTextPrimary]}>
                {isInitialized ? 'Initialized' : 'Initialize'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Permissions Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Permissions</Text>
          {permissionStatus && (
            <View style={styles.statusBox}>
              <Text style={styles.statusText}>
                Sleep: {permissionStatus.sleep?.read ?? 'unknown'} |{' '}
                Workouts: {permissionStatus.workouts?.read ?? 'unknown'}
              </Text>
            </View>
          )}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.button}
              onPress={handleCheckPermissions}
              disabled={isLoading || !isInitialized}
            >
              <Text style={styles.buttonText}>Check</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary]}
              onPress={handleRequestPermissions}
              disabled={isLoading || !isInitialized}
            >
              <Text style={[styles.buttonText, styles.buttonTextPrimary]}>Request</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sleep Data Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Sleep Data</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary]}
              onPress={handleGetSleepSessions}
              disabled={isLoading || !isInitialized}
            >
              <Text style={[styles.buttonText, styles.buttonTextPrimary]}>Get Sessions</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.button}
              onPress={handleGetAggregation}
              disabled={isLoading || !isInitialized}
            >
              <Text style={styles.buttonText}>Get Stats</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Aggregation Display */}
        {aggregation && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sleep Statistics (7 days)</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{aggregation.data[0]?.sessionCount ?? 0}</Text>
                <Text style={styles.statLabel}>Sessions</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{formatDuration(aggregation.data[0]?.averageDuration ?? aggregation.data[0]?.totalDuration ?? 0)}</Text>
                <Text style={styles.statLabel}>Avg Duration</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{formatDuration(aggregation.data[0]?.totalDuration ?? 0)}</Text>
                <Text style={styles.statLabel}>Total Sleep</Text>
              </View>
            </View>
          </View>
        )}

        {/* Sleep Sessions Display */}
        {sleepSessions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sleep Sessions</Text>
            {sleepSessions.map((session, index) => (
              <View key={session.metadata.id || index} style={styles.sessionCard}>
                <View style={styles.sessionHeader}>
                  <Text style={styles.sessionDate}>{formatDate(session.startTime)}</Text>
                  <Text style={styles.sessionDuration}>
                    {formatDuration(session.duration)}
                  </Text>
                </View>
                <Text style={styles.sessionTime}>
                  {formatTime(session.startTime)} - {formatTime(session.endTime)}
                </Text>
                {session.stages && session.stages.length > 0 && (
                  <View style={styles.stagesContainer}>
                    <Text style={styles.stagesTitle}>Stages:</Text>
                    <View style={styles.stagesList}>
                      {session.stages.slice(0, 5).map((stage, stageIndex) => (
                        <View
                          key={stageIndex}
                          style={[styles.stageTag, { backgroundColor: getStageColor(stage.type) }]}
                        >
                          <Text style={styles.stageText}>{stage.type}</Text>
                        </View>
                      ))}
                      {session.stages.length > 5 && (
                        <Text style={styles.moreStages}>+{session.stages.length - 5} more</Text>
                      )}
                    </View>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Workout Data</Text>
          <TouchableOpacity
            style={[styles.button, styles.buttonPrimary, styles.buttonFullWidth]}
            onPress={handleGetWorkouts}
            disabled={isLoading || !isInitialized}
          >
            <Text style={[styles.buttonText, styles.buttonTextPrimary]}>Get Workouts</Text>
          </TouchableOpacity>
          {workouts.map((workout) => (
            <View key={workout.id} style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <Text style={styles.sessionDate}>{workout.type}</Text>
                <Text style={styles.sessionDuration}>{formatDuration(workout.durationSeconds)}</Text>
              </View>
              <Text style={styles.sessionTime}>
                {formatTime(workout.startDate)} - {formatTime(workout.endDate)} · {workout.recordingMethod}
              </Text>
            </View>
          ))}
        </View>

        {/* Logs Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Logs</Text>
          <View style={styles.logsContainer}>
            {logs.length === 0 ? (
              <Text style={styles.noLogs}>No logs yet. Try the actions above.</Text>
            ) : (
              logs.map(log => (
                <View key={log.id} style={styles.logEntry}>
                  <Text style={[
                    styles.logText,
                    log.type === 'success' && styles.logSuccess,
                    log.type === 'error' && styles.logError,
                  ]}>
                    [{log.timestamp.toLocaleTimeString()}] {log.message}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Loading Overlay */}
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#5D5FEF" />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    paddingTop: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  platform: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonPrimary: {
    backgroundColor: '#5D5FEF',
  },
  buttonFullWidth: {
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  buttonTextPrimary: {
    color: '#FFFFFF',
  },
  statusBox: {
    backgroundColor: '#F0FDF4',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 13,
    color: '#166534',
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#5D5FEF',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  sessionCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionDate: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
  },
  sessionDuration: {
    fontSize: 15,
    fontWeight: '600',
    color: '#5D5FEF',
  },
  sessionTime: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  stagesContainer: {
    marginTop: 8,
  },
  stagesTitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 6,
  },
  stagesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  stageTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  stageText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  moreStages: {
    fontSize: 11,
    color: '#94A3B8',
    alignSelf: 'center',
    marginLeft: 4,
  },
  logsContainer: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 12,
    maxHeight: 200,
  },
  noLogs: {
    color: '#64748B',
    fontSize: 13,
    fontStyle: 'italic',
  },
  logEntry: {
    marginBottom: 4,
  },
  logText: {
    fontSize: 12,
    color: '#94A3B8',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  logSuccess: {
    color: '#4ADE80',
  },
  logError: {
    color: '#F87171',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
