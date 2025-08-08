/**
 * APTCube Hybrid App
 * WebView를 사용하여 APTCube 웹사이트를 앱으로 변환
 */

import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import WebView from 'react-native-webview';
import NetInfo from '@react-native-community/netinfo';
import { PushNotification, getFCMToken } from './src/services/pushNotification';

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [webViewRef, setWebViewRef] = useState<WebView | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [networkType, setNetworkType] = useState<string>('');

  // 허용된 도메인 목록
  const allowedDomains = ['https://www.aptcube.com', 'https://aptcube.com'];

  // FCM 초기화
  useEffect(() => {
    const initializeFCM = async () => {
      try {
        const token = await getFCMToken();
        console.log('🔥 FCM Token:', token);

        // APTCube 관련 토픽 구독
        await PushNotification.subscribeToTopic('aptcube_general');
        await PushNotification.subscribeToTopic('aptcube_property');

        console.log('✅ FCM 초기화 완료');
      } catch (error) {
        console.error('FCM 초기화 실패:', error);
      }
    };

    initializeFCM();
  }, []);

  // 네트워크 상태 감지
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const wasOnline = isOnline;
      const isNowOnline = state.isConnected || false;

      setIsOnline(isNowOnline);
      setNetworkType(state.type || '');

      // 오프라인으로 바뀔 때만 알림
      if (wasOnline && !isNowOnline) {
        Alert.alert('네트워크 연결 없음', '인터넷 연결을 확인해주세요.', [
          {
            text: '재시도',
            onPress: () => {
              if (webViewRef) {
                webViewRef.reload();
              }
            },
          },
          { text: '취소', style: 'cancel' },
        ]);
      }
      // 오프라인에서 온라인으로 바뀔 때 자동 새로고침
      else if (!wasOnline && isNowOnline) {
        if (webViewRef) {
          webViewRef.reload();
        }
      }
    });

    return () => unsubscribe();
  }, [webViewRef, isOnline]);

  const handleLoadStart = () => {
    setIsLoading(true);
  };

  const handleLoadEnd = () => {
    setIsLoading(false);
  };

  const handleNavigationStateChange = (navState: any) => {
    setCanGoBack(navState.canGoBack);
  };

  const handleGoBack = () => {
    if (webViewRef && canGoBack) {
      webViewRef.goBack();
    }
  };

  const handleRefresh = () => {
    if (webViewRef) {
      webViewRef.reload();
    }
  };

  const handleError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    console.warn('WebView error: ', nativeEvent);

    // 네트워크 오류인지 확인
    if (nativeEvent.code === 'NETWORK_ERROR' || !isOnline) {
      Alert.alert(
        '네트워크 오류',
        '인터넷 연결을 확인하고 다시 시도해주세요.',
        [
          { text: '재시도', onPress: handleRefresh },
          { text: '취소', style: 'cancel' },
        ],
      );
    } else {
      Alert.alert(
        '연결 오류',
        'APTCube 사이트에 연결할 수 없습니다. 인터넷 연결을 확인해주세요.',
        [
          { text: '새로고침', onPress: handleRefresh },
          { text: '취소', style: 'cancel' },
        ],
      );
    }
  };

  // URL 검증 함수
  const shouldStartLoadWithRequest = (request: any) => {
    const url = request.url;
    const isAllowed = allowedDomains.some(domain => url.startsWith(domain));

    if (!isAllowed) {
      console.warn('Blocked navigation to:', url);
      Alert.alert(
        '보안 경고',
        '허용되지 않은 사이트로의 이동이 차단되었습니다.',
        [{ text: '확인', style: 'default' }],
      );
      return false;
    }

    return true;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* 네트워크 상태 표시 */}
      {!isOnline && (
        <View style={styles.networkStatus}>
          <Text style={styles.networkStatusText}>📡 네트워크 연결 없음</Text>
        </View>
      )}

      {/* 헤더 */}
      <View style={styles.header}>
        {canGoBack && (
          <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← 뒤로</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>APTCube</Text>
        <TouchableOpacity onPress={handleRefresh} style={styles.refreshButton}>
          <Text style={styles.refreshButtonText}>새로고침</Text>
        </TouchableOpacity>
      </View>

      {/* 로딩 인디케이터 */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>APTCube 로딩 중...</Text>
          {networkType && (
            <Text style={styles.networkTypeText}>연결: {networkType}</Text>
          )}
        </View>
      )}

      {/* WebView */}
      <WebView
        ref={setWebViewRef}
        source={{ uri: 'https://www.aptcube.com/' }}
        style={styles.webview}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onNavigationStateChange={handleNavigationStateChange}
        onError={handleError}
        onShouldStartLoadWithRequest={shouldStartLoadWithRequest}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        userAgent="APTCubeApp/1.0"
        pullToRefreshEnabled={true}
        bounces={true}
        // 보안 강화 설정
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  networkStatus: {
    backgroundColor: '#FF6B35',
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  networkStatusText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#ffffff',
  },
  backButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    flex: 1,
    textAlign: 'center',
  },
  refreshButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  refreshButtonText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  loadingContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1,
    paddingTop: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666666',
  },
  networkTypeText: {
    marginTop: 5,
    fontSize: 12,
    color: '#999999',
  },
  webview: {
    flex: 1,
  },
});

export default App;
