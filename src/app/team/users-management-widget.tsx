"use client";

import "@workos-inc/widgets/styles.css";

import { WorkOsWidgets } from "@workos-inc/widgets/workos-widgets";
import { UsersManagement } from "@workos-inc/widgets/users-management";

export function UsersManagementWidget({ authToken }: { authToken: string }) {
  return (
    <WorkOsWidgets>
      <UsersManagement authToken={authToken} />
    </WorkOsWidgets>
  );
}