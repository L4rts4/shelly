import { useState } from "react";
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import Slider from "@react-native-community/slider";
import { Txt, Stat } from "./Txt";
import { CurrentScripts, ScriptInstaller } from "./Scriptinstaller";

//laitteen tiedot
export function DeviceCard({
  c,
  device,
  isDemo,
  deviceName,
  expanded,
  onToggleExpanded,
  menuOpen,
  onToggleMenu,
  activePanel,
  onSelectPanel,
  onCloseMenu,
  onToggle,
  onUpdate,
  onSendBrightness,
  history,
  onLog,
  editing,
  nameDraft,
  onChangeName,
  onSaveName,
  onDeviceNamePress,
}) {
  const box = { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 10 };
  const button = (bg) => ({ backgroundColor: bg, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, justifyContent: "center" });
  const [editingScript, setEditingScript] = useState(null);
  const on = !!device.status.output;

  function closeMenu() {
    setEditingScript(null);
    onCloseMenu();
  }

  return (
    <View style={[box, { padding: 16, marginBottom: 12 }]}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <TouchableOpacity activeOpacity={0.7} onPress={onToggleExpanded} style={{ flex: 1 }}>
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
        </TouchableOpacity>
        {device.type === "Switch" && (
          <TouchableOpacity style={button(on ? c.accent : c.sub)} onPress={onToggle}>
            <Txt c={c} color="#FFF" bold>{on ? "Sammuta" : "Käynnistä"}</Txt>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${deviceName} lisää toimintoja`}
          onPress={onToggleMenu}
          style={{ marginLeft: 10, paddingHorizontal: 6, paddingVertical: 2 }}
        >
          <Text style={{ color: c.sub, fontSize: 24, lineHeight: 28 }}>⋯</Text>
        </TouchableOpacity>
      </View>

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

      <Modal transparent visible={menuOpen} animationType="fade" onRequestClose={closeMenu}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.4)" }}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Sulje valikko"
            activeOpacity={1}
            onPress={closeMenu}
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
          />
          <View style={[box, { width: 320, maxWidth: "90%", maxHeight: "85%", padding: 16 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <Txt c={c} bold>
                {activePanel === "history"
                  ? "Loki historia"
                  : activePanel === "script"
                    ? "Lisää scripti"
                    : activePanel === "scripts"
                      ? "Nykyiset skriptit"
                      : deviceName}
              </Txt>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Sulje" onPress={closeMenu} style={{ paddingHorizontal: 8 }}>
                <Text style={{ color: c.sub, fontSize: 20 }}>×</Text>
              </TouchableOpacity>
            </View>
            {!activePanel && (
              <View>
                <TouchableOpacity onPress={() => onSelectPanel("history")} style={{ paddingVertical: 12 }}>
                  <Txt c={c}>Loki historia</Txt>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => onSelectPanel("script")} style={{ paddingVertical: 12 }}>
                  <Txt c={c}>Lisää scripti</Txt>
                  {isDemo && <Txt c={c} sub>Ei käytettävissä esimerkkilaitteella</Txt>}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => onSelectPanel("scripts")} style={{ paddingVertical: 12 }}>
                  <Txt c={c}>Nykyiset skriptit</Txt>
                </TouchableOpacity>
              </View>
            )}
            {activePanel === "history" && (
              history.length === 0 ? (
                <Txt c={c} sub>Ei vielä tapahtumia.</Txt>
              ) : (
                <ScrollView style={{ flexShrink: 1 }}>
                  {history.map((entry, index) => (
                    <View key={`${entry.timestamp}-${index}`} style={{ marginTop: 8 }}>
                      <Txt c={c}>{entry.message}</Txt>
                      <Txt c={c} sub>{new Date(entry.timestamp).toLocaleString("fi-FI")}</Txt>
                    </View>
                  ))}
                </ScrollView>
              )
            )}
            {activePanel === "script" && (
              isDemo ? (
                <Txt c={c} sub>Skriptiä voi lisätä vain oikealle laitteelle.</Txt>
              ) : (
                <ScriptInstaller c={c} host={device.host} onLog={onLog} />
              )
            )}
            {activePanel === "scripts" && (
              isDemo ? (
                <Txt c={c} sub>Skriptit näkyvät vain oikealta laitteelta.</Txt>
              ) : (
                <CurrentScripts
                  c={c}
                  host={device.host}
                  onEditScript={(script, onSaved) => setEditingScript({ script, onSaved })}
                />
              )
            )}
          </View>
          {editingScript && (
            <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.4)" }}>
              <View style={[box, { width: "90%", maxWidth: 420, maxHeight: "85%", padding: 16 }]}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <Txt c={c} bold>{editingScript.script.name}</Txt>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Sulje muokkaus" onPress={() => setEditingScript(null)} style={{ paddingHorizontal: 8 }}>
                    <Text style={{ color: c.sub, fontSize: 20 }}>×</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView style={{ flexShrink: 1 }}>
                  <ScriptInstaller
                    key={editingScript.script.id}
                    c={c}
                    host={device.host}
                    onLog={onLog}
                    script={editingScript.script}
                    onSaved={() => {
                      editingScript.onSaved();
                      setEditingScript(null);
                    }}
                  />
                </ScrollView>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}