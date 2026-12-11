import { Component } from "react";
import { Text, TouchableOpacity, View } from "react-native";

export default class ErrorBoundary extends Component {
  state = { error: null, retryKey: 0 };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Sovellusvirhe:", error, info);
    try {
      this.props.onError?.(error, info);
    } catch (reportingError) {
      console.error("Virheraportointi epäonnistui:", reportingError);
    }
  }

  retry = () => {
    this.setState((state) => ({
      error: null,
      retryKey: state.retryKey + 1,
    }));
  };

  render() {
    if (!this.state.error) {
      return (
        <View key={this.state.retryKey} style={{ flex: 1 }}>
          {this.props.children}
        </View>
      );
    }

    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: this.props.c.bg }}>
        <Text style={{ color: this.props.c.text, fontSize: 18, fontWeight: "700", marginBottom: 8 }}>
          Sovellus kohtasi virheen
        </Text>
        <Text style={{ color: this.props.c.sub, textAlign: "center", marginBottom: 16 }}>
          {this.state.error?.message || "Tuntematon virhe"}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={this.retry}
          style={{ backgroundColor: this.props.c.card, borderColor: this.props.c.accent, borderWidth: 1, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 16 }}
        >
          <Text style={{ color: this.props.c.accent, fontWeight: "700" }}>Yritä uudelleen</Text>
        </TouchableOpacity>
      </View>
    );
  }
}
