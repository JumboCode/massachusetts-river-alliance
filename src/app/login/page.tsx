/***************************************************************
 *
 *                src/app/login/page.tsx
 *
 *         Author: Grant, Tanish
 *           Date: 10/18/2026
 *      Edited by: Micah
 *           Date: 11/10/2026
 *
 *        Summary: Admin login page
 *
 **************************************************************/

"use client";

import { useRouter } from "next/navigation";
import { EmailPasswordForm } from "./_components/email-password-form";

export default function LoginPage() {
    return <EmailPasswordForm key={useRouter().bfcacheId} />;
}
