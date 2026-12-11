import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hasPermission } from "@/modules/identity/rbac";
import { getCurrentUser } from "@/modules/identity/session";
import { buildUserDataExport, toJsonSafe } from "@/modules/privacy/export";

export const dynamic = "force-dynamic";

/** For access and portability requests. Every export is recorded in the audit log. */
export async function GET(_req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const staff = await getCurrentUser();
  if (!staff || !hasPermission(staff.role, "compliance:manage"))
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { userId } = await params;
  const data = await buildUserDataExport(userId);
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.auditLog.create({
    data: { actorId: staff.id, action: "data_export.generated", entity: "User", entityId: userId },
  });
  return new NextResponse(toJsonSafe(data), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="data-export-${userId}.json"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
