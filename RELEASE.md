# Shipping Inkwell to TestFlight

nsh packages and uploads the app itself: no Xcode project and no EAS. iOS packaging still needs **macOS with Xcode installed**.

## One-time setup

1. **Install Xcode** from the App Store, then:
   ```sh
   sudo xcode-select -s /Applications/Xcode.app
   xcodebuild -downloadPlatform iOS        # simulator runtime
   nsh component add ios
   ```
2. **Try it in the simulator:** `nsh run . --target ios` (hot reload). For dark mode, run `xcrun simctl ui booted appearance dark`.
3. **Apple Developer Program** membership ($99/yr).
4. **Bundle ID:** `nsh.json` uses `com.ame.inkwell` (free signing). For the store, register the ID you want to keep under Certificates, Identifiers & Profiles and put it in `nsh.json` `"id"`. It can never change once the app is in the store.
5. **Distribution certificate:** create an *Apple Distribution* certificate and install it in your login keychain. Check it with:
   ```sh
   security find-identity -v -p codesigning
   ```
6. **Provisioning profile:** create an *App Store* profile for the bundle ID and save it as `AppStore.mobileprovision` (keep it out of git).
7. **App Store Connect:** create the app record, then put its numeric Apple ID in `nsh.json`:
   ```json
   "store": { "ios": { "appId": "1234567890", "betaGroups": ["Internal"] } }
   ```
8. **API key:** App Store Connect → Users and Access → Integrations → Team key (App Manager). Save the `.p8` as `~/.appstoreconnect/private_keys/AuthKey_<KEY_ID>.p8`. You can download it only once. Never commit it.
9. **App icon:** `icon.png` (1024×1024, no transparency) is already set in `nsh.json`. Regenerate it with `swift scripts/make-icon.swift icon.png`.

## Every release

```sh
# 1. bump "version" (user-facing) and/or "build" (must increase every upload) in nsh.json
nsh check && nsh test

# 2. package a signed IPA
nsh package . --target ios \
  --sign "Apple Distribution: Your Name (TEAMID)" \
  --profile AppStore.mobileprovision

# 3. (optional) verify the signature
unzip -q -o .nsh/out/Inkwell.ipa -d /tmp/inkwell-ipa
codesign --verify --strict --verbose=2 /tmp/inkwell-ipa/Payload/Inkwell.app

# 4. upload to TestFlight
export NSH_APP_STORE_ISSUER_ID=<issuer-id>
export NSH_APP_STORE_KEY_ID=<key-id>
nsh publish doctor ios                                   # read-only config check
nsh publish ios .nsh/out/Inkwell.ipa --testflight-only   # upload, wait for processing, add to beta groups
nsh publish status ios                                   # 0 live · 10 processing · 11 draft · 12 action needed
```

`ITSAppUsesNonExemptEncryption` is already `false` in `nsh.json`, so TestFlight skips the export-compliance question. Fill in privacy ("Data Not Collected": notes stay on the device) and age rating in App Store Connect once.

## CI (optional)

On a GitHub Actions `macos` runner, pin the nsh version and pass `--build ${{ github.run_number }}` to `nsh package`. Store the certificate (.p12), the profile and the .p8 as encrypted secrets.

## Run on your own iPhone without a paid account

Free "Personal Team" signing works for your own phone. The app expires after 7 days, and it can't go to TestFlight.

1. Sign in to Xcode with your Apple ID (Settings → Accounts), and turn on Developer Mode on the iPhone.
2. Once, let Xcode make a certificate and profile for the bundle ID in `nsh.json`: build any Xcode project for the phone with that bundle ID, your Personal Team and automatic signing, e.g.
   `xcodebuild -scheme MyApp -destination id=<UDID> -allowProvisioningUpdates -allowProvisioningDeviceRegistration DEVELOPMENT_TEAM=<team> PRODUCT_BUNDLE_IDENTIFIER=<id> build`
3. `scripts/install-device.sh` packages, installs and launches. Re-run it every 7 days.
4. First time only: on the iPhone, Settings → General → VPN & Device Management → trust your Apple ID.
