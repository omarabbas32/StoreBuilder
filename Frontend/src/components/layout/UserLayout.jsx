import { useNavigate } from 'react-router-dom';
import { Home, Package, FolderOpen, Palette, ExternalLink, ShoppingBag, Layers, User } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import Breadcrumbs from '../common/Breadcrumbs';
import NotificationDropdown from '../notifications/NotificationDropdown';
import WorkspaceLayout from './WorkspaceLayout';

const navItems = [
    { icon: Home, label: 'Overview', path: '/dashboard' },
    { icon: Package, label: 'Products', path: '/dashboard/products' },
    { icon: FolderOpen, label: 'Categories', path: '/dashboard/categories' },
    { icon: ShoppingBag, label: 'Orders', path: '/dashboard/orders' },
    { icon: Palette, label: 'Customize', path: '/dashboard/customize' },
    { icon: Layers, label: 'Templates', path: '/dashboard/templates' },
];

export default function UserLayout() {
    const navigate = useNavigate();
    const { user, store, clearAuth } = useAuthStore();

    return (
        <WorkspaceLayout
            home="/dashboard"
            navItems={navItems}
            navigationLabel="Merchant navigation"
            accountName={store?.name || 'My Store'}
            accountLink={store?.slug && (
                <a className="workspace-store-link" href={`/${store.slug}`} target="_blank" rel="noopener noreferrer">
                    Visit store <ExternalLink size={14} aria-hidden="true" />
                </a>
            )}
            actions={
                <div className="workspace-topbar-actions">
                    <NotificationDropdown />
                    <div className="workspace-user">
                        <User size={18} aria-hidden="true" />
                        <span>{user?.name}</span>
                    </div>
                </div>
            }
            onLogout={() => {
                clearAuth();
                navigate('/login');
            }}
        >
            <Breadcrumbs />
        </WorkspaceLayout>
    );
}
