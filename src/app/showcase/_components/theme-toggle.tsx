/***************************************************************
 *
 *                src/app/showcase/_components/theme-toggle.tsx
 *
 *         Author: Will and Vienna
 *           Date: 10/6/2026
 *
 *        Summary: Theme toggle for showcase page
 *
 **************************************************************/
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type Theme = "lofi" | "hifi";

export default function ThemeToggle() {
    const [theme, setTheme] = useState<Theme>("hifi");

    function changeTheme(next: Theme) {
        document.documentElement.dataset.theme = next;
        setTheme(next);
    }

    return (
        <div className="flex gap-2">
            <Button
                variant={theme === "lofi" ? "default" : "outline"}
                aria-pressed={theme === "lofi"}
                onClick={() => changeTheme("lofi")}
            >
                Lo-fi
            </Button>

            <Button
                variant={theme === "hifi" ? "default" : "outline"}
                aria-pressed={theme === "hifi"}
                onClick={() => changeTheme("hifi")}
            >
                Hi-fi
            </Button>
        </div>
    );
}
