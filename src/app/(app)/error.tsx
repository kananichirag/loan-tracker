"use client";

import { useEffect } from "react";
import { Icon } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const dbProblem = /MONGODB_URI|ECONNREFUSED|ENOTFOUND|Server selection|querySrv|ETIMEOUT/i.test(error.message ?? "");

  return (
    <div className="card">
      <div className="empty">
        <Icon name="alert" size={56} />
        <h3>{dbProblem ? "Can't reach the database" : "Something went wrong"}</h3>
        <p>
          {dbProblem
            ? "Check your internet connection, the MONGODB_URI value and the MongoDB Atlas network access list."
            : "This page could not be loaded. Your data is safe — please try again."}
        </p>
        <button type="button" className="btn btn-primary" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
