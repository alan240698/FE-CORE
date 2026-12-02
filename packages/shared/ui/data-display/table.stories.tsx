import type { Meta, StoryObj } from "@storybook/react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "./table";

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/Table",
  component: Table,
  tags: ["autodocs"],
} satisfies Meta<typeof Table>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const TicketList: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Priority</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        <TableRow>
          <TableCell>Printer not working</TableCell>
          <TableCell>High</TableCell>
          <TableCell>Open</TableCell>
        </TableRow>

        <TableRow>
          <TableCell>Cannot access VPN</TableCell>
          <TableCell>Urgent</TableCell>
          <TableCell>In progress</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

export const Empty: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Priority</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        <TableRow>
          <TableCell colSpan={3} className="py-8 text-center text-neutral-500">
            No tickets found.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

export const MultipleRows: Story = {
  render: () => {
    const tickets = [
      {
        id: "TK-001",
        title: "Printer not working",
        priority: "High",
        status: "Open",
      },
      {
        id: "TK-002",
        title: "Cannot access VPN",
        priority: "Urgent",
        status: "In progress",
      },
      {
        id: "TK-003",
        title: "Email configuration",
        priority: "Medium",
        status: "Resolved",
      },
      {
        id: "TK-004",
        title: "Account permission",
        priority: "Low",
        status: "Open",
      },
    ];

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ticket ID</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {tickets.map((ticket) => (
            <TableRow key={ticket.id}>
              <TableCell>{ticket.id}</TableCell>
              <TableCell>{ticket.title}</TableCell>
              <TableCell>{ticket.priority}</TableCell>
              <TableCell>{ticket.status}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  },
};
