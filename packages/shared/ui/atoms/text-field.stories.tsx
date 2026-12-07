import type { Meta, StoryObj } from "@storybook/react";
import { CONTROL_SIZE } from "../utils/control-size";
import { TextField } from "./text-field";

const meta = {
  title: "shared/ui/TextField",
  component: TextField,
  tags: ["autodocs"],
  args: {
    label: "Email or username",
    name: "email",
    autoComplete: "username",
  },
  argTypes: {
    size: { control: "select", options: Object.keys(CONTROL_SIZE) },
    hint: { control: "text" },
    error: { control: "text" },
    disabled: { control: "boolean" },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Default: Story = {};

export const WithHint: Story = {
  args: { hint: "Use your company account." },
};

export const WithError: Story = {
  args: { error: "Incorrect email or password.", defaultValue: "a@archetype-group.com" },
};

export const Password: Story = {
  args: { label: "Password", name: "password", type: "password", autoComplete: "current-password" },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "a@archetype-group.com" },
};
