export async function getCartCount(): Promise<number> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return 2;
}
