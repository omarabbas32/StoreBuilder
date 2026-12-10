import { Search } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useStorePath } from '../../hooks/useStorePath';
import EditableText from './EditableText';
import './StorefrontSidebar.css';

const StorefrontSidebar = ({ config, brandColor, categories = [], onSearch, searchQuery, componentId }) => {
    const title = config?.title || 'Categories';
    const showCategories = config?.showCategories !== false;
    const storePath = useStorePath();
    const { categoryId } = useParams();
    const { pathname } = useLocation();
    const visibleCategories = categories.filter(category =>
        !(category.name?.trim().toLowerCase() === 'all products' && category.slug === 'all-products')
    );

    return (
        <aside className="storefront-sidebar">
            <div className="sidebar-section search-section">
                <div className="search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search products..."
                        value={searchQuery}
                        onChange={(e) => onSearch?.(e.target.value)}
                    />
                </div>
            </div>

            {showCategories && (
                <div className="sidebar-section categories-section">
                    <EditableText
                        componentId={componentId}
                        field="title"
                        value={title}
                        tag="h3"
                        className="sidebar-title"
                        placeholder="Categories Title"
                    />
                    <ul className="category-list">
                        <li className={`category-item ${!categoryId ? 'active' : ''}`}>
                            <Link to={`${storePath}/products`} className="category-link" aria-current={pathname.endsWith('/products') ? 'page' : undefined}>All Products</Link>
                        </li>
                        {visibleCategories.map(category => {
                            const id = category._id || category.id;
                            return (
                                <li key={id} className={`category-item ${id === categoryId ? 'active' : ''}`}>
                                    <Link to={`${storePath}/category/${id}`} className="category-link" aria-current={id === categoryId ? 'page' : undefined}>
                                        {category.name}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

        </aside>
    );
};

export default StorefrontSidebar;
