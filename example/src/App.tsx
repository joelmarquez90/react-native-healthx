/**
 * React Native HealthX Example App
 */

import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import HealthX, {
  SleepSession,
  SleepAggregateResult,
  AvailabilityStatus,
} from 'react-native-healthx';

const App = () => {
  const [availability, setAvailability] = useState<AvailabilityStatus | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [sleepSessions, setSleepSessions] = useState<SleepSession[]>([]);
  const [sleepStats, setSleepStats] = useState<SleepAggregateResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkAvailability();
  }, []);

  const checkAvailability = async () => {
    const status = await HealthX.checkAvailability();
    setAvailability(status);
  };

  const handleInitialize = async () => {
    try {
      setLoading(true);
      const success = await HealthX.initialize();
      setInitialized(success);

      if (success) {
        // Request permissions
        const permissions = await HealthX.requestPermissions({
          sleep: { read: true, write: true },
        });
        console.log('Permissions granted:', permissions);
      }
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setLoading(false);
    }
  };

  const handleGetSleepSessions = async () => {
    try {
      setLoading(true);
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const sessions = await HealthX.sleep.getSessions({
        startDate: thirtyDaysAgo.toISOString(),
        endDate: now.toISOString(),
        limit: 10,
      });

      setSleepSessions(sessions);
      console.log(`Found ${sessions.length} sleep sessions`);
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setLoading(false);
    }
  };

  const handleGetSleepStats = async () => {
    try {
      setLoading(true);
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const stats = await HealthX.sleep.aggregate({
        startDate: sevenDaysAgo.toISOString(),
        endDate: now.toISOString(),
        groupBy: 'day',
      });

      setSleepStats(stats);
      console.log('Sleep stats:', stats);
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setLoading(false);
    }
  };

  const handleWriteSleep = async () => {
    if (Platform.OS !== 'android') {
      Alert.alert('Not Supported', 'Writing sleep data is only supported on Android');
      return;
    }

    try {
      setLoading(true);
      const now = new Date();
      const eightHoursAgo = new Date(now.getTime() - 8 * 60 * 60 * 1000);

      const id = await HealthX.sleep.writeSession({
        startTime: eightHoursAgo.toISOString(),
        endTime: now.toISOString(),
        stages: [
          {
            type: 'LIGHT',
            startTime: eightHoursAgo.toISOString(),
            endTime: new Date(eightHoursAgo.getTime() + 2 * 60 * 60 * 1000).toISOString(),
          },
          {
            type: 'DEEP',
            startTime: new Date(eightHoursAgo.getTime() + 2 * 60 * 60 * 1000).toISOString(),
            endTime: new Date(eightHoursAgo.getTime() + 5 * 60 * 60 * 1000).toISOString(),
          },
          {
            type: 'REM',
            startTime: new Date(eightHoursAgo.getTime() + 5 * 60 * 60 * 1000).toISOString(),
            endTime: now.toISOString(),
          },
        ],
        title: 'Test Sleep Session',
        notes: 'Created by HealthX example app',
      });

      Alert.alert('Success', `Sleep session created with ID: ${id}`);
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>HealthX Example</Text>
        <Text style={styles.subtitle}>
          Platform: {Platform.OS} | Supports Write: {HealthX.supportsWrite() ? 'Yes' : 'No'}
        </Text>

        {/* Availability Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Availability</Text>
          {availability ? (
            <View style={styles.card}>
              <Text style={styles.statusText}>
                Available: {availability.isAvailable ? '✅' : '❌'}
              </Text>
              {availability.message && (
                <Text style={styles.messageText}>{availability.message}</Text>
              )}
            </View>
          ) : (
            <Text>Checking...</Text>
          )}
        </View>

        {/* Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actions</Text>

          <TouchableOpacity
            style={[styles.button, initialized && styles.buttonDisabled]}
            onPress={handleInitialize}
            disabled={initialized || loading}
          >
            <Text style={styles.buttonText}>
              {initialized ? '✅ Initialized' : 'Initialize & Request Permissions'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, !initialized && styles.buttonDisabled]}
            onPress={handleGetSleepSessions}
            disabled={!initialized || loading}
          >
            <Text style={styles.buttonText}>Get Sleep Sessions (30 days)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, !initialized && styles.buttonDisabled]}
            onPress={handleGetSleepStats}
            disabled={!initialized || loading}
          >
            <Text style={styles.buttonText}>Get Sleep Stats (7 days)</Text>
          </TouchableOpacity>

          {Platform.OS === 'android' && (
            <TouchableOpacity
              style={[styles.button, styles.buttonWrite, !initialized && styles.buttonDisabled]}
              onPress={handleWriteSleep}
              disabled={!initialized || loading}
            >
              <Text style={styles.buttonText}>Write Test Sleep Session</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Sleep Sessions */}
        {sleepSessions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Sleep Sessions ({sleepSessions.length})
            </Text>
            {sleepSessions.map((session, index) => (
              <View key={session.metadata.id || index} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {new Date(session.startTime).toLocaleDateString()}
                </Text>
                <Text style={styles.cardText}>
                  Duration: {formatDuration(session.duration)}
                </Text>
                <Text style={styles.cardText}>
                  Stages: {session.stages.length}
                </Text>
                <Text style={styles.cardText}>
                  Source: {session.metadata.source.name}
                </Text>
                {session.stages.length > 0 && (
                  <View style={styles.stagesContainer}>
                    {session.stages.slice(0, 5).map((stage, i) => (
                      <Text key={i} style={styles.stageText}>
                        {stage.type}: {formatDuration(stage.duration)}
                      </Text>
                    ))}
                    {session.stages.length > 5 && (
                      <Text style={styles.stageText}>
                        ... and {session.stages.length - 5} more
                      </Text>
                    )}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Sleep Stats */}
        {sleepStats && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sleep Statistics</Text>
            <Text style={styles.cardText}>
              Sources: {sleepStats.sources.join(', ')}
            </Text>
            {sleepStats.data.map((day, index) => (
              <View key={index} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {new Date(day.periodStart).toLocaleDateString()}
                </Text>
                <Text style={styles.cardText}>
                  Total: {formatDuration(day.totalDuration)}
                </Text>
                <Text style={styles.cardText}>
                  Sessions: {day.sessionCount}
                </Text>
                {day.stageBreakdown && (
                  <View style={styles.stagesContainer}>
                    {Object.entries(day.stageBreakdown).map(([type, duration]) => (
                      <Text key={type} style={styles.stageText}>
                        {type}: {formatDuration(duration as number)}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {loading && (
          <View style={styles.loadingOverlay}>
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
    color: '#333',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    color: '#666',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  cardText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  messageText: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  buttonWrite: {
    backgroundColor: '#34C759',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  stagesContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  stageText: {
    fontSize: 12,
    color: '#888',
    marginBottom: 2,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
  },
});

export default App;
