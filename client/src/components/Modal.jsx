import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
};

// Accessible dialog: announced as a modal with its title, closes on Escape,
// keeps keyboard focus inside while open, and gives focus back on close.
const Modal = ({ isOpen, onClose, title, children, size = "md" }) => {
    const titleId = useId();
    const panelRef = useRef(null);

    // Callers pass a new onClose on every render; keep the latest in a ref
    // so the focus effect below runs once per opening, not on every keystroke.
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    });

    useEffect(() => {
        if (!isOpen) return;
        const opener = document.activeElement;
        const panel = panelRef.current;

        // Start on the first form field if there is one, else the dialog itself
        const firstField =
            panel.querySelector("input, select, textarea") ||
            panel.querySelector(FOCUSABLE);
        (firstField || panel).focus();

        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                onCloseRef.current();
                return;
            }
            if (e.key !== "Tab") return;

            const items = [...panel.querySelectorAll(FOCUSABLE)].filter(
                (el) => el.offsetParent !== null,
            );
            if (items.length === 0) {
                e.preventDefault();
                return;
            }
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            if (opener instanceof HTMLElement) opener.focus();
        };
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-ink/30 backdrop-blur-sm"
                onClick={onClose}
                aria-hidden="true"
            />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                className={`relative bg-surface rounded-2xl shadow-2xl w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden border border-line`}
            >
                <div className="flex items-center justify-between p-5 border-b border-line">
                    <h2 id={titleId} className="text-xl font-semibold text-ink">
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="p-2.5 text-muted hover:text-ink hover:bg-subtle rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>
                <div className="p-5 overflow-y-auto max-h-[calc(90vh-120px)]">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Modal;
