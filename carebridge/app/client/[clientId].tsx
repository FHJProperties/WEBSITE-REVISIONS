import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export default function ClientWorkspace() {
  const { clientId } = useLocalSearchParams<{ clientId: string }>();

  const [aboutSummary, setAboutSummary] = useState({
    preferredName: "—",
    calms: "—",
    agitates: "—",
    safety0: "—",
  });

  const storageKey = `aboutMe:${String(clientId ?? "unknown")}`;

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      (async () => {
        try {
          const raw = await AsyncStorage.getItem(storageKey);
          if (!raw) return;

          const parsed = JSON.parse(raw);
          if (!isActive) return;

          setAboutSummary({
            preferredName: parsed.preferredName ?? "—",
            calms: parsed.calms ?? "—",
            agitates: parsed.agitates ?? "—",
            safety0: Array.isArray(parsed.safety) ? (parsed.safety[0] ?? "—") : "—",
          });
        } catch {
          // ignore
        }
      })();

      return () => {
        isActive = false;
      };
    }, [storageKey])
  );

  const TAGS = useMemo(
    () => [
      { key: "calm", label: "Calm" },
      { key: "confused", label: "Confused" },
      { key: "anxious", label: "Anxious" },
      { key: "agitated", label: "Agitated" },
      { key: "sleep", label: "Sleep" },
      { key: "meals", label: "Meals" },
      { key: "meds", label: "Medication" },
      { key: "bathroom", label: "Bathroom" },
      { key: "mobility", label: "Mobility" },
      { key: "incident", label: "Incident" },
      { key: "fall", label: "Fall" },
      { key: "wandering", label: "Wandering" },
      { key: "lethargic", label: "Lethargic" },
    ],
    []
  );

  type LogEntry = {
    id: string;
    createdAt: string;
    author: string;
    text: string;
    tags: string[];
  };

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [text, setText] = useState("");

  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: "1",
      createdAt: "10:15 AM",
      author: "Sarah (Caregiver)",
      text: "MJ was anxious after lunch, calmed with music and reassurance.",
      tags: ["anxious", "meals", "calm"],
    },
    {
      id: "2",
      createdAt: "7:40 AM",
      author: "Joanne (Owner)",
      text: "Slept through the night. Needed help standing this morning.",
      tags: ["sleep", "mobility"],
    },
  ]);

  function toggleTag(key: string) {
    setSelectedTags((prev) => (prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]));
  }

  function addLog() {
    const trimmed = text.trim();
    if (!trimmed) return;

    const entry: LogEntry = {
      id: String(Date.now()),
      createdAt: new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
      author: "You",
      text: trimmed,
      tags: selectedTags,
    };

    setLogs((prev) => [entry, ...prev]);
    setText("");
    setSelectedTags([]);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Client Workspace</Text>
      <Text style={styles.subtitle}>Client ID: {String(clientId ?? "")}</Text>

      {/* ABOUT ME SUMMARY CARD (icons + text) */}
      <Pressable
        style={styles.aboutCard}
        onPress={() =>
          router.push({
            pathname: "/client/about",
            params: { clientId: String(clientId ?? "") },
          })
        }
      >
        <Text style={styles.aboutTitle}>About Me</Text>
        <Text style={styles.aboutItem}>👤 Prefers: {aboutSummary.preferredName}</Text>
        <View style={styles.aboutRow}>
          <Text style={styles.aboutItem}>⚠️ {aboutSummary.safety0}</Text>
        </View>

        <View style={styles.aboutRow}>
          <Text style={styles.aboutItem}>🧘 Calms: {aboutSummary.calms}</Text>
          <Text style={styles.aboutItem}>🚫 Agitates: {aboutSummary.agitates}</Text>
        </View>

        <Text style={styles.aboutHint}>Tap to view full profile</Text>
      </Pressable>

      {/* LOGS */}
      <Text style={styles.sectionHeader}>Logs</Text>

      <FlatList
        style={{ flex: 1 }}
        data={logs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.logCard}>
            <Text style={styles.logMeta}>
              {item.createdAt} • {item.author}
            </Text>
            <Text style={styles.logText}>{item.text}</Text>

            {item.tags.length > 0 && (
              <View style={styles.tagsRow}>
                {item.tags.map((t) => (
                  <View key={t} style={styles.tagPill}>
                    <Text style={styles.tagPillText}>{TAGS.find((x) => x.key === t)?.label ?? t}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      />

      {/* COMPOSER */}
      <View style={styles.composer}>
        <View style={styles.chipsRow}>
          {TAGS.slice(0, 8).map((tag) => {
            const active = selectedTags.includes(tag.key);
            return (
              <Pressable key={tag.key} style={[styles.chip, active && styles.chipActive]} onPress={() => toggleTag(tag.key)}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{tag.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput style={styles.input} value={text} onChangeText={setText} placeholder="Log what happened…" placeholderTextColor="rgba(255,255,255,0.6)" multiline />

        <View style={styles.actionsRow}>
          <Pressable
            style={styles.voiceButton}
            onPress={() => {
              Alert.alert(
                "Voice-to-text",
                Platform.OS === "web" ? "We’ll enable browser voice dictation next." : "For now, use your phone keyboard microphone dictation. Real in-app voice is next."
              );
            }}
          >
            <Text style={styles.voiceText}>🎙️ Voice</Text>
          </Pressable>

          <Pressable style={styles.saveButton} onPress={addLog}>
            <Text style={styles.saveText}>Save Log</Text>
          </Pressable>
        </View>
      </View>

      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>Back to My Clients</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#0B0B0B" },
  title: { marginTop: 14, fontSize: 28, fontWeight: "700", color: "#fff" },
  subtitle: { marginTop: 6, color: "rgba(255,255,255,0.78)" },

  list: { paddingBottom: 14, gap: 10 },

  sectionHeader: {
    marginTop: 14,
    marginBottom: 8,
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },

  aboutCard: {
    marginTop: 14,
    borderRadius: 18,
    padding: 16,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    gap: 8,
  },
  aboutTitle: { fontSize: 16, fontWeight: "700", color: "#fff" },
  aboutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  aboutItem: { color: "rgba(255,255,255,0.9)" },
  aboutHint: { marginTop: 6, fontSize: 12, color: "rgba(255,255,255,0.65)" },

  logCard: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    marginBottom: 10,
    gap: 8,
  },
  logMeta: { fontSize: 12, color: "rgba(255,255,255,0.7)" },
  logText: { fontSize: 15, lineHeight: 22, color: "rgba(255,255,255,0.95)" },

  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tagPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  tagPillText: { fontSize: 12, color: "rgba(255,255,255,0.9)" },

  composer: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    marginTop: 8,
    gap: 10,
  },

  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  chipActive: { backgroundColor: "rgba(255,255,255,0.20)" },
  chipText: { fontSize: 12, color: "rgba(255,255,255,0.85)" },
  chipTextActive: { color: "#fff", fontWeight: "700" },

  input: {
    minHeight: 70,
    borderRadius: 14,
    padding: 12,
    backgroundColor: "rgba(0,0,0,0.35)",
    color: "#fff",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },

  actionsRow: { flexDirection: "row", gap: 10 },
  voiceButton: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  voiceText: { color: "rgba(255,255,255,0.92)", fontWeight: "700" },

  saveButton: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.75)",
  },
  saveText: { color: "#fff", fontWeight: "700" },

  back: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  backText: { color: "rgba(255,255,255,0.92)", fontSize: 14, fontWeight: "600" },
});
