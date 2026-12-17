// file: examples/3.10/variants/fetch-priority/ProductImage.tsx
import Image from "next/image";

type Props = { sku: string; name: string; hero?: boolean };

// Variant: no preload; the hero asks for high priority and eager loading instead.
export function ProductImage({ sku, name }: Props) {
  return (
    <div style={{ position: "relative", maxWidth: 480, aspectRatio: "8 / 5" }}>
      <Image
        src={`/products/${sku}.jpg`}
        alt={name}
        fill
        sizes="(max-width: 768px) 100vw, 480px"
        loading="eager"
        fetchPriority="high"
      />
    </div>
  );
}
