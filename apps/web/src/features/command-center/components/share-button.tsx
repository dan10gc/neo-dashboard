import type { Pass } from "@neo-monitor/api-contract";
import { Share2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { getAsteroidUrl } from "@/lib/asteroid-link";

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return "Link copied";
  } catch {
    return "Couldn't copy the link";
  }
};

/**
 * Opens the device's share menu, or copies the link where there is none. Its
 * message wraps by itself in a row, so the button never moves.
 */
export function ShareButton({
  pass,
}: {
  pass: Pick<Pass, "designation" | "fullName">;
}) {
  const [message, setMessage] = useState("");

  const share = async () => {
    const url = getAsteroidUrl(pass.designation);
    // Emptied first, so that a second copy is announced too
    setMessage("");
    // Not every browser has it, whatever its type says
    if ("share" in navigator && navigator.share) {
      try {
        return await navigator.share({ title: pass.fullName, url });
      } catch (error) {
        // The visitor closed the menu
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    setMessage(await copy(url));
  };

  return (
    <>
      <Button variant="outline" className="h-11" onClick={() => void share()}>
        <Share2 aria-hidden />
        Share
      </Button>
      {/* Always rendered, so screen readers announce the text when it changes */}
      <span role="status" className="text-sm text-muted-foreground">
        {message}
      </span>
    </>
  );
}
