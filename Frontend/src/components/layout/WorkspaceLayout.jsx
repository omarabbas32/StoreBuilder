import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import StorelyBrand from '../common/StorelyBrand';
import './WorkspaceLayout.css';

export default function WorkspaceLayout({ home, navItems, accountName, accountLink, navigationLabel, onLogout, children, actions }) {
    const { pathname } = useLocation();
    const drawer = useRef(null);
    const [isOpen, setIsOpen] = useState(false);
    const closeDrawer = () => drawer.current?.close();

    useEffect(() => {
        drawer.current?.close();
    }, [pathname]);

    useEffect(() => {
        const desktop = window.matchMedia('(min-width: 901px)');
        const handleChange = (event) => {
            if (event.matches) drawer.current?.close();
        };
        desktop.addEventListener('change', handleChange);
        return () => desktop.removeEventListener('change', handleChange);
    }, []);

    const navigation = (
        <>
            <div className="workspace-sidebar-heading">
                <Link to={home} className="workspace-brand-link" aria-label="Storely workspace home" onClick={closeDrawer}>
                    <StorelyBrand />
                </Link>
                <p className="workspace-account">{accountName}</p>
                {accountLink}
            </div>
            <nav className="workspace-nav" aria-label={navigationLabel}>
                {navItems.map(({ icon: Icon, label, path }) => (
                    <NavLink key={path} to={path} end={path === home} className="workspace-nav-link" onClick={closeDrawer}>
                        <Icon size={19} aria-hidden="true" />
                        {label}
                    </NavLink>
                ))}
            </nav>
            <button type="button" className="workspace-logout" onClick={onLogout}>
                <LogOut size={19} aria-hidden="true" /> Log out
            </button>
        </>
    );

    return (
        <div className="workspace-layout storely-ui">
            <a className="workspace-skip-link" href="#workspace-main">Skip to content</a>
            <aside className="workspace-sidebar">{navigation}</aside>
            <dialog
                ref={drawer}
                id="workspace-drawer"
                className="workspace-drawer"
                aria-label={navigationLabel}
                onClose={() => setIsOpen(drawer.current?.open ?? false)}
                onClick={(event) => {
                    if (event.target === event.currentTarget) closeDrawer();
                }}
            >
                <div className="workspace-drawer-content">
                    <button className="workspace-icon-button workspace-drawer-close" type="button" aria-label="Close navigation" onClick={closeDrawer}>
                        <X size={22} aria-hidden="true" />
                    </button>
                    {navigation}
                </div>
            </dialog>

            <div className="workspace-body">
                <header className="workspace-topbar">
                    <div className="workspace-topbar-heading">
                        <button
                            className="workspace-icon-button workspace-menu"
                            type="button"
                            aria-label="Open navigation"
                            aria-controls="workspace-drawer"
                            aria-expanded={isOpen}
                            onClick={(event) => {
                                event.currentTarget.focus();
                                drawer.current.showModal();
                                setIsOpen(true);
                            }}
                        >
                            <Menu size={22} aria-hidden="true" />
                        </button>
                        {pathname === home && (
                            <Link to={home} className="workspace-brand-link workspace-mobile-brand" aria-label="Storely workspace home">
                                <StorelyBrand />
                            </Link>
                        )}
                        <div className="workspace-location">{children}</div>
                    </div>
                    {actions}
                </header>
                <main id="workspace-main" className="workspace-main" tabIndex={-1}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
