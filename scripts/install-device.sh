#!/bin/sh
# Package Inkwell and install it on a connected iPhone with free (Personal Team) signing.
# Re-run every 7 days: free provisioning profiles expire. Notes survive reinstalls.
# The profile comes from Xcode (see README "Run on your iPhone"); this script finds it.
set -eu
export PATH="$HOME/.local/bin:$PATH"
cd "$(dirname "$0")/.."

BUNDLE_ID=$(plutil -extract id raw nsh.json)
IDENTITY=$(security find-identity -v -p codesigning | sed -n 's/.*"\(Apple Development: [^"]*\)".*/\1/p' | head -1)
[ -n "$IDENTITY" ] || { echo "No 'Apple Development' certificate. Build once for the phone in Xcode first." >&2; exit 1; }

PROFILE=""
for f in "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles/"*.mobileprovision; do
  [ -f "$f" ] || continue
  app=$(security cms -D -i "$f" 2>/dev/null | plutil -extract Entitlements.application-identifier raw - 2>/dev/null || true)
  case "$app" in *."$BUNDLE_ID") PROFILE="$f" ;; esac
done
[ -n "$PROFILE" ] || { echo "No provisioning profile for $BUNDLE_ID." >&2; exit 1; }

DEVICE=${1:-$(xcrun devicectl list devices 2>/dev/null | awk '/physical/ && /connected/ {for (i=1;i<=NF;i++) if ($i ~ /^[0-9A-F]{8}-[0-9A-F]{16}$/) {print $i; exit}}')}
[ -n "$DEVICE" ] || { echo "No iPhone connected (plug it in, unlock it, Developer Mode on)." >&2; exit 1; }

echo "→ $BUNDLE_ID, signed by $IDENTITY, installing on $DEVICE"
nsh package . --target ios --sign "$IDENTITY" --profile "$PROFILE"
xcrun devicectl device install app --device "$DEVICE" .nsh/out/Inkwell.ipa
xcrun devicectl device process launch --device "$DEVICE" "$BUNDLE_ID" || echo "Installed. If it won't open: Settings → General → VPN & Device Management → trust your Apple ID."
