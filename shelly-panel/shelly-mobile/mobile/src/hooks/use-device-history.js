import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const HISTORY_LIMIT = 100;
const historyKey = (host) => `shelly-device-history:${encodeURIComponent(host)}`;

export function useDeviceHistory(devices) {
  const [historyByHost, setHistoryByHost] = useState({});
  const historyRef = useRef({});
  const loadedHostsRef = useRef(new Set());
  const loadingRef = useRef({});
  const writesRef = useRef({});
  const hosts = devices.map((device) => device.host).join("\n");

  const loadHost = useCallback(async (host) => {
    if (loadedHostsRef.current.has(host)) return;
    if (!loadingRef.current[host]) {
      loadingRef.current[host] = AsyncStorage.getItem(historyKey(host))
        .then((savedHistory) => {
          const parsed = savedHistory ? JSON.parse(savedHistory) : [];
          if (!Array.isArray(parsed) || parsed.some((entry) =>
            !entry || typeof entry.message !== "string" || typeof entry.timestamp !== "number"
          )) {
            throw new Error("Tallennettu laitehistoria on virheellinen");
          }
          historyRef.current[host] = parsed;
          loadedHostsRef.current.add(host);
          setHistoryByHost((current) => ({ ...current, [host]: parsed }));
        })
        .finally(() => {
          delete loadingRef.current[host];
        });
    }
    await loadingRef.current[host];
  }, []);

  useEffect(() => {
    if (!hosts) return;
    hosts.split("\n").forEach((host) => {
      loadHost(host).catch((error) => {
        Alert.alert("Virhe", `${host}-laitteen historia ei latautunut: ${error.message}`);
      });
    });
  }, [hosts, loadHost]);

  const addHistory = useCallback(async (host, message) => {
    try {
      await loadHost(host);
      const entry = { timestamp: Date.now(), message };
      const next = [entry, ...historyRef.current[host]].slice(0, HISTORY_LIMIT);
      historyRef.current[host] = next;
      setHistoryByHost((current) => ({ ...current, [host]: next }));
      const previousWrite = writesRef.current[host] || Promise.resolve();
      const write = previousWrite.catch(() => {}).then(() =>
        AsyncStorage.setItem(historyKey(host), JSON.stringify(next))
      );
      writesRef.current[host] = write;
      await write;
    } catch (error) {
      Alert.alert("Virhe", `${host}-laitteen lokin tallentaminen epäonnistui: ${error.message}`);
    }
  }, [loadHost]);

  return { historyByHost, addHistory };
}
