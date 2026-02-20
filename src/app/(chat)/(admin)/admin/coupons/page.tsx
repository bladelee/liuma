import { requireAdminPermission } from "auth/permissions";
import { getSession } from "lib/auth/server";
import { redirect, unauthorized } from "next/navigation";
import { CouponGenerate } from "@/components/admin/coupon-generate";

export const dynamic = "force-dynamic";

export default async function CouponsPage() {
  try {
    await requireAdminPermission();
  } catch (_error) {
    unauthorized();
  }
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return <CouponGenerate />;
}
