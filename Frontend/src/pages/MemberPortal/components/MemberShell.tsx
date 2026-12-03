import React, { useState } from 'react';
import { assetRoots, iconNames, classItems, memberSections, MemberPage, visualPage, asset } from '../shared';

import { MemberSidebar } from './MemberSidebar';
import { MemberTopbar } from './MemberTopbar';

export default function MemberShell({
  page,
  onNavigate,
  children,
}: {
  page: MemberPage
  onNavigate: (page: MemberPage) => void
  children: React.ReactNode
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  return (
    <main className={`mp-shell responsive-portal-shell member-portal-shell relative${mobileMenuOpen ? ' mobile-menu-open' : ''}`}>
      {mobileMenuOpen && <button type="button" className="portal-mobile-backdrop" aria-label="Đóng menu" onClick={() => setMobileMenuOpen(false)} />}
      <MemberSidebar page={page} onNavigate={(next) => { setMobileMenuOpen(false); onNavigate(next) }} />
      <div className="mp-workspace">
        <button type="button" className="portal-mobile-menu-trigger" aria-label="Mở menu điều hướng" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}>☰ <span>Menu</span></button>
        <MemberTopbar page={page} onNavigate={onNavigate} />
        {children}
      </div>
    </main>
  )
}
