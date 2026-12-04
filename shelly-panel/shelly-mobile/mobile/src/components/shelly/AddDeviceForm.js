import { TextInput, TouchableOpacity, View } from "react-native";
import { Txt } from "./Txt";

//lisätään uusi laite
export function AddDeviceForm({ c, ip, onChangeIp, onAdd }) {
  const box = { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 10 };
  const button = { backgroundColor: c.accent, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, justifyContent: "center" };

  return (
    <View style={{ flexDirection: "row", marginBottom: 20 }}>
      <TextInput
        value={ip}
        onChangeText={onChangeIp}
        onSubmitEditing={onAdd}
        placeholder="Laitteen IP, esim. 192.168.33.1"
        placeholderTextColor={c.sub}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="numbers-and-punctuation"
        style={[box, { flex: 1, padding: 10, color: c.text, marginRight: 8 }]}
      />
      <TouchableOpacity style={button} onPress={onAdd}>
        <Txt c={c} color="#FFF" bold>Lisää</Txt>
      </TouchableOpacity>
    </View>
  );
}
