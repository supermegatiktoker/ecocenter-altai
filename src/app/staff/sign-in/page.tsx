import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/eco-access";
import { isStaff } from "@/lib/eco-model";
import { LoginForm } from "@/components/EcoForms";
import { AccessPage } from "@/components/AccessPages";

export const metadata: Metadata = { title: "Служебный вход", robots: { index: false, follow: false } };

export default async function StaffSignIn() {
  const user = await currentUser();
  if (user && isStaff(user.role)) redirect("/admin");
  return <AccessPage title="Служебный вход" description="Для сисадмина и SMM."><LoginForm staff /></AccessPage>;
}
