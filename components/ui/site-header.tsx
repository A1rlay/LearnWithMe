import Link from "next/link";

import { logoutAction } from "@/app/login/actions";
import { Wordmark } from "@/components/brand/logo";
import { Avatar } from "@/components/people/avatar";
import { HeaderLinks } from "@/components/ui/header-links";
import { MobileTabbar } from "@/components/ui/mobile-tabbar";
import { ProfileMenu } from "@/components/ui/profile-menu";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { getTheme } from "@/lib/theme";
import { getSession } from "@/lib/session";
import { incomingRequestCount, unreadCount } from "@/server/data/buddies";

const link =
  "rounded-full px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg";

export async function SiteHeader() {
  const session = await getSession();
  const isStaff = session?.role === "ADMIN" || session?.role === "TEACHER";
  const [unread, requests] = session
    ? await Promise.all([unreadCount(session.userId), incomingRequestCount(session.userId)])
    : [0, 0];

  return (
    <>
    {session && (
      <MobileTabbar unread={unread} requests={requests} isStaff={isStaff} />
    )}
    <header className="site-header sticky top-0 z-40 border-b border-line bg-canvas">
      <div className="flex h-16 items-center justify-between gap-4 px-[clamp(1.25rem,5vw,4.5rem)]">
        <Link href="/" aria-label="Learn With Me home" className="shrink-0">
          <Wordmark />
        </Link>

        <HeaderLinks signedIn={Boolean(session)} unread={unread} requests={requests} isStaff={isStaff} />

        <div className="flex items-center gap-1">
          <ThemeToggle initial={await getTheme()} />
          {session ? (
            <>
              <ProfileMenu
                username={session.username}
                label={`${session.name}, your profile`}
                placement="below"
                linkClassName="flex rounded-full transition-opacity hover:opacity-85"
              >
                <Avatar name={session.name} username={session.username || session.name} size={36} mine />
              </ProfileMenu>
              <form action={logoutAction} className="hidden wide:block">
                <button type="submit" className={link}>Sign out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={link}>Sign in</Link>
              <Link href="/signup" className="btn btn-primary ml-1 px-4 py-1.5">Join</Link>
            </>
          )}
        </div>
      </div>
    </header>
    </>
  );
}
