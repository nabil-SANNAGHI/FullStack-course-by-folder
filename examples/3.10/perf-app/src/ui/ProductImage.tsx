import Image from "next/image";

type Props = { sku: string; name: string; hero?: boolean };

// fill needs a positioned parent with a size; sizes says how wide the slot is.
export function ProductImage({ sku, name, hero = false }: Props) {
  return (
    <div style={{ position: "relative", maxWidth: 480, aspectRatio: "8 / 5" }}>
      <Image
        src={`/products/${sku}.jpg`}
        alt={name}
        fill
        sizes="(max-width: 768px) 100vw, 480px"
        preload={hero}
      />
    </div>
  );
}
