import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import Head from "expo-router/head";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AlarmsProvider } from "@/context/AlarmsContext";
import { SchedulesProvider } from "@/context/SchedulesContext";
import { requestNotificationPermissions } from "@/services/NotificationService";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="alarm-edit"
        options={{ presentation: "modal", headerShown: false }}
      />
      <Stack.Screen
        name="schedule-edit"
        options={{ presentation: "modal", headerShown: false }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    requestNotificationPermissions();
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <Head>
        <title>Alarme & Escala de Trabalho</title>
        <meta
          name="description"
          content="Aplicativo de alarme com escala de trabalho. Configure escalas fixas, rotativas ou por hora (12×36, 24×48) e nunca perca um horário de plantão."
        />
        <meta name="theme-color" content="#0A0E1A" />
        <meta property="og:title" content="Alarme & Escala de Trabalho" />
        <meta
          property="og:description"
          content="Alarmes inteligentes sincronizados com sua escala — dias fixos, ciclos rotativos e escalas por hora."
        />
        <meta name="twitter:card" content="summary" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </Head>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SchedulesProvider>
            <AlarmsProvider>
              <GestureHandlerRootView>
                <KeyboardProvider>
                  <RootLayoutNav />
                </KeyboardProvider>
              </GestureHandlerRootView>
            </AlarmsProvider>
          </SchedulesProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
