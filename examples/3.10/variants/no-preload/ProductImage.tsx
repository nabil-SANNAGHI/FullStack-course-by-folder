// file: examples/3.10/variants/no-preload/ProductImage.tsx
import Image from "next/image";

type Props = { sku: string; name: string; hero?: boolean };

// Variant: the hero is no longer preloaded (the prop is accepted and ignored).
export function ProductImage({ sku, name }: Props) {
  return (
    <div style={{ position: "relative", maxWidth: 480, aspectRatio: "8 / 5" }}>
      <Image
        src={`/products/${sku}.jpg`}
        alt={name}
        fill
        sizes="(max-width: 768px) 100vw, 480px"
        preload={false}
      />
    </div>
  );
}
