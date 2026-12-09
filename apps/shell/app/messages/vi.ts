import { createMessages } from "@archetype/i18n";
import type { en } from "./en";

export const vi: typeof en = createMessages({
  heading: "Archetype Group Intranet",
  navLoading: "Đang tải menu...",
  navError: "Không tải được menu",
  navEmpty: "Bạn chưa được cấp quyền module nào",
  userGreetingPrefix: "Xin chào, ",
  userGuest: "Khách",
  errorTitle: "Đã xảy ra lỗi không mong muốn",
  errorRetry: "Thử lại",
  notFoundTitle: "Không tìm thấy trang này",
  brandName: "Archetype Group",
  productName: "Cổng thông tin nội bộ",
  languageLabel: "Ngôn ngữ",
  // Sign-in pages - (auth)/login, (auth)/auth/sso/callback
  signInTitle: "Đăng nhập",
  signInSubtitlePassword: "Dùng tài khoản của bạn để tiếp tục.",
  signInSubtitleSso: "Dùng tài khoản Microsoft của công ty để tiếp tục.",
  signInSubtitleMultiple:
    "Nhân viên đăng nhập bằng Microsoft. Tài khoản bên ngoài dùng email và mật khẩu.",
  signInMethodDivider: "hoặc",
  signInEmailLabel: "Email hoặc tên đăng nhập",
  signInPasswordLabel: "Mật khẩu",
  signInSubmit: "Đăng nhập",
  signInWithSso: "Đăng nhập bằng Microsoft",
  signInCheckingSession: "Đang kiểm tra phiên đăng nhập…",
  signInRedirecting: "Đang đăng nhập…",
  signInBackToLogin: "Quay lại đăng nhập",
  signInErrorInvalidCredentials: "Email hoặc mật khẩu không đúng.",
  signInErrorTooManyAttempts: "Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.",
  signInErrorUnavailable: "Dịch vụ đăng nhập đang gián đoạn. Vui lòng thử lại sau.",
  signInErrorUnknown: "Đã có lỗi xảy ra. Vui lòng thử lại.",
  ssoErrorInvalidCode: "Liên kết đăng nhập đã hết hạn hoặc đã được dùng. Vui lòng đăng nhập lại.",
  ssoErrorMissingCode: "Phản hồi đăng nhập không đầy đủ. Vui lòng đăng nhập lại.",
});
