import { ArrowUpRight } from "lucide-react";

const PORTFOLIO_URL = "https://subrata-s-portfolio.vercel.app/";

/**
 * Floating React-icon badge on the landing page linking to the developer's portfolio.
 */
const PortfolioBadge = () => {
    return (
        <div className="fixed bottom-5 right-5 z-50">
            <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Developed By Subrata Bag"
                title="Visit Developed By Subrata Bag"
                className="group relative inline-flex items-center rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-300"
            >
                {/* Ambient glow */}
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-600 opacity-30 blur-md transition-opacity duration-300 group-hover:opacity-65"
                />

                {/* Glassmorphic pill */}
                <span className="relative inline-flex items-center rounded-full border border-sky-200/90 bg-white/90 p-1.5 shadow-[0_8px_24px_rgba(37,99,235,0.14)] backdrop-blur-md transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:border-sky-400 group-hover:shadow-[0_12px_32px_rgba(14,165,233,0.28)]">
                    {/* React atom medallion */}
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-[#61DAFB] shadow-sm ring-1 ring-sky-400/30">
                        <svg
                            viewBox="-11.5 -10.23174 23 20.46348"
                            className="h-5 w-5 animate-[spin_10s_linear_infinite] group-hover:animate-[spin_3s_linear_infinite]"
                            fill="none"
                            aria-hidden="true"
                        >
                            <circle cx="0" cy="0" r="2.05" fill="currentColor" />
                            <g stroke="currentColor" strokeWidth="1.15">
                                <ellipse rx="11" ry="4.2" />
                                <ellipse rx="11" ry="4.2" transform="rotate(60)" />
                                <ellipse rx="11" ry="4.2" transform="rotate(120)" />
                            </g>
                        </svg>
                    </span>

                    {/* Smoothly expanding label on hover */}
                    <span className="flex max-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-xs font-semibold text-slate-700 opacity-0 transition-all duration-300 ease-out group-hover:max-w-[160px] group-hover:pl-2.5 group-hover:pr-2 group-hover:opacity-100">
                        <span> Developed By Subrata Bag</span>
                        <ArrowUpRight
                            size={14}
                            strokeWidth={2.25}
                            className="text-sky-500 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                    </span>
                </span>
            </a>
        </div>
    );
};

export default PortfolioBadge;
