import { useEffect, useState } from "react";
import { Appearance, ScrollView, useColorScheme } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AddDeviceForm } from "../components/shelly/AddDeviceForm";
import { DashboardHeader } from "../components/shelly/DashboardHeader";
import { DeviceCard } from "../components/shelly/DeviceCard";
import { PowerSummary } from "../components/shelly/PowerSummary";
import { COLORS, DEMO_DEVICES } from "../constants/shelly";
import { useDeviceHistory } from "../hooks/use-device-history";
import { useDeviceNames } from "../hooks/use-device-names";
import { useShellyDevices } from "../hooks/use-shelly-devices";

export default function App() {
  const system = useColorScheme();
  const [demoOn, setDemoOn] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [open, setOpen] = useState(null);
  const [menuHost, setMenuHost] = useState(null);
  const [activePanel, setActivePanel] = useState(null);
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
  const shown = demoOn ? [...DEMO_DEVICES.filter((device) => !devices.some((item) => item.host === device.host)), ...devices] : devices;
  const { historyByHost, addHistory } = useDeviceHistory(shown);

  useEffect(() => { Appearance.setColorScheme(dark ? "dark" : "light"); }, [dark]);

  function onTitlePress() {
    if (clicks + 1 >= 3) {
      setDemoOn(!demoOn);
      setClicks(0);
    } else {
      setClicks(clicks + 1);
    }
  }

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
            isDemo={device.host.startsWith("demo")}
            deviceName={nameOverrides[device.host] ?? device.name}
            expanded={open === index || device.status.output === true || (device.status.apower ?? 0) > 0}
            onToggleExpanded={() => setOpen(open === index ? null : index)}
            menuOpen={menuHost === device.host}
            onToggleMenu={() => {
              if (menuHost === device.host) {
                setMenuHost(null);
                setActivePanel(null);
              } else {
                setMenuHost(device.host);
                setActivePanel(null);
              }
            }}
            activePanel={activePanel?.host === device.host ? activePanel.section : null}
            onSelectPanel={(section) => {
              setActivePanel((current) => (
                current?.host === device.host && current.section === section
                  ? null
                  : { host: device.host, section }
              ));
            }}
            onCloseMenu={() => {
              setMenuHost(null);
              setActivePanel(null);
            }}
            onToggle={() => {
              toggle(device);
              addHistory(device.host, `Ohjauspyyntö: ${device.status.output ? "pois" : "päälle"}`);
            }}
            onUpdate={(changes) => update(device.host, changes)}
            onSendBrightness={(value) => {
              sendBrightness(device, value);
              addHistory(device.host, `Kirkkaus: ${Math.round(value)} %`);
            }}
            history={historyByHost[device.host] ?? []}
            onLog={(message) => addHistory(device.host, message)}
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
