import React, { useState, useEffect } from 'react';
import { A, AdminPage, avatarSidebar, avatarTopbar, iDashboard, iUsers, iPackage, iCalendar, iReceipt, iBarChart, iSettings, iSearch, iBell, iSearch2, iDownload, iPlus, iCheckCircle, iClock, iRotateCcw, iChevron, iEye, iPrinter, iMore, mAvatar0, mAvatar1, mAvatar2, mAvatar3, mAvatar4, iBell2, iDownload2, iKpiRevenue, iKpiMembers, iKpiClasses, iKpiRetain, iSeg1, iSeg2, iSeg3, iSeg4, iDotBlue, iDotTeal, iDotOrange, iDotPurple, iActivity0, iActivity1, iActivity2, iActivity3, iLineChart, iBarFill, coachAvatar1, coachAvatar2, coachAvatar3, coachAvatar4, hrAvatar1, hrAvatar2, hrAvatar3, hrAvatar4, iBudgetIcon, iExpenseIcon, iBudgetChevron, iPLRevIcon, memberEditAvatar, transactions, reportBarData, reportMonths, members } from './shared';
import { useUserProfile } from '../../hooks/useUserProfile';
import { toast } from 'sonner';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewPage } from './views/OverviewPage';
import { PackagesPage } from './views/PackagesPage';
import { SchedulePage } from './views/SchedulePage';
import type { ScheduleTab } from './views/ScheduleHeader';
import { PaymentPage } from './views/PaymentPage';
import { ReportsPage } from './views/ReportsPage';
import { MemberEditPage } from './views/MemberEditPage';
import { MembersPage } from './views/MembersPage';
import { StaffPage } from './views/StaffPage';
import { FacilitiesPage } from './views/FacilitiesPage';
import { ProductsPage } from './views/ProductsPage';
import { SettingsPage } from './views/SettingsPage';
import { AuditLogPage } from './views/AuditLogPage';
import { ProfileSettings } from '../../components/ProfileSettings';
import { type ManagerNotification } from '../../hooks/notificationApi';
import { PageTransition } from '../../components/PageTransition';

const VALID_ADMIN_PAGES: AdminPage[] = [
  "overview", "packages", "products", "schedule", "members", "staff",
  "facilities", "payment", "reports", "settings", "member-edit", "profile", "classes",
  "permissions", "audit-log", "check-ins", "support"
];

function getAdminPageFromHash(): AdminPage {
  const params = new URLSearchParams(window.location.search);
  const subpage = params.get("subpage")?.toLowerCase() as AdminPage;
  if (subpage && VALID_ADMIN_PAGES.includes(subpage)) return subpage;

  const hash = window.location.hash || "";
  if (!hash.startsWith("#dashboard")) return "overview";

  let clean = hash.replace(/^#dashboard/, "");
  if (clean.startsWith("/")) clean = clean.slice(1);
  if (clean.startsWith("-")) clean = clean.slice(1);
  if (clean.startsWith("?tab=")) clean = clean.slice(5);
  clean = clean.split("?")[0].split("/")[0].trim().toLowerCase();

  if (VALID_ADMIN_PAGES.includes(clean as AdminPage)) {
    return clean as AdminPage;
  }
  return "overview";
}

/**
 * Component Bảng điều khiển Quản trị viên (Admin & Manager Dashboard).
 * Phân hệ điều hành toàn diện dành cho Ban giám đốc và Quản lý trung tâm thể thao:
 * - Overview: Đo lường KPI doanh thu, số hội viên mới, tỷ lệ lấp đầy phòng tập và tỷ lệ giữ chân khách hàng.
 * - Member & Staff Management: Quản lý tài khoản hội viên, huấn luyện viên, nhân sự và phân quyền.
 * - Packages & Facilities: Quản lý bảng giá gói tập, phòng tập và các bộ môn thể thao.
 * - Product Inventory: Quản lý danh mục sản phẩm, phụ kiện, số lượng tồn kho và bán hàng.
 * - Financial & Operations: Quản lý ngân sách (Budget), chi phí vận hành (Expenses), tính lương (Payroll), báo cáo P&L (Profit & Loss) và hóa đơn.
 * - Schedule & Classes: Lịch trình toàn trung tâm, phê duyệt đề xuất mở lớp của HLV.
 * 
 * @param onLogout Callback xử lý khi Quản trị viên đăng xuất
 */
export default function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [page, setPageState] = useState<AdminPage>(getAdminPageFromHash);

  const setPage = (newPage: AdminPage) => {
    setPageState(newPage);
    const targetHash = `#dashboard/${newPage}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  };

  useEffect(() => {
    const onHashChange = () => {
      const parsed = getAdminPageFromHash();
      setPageState(parsed);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  const [scheduleTab, setScheduleTab] = useState<ScheduleTab>("calendar")
  const [selectedMember, setSelectedMember] = useState<any>(null)
  const { profile, uploadAvatar } = useUserProfile()
  const [error, setError] = useState<string>("");

  const handleNotificationClick = (notification: ManagerNotification) => {
    const targetType = notification.targetType?.toLowerCase();
    const notificationType = notification.type?.toLowerCase();
    const text = `${notification.title} ${notification.message ?? ""}`.toLowerCase();

    if (targetType === "payment" || notificationType === "payment" || text.includes("giao dịch") || text.includes("hóa đơn")) {
      setPage("payment");
      return;
    }

    // Proposal notifications are currently stored with the shared booking_event
    // type, so check the business meaning before the generic event type.
    if (text.includes("đề xuất lớp") || (targetType === "class" && notificationType === "coach_event")) {
      setScheduleTab("proposals");
      setPage("schedule");
      return;
    }

    if (targetType === "schedule_request" || notificationType === "schedule_request" || text.includes("ca dạy") || text.includes("dạy thay")) {
      setScheduleTab("shift-requests");
      setPage("schedule");
      return;
    }

    if (targetType === "booking" || notificationType === "booking_event" || text.includes("đặt lớp") || text.includes("hủy đặt lớp")) {
      setScheduleTab("bookings");
      setPage("schedule");
      return;
    }

    if (targetType === "class") {
      setScheduleTab("calendar");
      setPage("schedule");
    }
  };

  const handleSave = async (data: any) => {
    setError("");
    const phoneRegex = /^(0|84)[3|5|7|8|9][0-9]{8}$/;
    if (!phoneRegex.test(data.phone.trim())) {
      setError("Lỗi: Số điện thoại không đúng định dạng.");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!profile?.id || !token) return;

      const res = await fetch(`/api/users/${profile.id}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: data.fullName,
          phoneNumber: data.phone,
          dateOfBirth: data.dob ? new Date(data.dob).toISOString() : null,
          gender: data.gender,
          avatarUrl: data.avatarUrl,
        }),
      });

      if (!res.ok) throw new Error("Cập nhật thất bại");

      const userStr = localStorage.getItem("user");
      if (userStr) {
        const userObj = JSON.parse(userStr);
        userObj.fullName = data.fullName;
        localStorage.setItem("user", JSON.stringify(userObj));
      }
      
      toast.success("Đã cập nhật hồ sơ thành công!");
      window.dispatchEvent(new Event("user-profile-updated"));
      window.dispatchEvent(new Event("local-storage-update"));
    } catch (err: any) {
      setError(err.message || "Có lỗi xảy ra khi lưu.");
    }
  };

  const breadcrumbs: Record<AdminPage, [string, string]> = {
    overview:   ["Quản lý / Tổng quan", "Tổng quan hệ thống"],
    classes:    ["Quản lý / Lớp học", "Quản lý Lớp học"],
    packages:   ["Quản lý / Gói tập", "Quản lí gói"],
    products:   ["Quản lý / Sản phẩm bán hàng", "Quản lý sản phẩm & Hàng hóa"],
    schedule:   ["Quản lý / Lịch trình", "Lịch trình & Lớp học"],
    members:    ["Quản lý / Người dùng / Hội viên", "Quản lý người dùng"],
    staff:      ["Quản lý / Người dùng / Nhân sự", "Quản lý nhân sự"],
    facilities: ["Quản lý / Bộ môn & phòng tập", "Danh mục Bộ môn & Phòng tập"],
    payment:    ["Quản lý / Thanh toán & Hóa đơn",  "Thanh toán & Hóa đơn"],
    reports:    ["Quản lý / Báo cáo & Thống kê",    "Báo cáo & Thống kê"],
    budget:     ["Tài chính / Ngân sách",            "Quản lý ngân sách"],
    expenses:   ["Tài chính / Chi phí",              "Chi phí vận hành"],
    payroll:    ["Tài chính / Bảng lương",           "Bảng lương nhân viên"],
    "pl-report":["Tài chính / Lãi lỗ",              "Báo cáo lãi lỗ (P&L)"],
    settings:   ["Quản lý / Cài đặt",               "Cài đặt & Nhật ký"],
    "member-edit":["Quản lý / Người dùng / Hội viên / Chỉnh sửa", "Chỉnh sửa thông tin hội viên"],
    profile:    ["Quản lý / Hồ sơ cá nhân",         "Hồ sơ Quản trị viên"],
    permissions:["Quản lý / Người dùng / Phân quyền", "Phân quyền truy cập"],
    "audit-log": ["Quản lý / Nhật ký giao dịch",      "Nhật ký giao dịch"],
    "check-ins": ["Quản lý / Lịch sử Check-in",      "Lịch sử Check-in"],
    support:     ["Quản lý / Hỗ trợ",               "Hỗ trợ khách hàng"],
  }

  const [bc, title] = breadcrumbs[page] || ["", ""]

  return (
    <div className={`responsive-portal-shell manager-portal-shell relative flex w-full h-screen bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300 font-sans text-slate-900 dark:text-white selection:bg-rose-500 selection:text-white overflow-hidden${mobileMenuOpen ? " mobile-menu-open" : ""}`}>
      {mobileMenuOpen && <button type="button" className="portal-mobile-backdrop" aria-label="Đóng menu" onClick={() => setMobileMenuOpen(false)} />}
      <Sidebar page={page} setPage={(next) => { setMobileMenuOpen(false); setPage(next) }} onLogout={onLogout} />
      <div className="flex flex-col flex-1 min-w-0 h-full">
        <button type="button" className="portal-mobile-menu-trigger" aria-label="Mở menu điều hướng" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}>☰ <span>Menu</span></button>
        <TopBar breadcrumb={bc} title={title} onProfileClick={() => setPage("profile")} onNotificationClick={handleNotificationClick} />
        <div className="manager-page-content flex-1 overflow-y-auto p-6 lg:p-8">
          <PageTransition pageKey={page}>
            {page === "overview"   && <OverviewPage onNavigate={setPage} />}
            {page === "packages"   && <PackagesPage />}
            {page === "products"   && <ProductsPage />}
            {page === "schedule"   && <SchedulePage initialTab={scheduleTab} />}
            {page === "members"    && <MembersPage onEditMember={(member) => { setSelectedMember(member); setPage("member-edit"); }} />}
            {page === "staff"      && <StaffPage />}
            {page === "facilities" && <FacilitiesPage />}
            {page === "payment"    && <PaymentPage />}
            {page === "reports"    && <ReportsPage />}
            {page === "settings"   && <SettingsPage />}
            {page === "audit-log"  && <AuditLogPage onBack={() => setPage("overview")} />}
            {page === "member-edit"&& <MemberEditPage memberData={selectedMember} onBack={() => setPage("members")} />}
            {page === "profile"    && (
              <div className="flex flex-col gap-4">
                {error && (
                  <div className="max-w-6xl mx-auto w-full p-4 bg-red-50 text-red-600 rounded-xl border border-red-200">
                    {error}
                  </div>
                )}
                <ProfileSettings 
                  roleLabel={profile?.roleName || "Quản trị viên hệ thống"} 
                  initialData={profile ? {
                    fullName: profile.fullName,
                    email: profile.email,
                    phone: profile.phone,
                    dob: profile.dob,
                    gender: profile.gender,
                    avatarUrl: profile.avatarUrl,
                  } : undefined}
                  onSave={handleSave}
                  onAvatarUpload={uploadAvatar}
                />
              </div>
            )}
          </PageTransition>
        </div>
      </div>
    </div>
  )
}
