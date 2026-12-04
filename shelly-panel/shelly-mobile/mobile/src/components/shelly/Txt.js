import { Text, View } from "react-native";

//tekstit ja tilastot
export function Txt({ sub, size, bold, color, c, children }) {
  return (
    <Text style={{ color: color || (sub ? c.sub : c.text), fontSize: size || (sub ? 13 : 15), fontWeight: bold ? "600" : "400" }}>
      {children}
    </Text>
  );
}

export function Stat({ label, value, c }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt c={c} sub>{label}</Txt>
      <Txt c={c} bold>{value}</Txt>
    </View>
  );
}
