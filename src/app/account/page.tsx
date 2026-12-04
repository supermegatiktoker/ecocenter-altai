import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/eco-access";
import { isStaff, roleNames, type RecordData } from "@/lib/eco-model";
import { record } from "@/lib/eco-store";
import { profileAvatar, profileFor, profileName, unitProfiles, vkPage } from "@/lib/eco-profiles";
import { vkConfig } from "@/lib/eco-vk";
import { logout } from "@/app/admin/actions";
import { Intro, Empty } from "@/components/EcoPublic";
import { MemberForm, ProfileForm, RenameUnitForm } from "@/components/MemberForms";
import { VkButton, VkNotice } from "@/components/AccessPages";
import ProfileAvatar from "@/components/ProfileAvatar";

export default async function Account({ searchParams }: PageProps<"/account">) {
  const user = await currentUser();
  if (!user || isStaff(user.role)) redirect("/login");
  const profile = profileFor(user.id);
  if (!profile) redirect("/login");
  const unitRecord = user.unit ? record(user.unit) : undefined;
  const unit = unitRecord?.kind === "units" ? JSON.parse(unitRecord.draft) as RecordData : null;
  const requested = !unit && profile.requestedUnit ? record(profile.requestedUnit) : undefined;
  const requestedTitle = requested?.live && (JSON.parse(requested.live) as RecordData).title;
  const people = user.role === "leader" && unitRecord ? unitProfiles(unitRecord.id).filter((person) => person.role === "participant") : [];
  const { vk } = await searchParams;
  const linked = vkPage(profile.vkId);
  return <main className="ea-main"><Intro title="Личный кабинет">{roleNames[user.role]}</Intro>
    <div className="ea-container ea-content ea-two">
      <section className="ea-panel ea-stack"><div className="ea-person">
        <ProfileAvatar name={profileName(profile)} src={profileAvatar(profile)} /><div><h2>Мой профиль</h2>{!profile.email.endsWith(".invalid") && <span>{profile.email}</span>}</div>
      </div>
        <VkNotice code={vk} />
        <ProfileForm givenName={profile.givenName} familyName={profile.familyName} visible={!!profile.visible} hasAvatar={!!profile.hasAvatar} />
        {linked ? <a href={linked} className="ea-arrow-link" rel="noreferrer">Профиль во ВКонтакте ↗</a> : vkConfig() && <VkButton link />}
        <div className="ea-actions"><Link href="/news" className="ea-arrow-link">Новости ↗</Link><form action={logout}><button className="ea-btn ea-btn-line">Выйти</button></form></div>
      </section>
      <div className="ea-stack">
        <section className="ea-panel ea-stack"><h2>Мой отряд</h2>
          {unit && unitRecord ? <>
            {unitRecord.live && <Link className="ea-arrow-link" href={`/units/${unitRecord.id}`}>{unit.title} ↗</Link>}
            {user.role === "leader" && unitRecord.status !== "archived" && <RenameUnitForm key={unit.title} title={unit.title} />}
            {user.role === "leader" && <Link className="ea-arrow-link" href="/account/team-content">Мероприятия и результаты ↗</Link>}
          </> : <Empty>{requestedTitle && <p>Выбранный при регистрации отряд — «{requestedTitle}».</p>}
            Чтобы вступить в отряд, передайте руководителю email или код вашего профиля <code className="ea-profile-code">{profile.id}</code>.</Empty>}
        </section>
        {user.role === "leader" && unitRecord?.status !== "archived" && unit && <section className="ea-panel ea-stack">
          <h2>Состав отряда</h2>
          {people.map((person) => <details className="ea-membership" key={person.id}>
            <summary>{profileName(person) || person.email}</summary><MemberForm id={person.id} label={person.label} />
          </details>)}
          <MemberForm />
        </section>}
      </div>
    </div></main>;
}
