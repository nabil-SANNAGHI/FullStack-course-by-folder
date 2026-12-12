// file: examples/3.9/meta-app/variants/og-image.tsx
import { ImageResponse } from "next/og";
import { getProduct } from "@/src/products";

export const alt = "Acme Orders product card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ sku: string }> };

export default async function Image({ params }: Props) {
  const { sku } = await params;
  const product = getProduct(sku);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 64,
          fontSize: 72,
          background: "#f4efe6",
        }}
      >
        <div style={{ display: "flex" }}>{product?.name ?? sku}</div>
        <div style={{ display: "flex", fontSize: 40 }}>Acme Orders</div>
      </div>
    ),
    size,
  );
}
