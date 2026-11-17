const { withDangerousMod, withProjectBuildGradle } = require("expo/config-plugins");
const fs = require("fs/promises");
const path = require("path");

const rule = `
// Stripe's optional push provisioning pulls a private Google SDK into AGP 9 release lint.
subprojects { p ->
    if (p.name == "stripe_stripe-react-native") {
        p.dependencies.components.withModule("com.stripe:stripe-android-issuing-push-provisioning") { details ->
            details.allVariants {
                withDependencies { deps ->
                    deps.removeAll { it.group == "com.google.android.gms" && it.name == "play-services-tapandpay" }
                }
            }
        }
    }
}
`;

module.exports = function withStripeAndroidLintFix(config) {
  config = withProjectBuildGradle(config, (config) => {
    if (!config.modResults.contents.includes(rule.trim())) {
      config.modResults.contents += rule;
    }
    return config;
  });
  return withDangerousMod(config, ["android", async (config) => {
    const file = path.join(config.modRequest.platformProjectRoot, "app", "proguard-rules.pro");
    const contents = await fs.readFile(file, "utf8");
    const stripeRule = "-dontwarn com.stripe.android.pushProvisioning.**";
    if (!contents.includes(stripeRule)) {
      await fs.writeFile(file, `${contents.trimEnd()}\n\n# Stripe Issuing push provisioning is optional.\n${stripeRule}\n`);
    }
    return config;
  }]);
};
