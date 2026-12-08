import { useState } from "react";
import { Platform, TextInput, TouchableOpacity, View } from "react-native";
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
    if (e.name === "AbortError") throw new Error(`${method}: laite ei vastaa`);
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

async function deployScript(host, { name, code }, onProgress) {
  const { scripts } = await rpc(host, "Script.List");
  let id = scripts.find((s) => s.name === name)?.id;

  if (id === undefined) {
    ({ id } = await rpc(host, "Script.Create", { name }));
  } else {
    await rpc(host, "Script.Stop", { id });
  }

  await rpc(host, "Script.SetConfig", { id, config: { enable: false } });

  const parts = chunks(code);
  for (let i = 0; i < parts.length; i++) {
    onProgress(`Ladataan ${i + 1}/${parts.length}…`);
    await rpc(host, "Script.PutCode", { id, code: parts[i], append: i > 0 });
  }

  onProgress("Käynnistetään…");
  await rpc(host, "Script.Start", { id });

  await new Promise((resolve) => setTimeout(resolve, 1500));
  const status = await rpc(host, "Script.GetStatus", { id });
  if (!status.running || status.errors?.length) {
    const reason = [...(status.errors || []), status.error_msg].filter(Boolean).join(", ");
    throw new Error(`Skripti kaatui${reason ? `: ${reason}` : ""}`);
  }

  await rpc(host, "Script.SetConfig", { id, config: { enable: true } });
}

export function ScriptInstaller({ c, host }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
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
      await deployScript(host, { name: name.trim(), code }, setMessage);
      setMessage("Asennettu ja käynnissä");
    } catch (e) {
      setFailed(true);
      setMessage(e.message);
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
        maxcharacther="500"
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
        <Txt c={c} color="#FFF" bold>{busy ? "Asennetaan" : "Asenna skripti"}</Txt>
      </TouchableOpacity>
      {!!message && <Txt c={c} sub color={failed ? "#DC2626" : undefined}>{message}</Txt>}
    </View>
  );
}