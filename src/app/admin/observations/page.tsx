import { redirect } from "next/navigation";
import { currentUser } from "@/lib/eco-access";
import LegacyReports from "./LegacyReports";

export default async function ObservationsAdmin() {
  const user = await currentUser();
  if (user?.role !== "admin") redirect("/admin");
  return <LegacyReports />;
}

