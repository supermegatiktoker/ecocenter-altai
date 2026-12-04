import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/eco-access";
import { isStaff } from "@/lib/eco-model";
import { vkConfig } from "@/lib/eco-vk";
import { LoginForm } from "@/components/EcoForms";
import { AccessPage, VkButton, VkNotice } from "@/components/AccessPages";

export default async function SignIn({ searchParams }: PageProps<"/login">) {
  const user = await currentUser();
  if (user && !isStaff(user.role)) redirect("/account");
  const { vk } = await searchParams;
  return <AccessPage title="Вход" description="Для участников и руководителей экоотрядов.">
    <VkNotice code={vk} />
    <LoginForm />
    {vkConfig() && <VkButton />}
    <Link className="ea-arrow-link" href="/register">Создать профиль ↗</Link>
  </AccessPage>;
}
