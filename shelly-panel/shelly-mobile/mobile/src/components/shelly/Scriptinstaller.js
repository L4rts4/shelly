import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Txt } from "./Txt";

async function rpc(host, method, params = {}, timeoutMs = 10000) {
  const base = host.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`http://${base}/rpc/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    const text = await res.text();
    const data = await Promise.resolve(text).then(JSON.parse).catch(() => null);
    if (!res.ok || (data && data.code !== undefined && data.message)) {
      throw new Error(`${method}: ${data?.message || text || `HTTP ${res.status}`}`);
    }
    return data;
  } catch (e) {
    if (e.name === "AbortError") throw new Error(`${method}: laite ei vastaa`, { cause: e });
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function chunks(code, size = 512) {
  const chars = Array.from(code);
  const out = [];
  for (let i = 0; i < chars.length; i += size) {
    out.push(chars.slice(i, i + size).join(""));
  }
  return out;
}

function utf8Length(value) {
  let length = 0;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x80) length += 1;
    else if (code < 0x800) length += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      length += 4;
      i++;
    } else length += 3;
  }
  return length;
}

async function getScriptCode(host, id) {
  let offset = 0;
  let previousLeft = Infinity;
  let code = "";

  while (true) {
    const result = await rpc(host, "Script.GetCode", offset ? { id, offset } : { id });
    if (typeof result.data !== "string" || typeof result.left !== "number" || result.left < 0) {
      throw new Error("Laite palautti virheellistä skriptikoodia");
    }
    if (result.left > 0 && (result.left >= previousLeft || !result.data)) {
      throw new Error("Skriptikoodin lataus ei edennyt");
    }

    code += result.data;
    offset += utf8Length(result.data);
    if (result.left === 0) return code;
    previousLeft = result.left;
  }
}

async function deployScript(host, { name, code, scriptId, enabledOnBoot, wasRunning }, onProgress) {
  const isEditing = scriptId !== undefined;
  let id = scriptId;

  if (!isEditing) {
    const { scripts } = await rpc(host, "Script.List");
    id = scripts.find((script) => script.name === name)?.id;
  }

  if (id === undefined) {
    ({ id } = await rpc(host, "Script.Create", { name }));
  } else {
    await rpc(host, "Script.Stop", { id });
  }

  const shouldRun = !isEditing || wasRunning;
  const shouldEnableOnBoot = isEditing ? enabledOnBoot === true : true;
  await rpc(host, "Script.SetConfig", { id, config: { name, enable: false } });

  const parts = chunks(code);
  for (let i = 0; i < parts.length; i++) {
    onProgress(`Ladataan ${i + 1}/${parts.length}…`);
    await rpc(host, "Script.PutCode", { id, code: parts[i], append: i > 0 });
  }

  if (shouldRun) {
    onProgress("Käynnistetään…");
    await rpc(host, "Script.Start", { id });

    await new Promise((resolve) => setTimeout(resolve, 1500));
    const status = await rpc(host, "Script.GetStatus", { id });
    if (!status.running || status.errors?.length) {
      const reason = [...(status.errors || []), status.error_msg].filter(Boolean).join(", ");
      throw new Error(`Skripti kaatui${reason ? `: ${reason}` : ""}`);
    }
  }

  await rpc(host, "Script.SetConfig", { id, config: { name, enable: shouldEnableOnBoot } });
}

export function ScriptInstaller({ c, host, onLog, script, onSaved }) {
  const [name, setName] = useState(script?.name ?? "");
  const [code, setCode] = useState(script?.code ?? "");
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const ready = !!name.trim() && !!code.trim() && !busy;
  const input = { borderWidth: 1, borderColor: c.border, borderRadius: 8, padding: 10, color: c.text, marginBottom: 8 };

  async function install() {
    setBusy(true);
    setFailed(false);
    setMessage("Yhdistetään");
    try {
      await deployScript(host, {
        name: name.trim(),
        code,
        scriptId: script?.id,
        enabledOnBoot: script?.enable,
        wasRunning: script?.running,
      }, setMessage);
      setMessage(script ? "Muutokset tallennettu" : "Asennettu ja käynnissä");
      onLog?.(`Skripti "${name.trim()}" ${script ? "muokattu" : "asennettu"}`);
      onSaved?.();
    } catch (e) {
      setFailed(true);
      setMessage(e.message);
      onLog?.(`Skriptin asennus epäonnistui: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ marginTop: 12 }}>
      <TextInput
        value={name}
        onChangeText={setName}
        editable={!busy}
        placeholder="Skriptin nimi"
        placeholderTextColor={c.sub}
        style={input}
      />
      <TextInput
        value={code}
        onChangeText={setCode}
        editable={!busy}
        placeholder='print("hei");'
        placeholderTextColor={c.sub}
        multiline
        maxLength={script ? undefined : 500}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        style={[input, { minHeight: 160, textAlignVertical: "top", fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" }]}
      />
      <TouchableOpacity
        style={{ backgroundColor: c.accent, padding: 12, borderRadius: 8, alignItems: "center", opacity: ready ? 1 : 0.5 }}
        onPress={install}
        disabled={!ready}
      >
        <Txt c={c} color="#FFF" bold>
          {busy ? "Tallennetaan" : script ? "Tallenna muutokset" : "Asenna skripti"}
        </Txt>
      </TouchableOpacity>
      {!!message && <Txt c={c} sub color={failed ? "#DC2626" : undefined}>{message}</Txt>}
    </View>
  );
}

export function CurrentScripts({ c, host, onEditScript }) {
  const [scripts, setScripts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [menuId, setMenuId] = useState(null);
  const [loadingScriptId, setLoadingScriptId] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let active = true;

    rpc(host, "Script.List")
      .then((result) => {
        if (!Array.isArray(result?.scripts)) {
          throw new Error("Laite palautti virheellisen skriptilistan");
        }
        if (active) setScripts(result.scripts);
      })
      .catch((reason) => {
        if (active) setError(reason.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [host, reload]);

  function refreshScripts() {
    setLoading(true);
    setError("");
    setReload((current) => current + 1);
  }

  async function editScript(script) {
    setMenuId(null);
    setActionError("");
    setLoadingScriptId(script.id);
    try {
      const code = await getScriptCode(host, script.id);
      onEditScript({ ...script, code }, refreshScripts);
    } catch (reason) {
      setActionError(`Skriptin lataaminen muokkausta varten epäonnistui: ${reason.message}`);
    } finally {
      setLoadingScriptId(null);
    }
  }

  async function removeScript(script) {
    setMenuId(null);
    setActionError("");
    try {
      if (script.running) await rpc(host, "Script.Stop", { id: script.id });
      await rpc(host, "Script.Delete", { id: script.id });
      setScripts((current) => current.filter((item) => item.id !== script.id));
    } catch (reason) {
      let message = reason.message;
      if (script.running) {
        try {
          await rpc(host, "Script.Start", { id: script.id });
        } catch (restartError) {
          message = `${message}. Skriptin uudelleenkäynnistys epäonnistui: ${restartError.message}`;
        }
      }
      setActionError(`Skriptin poistaminen epäonnistui: ${message}`);
    }
  }

  function confirmRemoveScript(script) {
    Alert.alert("Poista skripti", `Haluatko poistaa skriptin "${script.name}"?`, [
      { text: "Peruuta", style: "cancel" },
      { text: "Poista", style: "destructive", onPress: () => removeScript(script) },
    ]);
  }

  return (
    <View style={{ position: "relative" }}>
      <TouchableOpacity
        onPress={refreshScripts}
        disabled={loading}
        style={{ alignSelf: "flex-start", paddingVertical: 8, opacity: loading ? 0.5 : 1 }}
      >
        <Txt c={c}>{loading ? "Päivitetään…" : "Päivitä"}</Txt>
      </TouchableOpacity>
      {loading && scripts.length === 0 && <Txt c={c} sub>Haetaan skriptejä…</Txt>}
      {!!error && <Txt c={c} color="#DC2626">{error}</Txt>}
      {!!actionError && <Txt c={c} color="#DC2626">{actionError}</Txt>}
      {!loading && !error && scripts.length === 0 && <Txt c={c} sub>Ei asennettuja skriptejä.</Txt>}
      {scripts.map((script) => (
        <View
          key={script.id}
          style={{
            position: "relative",
            zIndex: menuId === script.id ? 2 : 0,
            elevation: menuId === script.id ? 2 : 0,
            borderTopWidth: 1,
            borderTopColor: c.border,
            paddingVertical: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Txt c={c} bold>{script.name}</Txt>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${script.name} toiminnot`}
              onPress={() => setMenuId(menuId === script.id ? null : script.id)}
              style={{ paddingHorizontal: 8, paddingVertical: 2 }}
            >
              <Text style={{ color: c.sub, fontSize: 22, lineHeight: 24 }}>⋯</Text>
            </TouchableOpacity>
          </View>
          {menuId === script.id && (
            <View style={{
              position: "absolute",
              top: 34,
              right: 0,
              zIndex: 3,
              elevation: 4,
              width: 140,
              borderWidth: 1,
              borderColor: c.border,
              borderRadius: 10,
              backgroundColor: c.card,
              paddingHorizontal: 12,
            }}>
              <TouchableOpacity onPress={() => editScript(script)} disabled={loadingScriptId !== null} style={{ paddingVertical: 8 }}>
                <Txt c={c}>{loadingScriptId === script.id ? "Ladataan…" : "Muokkaa"}</Txt>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => confirmRemoveScript(script)} disabled={loadingScriptId !== null} style={{ paddingVertical: 8 }}>
                <Txt c={c}>Poista</Txt>
              </TouchableOpacity>
            </View>
          )}
          {loadingScriptId === script.id && <Txt c={c} sub>Ladataan skriptiä muokkausta varten…</Txt>}
          <Txt c={c} sub>Käynnistyy laitteen käynnistyessä: {script.enable ? "Kyllä" : "Ei"}</Txt>
          <Txt c={c} sub>Suoritustila: {script.running ? "Käynnissä" : "Pysäytetty"}</Txt>
        </View>
      ))}
      {menuId !== null && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sulje skriptin valikko"
          onPress={() => setMenuId(null)}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 1, elevation: 1 }}
        />
      )}
            onSendBrightness={(value) => {
              sendBrightness(device, value);
              addHistory(device.host, `Kirkkaus: ${Math.round(value)} %`);
            }}
            history={historyByHost[device.host] ?? []}
            onLog={(message) => addHistory(device.host, message)}    </View>
  );
}