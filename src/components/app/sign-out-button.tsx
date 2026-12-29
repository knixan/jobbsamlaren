"use client";

import { LogOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { loadPage } from "@/lib/load-page";

export function SignOutButton() {
  async function signOut() {
    await authClient.signOut();
    loadPage("/sign-in");
  }

  return (
    <Button variant="ghost" size="sm" data-leaves-page onClick={signOut}>
      <LogOutIcon data-icon="inline-start" aria-hidden="true" />
      Logga ut
    </Button>
  );
}
