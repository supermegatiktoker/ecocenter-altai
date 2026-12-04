import type { Role } from "./eco-model";
import { database } from "./eco-store";

export type Profile = {
  id: string; email: string; role: Role; unit: string | null;
  requestedUnit: string | null;
  givenName: string; familyName: string; vkId: string | null; vkAvatar: string | null;
  visible: number; label: string; hasAvatar: number;
};

const columns = `u.id, u.email, u.role, u.unit, u.requested_unit AS requestedUnit, u.given_name AS givenName, u.family_name AS familyName,
  u.vk_id AS vkId, u.vk_avatar AS vkAvatar, u.profile_public AS visible, u.unit_label AS label,
  EXISTS (SELECT 1 FROM avatars a WHERE a.user=u.id) AS hasAvatar`;

export function profileFor(id: string) {
  return database().prepare(`SELECT ${columns} FROM users u WHERE u.id=? AND u.disabled=0`).get(id) as Profile | undefined;
}

export function unitProfiles(unit: string) {
  return database().prepare(`SELECT ${columns} FROM users u WHERE u.unit=? AND u.disabled=0
    AND u.role IN ('leader','participant') ORDER BY u.role, u.family_name, u.given_name`).all(unit) as Profile[];
}

export function vkPage(id: string | null) {
  return id && /^\d{1,24}$/.test(id) ? `https://vk.com/id${id}` : null;
}

export function profileName(profile: Profile) {
  return [profile.givenName, profile.familyName].filter(Boolean).join(" ");
}

export function profileAvatar(profile: Profile) {
  return profile.hasAvatar ? "/api/avatars/" + profile.id : profile.vkAvatar;
}

export function publicRoster(unit: string) {
  return unitProfiles(unit).map((person) => ({
    id: person.id,
    name: person.visible ? profileName(person) : "",
    avatar: person.visible ? profileAvatar(person) : null,
    vk: person.visible ? vkPage(person.vkId) : null,
    label: person.visible && person.label ? person.label : person.role === "leader" ? "Руководитель" : "Участник",
  }));
}
