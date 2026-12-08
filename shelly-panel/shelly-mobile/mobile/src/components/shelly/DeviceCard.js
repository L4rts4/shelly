import { Text, TextInput, TouchableOpacity, View } from "react-native";
import Slider from "@react-native-community/slider";
import { Txt, Stat } from "./Txt";
import { ScriptInstaller } from "./Scriptinstaller";

//laitteen tiedot
export function DeviceCard({
  c,
  device,
  isDemo,
  deviceName,
  expanded,
  onToggleExpanded,
  onToggle,
  onUpdate,
  onSendBrightness,
  editing,
  nameDraft,
  onChangeName,
  onSaveName,
  onDeviceNamePress,
}) {
  const box = { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 10 };
  const button = (bg) => ({ backgroundColor: bg, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, justifyContent: "center" });
  const on = !!device.status.output;

  return (
    <View style={[box, { padding: 16, marginBottom: 12 }]}>
      <TouchableOpacity activeOpacity={0.7} onPress={onToggleExpanded} style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          {editing ? (
            <TextInput
              autoFocus
              value={nameDraft}
              maxLength={25}
              onChangeText={onChangeName}
              onSubmitEditing={onSaveName}
              onBlur={onSaveName}
              returnKeyType="done"
              selectTextOnFocus
              style={{ color: c.text, fontSize: 16, fontWeight: "600", padding: 0, borderBottomWidth: 1, borderBottomColor: c.accent }}
            />
          ) : (
            <Text
              onPress={onDeviceNamePress}
              style={{ color: c.text, fontSize: 16, fontWeight: "600" }}
            >
              {deviceName}
            </Text>
          )}
          <Txt c={c} sub>{(device.status.apower ?? 0).toFixed(1)} W · {on ? "Päällä" : "Pois"}</Txt>
        </View>
        {device.type === "Switch" && (
          <TouchableOpacity style={button(on ? c.accent : c.sub)} onPress={onToggle}>
            <Txt c={c} color="#FFF" bold>{on ? "Sammuta" : "Käynnistä"}</Txt>
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      {device.type === "Light" && (
        <View style={{ marginTop: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Txt c={c} sub>Kirkkaus</Txt>
            <Txt c={c} sub>{device.status.brightness ?? 0}%</Txt>
          </View>
          <Slider
            minimumValue={0}
            maximumValue={100}
            step={1}
            value={device.status.brightness ?? 0}
            onValueChange={(value) => onUpdate({ brightness: Math.round(value) })}
            onSlidingComplete={onSendBrightness}
            minimumTrackTintColor={c.accent}
            maximumTrackTintColor={c.border}
            thumbTintColor={c.accent}
            style={{ height: 40 }}
          />
        </View>
      )}

      {expanded && (
        <View style={{ flexDirection: "row", marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border }}>
          <Stat c={c} label="Teho" value={`${(device.status.apower ?? 0).toFixed(1)} W`} />
          {device.status.voltage !== undefined && <Stat c={c} label="Jännite" value={`${device.status.voltage} V`} />}
          {device.status.current !== undefined && <Stat c={c} label="Virta" value={`${device.status.current.toFixed(2)} A`} />}
        </View>
      )}

      {expanded && !isDemo && <ScriptInstaller c={c} host={device.host} />}
    </View>
  );
}