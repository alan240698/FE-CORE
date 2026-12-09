import type { Meta, StoryObj } from "@storybook/react";
import { ErrorFallback } from "./error-fallback";

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/ErrorFallback",
  component: ErrorFallback,
  tags: ["autodocs"],
  argTypes: {
    reset: {
      control: false,
    },
    title: {
      control: "text",
    },
    retryLabel: {
      control: "text",
    },
  },
} satisfies Meta<typeof ErrorFallback>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Default: Story = {
  args: {
    title: "An unexpected error occurred.",
    retryLabel: "Retry",
    reset: () => {},
  },
};

export const WithoutRetry: Story = {
  args: {
    title: "Page not found.",
  },
};

export const CustomMessage: Story = {
  args: {
    title: "Could not load the data. Please try again later.",
    retryLabel: "Reload the data",
    reset: () => {},
  },
};
