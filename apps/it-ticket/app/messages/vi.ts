import { createMessages } from "@archetype/i18n";
import type { en } from "./en";

export const vi: typeof en = createMessages({
  heading: "IT Ticket",
  newTicketButton: "Tạo ticket mới",
  errorTitle: "Đã xảy ra lỗi không mong muốn",
  errorRetry: "Thử lại",
  notFoundTitle: "Không tìm thấy trang này",
  pageLoading: "Đang tải...",
});
