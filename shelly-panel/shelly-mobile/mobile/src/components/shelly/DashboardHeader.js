import { TouchableOpacity, View } from "react-native";
import { Txt } from "./Txt";

//teeman vaihto
export function DashboardHeader({ c, dark, onTitlePress, onToggleTheme }) {
  const box = { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 10 };
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
      <TouchableOpacity activeOpacity={1} onPress={onTitlePress}>
        <Txt c={c} size={28} bold>Shelly</Txt>
      </TouchableOpacity>
      <TouchableOpacity syle={[box, { paddingVertical: 6, paddingHorizontal: 12 }]} onPress={onToggleTheme}>
        <Txt c={c} sub>{dark ? "Vaalea" : "Tumma"}</Txt>
      </TouchableOpacity>
    </View>
  );
}
