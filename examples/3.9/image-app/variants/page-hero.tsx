// file: examples/3.9/image-app/variants/page-hero.tsx
import Image from "next/image";

export default function Hero() {
  return (
    <div style={{ position: "relative", width: 480, height: 300 }}>
      <Image
        src="/products/tea-01.jpg"
        alt="hero"
        fill
        sizes="(max-width: 768px) 100vw, 480px"
        preload
      />
    </div>
  );
}
