import { Stack } from "expo-router";
import { Alert, useColorScheme } from "react-native";
import ErrorBoundary from "../components/ErrorBoundary";
import { COLORS } from "../constants/shelly";

export default function Layout() {
  const dark = useColorScheme() === "dark";
  const c = dark ? COLORS.dark : COLORS.light;
  return (
    <ErrorBoundary
      c={c}
      onError={(error) => {
        Alert.alert(
          "Sovellusvirhe",
          error?.message || "Tuntematon virhe",
        );
      }}
    >
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: dark ? "#000000" : "#F5F5F7" },
        }}
      />
    </ErrorBoundary>
  );
}
