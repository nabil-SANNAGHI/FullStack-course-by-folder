// file: examples/3.9/jsonld-demo.mts
import { jsonLdString } from "./meta-app/src/jsonLd.ts";

const data = { "@type": "Product", name: "Tea</script><b>x" };
console.log("JSON.stringify:", JSON.stringify(data));
console.log("jsonLdString:  ", jsonLdString(data));
console.log("parsed back:   ", JSON.parse(jsonLdString(data)).name);
