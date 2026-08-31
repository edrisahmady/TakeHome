import NextLink from "next/link";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { Button, Callout, Flex, Heading, Text } from "@radix-ui/themes";
import { SignInButton } from "./components/sign-in-button";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const { user } = await withAuth();
  const { expired } = await searchParams;

  return (
    <Flex direction="column" align="center" gap="2">
      {expired === "1" && (
        <Callout.Root color="amber" size="2" mb="4">
          <Callout.Text>
            Your session has expired. Please sign in again.
          </Callout.Text>
        </Callout.Root>
      )}
      {user ? (
        <>
          <Heading size="8">
            Welcome back{user?.firstName && `, ${user?.firstName}`}
          </Heading>
          <Text size="5" color="gray">
            You are now authenticated into the application
          </Text>
          <Flex align="center" gap="3" mt="4">
            <Button asChild size="3" variant="soft">
              <NextLink href="/account">View account</NextLink>
            </Button>
            <SignInButton large />
          </Flex>
        </>
      ) : (
        <>
          <Heading size="8">AuthKit authentication example</Heading>
          <Text size="5" color="gray" mb="4">
            Sign in to view your account details
          </Text>
          <SignInButton large />
        </>
      )}
    </Flex>
  );
}