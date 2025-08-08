/**
 * APTCube FCM Push Notification Service
 * 토스와 동일한 푸시 알림 시스템
 */

import messaging from '@react-native-firebase/messaging';
import { Platform } from 'react-native';

class PushNotificationService {
  private static instance: PushNotificationService;
  private fcmToken: string = '';

  private constructor() {
    this.initialize();
  }

  public static getInstance(): PushNotificationService {
    if (!PushNotificationService.instance) {
      PushNotificationService.instance = new PushNotificationService();
    }
    return PushNotificationService.instance;
  }

  private async initialize(): Promise<void> {
    try {
      // 권한 요청
      await this.requestPermission();

      // FCM 토큰 가져오기
      await this.getFCMToken();

      // 포그라운드 메시지 처리
      this.setupForegroundHandler();

      // 백그라운드 메시지 처리
      this.setupBackgroundHandler();

      console.log('🔥 FCM Push Notification Service 초기화 완료');
    } catch (error) {
      console.error('FCM 초기화 실패:', error);
    }
  }

  // 알림 권한 요청
  private async requestPermission(): Promise<void> {
    try {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('✅ 푸시 알림 권한 허용됨');
      } else {
        console.log('❌ 푸시 알림 권한 거부됨');
      }
    } catch (error) {
      console.error('권한 요청 실패:', error);
    }
  }

  // FCM 토큰 가져오기
  private async getFCMToken(): Promise<void> {
    try {
      this.fcmToken = await messaging().getToken();
      console.log('🔥 FCM Token:', this.fcmToken);

      // 토큰을 서버에 전송 (실제 구현에서는)
      // await this.sendTokenToServer(this.fcmToken);
    } catch (error) {
      console.error('FCM 토큰 가져오기 실패:', error);
    }
  }

  // 포그라운드 메시지 처리 (앱이 열려있을 때)
  private setupForegroundHandler(): void {
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      console.log('📱 포그라운드 메시지 수신:', remoteMessage);

      // 로컬 알림 표시
      this.showLocalNotification(remoteMessage);
    });

    return unsubscribe;
  }

  // 백그라운드 메시지 처리 (앱이 꺼져있을 때)
  private setupBackgroundHandler(): void {
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('📱 백그라운드 메시지 수신:', remoteMessage);

      // 백그라운드에서는 자동으로 알림 표시됨
      return Promise.resolve();
    });
  }

  // 로컬 알림 표시
  private showLocalNotification(remoteMessage: any): void {
    // 실제 구현에서는 react-native-push-notification 사용
    console.log('🔔 로컬 알림 표시:', remoteMessage.notification?.title);
  }

  // FCM 토큰 가져오기 (외부에서 사용)
  public async getToken(): Promise<string> {
    if (!this.fcmToken) {
      await this.getFCMToken();
    }
    return this.fcmToken;
  }

  // 토큰을 서버에 전송
  public async sendTokenToServer(token: string): Promise<void> {
    try {
      // APTCube 서버에 토큰 전송
      const response = await fetch('https://api.aptcube.com/fcm/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: token,
          platform: Platform.OS,
          appVersion: '1.0.0',
        }),
      });

      if (response.ok) {
        console.log('✅ FCM 토큰 서버 전송 성공');
      } else {
        console.error('❌ FCM 토큰 서버 전송 실패');
      }
    } catch (error) {
      console.error('FCM 토큰 서버 전송 오류:', error);
    }
  }

  // 알림 구독
  public async subscribeToTopic(topic: string): Promise<void> {
    try {
      await messaging().subscribeToTopic(topic);
      console.log(`✅ 토픽 구독 성공: ${topic}`);
    } catch (error) {
      console.error(`❌ 토픽 구독 실패: ${topic}`, error);
    }
  }

  // 알림 구독 해제
  public async unsubscribeFromTopic(topic: string): Promise<void> {
    try {
      await messaging().unsubscribeFromTopic(topic);
      console.log(`✅ 토픽 구독 해제 성공: ${topic}`);
    } catch (error) {
      console.error(`❌ 토픽 구독 해제 실패: ${topic}`, error);
    }
  }
}

// 싱글톤 인스턴스 export
export const PushNotification = PushNotificationService.getInstance();

// 편의 함수들
export const getFCMToken = () => PushNotification.getToken();
export const sendTokenToServer = (token: string) =>
  PushNotification.sendTokenToServer(token);
export const subscribeToTopic = (topic: string) =>
  PushNotification.subscribeToTopic(topic);
export const unsubscribeFromTopic = (topic: string) =>
  PushNotification.unsubscribeFromTopic(topic);
