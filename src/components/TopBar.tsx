import { ShieldCheck, UserCheck } from "lucide-react";
import { SMARTAI_LOGO_IMAGE } from "../data/districts";
import { TranslationStrings } from "../data/i18n";
import { ActiveSection, UserProfile } from "../types";

interface TopBarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  strings: TranslationStrings;
  user: UserProfile | null;
  onOpenSecurity: () => void;
}

export function TopBar({
  activeSection,
  onSelectSection,
  strings,
  user,
  onOpenSecurity,
}: TopBarProps) {
  const navItems: Array<{ id: ActiveSection; label: string }> = [
    { id: "dashboard", label: strings.navDashboard },
    { id: "scanner", label: strings.navScanner },
    { id: "market", label: strings.navMarket },
    { id: "history", label: strings.navHistory },
    { id: "assistant", label: strings.navAssistant },
  ];

  return (
    <header className="w-full bg-white border-b border-[#dce2da]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectSection("dashboard")}
          className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-[#111915] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#15803d] cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#dce2da] bg-white shrink-0 flex items-center justify-center p-0.5 shadow-2xs">
            <img
              src={SMARTAI_LOGO_IMAGE}
              alt="SmartAi Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <span>SmartAi</span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#15803d] ${
                  isActive
                    ? "border-[#15803d] text-[#111915]"
                    : "border-transparent text-[#4b5951] hover:text-[#111915] hover:border-[#b7c4b9]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSecurity}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] ${
              user
                ? "bg-[#eef4ee] text-[#14532d] border border-[#c5d9c7] hover:bg-[#e2ece3]"
                : "bg-[#15803d] text-white hover:bg-[#166534]"
            }`}
          >
            {user ? (
              <>
                <UserCheck className="w-4 h-4 shrink-0" />
                <span className="max-w-[130px] truncate">{user.name}</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{strings.securityAccount}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile secondary single-row navigation */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-4 px-4 py-2 border-t border-[#eef1ed] overflow-x-auto bg-[#fafbf9]"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? "border-[#15803d] text-[#111915]"
                  : "border-transparent text-[#526058]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
