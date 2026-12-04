import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/eco-access";
import { isStaff } from "@/lib/eco-model";
import { vkConfig } from "@/lib/eco-vk";
import { registrationUnits } from "@/lib/eco-store";
import { AccessPage, VkNotice } from "@/components/AccessPages";
import { RegisterForm } from "@/components/MemberForms";

export default async function Register({ searchParams }: PageProps<"/register">) {
  const user = await currentUser();
  if (user && !isStaff(user.role)) redirect("/account");
  const units = registrationUnits();
  const { vk } = await searchParams;
  return <AccessPage title="Регистрация" description="Выберите свой экоотряд и создайте профиль. Роль руководителя назначает сисадмин.">
    <VkNotice code={vk} />
    {units.length ? <RegisterForm units={units} vkEnabled={!!vkConfig()} /> :
      <p className="ea-empty">Регистрация откроется, когда появится хотя бы один действующий отряд. <Link href="/units">Открыть список отрядов</Link></p>}
    <Link className="ea-arrow-link" href="/login">У меня уже есть профиль</Link>
  </AccessPage>;
}
