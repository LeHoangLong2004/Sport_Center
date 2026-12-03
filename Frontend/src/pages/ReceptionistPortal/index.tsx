import React, { useState, useEffect } from 'react';
import { breadcrumbs, Page, avatarByPage } from './shared';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CheckInPage } from './views/CheckInPage';
import { RegisterPage } from './views/RegisterPage';
import { ClassesPage } from './views/ClassesPage';
import { SchedulePage } from './views/SchedulePage';
import { PosPage } from './views/PosPage';
import { ProductOrdersPage } from './views/ProductOrdersPage';
import { CounterPaymentsPage } from './views/CounterPaymentsPage';
import { LookupPage } from './views/LookupPage';
import { DetailPage } from './views/DetailPage';
import { SupportTicketsPage } from './views/SupportTicketsPage';
import { ProfileSettings } from '../../components/ProfileSettings';
import { useUserProfile } from '../../hooks/useUserProfile';
import { toast } from 'sonner';
import { PageTransition } from '../../components/PageTransition';

const VALID_RECEPTIONIST_PAGES: Page[] = [
  "checkin", "counter-payments", "register", "classes", "schedule",
  "pos", "orders", "lookup", "detail", "profile", "support"
];

function getReceptionistPageFromHash(): Page {
  const params = new URLSearchParams(window.location.search);
  const subpage = params.get("subpage")?.toLowerCase() as Page;
  if (subpage && VALID_RECEPTIONIST_PAGES.includes(subpage)) return subpage;

  const hash = window.location.hash || "";
  if (!hash.startsWith("#receptionist")) return "checkin";

  let clean = hash.replace(/^#receptionist/, "");
  if (clean.startsWith("/")) clean = clean.slice(1);
  if (clean.startsWith("-")) clean = clean.slice(1);
  if (clean.startsWith("?tab=")) clean = clean.slice(5);
  clean = clean.split("?")[0].split("/")[0].trim().toLowerCase();

  if (VALID_RECEPTIONIST_PAGES.includes(clean as Page)) {
    return clean as Page;
  }
  return "checkin";
}

/**
 * Component Cổng thông tin Nhân viên Lễ tân (Receptionist Portal).
 * Phục vụ các nghiệp vụ trực tiếp tại quầy tiếp đón của trung tâm thể thao:
 * - Check-in / Check-out: Quét mã QR, mã vạch hội viên hoặc tìm kiếm thủ công khi khách vào/ra phòng tập.
 * - Counter Payments: Xác nhận thu tiền mặt tại quầy cho các đơn mua gói tập hoặc lớp học.
 * - Member Registration: Tiếp nhận và đăng ký tài khoản hội viên mới ngay tại quầy lễ tân.
 * - Classes & Schedule Booking: Tra cứu lịch học và thực hiện đặt chỗ lớp học thay cho khách hàng.
 * - POS & Product Orders: Bán lẻ tại quầy (Point of Sale) nước uống, phụ kiện và hỗ trợ khách nhận đơn hàng.
 * - Member Lookup: Tra cứu nhanh lịch sử tập, gói cước và công nợ của hội viên.
 * 
 * @param onExit Callback khi lễ tân thoát hoặc đăng xuất
 */
export default function ReceptionistPortal({ onExit }: { onExit: () => void }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [page, setPageState] = useState<Page>(getReceptionistPageFromHash);

  const setPage = (newPage: Page) => {
    setPageState(newPage);
    const targetHash = `#receptionist/${newPage}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  };

  useEffect(() => {
    const onHashChange = () => {
      const parsed = getReceptionistPageFromHash();
      setPageState(parsed);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Tự động kiểm tra và làm mới token nhân viên lễ tân khi truy cập portal lễ tân
  useEffect(() => {
    const token = localStorage.getItem("token") || localStorage.getItem("accessToken");
    let isReceptionistToken = false;
    if (token && token.includes(".")) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        const tokenRole = (payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] || payload.role || "").toLowerCase();
        if (tokenRole === "receptionist" || tokenRole === "manager" || tokenRole === "admin" || tokenRole === "staff") {
          isReceptionistToken = true;
        }
      } catch {}
    }

    if (!isReceptionistToken) {
      fetch("/api/auth/token/receptionist")
        .then(res => res.json())
        .then(data => {
          if (data?.token) {
            localStorage.setItem("token", data.token);
            localStorage.setItem("accessToken", data.token);
            localStorage.setItem("user", JSON.stringify(data));
            window.dispatchEvent(new Event("local-storage-update"));
          }
        })
        .catch(() => {});
    }
  }, []);
  const [selectedMember, setSelectedMember] = useState<any>(() => {
    try {
      const saved = sessionStorage.getItem("receptionist_selected_member");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const { profile, loading, uploadAvatar } = useUserProfile()
  const [error, setError] = useState<string>("");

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

  const { bc, title, shift } = breadcrumbs[page]

  return (
    <div className={`responsive-portal-shell receptionist-portal-shell relative flex w-full h-screen bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300 font-sans text-slate-900 dark:text-white selection:bg-emerald-600 selection:text-white overflow-hidden${mobileMenuOpen ? " mobile-menu-open" : ""}`}>
      {mobileMenuOpen && <button type="button" className="portal-mobile-backdrop" aria-label="Đóng menu" onClick={() => setMobileMenuOpen(false)} />}
      <Sidebar page={page} onNavigate={(next) => { setMobileMenuOpen(false); setPage(next) }} onLogout={onExit} />
      <div className="flex flex-col flex-1 min-w-0 h-full">
        <button type="button" className="portal-mobile-menu-trigger" aria-label="Mở menu điều hướng" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}>☰ <span>Menu</span></button>
        <TopBar breadcrumb={bc} title={title} shiftLabel={shift} onProfileClick={() => setPage("profile")} onNavigate={setPage} />
        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          <PageTransition pageKey={page}>
            {page === "checkin" && <CheckInPage />}
            {page === "counter-payments" && <CounterPaymentsPage />}
            {page === "register" && <RegisterPage />}
            {page === "classes" && <ClassesPage />}
            {page === "schedule" && <SchedulePage />}
            {page === "pos" && <PosPage />}
            {page === "orders" && <ProductOrdersPage />}
            {page === "support" && <SupportTicketsPage />}
            {page === "lookup" && (
              <LookupPage
                onDetail={(m) => {
                  setSelectedMember(m)
                  setPage("detail")
                }}
              />
            )}
            {page === "detail" && (
              <DetailPage
                member={selectedMember}
                onBack={() => setPage("lookup")}
              />
            )}
            {page === "profile" && (
              loading ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-slate-400">Đang tải thông tin...</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {error && (
                    <div className="max-w-6xl mx-auto w-full p-4 bg-red-50 text-red-600 rounded-xl border border-red-200">
                      {error}
                    </div>
                  )}
                  <ProfileSettings
                    roleLabel={profile?.roleName || "Lễ tân"}
                    initialData={profile ? {
                      fullName: profile.fullName,
                      email: profile.email,
                      phone: profile.phone,
                      avatarUrl: profile.avatarUrl,
                      dob: profile.dob,
                      gender: profile.gender,
                    } : undefined}
                    onSave={handleSave}
                    onAvatarUpload={uploadAvatar}
                  />
                </div>
              )
            )}
          </PageTransition>
        </div>
      </div>
    </div>
  )
}
