// file: examples/1.1/tenant-defaults.mts
interface Settings {
  currency: string;
  readonly channels: string[];
}

const defaultSettings: Settings = { currency: "EUR", channels: ["email"] };

function sharedSettingsFor(tenantId: string): Settings {
  console.log(`settings for ${tenantId}`);
  return defaultSettings; // the reference to the one defaults object
}

function copiedSettingsFor(tenantId: string): Settings {
  console.log(`settings for ${tenantId}`);
  return { ...defaultSettings }; // a new outer object
}

// Bug: one tenant edits "its" settings.
const acme = sharedSettingsFor("acme-demo");
acme.currency = "USD";
console.log("globex sees", sharedSettingsFor("globex").currency);
acme.currency = "EUR"; // undo, so the fix starts from clean defaults

// Fix: a spread copy per tenant.
const fixed = copiedSettingsFor("acme-demo");
fixed.currency = "USD";
console.log("defaults keep", defaultSettings.currency);

// Limit: the copy still shares the nested array.
fixed.channels.push("sms");
console.log("default channels", defaultSettings.channels);
