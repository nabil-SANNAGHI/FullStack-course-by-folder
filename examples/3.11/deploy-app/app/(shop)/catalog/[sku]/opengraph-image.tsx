import { ImageResponse } from "next/og";
import { getProduct } from "../../../../src/products/getProduct";

export const alt = "Acme Orders product card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// An unknown SKU still gets an image of the SKU text; the page itself answers 200
// with noindex (Section 3.3.6).
export default async function Image({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params;
  const product = getProduct(sku);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 64,
          fontSize: 72,
          background: "#f4efe6",
        }}
      >
        <span>{product?.name ?? sku}</span>
        <span>Acme Orders</span>
      </div>
    ),
    size,
  );
}
