import Link from "next/link";
import { Empty } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="card">
      <Empty
        icon="search"
        title="Not found"
        text="This record doesn't exist or was deleted."
        action={
          <Link prefetch={false} href="/" className="btn btn-primary">
            Go to dashboard
          </Link>
        }
      />
    </div>
  );
}
