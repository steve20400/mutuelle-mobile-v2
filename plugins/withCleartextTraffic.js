// Expo config plugin: allow plain HTTP in the release APK.
//
// The production server is reached over HTTPS, but the demonstration computer serves the API
// over HTTP on the local Wi-Fi (http://192.168.x.x:8080). Android blocks such addresses in
// release builds unless the application declares android:usesCleartextTraffic.
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return modConfig;
  });
};
