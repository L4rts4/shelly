import { useEffect, useState } from "react";
import { Appearance, ScrollView, useColorScheme } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AddDeviceForm } from "../components/shelly/AddDeviceForm";
import { DashboardHeader } from "../components/shelly/DashboardHeader";
import { DeviceCard } from "../components/shelly/DeviceCard";
import { PowerSummary } from "../components/shelly/PowerSummary";
import { COLORS, DEMO_DEVICES } from "../constants/shelly";
import { useDeviceNames } from "../hooks/use-device-names";
import { useShellyDevices } from "../hooks/use-shelly-devices";

export default function App() {
  const system = useColorScheme();
  const [demoOn, setDemoOn] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [open, setOpen] = useState(null);
  const [dark, setDark] = useState(system === "dark");
  const {
    devices,
    ip,
    setIp,
    maxPower,
    totalRef,
    update,
    add,
    toggle,
    sendBrightness,
  } = useShellyDevices();
  const {
    nameOverrides,
    editingHost,
    nameDraft,
    setNameDraft,
    onDeviceNamePress,
    saveName,
  } = useDeviceNames();
  const c = dark ? COLORS.dark : COLORS.light;

  useEffect(() => { Appearance.setColorScheme(dark ? "dark" : "light"); }, [dark]);

  function onTitlePress() {
    if (clicks + 1 >= 3) {
      setDemoOn(!demoOn);
      setClicks(0);
    } else {
      setClicks(clicks + 1);
    }
  }

  const shown = demoOn ? [...DEMO_DEVICES.filter((device) => !devices.some((item) => item.host === device.host)), ...devices] : devices;
  const total = shown.reduce((sum, device) => sum + (device.status.apower ?? 0), 0);
  const active = shown.filter((device) => (device.status.apower ?? 0) > 0).length;

  useEffect(() => { totalRef.current = total; }, [total, totalRef]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        <DashboardHeader
          c={c}
          dark={dark}
          onTitlePress={onTitlePress}
          onToggleTheme={() => setDark(!dark)}
        />
        <PowerSummary
          c={c}
          total={total}
          average={shown.length ? total / shown.length : 0}
          maxPower={maxPower}
          active={active}
          deviceCount={shown.length}
        />
        <AddDeviceForm c={c} ip={ip} onChangeIp={setIp} onAdd={add} />

        {shown.map((device, index) => (
          <DeviceCard
            key={device.host}
            c={c}
            device={device}
            deviceName={nameOverrides[device.host] ?? device.name}
            expanded={open === index}
            onToggleExpanded={() => setOpen(open === index ? null : index)}
            onToggle={() => toggle(device)}
            onUpdate={(changes) => update(device.host, changes)}
            onSendBrightness={(value) => sendBrightness(device, value)}
            editing={editingHost === device.host}
            nameDraft={nameDraft}
            onChangeName={setNameDraft}
            onSaveName={() => saveName(device.host, device.name)}
            onDeviceNamePress={(event) => onDeviceNamePress(event, device, index, setOpen)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
