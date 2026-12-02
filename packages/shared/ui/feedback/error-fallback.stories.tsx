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
    title: "Đã xảy ra lỗi không mong muốn.",
    retryLabel: "Thử lại",
    reset: () => {},
  },
};

export const WithoutRetry: Story = {
  args: {
    title: "Không tìm thấy trang bạn yêu cầu.",
  },
};

export const CustomMessage: Story = {
  args: {
    title: "Không thể tải dữ liệu. Vui lòng thử lại sau.",
    retryLabel: "Tải lại dữ liệu",
    reset: () => {},
  },
};
