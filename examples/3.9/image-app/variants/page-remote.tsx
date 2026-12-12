// file: examples/3.9/image-app/variants/page-remote.tsx
import Image from "next/image";

export default function Remote() {
  return (
    <Image src="https://images.example.com/tea.jpg" alt="remote" width={300}
      height={200} />
  );
}
