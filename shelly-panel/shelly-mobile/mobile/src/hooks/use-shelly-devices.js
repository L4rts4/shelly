import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { get } from "../utils/shelly-api";

//laitteiden haku ja ohjaus
export function useShellyDevices() {
  const [devices, setDevices] = useState([]);
  const [ip, setIp] = useState("");
  const [maxPower, setMaxPower] = useState(0);
  const devicesRef = useRef(devices);
  const totalRef = useRef(0);

  useEffect(() => {
    devicesRef.current = devices;
  }, [devices]);

  useEffect(() => {
    const timer = setInterval(() => {
      devicesRef.current.forEach(async (device) => {
        try {
          const status = await get(`http://${device.host}/rpc/${device.type}.GetStatus?id=0`);
          setDevices((current) => current.map((item) => (item.host === device.host ? { ...item, status } : item)));
        } catch {
          //laite ei vastaa kokeilee uudestaan
        }
      });
      setMaxPower((current) => Math.max(current, totalRef.current));
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  function update(host, changes) {
    setDevices((previous) => previous.map((device) => (
      device.host === host ? { ...device, status: { ...device.status, ...changes } } : device
    )));
  }

  async function add() {
    const host = ip.trim();
    if (!host) return;
    try {
      const info = await get(`http://${host}/rpc/Shelly.GetDeviceInfo`);
      const type = info.app?.toLowerCase().includes("dimmer") ? "Light" : "Switch";
      const status = await get(`http://${host}/rpc/${type}.GetStatus?id=0`);
      setDevices((previous) => [...previous, { host, type, name: info.name || info.app, status }]);
      setIp("");
    } catch {
      Alert.alert("Virhe", `Laite ${host} ei vastaa`);
    }
  }

  async function toggle(device) {
    const on = !device.status.output;
    update(device.host, { output: on });
    if (device.host.startsWith("demo")) return;
    try {
      await get(`http://${device.host}/rpc/Switch.Set?id=0&on=${on}`);
    } catch {
      Alert.alert("Virhe", `${device.name} ei vastaa`);
    }
  }

  async function sendBrightness(device, value) {
    if (device.host.startsWith("demo")) return;
    try {
      await get(`http://${device.host}/rpc/Light.Set?id=0&brightness=${Math.round(value)}`);
    } catch {
      Alert.alert("Virhe", `${device.name} ei vastaa`);
    }
  }

  return {
    devices,
    setDevices,
    ip,
    setIp,
    maxPower,
    totalRef,
    update,
    add,
    toggle,
    sendBrightness,
  };
}
