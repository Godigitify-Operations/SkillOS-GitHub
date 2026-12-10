"use client";

import { comingSoon } from "@/lib/coming-soon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChoiceChips } from "@/components/form/choice-chips";
import { SECTION_CARD } from "./settings-parts";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी · Hindi (soon)" },
];

/**
 * The interface is English-only today: there is no client translation layer and no endpoint to
 * change `User.LanguageCode`. English stays chosen; picking Hindi says it is coming.
 */
export function LanguageSection() {
  return (
    <div className="flex flex-col gap-5">
      <Card className={SECTION_CARD}>
        <CardHeader>
          <CardTitle id="settings-language-title">Language</CardTitle>
          <CardDescription>Used for menus, messages and emails.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChoiceChips
            labelledBy="settings-language-title"
            options={LANGUAGES}
            value="en"
            onChange={(value) => {
              if (value !== "en") comingSoon("SkillOS in Hindi");
            }}
          />
        </CardContent>
      </Card>

      <Card className={SECTION_CARD}>
        <CardHeader>
          <CardTitle>Delete account</CardTitle>
          <CardDescription>
            Your account is linked to your institute, so deletion is handled by your institute admin. Your grades stay
            with your institute&apos;s records.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" size="lg" onClick={() => comingSoon("Account deletion requests")}>
            Request deletion
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
