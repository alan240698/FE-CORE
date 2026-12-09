import { createMessages } from "@archetype/i18n";
import type { en } from "./en";

export const vi: typeof en = createMessages({
  loading: "Đang tải...",
  loadError: "Không tải được danh sách ticket",
  noAccess: "Bạn chưa có quyền truy cập IT Ticket. Hãy liên hệ quản trị viên nếu cần.",
  emptyList: "Không có ticket nào",
  filterLabel: "Lọc theo trạng thái:",
  overdueSuffix: " (quá hạn)",
  columnTitle: "Tiêu đề",
  columnStatus: "Trạng thái",
  columnCreated: "Ngày tạo",
  statusAll: "Tất cả",
  statusOpen: "Mới",
  statusInProgress: "Đang xử lý",
  statusResolved: "Đã giải quyết",
  statusClosed: "Đã đóng",
});
