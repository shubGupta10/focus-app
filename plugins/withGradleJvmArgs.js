const { withGradleProperties } = require('@expo/config-plugins');

const JVM_ARGS = '-Xmx3072m -XX:MaxMetaspaceSize=1024m';

/**
 * Expo Config Plugin that raises Gradle's heap and Metaspace limits across
 * `npx expo prebuild --clean` and EAS builds so KSP/Kotlin compilation doesn't
 * hit `java.lang.OutOfMemoryError: Metaspace`.
 */
module.exports = function withGradleJvmArgs(config) {
  return withGradleProperties(config, (modConfig) => {
    const existing = modConfig.modResults.find(
      (item) => item.type === 'property' && item.key === 'org.gradle.jvmargs'
    );

    if (existing) {
      existing.value = JVM_ARGS;
    } else {
      modConfig.modResults.push({
        type: 'property',
        key: 'org.gradle.jvmargs',
        value: JVM_ARGS,
      });
    }

    return modConfig;
  });
};
