import { getPrisma } from "@/lib/db/prisma";
import type { MockShipmentRecord, MockShipmentStore } from "./mock";

/** Keeps the mock courier's bookings in the MockCourierShipment table. */
export class PrismaShipmentStore implements MockShipmentStore {
  async save(record: MockShipmentRecord): Promise<void> {
    await getPrisma().mockCourierShipment.create({
      data: {
        awb: record.awb,
        orderNumber: record.orderNumber,
        toName: record.to.name,
        toPhone: record.to.phone,
        toLines: record.to.lines,
        toPincode: record.to.pincode,
        weightGrams: record.weightGrams,
        codAmount: record.codAmount,
        createdAt: record.createdAt,
      },
    });
  }

  async find(awb: string): Promise<MockShipmentRecord | null> {
    const row = await getPrisma().mockCourierShipment.findUnique({ where: { awb } });
    if (!row) return null;
    return {
      awb: row.awb,
      orderNumber: row.orderNumber,
      to: { name: row.toName, phone: row.toPhone, lines: row.toLines, pincode: row.toPincode },
      weightGrams: row.weightGrams,
      codAmount: row.codAmount,
      createdAt: row.createdAt,
    };
  }
}
