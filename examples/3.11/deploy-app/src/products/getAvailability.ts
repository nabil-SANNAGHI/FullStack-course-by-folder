export async function getAvailability(sku: string): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return sku === "tea-01" ? "in stock" : "made to order";
}
