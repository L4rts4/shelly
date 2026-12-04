import { Stack } from "expo-router";
import { useColorScheme } from "react-native";

export default function Layout() {
  const dark = useColorScheme() === "dark";
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: dark ? "#000000" : "#F5F5F7" },
      }}
    />
  );
}
