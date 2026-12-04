import { View } from "react-native";
import { Stat } from "./Txt";

//näkyy laitteiden kulutus
export function PowerSummary({ c, total, average, maxPower, active, deviceCount }) {
  return (
    <View style={{ flexDirection: "row", marginBottom: 20 }}>
      <Stat c={c} label="Yhteensä" value={`${total.toFixed(1)} W`} />
      <Stat c={c} label="Keskiarvo" value={`${average.toFixed(1)} W`} />
      <Stat c={c} label="Huppu" value={`${maxPower.toFixed(1)} W`} />
      <Stat c={c} label="Käytössä" value={`${active}/${deviceCount}`} />
    </View>
  );
}
