// file: examples/3.9/i18n-app/intl-demo.mts
const price = 1234567.891;
const when = new Date("2026-03-08T15:30:00Z");
console.log("node", process.version, "icu", process.versions.icu, "cldr", process.versions.cldr);
for (const locale of ["en-US", "ja-JP"]) {
  const number = new Intl.NumberFormat(locale).format(price);
  const jpy = new Intl.NumberFormat(locale, { style: "currency", currency: "JPY" });
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Tokyo",
  });
  console.log(locale, "|", number, "|", jpy.format(1200), "|", date.format(when));
}
console.log(Intl.NumberFormat.supportedLocalesOf(["ja-JP", "xx-YY"]));
