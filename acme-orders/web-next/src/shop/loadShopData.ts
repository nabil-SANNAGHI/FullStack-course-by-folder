import { listProducts } from "../products/listProducts";
import { getCartCount } from "../products/getCartCount";

export async function loadShopData() {
  const [products, cartCount] = await Promise.all([
    listProducts(),
    getCartCount(),
  ]);
  return { products, cartCount };
}
