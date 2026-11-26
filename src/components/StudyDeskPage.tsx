import { AppShell } from "@/components/AppShell";
import { StudyDesk } from "@/components/StudyDesk";
import { getCurrentUser } from "@/lib/auth";

export default async function StudyDeskPage() {
  const user = await getCurrentUser();

  return (
    <AppShell
      userName={user?.name}
      isAdmin={user?.isAdmin}
      avatarData={user?.avatarData}
      guest={!user || user.isGuest}
      anonymous={!user}
    >
      <StudyDesk hasSession={Boolean(user)} />
    </AppShell>
  );
}
