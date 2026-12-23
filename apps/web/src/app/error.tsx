"use client";

import Image from "next/image";
import { Card, CardContent } from "../components/ui/card";
import { withBasePath } from "../lib/base-path";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-lg w-full">
        <CardContent className="text-center py-12 space-y-5">
          <Image
            src={withBasePath("/cry.png")}
            alt="An error occurred"
            width={120}
            height={120}
            loading="eager"
            className="mx-auto mb-4 rounded-full"
          />
          <h1 className="text-2xl font-bold text-foreground">An error occurred</h1>
          <p className="text-muted-foreground">
            An error occurred while loading data. Please check that the database is set up
            correctly.
          </p>
          <button
            onClick={reset}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Try again
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
