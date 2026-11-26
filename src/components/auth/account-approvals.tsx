import { database } from "@/lib/db";
import { pageWindow, type SearchParams } from "@/lib/pagination";
import { roleLabels } from "@/lib/auth/validation.mjs";
import { ShieldCheck } from "lucide-react";
import {
  Badge,
  Empty,
  Panel,
  Submit,
  Table,
  TableCell,
  TableRow,
} from "@/components/registry/ui";

const pending = {
  role: { in: ["STAFF" as const, "ADMIN" as const] },
  approvedAt: null,
};

export async function AccountApprovals({
  query = {},
}: {
  query?: SearchParams;
}) {
  const db = database();
  const pages = pageWindow(query, await db.account.count({ where: pending }));
  const accounts = await db.account.findMany({
    where: pending,
    select: { id: true, email: true, role: true },
    orderBy: { id: "asc" },
    skip: pages.skip,
    take: pages.take,
  });

  return (
    <Panel
      title="Pending Registry accounts"
      description={
        accounts.length
          ? "Verify each person’s identity and eligibility for the requested role before approving access."
          : undefined
      }
    >
      {accounts.length ? (
        <>
          <Table
            columns={["Email", "Requested role", ""]}
            label="Pending Registry accounts"
            pagination={pages}
          >
            {accounts.map((account) => (
              <TableRow key={account.id}>
                <TableCell className="font-medium">{account.email}</TableCell>
                <TableCell>
                  <Badge tone={account.role === "ADMIN" ? "blue" : "neutral"}>
                    {roleLabels[account.role]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <form
                    method="post"
                    action="/api/auth/approve-registry"
                    aria-label={"Approve " + account.email}
                  >
                    <input type="hidden" name="accountId" value={account.id} />
                    <Submit variant="outline" small>
                      Approve access
                    </Submit>
                  </form>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        </>
      ) : (
        <Empty icon={ShieldCheck}>
          No Staff or Registry Administrator accounts are awaiting approval.
        </Empty>
      )}
    </Panel>
  );
}
