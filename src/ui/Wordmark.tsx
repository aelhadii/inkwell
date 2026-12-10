// The Inkwell wordmark: the app's name in OpenMono Bold (Anomaly's typeface,
// SIL OFL 1.1 — see assets/fonts/OpenMono-OFL.txt), with a small ember caret
// like a cursor waiting to write.
import { Text, View } from "nsh";
import OpenMono from "../../assets/fonts/OpenMono-Bold.woff2";

export function Wordmark(props: { size?: number }) {
  return (
    <View
      class="flex-row items-center gap-1"
      accessible
      role="header"
      accessibilityLabel="Inkwell"
      testID="wordmark"
    >
      <Text
        class="text-ink"
        style={{ fontFamily: OpenMono, fontWeight: "700", fontSize: props.size ?? 22, letterSpacing: -0.5 }}
      >
        Inkwell
      </Text>
      <View class="bg-ember rounded-sm" style={{ width: 3, height: (props.size ?? 22) * 0.9 }} />
    </View>
  );
}
