import { WorkOS } from "@workos-inc/node";
import { withAuth } from "@workos-inc/authkit-nextjs";
import {
  Heading,
  Text,
  Flex,
  Table,
  Badge,
  Callout,
} from "@radix-ui/themes";
import { UsersManagementWidget } from "./users-management-widget";

const workos = new WorkOS(process.env.WORKOS_API_KEY, {
  clientId: process.env.WORKOS_CLIENT_ID!,
});

export default async function TeamPage() {
  const { user, permissions, organizationId } = await withAuth({
    ensureSignedIn: true,
  });

  const canManage = permissions?.includes("widgets:users-table:manage");
  const canRead = permissions?.includes("members:read");

  // Admin: full WorkOS User Management widget
  if (canManage && organizationId) {
    const { token } = await workos.widgets.createToken({
      organizationId,
      userId: user.id,
      scopes: ["widgets:users-table:manage"],
    });

    return (
      <Flex direction="column" gap="4" width="100%">
        <Flex direction="column" gap="2" mb="3">
          <Heading size="8" align="center">
            Team Management
          </Heading>
          <Text size="5" align="center" color="gray">
            Manage your organization&apos;s members
          </Text>
        </Flex>
        <UsersManagementWidget authToken={token} />
      </Flex>
    );
  }

  // Read-only member list
  if (canRead && organizationId) {
    const memberships = await workos.userManagement.listOrganizationMemberships({
      organizationId,
    });

    const members = await Promise.all(
      memberships.data.map(async (membership) => {
        const memberUser = await workos.userManagement.getUser(
          membership.userId,
        );
        return {
          id: membership.id,
          name:
            [memberUser.firstName, memberUser.lastName]
              .filter(Boolean)
              .join(" ") || "—",
          email: memberUser.email,
          role: membership.role.slug,
        };
      }),
    );

    return (
      <Flex direction="column" gap="4" style={{ width: "100%", maxWidth: 600 }}>
        <Flex direction="column" gap="2" mb="3">
          <Heading size="8" align="center">
            Team Members
          </Heading>
          <Text size="5" align="center" color="gray">
            Your organization&apos;s members
          </Text>
        </Flex>

        <Table.Root variant="surface">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeaderCell>Name</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell>Email</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell>Role</Table.ColumnHeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {members.map((member) => (
              <Table.Row key={member.id}>
                <Table.Cell>{member.name}</Table.Cell>
                <Table.Cell>{member.email}</Table.Cell>
                <Table.Cell>
                  <Badge variant="soft">{member.role}</Badge>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Flex>
    );
  }

  // No relevant permissions
  return (
    <Flex direction="column" gap="2" align="center">
      <Heading size="8">Team</Heading>
      <Callout.Root color="red" size="2">
        <Callout.Text>
          You don&apos;t have access to view members.
        </Callout.Text>
      </Callout.Root>
    </Flex>
  );
}