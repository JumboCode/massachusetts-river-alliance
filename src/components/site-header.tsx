/***************************************************************
 *
 *                src/components/site-header.tsx
 *
 *         Author: Zander
 *           Date: 12/12/2026
 *
 *        Summary: Header on every page: logo, admin tabs, sign in or
 *                 out, and Submit measurement
 *
 **************************************************************/

"use client";

import { LogInIcon, LogOutIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TABS = [
    { href: "/admin", label: "Reading review" },
    { href: "/", label: "Public map" },
];

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
    const pathname = usePathname();

    return (
        <header className="sticky top-0 z-overlay grid h-22 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-border bg-card px-8">
            <Link
                href="/"
                aria-label="Public map"
                className="justify-self-start"
            >
                <Image
                    src="/logo-horizontal.png"
                    alt="Massachusetts Rivers Alliance"
                    width={2245}
                    height={314}
                    priority
                    className="h-7.5 w-auto"
                />
            </Link>

            {signedIn ? (
                <nav aria-label="Main" className="flex gap-8">
                    {TABS.map(({ href, label }) => {
                        const active =
                            href === "/"
                                ? pathname === "/"
                                : pathname.startsWith(href);
                        return (
                            <Link
                                key={href}
                                href={href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "flex h-11 items-center border-y-2 border-transparent text-ui whitespace-nowrap",
                                    active
                                        ? "border-b-primary font-semibold text-primary"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {label}
                            </Link>
                        );
                    })}
                </nav>
            ) : (
                <span />
            )}

            <div className="flex items-center gap-2 justify-self-end">
                {signedIn ? (
                    <form action="/api/auth/sign-out" method="post">
                        <Button
                            type="submit"
                            variant="ghost"
                            size="icon"
                            aria-label="Sign out"
                            title="Sign out"
                        >
                            <LogOutIcon />
                        </Button>
                    </form>
                ) : (
                    <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        title="Admin sign in"
                    >
                        <Link href="/login" aria-label="Admin sign in">
                            <LogInIcon />
                        </Link>
                    </Button>
                )}
                <Button asChild>
                    <Link href="/submit">Submit measurement</Link>
                </Button>
            </div>
        </header>
    );
}
