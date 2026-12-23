import Image from "next/image";
import Link from "next/link";
import { Card, CardContent } from "../components/ui/card";
import { withBasePath } from "../lib/base-path";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-lg w-full">
        <CardContent className="text-center py-12 space-y-5">
          <Image
            src={withBasePath("/cry.png")}
            alt="Page not found"
            width={120}
            height={120}
            loading="eager"
            className="mx-auto mb-4 rounded-full"
          />
          <h1 className="text-2xl font-bold text-foreground">Page not found</h1>
          <p className="text-muted-foreground">
            The page you are looking for does not exist or may have been moved.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Back to dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
