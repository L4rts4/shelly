import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEVICE_NAME_KEY } from "../constants/shelly";

export function useDeviceNames() {
  const [nameOverrides, setNameOverrides] = useState({});
  const [editingHost, setEditingHost] = useState(null);
  const [nameDraft, setNameDraft] = useState("");
  const nameOverridesRef = useRef({});
  const nameTapRef = useRef({});
  const savingNameRef = useRef(false);

  // haetaan tallennetut laitenimet
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(DEVICE_NAME_KEY)
      .then((savedNames) => {
        if (!savedNames) return;
        const parsed = JSON.parse(savedNames);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
          Object.values(parsed).some((name) => typeof name !== "string")) {
          throw new Error("Tallennettu nimilista on virheellinen");
        }
        if (active) {
          nameOverridesRef.current = parsed;
          setNameOverrides(parsed);
        }
      })
      .catch((error) => {
        if (active) Alert.alert("Virhe", `Tallennetut nimet eivät latautuneet: ${error.message}`);
      });
    return () => {
      active = false;
    };
  }, []);

  // tuplanapautus avaa nimen muokkauksen
  function onDeviceNamePress(event, device, index, setOpen) {
    event.stopPropagation();
    const now = event.nativeEvent.timestamp;
    const previousTap = nameTapRef.current[device.host];
    if (previousTap && now - previousTap < 350) {
      delete nameTapRef.current[device.host];
      setNameDraft(nameOverridesRef.current[device.host] ?? device.name);
      setEditingHost(device.host);
      return;
    }

    nameTapRef.current[device.host] = now;
    setOpen((current) => current === index ? null : index);
  }

  // tallennetaan laitteen uusi nimi
  async function saveName(host, originalName) {
    if (savingNameRef.current) return;
    const name = nameDraft.trim();
    if (!name) {
      Alert.alert("Virhe", "Nimi ei voi olla tyhjä");
      return;
    }

    const currentName = nameOverridesRef.current[host] ?? originalName;
    if (name === currentName) {
      setEditingHost(null);
      return;
    }

    const updatedNames = { ...nameOverridesRef.current, [host]: name };
    savingNameRef.current = true;
    try {
      await AsyncStorage.setItem(DEVICE_NAME_KEY, JSON.stringify(updatedNames));
      nameOverridesRef.current = updatedNames;
      setNameOverrides(updatedNames);
      setEditingHost(null);
    } catch (error) {
      Alert.alert("Virhe", `Nimen tallentaminen epäonnistui: ${error.message}`);
    } finally {
      savingNameRef.current = false;
    }
  }

  return {
    nameOverrides,
    editingHost,
    nameDraft,
    setNameDraft,
    onDeviceNamePress,
    saveName,
  };
}
