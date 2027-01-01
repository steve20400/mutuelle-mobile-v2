// Expo config plugin: hide app content in Android 13+ Recents thumbnails.
//
// Android snapshots the screen when leaving the app to build the Recents preview.
// On Android 13+ (API 33 / TIRAMISU), setRecentsScreenshotEnabled(false) replaces
// that preview with a blank themed screen while keeping regular screenshots enabled.
const { withMainActivity } = require('expo/config-plugins');

const IMPORT_BUILD = 'import android.os.Build';
const KOTLIN_SNIPPET = `    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      setRecentsScreenshotEnabled(false)
    }`;
const JAVA_SNIPPET = `    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      setRecentsScreenshotEnabled(false);
    }`;

function addBuildImport(contents, isKotlin) {
  if (contents.includes(IMPORT_BUILD)) return contents;
  const importLine = isKotlin ? IMPORT_BUILD : `${IMPORT_BUILD};`;
  const packageMatch = contents.match(/^package[^\n]*\n/m);
  if (packageMatch) {
    const insertAt = packageMatch.index + packageMatch[0].length;
    return `${contents.slice(0, insertAt)}\n${importLine}\n${contents.slice(insertAt)}`;
  }
  return `${importLine}\n${contents}`;
}

module.exports = function withRecentsProtection(config) {
  return withMainActivity(config, (modConfig) => {
    const { language } = modConfig.modResults;
    const isKotlin = language === 'kt';
    let contents = modConfig.modResults.contents;

    if (contents.includes('setRecentsScreenshotEnabled(false)')) {
      return modConfig;
    }

    contents = addBuildImport(contents, isKotlin);

    const snippet = isKotlin ? KOTLIN_SNIPPET : JAVA_SNIPPET;
    const superOnCreatePattern = /(super\.onCreate\([^)]*\);?)/;

    if (superOnCreatePattern.test(contents)) {
      contents = contents.replace(superOnCreatePattern, `$1\n${snippet}`);
    } else if (isKotlin) {
      const classBodyPattern = /(class MainActivity[^{]*\{)/;
      if (classBodyPattern.test(contents)) {
        contents = contents.replace(
          classBodyPattern,
          `$1\n  override fun onCreate(savedInstanceState: android.os.Bundle?) {\n    super.onCreate(null)\n${snippet}\n  }\n`,
        );
      }
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
};

