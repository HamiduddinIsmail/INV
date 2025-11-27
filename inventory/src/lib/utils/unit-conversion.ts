/**
 * Convert quantity from one unit to another for a product
 * @param productId - Product ID
 * @param fromUnit - Source unit
 * @param toUnit - Target unit
 * @param quantity - Quantity to convert
 * @returns Promise with converted quantity
 */
export async function convertProductUnit(
  productId: string,
  fromUnit: string,
  toUnit: string,
  quantity: number,
): Promise<number> {
  if (fromUnit === toUnit) {
    return quantity;
  }

  const response = await fetch(`/api/products/${productId}/convert`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      from_unit: fromUnit,
      to_unit: toUnit,
      quantity,
    }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Conversion failed");
  }

  const { converted_quantity } = await response.json();
  return converted_quantity;
}

/**
 * Format unit conversion display
 * @param unit - Unit name
 * @param baseEquivalent - How many base units this unit equals
 * @param baseUnit - Base unit name
 * @returns Formatted string like "1 carton = 12 pcs"
 */
export function formatConversion(unit: string, baseEquivalent: number, baseUnit: string): string {
  return `1 ${unit} = ${baseEquivalent} ${baseUnit}`;
}

