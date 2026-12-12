// file: examples/3.9/image-app/variants/page-variants.tsx
import Image from "next/image";

const box = { position: "relative", width: 300, height: 188 } as const;

export default function Variants() {
  return (
    <main>
      <div style={box}>
        <Image src="/products/tea-01.jpg" alt="a-fill" fill />
      </div>
      <div style={box}>
        <Image src="/products/tea-01.jpg" alt="b-fill-sizes" fill sizes="480px" />
      </div>
      <Image src="/products/tea-01.jpg" alt="c-width-height" width={300} height={188} />
    </main>
  );
}
