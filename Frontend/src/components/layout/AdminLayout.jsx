import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Palette, Box, Store } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import WorkspaceLayout from './WorkspaceLayout';

const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin' },
    { icon: Palette, label: 'Themes', path: '/admin/themes' },
    { icon: Box, label: 'Components', path: '/admin/components' },
    { icon: Store, label: 'Stores', path: '/admin/stores' },
];

export default function AdminLayout() {
    const navigate = useNavigate();
    const { user, clearAuth } = useAuthStore();

    return (
        <WorkspaceLayout
            home="/admin"
            navItems={navItems}
            navigationLabel="Admin navigation"
            accountName={user?.email}
            onLogout={() => {
                clearAuth();
                navigate('/login');
            }}
        >
            <span className="workspace-topbar-label">Administration</span>
        </WorkspaceLayout>
    );
}
