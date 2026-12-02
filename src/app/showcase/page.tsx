/***************************************************************
 *
 *                src/app/showcase/page.tsx
 *
 *         Author: Will and Vienna
 *           Date: 10/6/2026
 *
 *        Summary: Development only showcase page
 *
 **************************************************************/
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import type { ReactNode } from "react";
import { PlusIcon } from "lucide-react";
import ThemeToggle from "./_components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/status-badge";
import { STATUSES } from "@/lib/arcgis/schemas";

export default function Showcase() {
    if (env.NODE_ENV === "production") notFound();

    return (
        <main className="min-h-screen bg-background px-8 py-10 md:px-12">
            <div className="mx-auto max-w-7xl space-y-12">
                <div className="flex flex-col gap-5 border-b pb-8">
                    <div>
                        <h1 className="font-heading text-title">Showcase</h1>
                        <p className="mt-2 text-body text-muted-foreground">
                            Tokens and components from the Figma. Dev only.
                        </p>
                    </div>

                    <ThemeToggle />
                </div>

                <Section title="Colors">
                    <ColorGrid />
                </Section>

                <Section title="Type">
                    <TypographyGrid />
                </Section>

                <Section title="Radius">
                    <RadiusGrid />
                </Section>

                <Section title="Button">
                    <ButtonGrid />
                </Section>

                <Section title="StatusBadge">
                    <StatusBadgeGrid />
                </Section>

                <Section title="Card">
                    <CardExample />
                </Section>

                <Section title="Form fields">
                    <FormFieldGrid />
                </Section>
            </div>
        </main>
    );
}

type SectionProps = {
    title: string;
    children: ReactNode;
};

function Section({ title, children }: SectionProps) {
    return (
        <section className="space-y-6">
            <div className="border-b pb-3">
                <h2 className="font-heading text-heading">{title}</h2>
            </div>

            {children}
        </section>
    );
}

function ColorGrid() {
    const colorTokens = [
        ["background", "bg-background"],
        ["foreground", "bg-foreground"],
        ["card", "bg-card"],
        ["card-foreground", "bg-card-foreground"],
        ["popover", "bg-popover"],
        ["popover-foreground", "bg-popover-foreground"],
        ["primary", "bg-primary"],
        ["primary-foreground", "bg-primary-foreground"],
        ["primary-hover", "bg-primary-hover"],
        ["accent", "bg-accent"],
        ["accent-foreground", "bg-accent-foreground"],
        ["destructive", "bg-destructive"],
        ["muted", "bg-muted"],
        ["muted-foreground", "bg-muted-foreground"],
        ["label-foreground", "bg-label-foreground"],
        ["success", "bg-success"],
        ["success-foreground", "bg-success-foreground"],
        ["approve", "bg-approve"],
        ["warning", "bg-warning"],
        ["warning-foreground", "bg-warning-foreground"],
        ["danger", "bg-danger"],
        ["danger-foreground", "bg-danger-foreground"],
        ["border", "bg-border"],
        ["input", "bg-input"],
        ["ring", "bg-ring"],
        ["chart-1", "bg-chart-1"],
    ];

    return (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {colorTokens.map(([token, className]) => (
                <div
                    key={token}
                    className="space-y-2 rounded-lg border bg-card p-3"
                >
                    <div
                        className={`h-16 w-full rounded-md border ${className}`}
                    />

                    <p className="text-body font-semibold">{token}</p>

                    <p className="text-meta text-muted-foreground">
                        {className}
                    </p>
                </div>
            ))}
        </div>
    );
}

function TypographyGrid() {
    const typographyTokens = [
        ["text-label", "Table headers and small tags"],
        ["text-field-label", "Form field labels"],
        ["text-meta", "Helper text, timestamps, small buttons"],
        ["text-button", "Large buttons"],
        ["text-ui", "Badges, toolbars and menus"],
        ["text-body", "Body text and desktop inputs"],
        ["text-mobile-input", "Inputs on phones (16px stops iOS zoom)"],
        ["text-section", "Card and section titles"],
        ["text-heading", "Dialog and panel headings"],
        ["text-title", "Page titles"],
        ["text-display", "Login page title"],
        ["text-reading", "Gage height in the map popup"],
    ];

    return (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {typographyTokens.map(([token, usage]) => (
                <div
                    key={token}
                    className="flex flex-col justify-between gap-5 rounded-lg border bg-card p-5"
                >
                    <div>
                        <p className="text-body font-semibold">{token}</p>
                        <p className="text-meta text-muted-foreground">
                            {usage}
                        </p>
                    </div>

                    <div className="flex min-h-20 items-center">
                        <p className={token}>Aa Bb Cc 123</p>
                    </div>
                </div>
            ))}
        </div>
    );
}

function RadiusGrid() {
    const radiusTokens = [
        "rounded-button",
        "rounded-control",
        "rounded-card",
        "rounded-sm",
        "rounded-md",
        "rounded-lg",
        "rounded-xl",
    ];

    return (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4">
            {radiusTokens.map((token) => (
                <div
                    key={token}
                    className="space-y-4 rounded-lg border bg-card p-5"
                >
                    <div className="flex h-36 items-center justify-center rounded-md bg-muted">
                        <div className={`size-24 bg-primary ${token}`} />
                    </div>

                    <p className="text-body font-semibold">{token}</p>
                </div>
            ))}
        </div>
    );
}

function ButtonGrid() {
    const variants = ["default", "outline", "approve", "destructive"] as const;

    return (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {variants.map((variant) => (
                <div
                    key={variant}
                    className="flex flex-col items-center justify-center gap-5 rounded-lg border bg-card p-6"
                >
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        <Button variant={variant}>Button</Button>
                        <Button variant={variant} size="lg">
                            Button
                        </Button>
                        <Button
                            variant={variant}
                            size="icon-sm"
                            aria-label="Add"
                        >
                            <PlusIcon />
                        </Button>
                    </div>

                    <p className="text-body font-medium">{variant}</p>
                </div>
            ))}
        </div>
    );
}

function StatusBadgeGrid() {
    return (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {STATUSES.map((status) => (
                <div
                    key={status}
                    className="flex flex-col items-center justify-center gap-4 rounded-lg border bg-card p-8"
                >
                    <StatusBadge status={status} />

                    <p className="text-body font-semibold">{status}</p>
                </div>
            ))}
        </div>
    );
}

function CardExample() {
    return (
        <Card className="max-w-sm">
            <CardHeader>
                <CardTitle>Card title</CardTitle>
                <CardDescription>Card description</CardDescription>
            </CardHeader>
            <CardContent>Card content</CardContent>
        </Card>
    );
}

function FormFieldGrid() {
    return (
        <div className="grid max-w-3xl grid-cols-1 gap-6 md:grid-cols-2">
            <Field>
                <FieldLabel htmlFor="showcase-input">Input</FieldLabel>
                <Input id="showcase-input" placeholder="Placeholder" />
            </Field>

            <Field data-invalid="true">
                <FieldLabel htmlFor="showcase-input-error">
                    Input (error)
                </FieldLabel>
                <Input
                    id="showcase-input-error"
                    aria-invalid="true"
                    aria-describedby="showcase-input-error-message"
                />
                <FieldError id="showcase-input-error-message">
                    This field is required
                </FieldError>
            </Field>

            <Field>
                <FieldLabel htmlFor="showcase-select">NativeSelect</FieldLabel>
                <NativeSelect id="showcase-select" className="w-full">
                    <option>Option 1</option>
                    <option>Option 2</option>
                </NativeSelect>
            </Field>

            <Field>
                <FieldLabel htmlFor="showcase-textarea">Textarea</FieldLabel>
                <Textarea id="showcase-textarea" placeholder="Placeholder" />
            </Field>
        </div>
    );
}
