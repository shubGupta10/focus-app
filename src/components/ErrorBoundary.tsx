import React, { ErrorInfo, ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { analytics } from '@/utils/analytics';
import { Colors } from '@/constants/Colors';
import i18n from '@/i18n';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    SplashScreen.hideAsync().catch(() => {});
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.warn("[BOOT] ErrorBoundary caught:", error?.message, errorInfo?.componentStack);
    console.error("Uncaught error:", error, errorInfo);
    SplashScreen.hideAsync().catch(() => {});
    try {
      analytics.error(error);
    } catch {
    }
    // Ideally, send this to Sentry/Crashlytics
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      let title = "Something went wrong";
      let tryAgain = "Try Again";
      try {
        title = i18n.t("common.errorBoundary.title") || title;
        tryAgain = i18n.t("common.errorBoundary.tryAgain") || tryAgain;
      } catch {
      }
      return (
        <View style={styles.container}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{this.state.error?.message ?? "Unknown error"}</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => this.setState({ hasError: false, error: null })}
          >
            <Text style={styles.buttonText}>{tryAgain}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: Colors.dark.background,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: Colors.dark.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    fontFamily: 'Inter_700Bold',
    color: Colors.dark.accentForeground,
    fontWeight: 'bold',
  },
});
