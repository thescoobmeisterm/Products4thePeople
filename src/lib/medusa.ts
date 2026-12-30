

export type MedusaConnection = {
  baseUrl: string;
  apiKey: string;
};

export type MedusaProduct = {
  id: string;
  title: string;
  status?: string;
  subtitle?: string | null;
  description?: string | null;
  handle?: string | null;
  metadata?: Record<string, unknown> | null;
  images?: Array<{ url?: string | null }> | null;
  variants?: Array<{
    inventory_quantity?: number | null;
    prices?: Array<{ amount?: number | null }> | null;
  }>;
};

export type MedusaOrder = {
  id: string;
  email?: string | null;
  status?: string | null;
  display_id?: number | null;
  created_at?: string | null;
  total?: number | null;
  subtotal?: number | null;
  currency_code?: string | null;
  shipping_address?: {
    first_name?: string | null;
    last_name?: string | null;
    address_1?: string | null;
    city?: string | null;
    province?: string | null;
    postal_code?: string | null;
  } | null;
  items?: Array<{
    id?: string | null;
    title?: string | null;
    quantity?: number | null;
    unit_price?: number | null;
  }> | null;
};

type MedusaProductListResponse = {
  products: MedusaProduct[];
  count: number;
};

type MedusaOrderListResponse = {
  orders: MedusaOrder[];
  count: number;
};

const apiBase=(import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/,"");
async function medusaFetch<T>(path:string):Promise<T>{
  const response=await fetch(apiBase+"/medusa/"+path,{credentials:"include",cache:"no-store"});
  if(!response.ok) {
    const error=await response.json().catch(()=>null);
    throw new Error(error?.error || `Medusa request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}
export async function listMedusaProducts(_connection: MedusaConnection) {
  return medusaFetch<MedusaProductListResponse>("products");
}
export async function listMedusaOrders(_connection: MedusaConnection) {
  return medusaFetch<MedusaOrderListResponse>("orders");
}
export async function testMedusaConnection(_connection: MedusaConnection) {
  return medusaFetch<{ok:boolean}>("health");
}
